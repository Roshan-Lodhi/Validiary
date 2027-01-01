package com.validiary.scheduler;

import com.validiary.entity.User;
import com.validiary.model.Document;
import com.validiary.model.Notification;
import com.validiary.model.NotificationPreference;
import com.validiary.repository.DocumentRepository;
import com.validiary.repository.NotificationPreferenceRepository;
import com.validiary.repository.NotificationRepository;
import com.validiary.repository.UserRepository;
import com.validiary.service.EmailService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Component
public class DocumentScheduler {

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private NotificationPreferenceRepository notificationPreferenceRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailService emailService;

    @Scheduled(cron = "0 * * * * ?")
    public void checkExpiringDocuments() {
        List<Document> allDocs = documentRepository.findAll();
        LocalDate today = LocalDate.now();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");

        for (Document doc : allDocs) {
            if (doc.getExpiryDate() == null || doc.getExpiryDate().isEmpty() || doc.getUserId() == null) {
                continue;
            }

            try {
                LocalDate expiryDate = LocalDate.parse(doc.getExpiryDate(), formatter);
                long daysLeft = ChronoUnit.DAYS.between(today, expiryDate);
                Integer milestone = resolveMilestone(daysLeft);
                if (milestone == null) {
                    continue;
                }

                NotificationPreference pref = resolvePreferences(doc.getUserId());
                if (!isCategoryAllowed(pref, doc.getCategory())) {
                    continue;
                }
                if (pref.getReminderIntervals() == null || !pref.getReminderIntervals().contains(milestone)) {
                    continue;
                }

                String intervalType = toIntervalType(milestone);
                String type = toAlertType(milestone);
                String title = toAlertTitle(doc.getDocumentType(), milestone);
                String message = toAlertMessage(doc, milestone, daysLeft);

                dispatchMilestoneAlert(doc, pref, type, intervalType, title, message, daysLeft);
            } catch (Exception ignored) {
            }
        }
    }

    private Integer resolveMilestone(long daysLeft) {
        if (daysLeft < 0) {
            return -1;
        }
        if (daysLeft == 0 || daysLeft == 1 || daysLeft == 3 || daysLeft == 7 || daysLeft == 15 || daysLeft == 30) {
            return (int) daysLeft;
        }
        return null;
    }

    private NotificationPreference resolvePreferences(String userId) {
        return notificationPreferenceRepository.findByUserId(userId)
                .orElseGet(() -> {
                    NotificationPreference defaults = new NotificationPreference();
                    defaults.setUserId(userId);
                    return defaults;
                });
    }

    private boolean isCategoryAllowed(NotificationPreference pref, String category) {
        Map<String, Boolean> categories = pref.getCategoryPreferences();
        if (categories == null) {
            return true;
        }
        String key = (category != null && !category.isBlank()) ? category : "Personal";
        return Boolean.TRUE.equals(categories.getOrDefault(key, true));
    }

    private String toIntervalType(int milestone) {
        if (milestone < 0) {
            return "POST_EXPIRY";
        }
        if (milestone == 0) {
            return "EXPIRY_DAY";
        }
        return "DAYS_" + milestone;
    }

    private String toAlertType(int milestone) {
        if (milestone < 0) {
            return "EXPIRED";
        }
        if (milestone == 0) {
            return "EXPIRY_DAY";
        }
        return "EXPIRING_SOON";
    }

    private String toAlertTitle(String documentType, int milestone) {
        if (milestone < 0) {
            return documentType + " Expired";
        }
        if (milestone == 0) {
            return documentType + " Expires Today";
        }
        return documentType + " Expiring in " + milestone + " Day(s)";
    }

    private String toAlertMessage(Document doc, int milestone, long daysLeft) {
        if (milestone < 0) {
            return doc.getDocumentType() + " (" + doc.getDocumentNumber() + ") expired on " + doc.getExpiryDate() + ".";
        }
        if (milestone == 0) {
            return doc.getDocumentType() + " (" + doc.getDocumentNumber() + ") expires today (" + doc.getExpiryDate() + ").";
        }
        return doc.getDocumentType() + " (" + doc.getDocumentNumber() + ") expires in " + daysLeft + " day(s).";
    }

    private void dispatchMilestoneAlert(
            Document doc,
            NotificationPreference pref,
            String type,
            String intervalType,
            String title,
            String message,
            long daysLeft) {
        if (notificationRepository.existsByUserIdAndDocumentIdAndIntervalType(doc.getUserId(), doc.getId(), intervalType)) {
            return;
        }

        if (!pref.isInAppEnabled() && !pref.isEmailEnabled()) {
            return;
        }

        Notification notification = new Notification();
        notification.setUserId(doc.getUserId());
        notification.setDocumentId(doc.getId());
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setIntervalType(intervalType);
        notification.setRead(false);
        notification.setDismissedFromInApp(!pref.isInAppEnabled());
        notification.setCreatedAt(LocalDateTime.now());
        notificationRepository.save(notification);

        if (!pref.isEmailEnabled()) {
            return;
        }

        try {
            Optional<User> userOpt = userRepository.findById(doc.getUserId());
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                if (user.getEmail() != null && !user.getEmail().isBlank()) {
                    emailService.sendExpiryAlertEmail(
                            user.getEmail(),
                            user.getFullName(),
                            doc.getDocumentType(),
                            doc.getDocumentNumber(),
                            doc.getExpiryDate(),
                            daysLeft
                    );
                }
            }
        } catch (Exception ignored) {
        }
    }
}
