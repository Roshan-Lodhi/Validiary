package com.validiary.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import lombok.Data;

@Data 
@Document(collection = "users") 
public class User {
    
    @Id
    private String id; 
    
    private String fullName;
    private String email; 
    private String mobileNumber;
    private String password; 
    
    // 🔥 FAMILY VAULT (RBAC) KE NAYE FIELDS 🔥
    // Naya user default "ADMIN" hoga. Agar wo kisi ko invite karega, toh uska role "EDITOR" ya "VIEWER" set karenge.
    private String role = "ADMIN"; 
    
    // Family members ko group karne ke liye. (Admin ka ID sab family members ke is field mein save hoga)
    private String familyId; 
}


