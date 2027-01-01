package com.validiary.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;

import java.time.LocalDateTime;

@org.springframework.data.mongodb.core.mapping.Document(collection = "notifications")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Notification {

    @Id
    private String id;
    private String userId;
    private String documentId;
    private String title;
    private String message;
    private String type;
    private String intervalType;
    private boolean isRead = false;
    private boolean dismissedFromInApp = false;
    private LocalDateTime createdAt = LocalDateTime.now();
}
