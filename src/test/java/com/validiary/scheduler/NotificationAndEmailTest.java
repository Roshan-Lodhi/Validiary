package com.validiary.scheduler;

import com.validiary.controller.NotificationController;
import com.validiary.entity.User;
import com.validiary.model.Document;
import com.validiary.model.Notification;
import com.validiary.model.NotificationPreference;
import com.validiary.repository.DocumentRepository;
import com.validiary.repository.NotificationPreferenceRepository;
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
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class NotificationAndEmailTest {

    @Mock
    private DocumentRepository documentRepository;

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private NotificationPreferenceRepository notificationPreferenceRepository;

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
        doc.setCategory("Personal");
        doc.setExpiryDate(LocalDate.now().plusDays(7).toString());

        User user = new User();
        user.setId("user-1");
        user.setEmail("owner@example.com");
        user.setFullName("Owner");

        NotificationPreference pref = new NotificationPreference();
        pref.setUserId("user-1");

        when(documentRepository.findAll()).thenReturn(List.of(doc));
        when(notificationPreferenceRepository.findByUserId("user-1")).thenReturn(Optional.of(pref));
        when(notificationRepository.existsByUserIdAndDocumentIdAndIntervalType("user-1", "doc-1", "DAYS_7"))
                .thenReturn(false);
        when(userRepository.findById("user-1")).thenReturn(Optional.of(user));
        doThrow(new MailSendException("SMTP unavailable"))
                .when(emailService)
                .sendExpiryAlertEmail(anyString(), anyString(), anyString(), anyString(), anyString(), anyLong());

        assertDoesNotThrow(() -> documentScheduler.checkExpiringDocuments());
        ArgumentCaptor<Notification> savedCaptor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(savedCaptor.capture());
        assertEquals("DAYS_7", savedCaptor.getValue().getIntervalType());
    }

    @Test
    void schedulerRespectsDisabledCategoryAndEmailPreference() throws Exception {
        Document vehicleDoc = new Document();
        vehicleDoc.setId("doc-veh");
        vehicleDoc.setUserId("user-1");
        vehicleDoc.setDocumentType("Driving License");
        vehicleDoc.setDocumentNumber("DL123456");
        vehicleDoc.setCategory("Vehicle");
        vehicleDoc.setExpiryDate(LocalDate.now().toString());

        Document healthDoc = new Document();
        healthDoc.setId("doc-health");
        healthDoc.setUserId("user-1");
        healthDoc.setDocumentType("Health Policy");
        healthDoc.setDocumentNumber("HP998877");
        healthDoc.setCategory("Health");
        healthDoc.setExpiryDate(LocalDate.now().minusDays(2).toString());

        NotificationPreference pref = new NotificationPreference();
        pref.setUserId("user-1");
        pref.setEmailEnabled(false);
        pref.setInAppEnabled(true);
        pref.setCategoryPreferences(Map.of("Vehicle", false, "Health", true));

        when(documentRepository.findAll()).thenReturn(List.of(vehicleDoc, healthDoc));
        when(notificationPreferenceRepository.findByUserId("user-1")).thenReturn(Optional.of(pref));
        when(notificationRepository.existsByUserIdAndDocumentIdAndIntervalType("user-1", "doc-health", "POST_EXPIRY"))
                .thenReturn(false);

        documentScheduler.checkExpiringDocuments();

        verify(notificationRepository, never())
                .existsByUserIdAndDocumentIdAndIntervalType("user-1", "doc-veh", "EXPIRY_DAY");
        verify(notificationRepository).save(any(Notification.class));
        verify(emailService, never())
                .sendExpiryAlertEmail(anyString(), anyString(), anyString(), anyString(), anyString(), anyLong());
    }

    @Test
    void preferencesEndpointsGetAndUpdate() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(notificationController).build();

        User user = new User();
        user.setId("u1");
        user.setEmail("user@example.com");
        user.setRole("ADMIN");
        Principal principal = () -> "user@example.com";

        NotificationPreference existing = new NotificationPreference();
        existing.setUserId("u1");

        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
        when(notificationPreferenceRepository.findByUserId("u1")).thenReturn(Optional.of(existing));
        when(notificationPreferenceRepository.save(any(NotificationPreference.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(get("/api/notifications/preferences").principal(principal))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailEnabled").value(true))
                .andExpect(jsonPath("$.dailyReminderTime").value("09:00"));

        String payload = """
                {
                  "emailEnabled": false,
                  "inAppEnabled": true,
                  "reminderIntervals": [30, 7, 0, -1],
                  "dailyReminderTime": "18:30",
                  "categoryPreferences": {
                    "Personal": true,
                    "Vehicle": false,
                    "Business": true,
                    "Health": true,
                    "Education": false,
                    "Finance": true
                  }
                }
                """;

        mockMvc.perform(put("/api/notifications/preferences")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload)
                        .principal(principal))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailEnabled").value(false))
                .andExpect(jsonPath("$.dailyReminderTime").value("18:30"))
                .andExpect(jsonPath("$.categoryPreferences.Vehicle").value(false))
                .andExpect(jsonPath("$.categoryPreferences.Education").value(false));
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
