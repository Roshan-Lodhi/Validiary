package com.validiary.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@Service
public class FileStorageService {

    private static final String UPLOAD_FOLDER = "validiary_docs";

    @Autowired
    private Cloudinary cloudinary;

    public String uploadFile(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            return null;
        }

        Map<?, ?> uploadResult = cloudinary.uploader().upload(
                file.getBytes(),
                ObjectUtils.asMap(
                        "folder", UPLOAD_FOLDER,
                        "resource_type", "auto"
                )
        );

        Object secureUrl = uploadResult.get("secure_url");
        if (secureUrl != null) {
            return secureUrl.toString();
        }
        Object url = uploadResult.get("url");
        return url != null ? url.toString() : null;
    }

    public void deleteFile(String fileUrl) {
        if (fileUrl == null || fileUrl.isBlank()) {
            return;
        }

        String publicId = extractPublicId(fileUrl);
        if (publicId == null || publicId.isBlank()) {
            return;
        }

        String resourceType = detectResourceType(fileUrl);
        try {
            cloudinary.uploader().destroy(
                    publicId,
                    ObjectUtils.asMap("resource_type", resourceType)
            );
        } catch (Exception ignored) {
        }
    }

    public String extractPublicId(String fileUrl) {
        if (fileUrl == null || fileUrl.isBlank()) {
            return null;
        }

        int uploadMarkerIndex = fileUrl.indexOf("/upload/");
        if (uploadMarkerIndex == -1) {
            return null;
        }

        String afterUpload = fileUrl.substring(uploadMarkerIndex + "/upload/".length());
        int queryIndex = afterUpload.indexOf('?');
        if (queryIndex != -1) {
            afterUpload = afterUpload.substring(0, queryIndex);
        }

        if (afterUpload.matches("^v\\d+/.*")) {
            int firstSlash = afterUpload.indexOf('/');
            afterUpload = afterUpload.substring(firstSlash + 1);
        }

        if (afterUpload.isEmpty()) {
            return null;
        }

        String resourceType = detectResourceType(fileUrl);
        if (!"raw".equals(resourceType)) {
            int lastDot = afterUpload.lastIndexOf('.');
            int lastSlash = afterUpload.lastIndexOf('/');
            if (lastDot > lastSlash) {
                afterUpload = afterUpload.substring(0, lastDot);
            }
        }

        return afterUpload;
    }

    private String detectResourceType(String fileUrl) {
        if (fileUrl.contains("/video/upload/")) {
            return "video";
        }
        if (fileUrl.contains("/raw/upload/")) {
            return "raw";
        }
        return "image";
    }
}
