package com.validiary.controller;

import com.validiary.entity.User;
import com.validiary.repository.DocumentRepository;
import com.validiary.repository.UserRepository;
import com.validiary.service.FileStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.security.Principal;
import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class DocumentControllerRbacTest {

    @Mock
    private DocumentRepository documentRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private FileStorageService fileStorageService;

    @InjectMocks
    private DocumentController documentController;

    private MockMvc mockMvc;
    private Principal viewerPrincipal;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(documentController).build();
        User viewer = new User();
        viewer.setId("viewer-1");
        viewer.setEmail("viewer@example.com");
        viewer.setRole("VIEWER");
        viewerPrincipal = () -> "viewer@example.com";
        when(userRepository.findByEmail("viewer@example.com")).thenReturn(Optional.of(viewer));
    }

    @Test
    void viewerCannotAddDocument() throws Exception {
        mockMvc.perform(multipart("/api/user/add-document")
                        .param("documentType", "Passport")
                        .param("documentNumber", "P123")
                        .param("expiryDate", "2027-01-01")
                        .principal(viewerPrincipal))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Viewers do not have permission to modify documents."));
    }

    @Test
    void viewerCannotUpdateDocument() throws Exception {
        mockMvc.perform(multipart("/api/user/update-document/doc-1")
                        .with(request -> {
                            request.setMethod("PUT");
                            return request;
                        })
                        .param("documentType", "Passport")
                        .param("documentNumber", "P123")
                        .param("expiryDate", "2027-01-01")
                        .principal(viewerPrincipal))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Viewers do not have permission to modify documents."));
    }

    @Test
    void viewerCannotDeleteDocument() throws Exception {
        mockMvc.perform(delete("/api/user/delete-document/doc-1")
                        .principal(viewerPrincipal))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Viewers do not have permission to modify documents."));
    }
}
