package com.validiary.scheduler;

import com.validiary.entity.User;
import com.validiary.model.Document;
import com.validiary.model.Notification;
import com.validiary.repository.DocumentRepository;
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
import java.util.Optional;

@Component
public class DocumentScheduler {

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private NotificationRepository notificationRepository;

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

                if (daysLeft <= 30 && daysLeft >= 0) {
                    createNotificationIfAbsent(
                            doc,
                            "EXPIRING_SOON",
                            doc.getDocumentType() + " Expiring Soon",
                            doc.getDocumentType() + " (" + doc.getDocumentNumber() + ") expires in " + daysLeft + " day(s).",
                            daysLeft
                    );
                } else if (daysLeft < 0) {
                    createNotificationIfAbsent(
                            doc,
                            "EXPIRED",
                            doc.getDocumentType() + " Expired",
                            doc.getDocumentType() + " (" + doc.getDocumentNumber() + ") expired on " + doc.getExpiryDate() + ".",
                            daysLeft
                    );
                }
            } catch (Exception ignored) {
            }
        }
    }

    private void createNotificationIfAbsent(Document doc, String type, String title, String message, long daysLeft) {
        if (notificationRepository.existsByUserIdAndDocumentIdAndType(doc.getUserId(), doc.getId(), type)) {
            return;
        }

        Notification notification = new Notification();
        notification.setUserId(doc.getUserId());
        notification.setDocumentId(doc.getId());
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setRead(false);
        notification.setCreatedAt(LocalDateTime.now());
        notificationRepository.save(notification);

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
