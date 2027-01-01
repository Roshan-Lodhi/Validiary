package com.validiary.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@org.springframework.data.mongodb.core.mapping.Document(collection = "notification_preferences")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NotificationPreference {

    @Id
    private String id;
    private String userId;
    private boolean emailEnabled = true;
    private boolean inAppEnabled = true;
    private List<Integer> reminderIntervals = new ArrayList<>(Arrays.asList(30, 15, 7, 3, 1, 0, -1));
    private String dailyReminderTime = "09:00";
    private Map<String, Boolean> categoryPreferences = defaultCategoryPreferences();

    public static Map<String, Boolean> defaultCategoryPreferences() {
        Map<String, Boolean> defaults = new LinkedHashMap<>();
        defaults.put("Personal", true);
        defaults.put("Vehicle", true);
        defaults.put("Business", true);
        defaults.put("Health", true);
        defaults.put("Education", true);
        defaults.put("Finance", true);
        return defaults;
    }
}
