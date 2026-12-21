package com.validiary.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.Uploader;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FileStorageServiceTest {

    @Mock
    private Cloudinary cloudinary;

    @Mock
    private Uploader uploader;

    @InjectMocks
    private FileStorageService fileStorageService;

    @Test
    void extractsPublicIdFromCloudinaryImageUrl() {
        String url = "https://res.cloudinary.com/demo/image/upload/v1700000000/validiary_docs/passport_scan.jpg";
        assertEquals("validiary_docs/passport_scan", fileStorageService.extractPublicId(url));
    }

    @Test
    void extractsPublicIdFromCloudinaryRawPdfUrl() {
        String url = "https://res.cloudinary.com/demo/raw/upload/v1700000000/validiary_docs/license.pdf";
        assertEquals("validiary_docs/license.pdf", fileStorageService.extractPublicId(url));
    }

    @Test
    void returnsNullForLegacyLocalUrl() {
        String url = "http://localhost:8080/uploads/123_doc.png";
        assertNull(fileStorageService.extractPublicId(url));
    }

    @Test
    void uploadsFileAndReturnsSecureUrl() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "pan.png", "image/png", "data".getBytes());
        when(cloudinary.uploader()).thenReturn(uploader);
        when(uploader.upload(any(byte[].class), anyMap()))
                .thenReturn(Map.of("secure_url", "https://res.cloudinary.com/demo/image/upload/v1/validiary_docs/pan.png"));

        String result = fileStorageService.uploadFile(file);

        assertEquals("https://res.cloudinary.com/demo/image/upload/v1/validiary_docs/pan.png", result);
    }

    @Test
    void deletesCloudinaryAssetByExtractedPublicId() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);

        fileStorageService.deleteFile("https://res.cloudinary.com/demo/image/upload/v1700000000/validiary_docs/pan.png");

        verify(uploader).destroy(eq("validiary_docs/pan"), anyMap());
    }
}
