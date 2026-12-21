package com.validiary.controller;

import com.validiary.entity.User;
import com.validiary.model.Document;
import com.validiary.repository.DocumentRepository;
import com.validiary.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.Principal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/user")
@CrossOrigin(originPatterns = {"${FRONTEND_URL:http://localhost:5173}", "https://*.vercel.app"}, allowCredentials = "true")
public class DocumentController {

    private static final String VIEWER_FORBIDDEN_MESSAGE = "Viewers do not have permission to modify documents.";

    @Value("${APP_BASE_URL:http://localhost:8080}")
    private String appBaseUrl;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private UserRepository userRepository;

    private User findAuthenticatedUser(Principal principal) {
        if (principal == null) {
            return null;
        }
        return userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private ResponseEntity<?> checkViewerRestriction(User user) {
        if ("VIEWER".equalsIgnoreCase(user.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", VIEWER_FORBIDDEN_MESSAGE));
        }
        return null;
    }

    private String storeUploadedFile(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            return null;
        }
        String uploadDir = "uploads/";
        File dir = new File(uploadDir);
        if (!dir.exists()) {
            dir.mkdirs();
        }
        String fileName = System.currentTimeMillis() + "_" + file.getOriginalFilename();
        Path filePath = Paths.get(uploadDir + fileName);
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);
        return appBaseUrl + "/uploads/" + fileName;
    }

    @PostMapping("/add-document")
    public ResponseEntity<?> addDoc(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam("documentType") String documentType,
            @RequestParam("documentNumber") String documentNumber,
            @RequestParam("expiryDate") String expiryDate,
            @RequestParam(value = "category", defaultValue = "Personal") String category,
            Principal principal) {

        try {
            User user = findAuthenticatedUser(principal);
            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
            }

            ResponseEntity<?> forbidden = checkViewerRestriction(user);
            if (forbidden != null) {
                return forbidden;
            }

            String imageUrl = storeUploadedFile(file);

            Document doc = new Document();
            doc.setDocumentType(documentType);
            doc.setDocumentNumber(documentNumber);
            doc.setExpiryDate(expiryDate);
            doc.setCategory(category);
            doc.setImageUrl(imageUrl);
            doc.setUserId(user.getId());

            Document savedDoc = documentRepository.save(doc);
            return ResponseEntity.ok(savedDoc);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/my-documents")
    public ResponseEntity<List<Document>> getMyDocs(Principal principal) {
        try {
            User user = findAuthenticatedUser(principal);
            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            }

            List<String> allowedIds = new ArrayList<>();
            allowedIds.add(user.getId());

            String familyId = user.getFamilyId() != null ? user.getFamilyId() : user.getId();
            userRepository.findByFamilyId(familyId).forEach(member -> allowedIds.add(member.getId()));

            if (user.getFamilyId() != null) {
                allowedIds.add(user.getFamilyId());
            }

            List<Document> familyDocs = documentRepository.findByUserIdIn(allowedIds);
            return ResponseEntity.ok(familyDocs);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @DeleteMapping("/delete-document/{id}")
    public ResponseEntity<?> deleteDoc(@PathVariable String id, Principal principal) {
        try {
            User user = findAuthenticatedUser(principal);
            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
            }

            ResponseEntity<?> forbidden = checkViewerRestriction(user);
            if (forbidden != null) {
                return forbidden;
            }

            if (!documentRepository.existsById(id)) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Document not found"));
            }

            documentRepository.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Document Deleted Successfully!"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Delete failed: " + e.getMessage()));
        }
    }

    @PutMapping("/update-document/{id}")
    public ResponseEntity<?> updateDoc(
            @PathVariable String id,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam("documentType") String documentType,
            @RequestParam("documentNumber") String documentNumber,
            @RequestParam("expiryDate") String expiryDate,
            @RequestParam(value = "category", defaultValue = "Personal") String category,
            Principal principal) {

        try {
            User user = findAuthenticatedUser(principal);
            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
            }

            ResponseEntity<?> forbidden = checkViewerRestriction(user);
            if (forbidden != null) {
                return forbidden;
            }

            Document doc = documentRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Document not found"));

            doc.setDocumentType(documentType);
            doc.setDocumentNumber(documentNumber);
            doc.setExpiryDate(expiryDate);
            doc.setCategory(category);

            String newImageUrl = storeUploadedFile(file);
            if (newImageUrl != null) {
                doc.setImageUrl(newImageUrl);
            }

            documentRepository.save(doc);
            return ResponseEntity.ok(Map.of("message", "Document Updated Successfully!"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Update failed: " + e.getMessage()));
        }
    }

    @PostMapping("/share-document/{id}")
    public ResponseEntity<?> generateShareLink(
            @PathVariable String id,
            @RequestParam(defaultValue = "10m") String duration,
            Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        return documentRepository.findById(id).map(doc -> {
            String uniqueToken = UUID.randomUUID().toString();
            doc.setShareToken(uniqueToken);

            LocalDateTime expiryTime = null;
            if ("10m".equals(duration)) {
                expiryTime = LocalDateTime.now().plusMinutes(10);
            } else if ("30m".equals(duration)) {
                expiryTime = LocalDateTime.now().plusMinutes(30);
            } else if ("1h".equals(duration)) {
                expiryTime = LocalDateTime.now().plusHours(1);
            } else if (!"always".equals(duration)) {
                expiryTime = LocalDateTime.now().plusMinutes(10);
            }

            doc.setShareExpiresAt(expiryTime);
            documentRepository.save(doc);

            Map<String, String> response = new HashMap<>();
            response.put("shareToken", uniqueToken);
            response.put("expiresAt", expiryTime != null ? expiryTime.toString() : "Never Expires");
            return ResponseEntity.ok(response);
        }).orElse(ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Document not found")));
    }

    @GetMapping("/public/shared/{token}")
    public ResponseEntity<?> getSharedDocument(@PathVariable String token) {
        Optional<Document> docOptional = documentRepository.findByShareToken(token);

        if (docOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Invalid or Expired Link"));
        }

        Document doc = docOptional.get();

        if (doc.getShareExpiresAt() != null && LocalDateTime.now().isAfter(doc.getShareExpiresAt())) {
            doc.setShareToken(null);
            doc.setShareExpiresAt(null);
            documentRepository.save(doc);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "This secure link has expired."));
        }

        Map<String, Object> safeData = new HashMap<>();
        safeData.put("documentType", doc.getDocumentType());
        safeData.put("documentNumber", doc.getDocumentNumber());
        safeData.put("expiryDate", doc.getExpiryDate());
        safeData.put("imageUrl", doc.getImageUrl());
        safeData.put("category", doc.getCategory());

        return ResponseEntity.ok(safeData);
    }
}
