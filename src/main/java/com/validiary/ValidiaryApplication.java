package com.validiary;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling; // ✅ NAYA IMPORT

@SpringBootApplication
@EnableScheduling // 🔥 YE SWITCH AUTOMATION (CRON JOBS) KO ON KARTA HAI 🔥
public class ValidiaryApplication {

    public static void main(String[] args) {
        SpringApplication.run(ValidiaryApplication.class, args);
        System.out.println("🚀 Validiary Backend Started Successfully!");
        System.out.println("⏳ Background Automation Scheduler is LIVE!");
    }
}