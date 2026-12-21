package com.validiary.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import lombok.Data;

@Data
@Document(collection = "documents")
public class UserDocument {
    @Id
    private String id;
    private String userEmail; // Isse pata chalega ki ye kis user ka doc hai
    private String documentType; // e.g., Aadhar, PAN, License
    private String documentNumber; 
    private String expiryDate; // Alert ke liye kaam aayega
    private String remarks;
}