package com.validiary.repository;

import com.validiary.entity.User;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends MongoRepository<User, String> {
    
    // Custom method: Email se user ko dhundhne ke liye (Login ke time kaam aayega)
    Optional<User> findByEmail(String email);
    List<User> findByFamilyId(String familyId);
}