package com.validiary.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;

import java.time.LocalDateTime;

@org.springframework.data.mongodb.core.mapping.Document(collection = "reminders")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Reminder {

    @Id
    private String id;
    private String userId;
    private String title;
    private String description;
    private LocalDateTime reminderDateTime;
    private String repeatType = "NONE";
    private String priority = "MEDIUM";
    private String relatedDocumentId;
    private String status = "PENDING";
    private LocalDateTime snoozedUntil;
    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();
}
