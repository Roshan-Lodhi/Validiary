package com.validiary.controller;

import com.validiary.entity.User;
import com.validiary.model.Notification;
import com.validiary.repository.NotificationRepository;
import com.validiary.repository.UserRepository;
import com.validiary.scheduler.DocumentScheduler;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(originPatterns = {"${FRONTEND_URL:http://localhost:5173}", "https://*.vercel.app"}, allowCredentials = "true")
public class NotificationController {

    @Autowired
    private NotificationRepository notificationRepository;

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

    @GetMapping("/my-alerts")
    public ResponseEntity<?> getMyAlerts(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        User user = userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Notification> alerts = notificationRepository.findByUserIdInOrderByCreatedAtDesc(getAllowedUserIds(user));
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
