package com.validiary.controller;

import com.validiary.entity.User;
import com.validiary.model.Reminder;
import com.validiary.repository.ReminderRepository;
import com.validiary.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ReminderControllerTest {

    @Mock
    private ReminderRepository reminderRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ReminderController reminderController;

    private MockMvc mockMvc;
    private Principal principal;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(reminderController).build();
        User user = new User();
        user.setId("u1");
        user.setEmail("user@example.com");
        user.setRole("ADMIN");
        principal = () -> "user@example.com";
        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
    }

    @Test
    void getRemindersAutoFlagsPastDueAsOverdue() throws Exception {
        Reminder pastPending = new Reminder();
        pastPending.setId("r1");
        pastPending.setUserId("u1");
        pastPending.setTitle("Renew Insurance");
        pastPending.setStatus("PENDING");
        pastPending.setReminderDateTime(LocalDateTime.now().minusHours(2));

        when(reminderRepository.findByUserIdOrderByReminderDateTimeAsc("u1"))
                .thenReturn(List.of(pastPending));

        mockMvc.perform(get("/api/reminders").principal(principal))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("OVERDUE"));

        verify(reminderRepository).saveAll(any());
    }

    @Test
    void createAndEditReminder() throws Exception {
        when(reminderRepository.save(any(Reminder.class))).thenAnswer(inv -> {
            Reminder r = inv.getArgument(0);
            if (r.getId() == null) r.setId("rem-1");
            return r;
        });

        String createJson = """
                {
                  "title": "Pay Car Insurance",
                  "description": "Annual policy",
                  "reminderDateTime": "2027-02-01T10:30",
                  "repeatType": "YEARLY",
                  "priority": "HIGH",
                  "relatedDocumentId": "doc-123"
                }
                """;

        mockMvc.perform(post("/api/reminders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createJson)
                        .principal(principal))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("rem-1"))
                .andExpect(jsonPath("$.repeatType").value("YEARLY"))
                .andExpect(jsonPath("$.priority").value("HIGH"))
                .andExpect(jsonPath("$.relatedDocumentId").value("doc-123"));

        Reminder existing = new Reminder();
        existing.setId("rem-1");
        existing.setUserId("u1");
        existing.setStatus("PENDING");
        when(reminderRepository.findById("rem-1")).thenReturn(Optional.of(existing));

        String editJson = """
                {
                  "title": "Updated Policy Payment",
                  "description": "Updated desc",
                  "reminderDateTime": "2027-03-01T11:00",
                  "repeatType": "MONTHLY",
                  "priority": "LOW"
                }
                """;

        mockMvc.perform(put("/api/reminders/rem-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(editJson)
                        .principal(principal))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated Policy Payment"))
                .andExpect(jsonPath("$.repeatType").value("MONTHLY"))
                .andExpect(jsonPath("$.priority").value("LOW"));
    }

    @Test
    void snoozeAndCompleteRecurringReminder() throws Exception {
        Reminder existing = new Reminder();
        existing.setId("rem-2");
        existing.setUserId("u1");
        existing.setTitle("PUC Check");
        existing.setStatus("OVERDUE");
        existing.setRepeatType("WEEKLY");
        existing.setPriority("MEDIUM");
        existing.setReminderDateTime(LocalDateTime.now().minusDays(1));

        when(reminderRepository.findById("rem-2")).thenReturn(Optional.of(existing));
        when(reminderRepository.save(any(Reminder.class))).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(patch("/api/reminders/rem-2/snooze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"preset\":\"1h\"}")
                        .principal(principal))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));

        mockMvc.perform(patch("/api/reminders/rem-2/complete").principal(principal))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed.status").value("COMPLETED"))
                .andExpect(jsonPath("$.nextOccurrence.status").value("PENDING"))
                .andExpect(jsonPath("$.nextOccurrence.repeatType").value("WEEKLY"));

        assertEquals("COMPLETED", existing.getStatus());

        mockMvc.perform(delete("/api/reminders/rem-2").principal(principal))
                .andExpect(status().isOk());
        verify(reminderRepository).deleteById("rem-2");
    }
}
