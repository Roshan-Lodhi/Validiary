package com.validiary.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    public void sendExpiryAlertEmail(
            String toEmail,
            String recipientName,
            String documentType,
            String documentNumber,
            String expiryDate,
            long daysLeft) throws MessagingException {
        if (mailSender == null || toEmail == null || toEmail.isBlank()) {
            return;
        }

        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

        String fromAddress = (mailUsername != null && !mailUsername.isBlank())
                ? mailUsername
                : "noreply@validiary.local";
        helper.setFrom(fromAddress);
        helper.setTo(toEmail);

        String maskedNumber = maskDocumentNumber(documentNumber);
        String subject = daysLeft < 0
                ? "Validiary Alert: " + documentType + " Has Expired"
                : "Validiary Alert: " + documentType + " Expiring in " + daysLeft + " Day(s)";
        helper.setSubject(subject);

        String htmlContent = buildExpiryAlertHtml(
                recipientName,
                documentType,
                maskedNumber,
                expiryDate,
                daysLeft
        );
        helper.setText(htmlContent, true);
        mailSender.send(message);
    }

    private String maskDocumentNumber(String documentNumber) {
        if (documentNumber == null || documentNumber.isEmpty()) {
            return "****";
        }
        int len = documentNumber.length();
        if (len <= 4) {
            return documentNumber;
        }
        return "*".repeat(len - 4) + documentNumber.substring(len - 4);
    }

    private String buildExpiryAlertHtml(
            String recipientName,
            String documentType,
            String maskedNumber,
            String expiryDate,
            long daysLeft) {
        String safeName = (recipientName != null && !recipientName.isBlank())
                ? escapeHtml(recipientName)
                : "User";
        String safeType = escapeHtml(documentType != null ? documentType : "Document");
        String safeNumber = escapeHtml(maskedNumber);
        String safeExpiry = escapeHtml(expiryDate != null ? expiryDate : "Unknown");
        String statusLabel = daysLeft < 0 ? "EXPIRED" : "EXPIRING SOON";
        String daysText = daysLeft < 0
                ? "Expired " + Math.abs(daysLeft) + " day(s) ago"
                : daysLeft + " day(s) remaining";
        String badgeBg = daysLeft < 0 ? "#18181b" : "#3f3f46";

        return "<!DOCTYPE html>"
                + "<html><body style=\"margin:0;padding:24px;background-color:#f4f4f5;font-family:Arial,sans-serif;color:#09090b;\">"
                + "<div style=\"max-width:540px;margin:0 auto;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;\">"
                + "<div style=\"background-color:#09090b;color:#ffffff;padding:20px 24px;\">"
                + "<h1 style=\"margin:0;font-size:20px;letter-spacing:-0.02em;\">Validiary</h1>"
                + "<p style=\"margin:4px 0 0;font-size:12px;color:#d4d4d8;text-transform:uppercase;letter-spacing:0.08em;\">Document Expiry Alert</p>"
                + "</div>"
                + "<div style=\"padding:24px;\">"
                + "<p style=\"margin:0 0 16px;font-size:15px;\">Hello <strong>" + safeName + "</strong>,</p>"
                + "<p style=\"margin:0 0 20px;font-size:14px;color:#3f3f46;\">A document in your Validiary vault requires attention:</p>"
                + "<div style=\"background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:16px;\">"
                + "<span style=\"display:inline-block;background-color:" + badgeBg + ";color:#ffffff;font-size:11px;font-weight:bold;padding:4px 10px;border-radius:999px;letter-spacing:0.06em;\">" + statusLabel + "</span>"
                + "<table style=\"width:100%;margin-top:14px;border-collapse:collapse;font-size:14px;\">"
                + "<tr><td style=\"padding:6px 0;color:#71717a;\">Document Type</td><td style=\"padding:6px 0;text-align:right;font-weight:bold;color:#09090b;\">" + safeType + "</td></tr>"
                + "<tr><td style=\"padding:6px 0;color:#71717a;\">Document Number</td><td style=\"padding:6px 0;text-align:right;font-family:monospace;font-weight:bold;color:#09090b;\">" + safeNumber + "</td></tr>"
                + "<tr><td style=\"padding:6px 0;color:#71717a;\">Expiry Date</td><td style=\"padding:6px 0;text-align:right;font-weight:bold;color:#09090b;\">" + safeExpiry + "</td></tr>"
                + "<tr><td style=\"padding:6px 0;color:#71717a;\">Status</td><td style=\"padding:6px 0;text-align:right;font-weight:bold;color:#09090b;\">" + escapeHtml(daysText) + "</td></tr>"
                + "</table>"
                + "</div>"
                + "<p style=\"margin:20px 0 0;font-size:12px;color:#71717a;\">Log in to your Validiary dashboard to review or update this document.</p>"
                + "</div>"
                + "</div>"
                + "</body></html>";
    }

    private String escapeHtml(String input) {
        return input
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
