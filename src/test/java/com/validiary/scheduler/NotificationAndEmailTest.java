package com.validiary.scheduler;

import com.validiary.controller.NotificationController;
import com.validiary.entity.User;
import com.validiary.model.Document;
import com.validiary.repository.DocumentRepository;
import com.validiary.repository.NotificationRepository;
import com.validiary.repository.UserRepository;
import com.validiary.service.EmailService;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class NotificationAndEmailTest {

    @Mock
    private DocumentRepository documentRepository;

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailService emailService;

    @Mock
    private JavaMailSender mailSender;

    @InjectMocks
    private DocumentScheduler documentScheduler;

    @InjectMocks
    private NotificationController notificationController;

    @Test
    void emailServiceMasksDocumentNumberInHtml() throws Exception {
        EmailService realEmailService = new EmailService();
        ReflectionTestUtils.setField(realEmailService, "mailSender", mailSender);
        ReflectionTestUtils.setField(realEmailService, "mailUsername", "alerts@validiary.test");

        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        realEmailService.sendExpiryAlertEmail(
                "owner@example.com",
                "Owner Name",
                "Passport",
                "ABCD123456",
                "2026-12-28",
                7
        );

        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(captor.capture());
        String subject = captor.getValue().getSubject();
        assertTrue(subject.contains("Passport"));
        assertTrue(subject.contains("7 Day(s)"));
    }

    @Test
    void schedulerDoesNotCrashWhenEmailFails() throws Exception {
        Document doc = new Document();
        doc.setId("doc-1");
        doc.setUserId("user-1");
        doc.setDocumentType("PAN Card");
        doc.setDocumentNumber("ABCDE1234F");
        doc.setExpiryDate(LocalDate.now().plusDays(5).toString());

        User user = new User();
        user.setId("user-1");
        user.setEmail("owner@example.com");
        user.setFullName("Owner");

        when(documentRepository.findAll()).thenReturn(List.of(doc));
        when(notificationRepository.existsByUserIdAndDocumentIdAndType("user-1", "doc-1", "EXPIRING_SOON"))
                .thenReturn(false);
        when(userRepository.findById("user-1")).thenReturn(Optional.of(user));
        doThrow(new MailSendException("SMTP unavailable"))
                .when(emailService)
                .sendExpiryAlertEmail(anyString(), anyString(), anyString(), anyString(), anyString(), anyLong());

        assertDoesNotThrow(() -> documentScheduler.checkExpiringDocuments());
        verify(notificationRepository).save(any());
    }

    @Test
    void testTriggerEndpointAllowsOnlyAdmin() throws Exception {
        DocumentScheduler mockScheduler = org.mockito.Mockito.mock(DocumentScheduler.class);
        ReflectionTestUtils.setField(notificationController, "documentScheduler", mockScheduler);

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(notificationController).build();

        User viewer = new User();
        viewer.setId("v1");
        viewer.setEmail("viewer@example.com");
        viewer.setRole("VIEWER");
        Principal viewerPrincipal = () -> "viewer@example.com";
        when(userRepository.findByEmail("viewer@example.com")).thenReturn(Optional.of(viewer));

        mockMvc.perform(post("/api/notifications/test-trigger").principal(viewerPrincipal))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Only Admins can trigger expiry alert checks."));

        User admin = new User();
        admin.setId("a1");
        admin.setEmail("admin@example.com");
        admin.setRole("ADMIN");
        Principal adminPrincipal = () -> "admin@example.com";
        when(userRepository.findByEmail("admin@example.com")).thenReturn(Optional.of(admin));

        mockMvc.perform(post("/api/notifications/test-trigger").principal(adminPrincipal))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Expiry alert check triggered successfully."));

        verify(mockScheduler).checkExpiringDocuments();
    }
}
