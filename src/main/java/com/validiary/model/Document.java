package com.validiary.model;

import org.springframework.data.annotation.Id;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@org.springframework.data.mongodb.core.mapping.Document(collection = "documents")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Document {
    @Id
    private String id;
    private String userId; 
    private String documentType; 
    private String documentNumber;
    private String expiryDate;
    private String imageUrl; 
    private String category;

    // 🔥 Secure Share Link fields (Lombok iske Getters/Setters khud bana lega)
    private String shareToken; 
    private LocalDateTime shareExpiresAt; 
}