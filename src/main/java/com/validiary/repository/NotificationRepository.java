package com.validiary.repository;

import com.validiary.model.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByUserIdInOrderByCreatedAtDesc(List<String> userIds);
    boolean existsByUserIdAndDocumentIdAndType(String userId, String documentId, String type);
    boolean existsByUserIdAndDocumentIdAndIntervalType(String userId, String documentId, String intervalType);
}
