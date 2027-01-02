package com.validiary.controller;

import com.validiary.entity.User;
import com.validiary.model.Reminder;
import com.validiary.repository.ReminderRepository;
import com.validiary.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@RestController
@RequestMapping("/api/reminders")
@CrossOrigin(originPatterns = {"${FRONTEND_URL:http://localhost:5173}", "https://*.vercel.app"}, allowCredentials = "true")
public class ReminderController {

    private static final Set<String> VALID_REPEAT_TYPES = Set.of("NONE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY");
    private static final Set<String> VALID_PRIORITIES = Set.of("LOW", "MEDIUM", "HIGH");

    @Autowired
    private ReminderRepository reminderRepository;

    @Autowired
    private UserRepository userRepository;

    private User findAuthenticatedUser(Principal principal) {
        if (principal == null) {
            return null;
        }
        return userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private String normalizeRepeatType(String repeatType) {
        if (repeatType == null) {
            return "NONE";
        }
        String upper = repeatType.trim().toUpperCase();
        return VALID_REPEAT_TYPES.contains(upper) ? upper : "NONE";
    }

    private String normalizePriority(String priority) {
        if (priority == null) {
            return "MEDIUM";
        }
        String upper = priority.trim().toUpperCase();
        return VALID_PRIORITIES.contains(upper) ? upper : "MEDIUM";
    }

    private String normalizeDocumentId(String relatedDocumentId) {
        if (relatedDocumentId == null || relatedDocumentId.trim().isEmpty()) {
            return null;
        }
        return relatedDocumentId.trim();
    }

    private LocalDateTime computeNextOccurrence(LocalDateTime base, String repeatType) {
        return switch (repeatType) {
            case "DAILY" -> base.plusDays(1);
            case "WEEKLY" -> base.plusWeeks(1);
            case "MONTHLY" -> base.plusMonths(1);
            case "YEARLY" -> base.plusYears(1);
            default -> base;
        };
    }

    @GetMapping
    public ResponseEntity<?> getMyReminders(Principal principal) {
        User user = findAuthenticatedUser(principal);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        List<Reminder> reminders = reminderRepository.findByUserIdOrderByReminderDateTimeAsc(user.getId());
        LocalDateTime now = LocalDateTime.now();
        List<Reminder> updated = new ArrayList<>();

        for (Reminder reminder : reminders) {
            if ("PENDING".equalsIgnoreCase(reminder.getStatus())) {
                boolean isSnoozedActive = reminder.getSnoozedUntil() != null && reminder.getSnoozedUntil().isAfter(now);
                boolean isPastDue = reminder.getReminderDateTime() != null && reminder.getReminderDateTime().isBefore(now);
                if (!isSnoozedActive && isPastDue) {
                    reminder.setStatus("OVERDUE");
                    reminder.setUpdatedAt(now);
                    updated.add(reminder);
                }
            }
        }

        if (!updated.isEmpty()) {
            reminderRepository.saveAll(updated);
        }

        return ResponseEntity.ok(reminders);
    }

    @PostMapping
    public ResponseEntity<?> createReminder(@RequestBody Reminder request, Principal principal) {
        User user = findAuthenticatedUser(principal);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Reminder title is required."));
        }
        if (request.getReminderDateTime() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Reminder date and time are required."));
        }

        LocalDateTime now = LocalDateTime.now();
        Reminder reminder = new Reminder();
        reminder.setUserId(user.getId());
        reminder.setTitle(request.getTitle().trim());
        reminder.setDescription(request.getDescription() != null ? request.getDescription().trim() : "");
        reminder.setReminderDateTime(request.getReminderDateTime());
        reminder.setRepeatType(normalizeRepeatType(request.getRepeatType()));
        reminder.setPriority(normalizePriority(request.getPriority()));
        reminder.setRelatedDocumentId(normalizeDocumentId(request.getRelatedDocumentId()));
        reminder.setStatus(request.getReminderDateTime().isBefore(now) ? "OVERDUE" : "PENDING");
        reminder.setSnoozedUntil(null);
        reminder.setCreatedAt(now);
        reminder.setUpdatedAt(now);

        Reminder saved = reminderRepository.save(reminder);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateReminder(@PathVariable String id, @RequestBody Reminder request, Principal principal) {
        User user = findAuthenticatedUser(principal);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<Reminder> reminderOpt = reminderRepository.findById(id);
        if (reminderOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Reminder not found."));
        }

        Reminder existing = reminderOpt.get();
        if (!user.getId().equals(existing.getUserId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied."));
        }

        if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Reminder title is required."));
        }
        if (request.getReminderDateTime() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Reminder date and time are required."));
        }

        LocalDateTime now = LocalDateTime.now();
        existing.setTitle(request.getTitle().trim());
        existing.setDescription(request.getDescription() != null ? request.getDescription().trim() : "");
        existing.setReminderDateTime(request.getReminderDateTime());
        existing.setRepeatType(normalizeRepeatType(request.getRepeatType()));
        existing.setPriority(normalizePriority(request.getPriority()));
        existing.setRelatedDocumentId(normalizeDocumentId(request.getRelatedDocumentId()));
        existing.setUpdatedAt(now);

        if (!"COMPLETED".equalsIgnoreCase(existing.getStatus())) {
            existing.setStatus(request.getReminderDateTime().isBefore(now) ? "OVERDUE" : "PENDING");
            existing.setSnoozedUntil(null);
        }

        Reminder saved = reminderRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteReminder(@PathVariable String id, Principal principal) {
        User user = findAuthenticatedUser(principal);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<Reminder> reminderOpt = reminderRepository.findById(id);
        if (reminderOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Reminder not found."));
        }

        if (!user.getId().equals(reminderOpt.get().getUserId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied."));
        }

        reminderRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Reminder deleted successfully."));
    }

    @PatchMapping("/{id}/snooze")
    public ResponseEntity<?> snoozeReminder(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> payload,
            Principal principal) {
        User user = findAuthenticatedUser(principal);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<Reminder> reminderOpt = reminderRepository.findById(id);
        if (reminderOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Reminder not found."));
        }

        Reminder reminder = reminderOpt.get();
        if (!user.getId().equals(reminder.getUserId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied."));
        }

        LocalDateTime now = LocalDateTime.now();
        String preset = payload != null ? payload.getOrDefault("preset", "1h") : "1h";
        LocalDateTime targetTime;

        try {
            if ("1d".equalsIgnoreCase(preset)) {
                targetTime = now.plusDays(1);
            } else if ("custom".equalsIgnoreCase(preset) && payload != null && payload.get("snoozedUntil") != null) {
                targetTime = LocalDateTime.parse(payload.get("snoozedUntil"));
            } else {
                targetTime = now.plusHours(1);
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Invalid custom snooze date/time."));
        }

        reminder.setSnoozedUntil(targetTime);
        reminder.setReminderDateTime(targetTime);
        reminder.setStatus("PENDING");
        reminder.setUpdatedAt(now);

        Reminder saved = reminderRepository.save(reminder);
        return ResponseEntity.ok(saved);
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<?> completeReminder(@PathVariable String id, Principal principal) {
        User user = findAuthenticatedUser(principal);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<Reminder> reminderOpt = reminderRepository.findById(id);
        if (reminderOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Reminder not found."));
        }

        Reminder reminder = reminderOpt.get();
        if (!user.getId().equals(reminder.getUserId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Access denied."));
        }

        LocalDateTime now = LocalDateTime.now();
        reminder.setStatus("COMPLETED");
        reminder.setSnoozedUntil(null);
        reminder.setUpdatedAt(now);
        Reminder completed = reminderRepository.save(reminder);

        Reminder nextOccurrence = null;
        String repeatType = normalizeRepeatType(reminder.getRepeatType());
        if (!"NONE".equals(repeatType)) {
            LocalDateTime base = reminder.getReminderDateTime() != null ? reminder.getReminderDateTime() : now;
            LocalDateTime nextTime = computeNextOccurrence(base, repeatType);
            while (!nextTime.isAfter(now)) {
                nextTime = computeNextOccurrence(nextTime, repeatType);
            }

            Reminder next = new Reminder();
            next.setUserId(reminder.getUserId());
            next.setTitle(reminder.getTitle());
            next.setDescription(reminder.getDescription());
            next.setReminderDateTime(nextTime);
            next.setRepeatType(repeatType);
            next.setPriority(reminder.getPriority());
            next.setRelatedDocumentId(reminder.getRelatedDocumentId());
            next.setStatus("PENDING");
            next.setSnoozedUntil(null);
            next.setCreatedAt(now);
            next.setUpdatedAt(now);
            nextOccurrence = reminderRepository.save(next);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("completed", completed);
        response.put("nextOccurrence", nextOccurrence);
        return ResponseEntity.ok(response);
    }
}
