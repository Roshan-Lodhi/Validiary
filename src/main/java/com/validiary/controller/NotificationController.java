package com.validiary.controller;

import com.validiary.entity.User;
import com.validiary.model.Notification;
import com.validiary.model.NotificationPreference;
import com.validiary.repository.NotificationPreferenceRepository;
import com.validiary.repository.NotificationRepository;
import com.validiary.repository.UserRepository;
import com.validiary.scheduler.DocumentScheduler;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(originPatterns = {"${FRONTEND_URL:http://localhost:5173}", "https://*.vercel.app"}, allowCredentials = "true")
public class NotificationController {

    private static final List<Integer> SUPPORTED_INTERVALS = Arrays.asList(30, 15, 7, 3, 1, 0, -1);

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private NotificationPreferenceRepository notificationPreferenceRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DocumentScheduler documentScheduler;

    private List<String> getAllowedUserIds(User user) {
        Set<String> allowedIds = new LinkedHashSet<>();
        allowedIds.add(user.getId());

        String familyId = user.getFamilyId() != null ? user.getFamilyId() : user.getId();
        userRepository.findByFamilyId(familyId).forEach(member -> allowedIds.add(member.getId()));

        if (user.getFamilyId() != null) {
            allowedIds.add(user.getFamilyId());
        }

        return new ArrayList<>(allowedIds);
    }

    private NotificationPreference getOrCreatePreferences(String userId) {
        return notificationPreferenceRepository.findByUserId(userId)
                .map(this::normalizePreferences)
                .orElseGet(() -> {
                    NotificationPreference pref = new NotificationPreference();
                    pref.setUserId(userId);
                    return notificationPreferenceRepository.save(pref);
                });
    }

    private NotificationPreference normalizePreferences(NotificationPreference pref) {
        if (pref.getReminderIntervals() == null) {
            pref.setReminderIntervals(new ArrayList<>(SUPPORTED_INTERVALS));
        }
        if (pref.getDailyReminderTime() == null || pref.getDailyReminderTime().isBlank()) {
            pref.setDailyReminderTime("09:00");
        }
        Map<String, Boolean> mergedCategories = NotificationPreference.defaultCategoryPreferences();
        if (pref.getCategoryPreferences() != null) {
            pref.getCategoryPreferences().forEach((k, v) -> {
                if (k != null && v != null) {
                    mergedCategories.put(k, v);
                }
            });
        }
        pref.setCategoryPreferences(mergedCategories);
        return pref;
    }

    @GetMapping("/my-alerts")
    public ResponseEntity<?> getMyAlerts(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Notification> alerts = notificationRepository.findByUserIdInOrderByCreatedAtDesc(getAllowedUserIds(user))
                .stream()
                .filter(alert -> !alert.isDismissedFromInApp())
                .toList();
        return ResponseEntity.ok(alerts);
    }

    @PutMapping("/mark-read/{id}")
    public ResponseEntity<?> markAsRead(@PathVariable String id, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Optional<Notification> notificationOpt = notificationRepository.findById(id);
        if (notificationOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Notification not found"));
        }

        Notification notification = notificationOpt.get();
        if (!getAllowedUserIds(user).contains(notification.getUserId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied"));
        }

        notification.setRead(true);
        Notification updated = notificationRepository.save(notification);
        return ResponseEntity.ok(updated);
    }

    @PutMapping("/mark-all-read")
    public ResponseEntity<?> markAllAsRead(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Notification> alerts = notificationRepository.findByUserIdInOrderByCreatedAtDesc(getAllowedUserIds(user));
        List<Notification> unreadAlerts = new ArrayList<>();
        for (Notification alert : alerts) {
            if (!alert.isRead()) {
                alert.setRead(true);
                unreadAlerts.add(alert);
            }
        }

        if (!unreadAlerts.isEmpty()) {
            notificationRepository.saveAll(unreadAlerts);
        }

        return ResponseEntity.ok(Map.of("message", "All notifications marked as read"));
    }

    @GetMapping("/preferences")
    public ResponseEntity<?> getPreferences(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        return ResponseEntity.ok(getOrCreatePreferences(user.getId()));
    }

    @PutMapping("/preferences")
    public ResponseEntity<?> updatePreferences(@RequestBody NotificationPreference request, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        NotificationPreference existing = getOrCreatePreferences(user.getId());
        existing.setEmailEnabled(request.isEmailEnabled());
        existing.setInAppEnabled(request.isInAppEnabled());

        if (request.getReminderIntervals() != null) {
            List<Integer> filtered = SUPPORTED_INTERVALS.stream()
                    .filter(interval -> request.getReminderIntervals().contains(interval))
                    .toList();
            existing.setReminderIntervals(new ArrayList<>(filtered));
        }

        if (request.getDailyReminderTime() != null && !request.getDailyReminderTime().isBlank()) {
            existing.setDailyReminderTime(request.getDailyReminderTime().trim());
        }

        Map<String, Boolean> updatedCategories = new LinkedHashMap<>(NotificationPreference.defaultCategoryPreferences());
        if (request.getCategoryPreferences() != null) {
            updatedCategories.keySet().forEach(category -> {
                if (request.getCategoryPreferences().containsKey(category)
                        && request.getCategoryPreferences().get(category) != null) {
                    updatedCategories.put(category, request.getCategoryPreferences().get(category));
                }
            });
        }
        existing.setCategoryPreferences(updatedCategories);

        NotificationPreference saved = notificationPreferenceRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/test-trigger")
    public ResponseEntity<?> triggerExpiryCheck(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Only Admins can trigger expiry alert checks."));
        }

        documentScheduler.checkExpiringDocuments();
        return ResponseEntity.ok(Map.of("message", "Expiry alert check triggered successfully."));
    }
}
