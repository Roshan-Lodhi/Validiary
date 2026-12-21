package com.validiary.controller;

import com.validiary.entity.User;
import com.validiary.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/family")
@CrossOrigin(originPatterns = {"${FRONTEND_URL:http://localhost:5173}", "https://*.vercel.app"}, allowCredentials = "true")
public class FamilyController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private void upgradeLegacyUserToAdmin(User user) {
        if ("USER".equals(user.getRole()) || user.getRole() == null) {
            user.setRole("ADMIN");
            userRepository.save(user);
        }
    }

    @GetMapping("/members")
    public ResponseEntity<?> getFamilyMembers(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        User admin = userRepository.findByEmail(principal.getName()).orElseThrow();
        upgradeLegacyUserToAdmin(admin);

        String myFamilyId = admin.getFamilyId() != null ? admin.getFamilyId() : admin.getId();
        List<User> familyMembers = userRepository.findByFamilyId(myFamilyId);
        familyMembers.forEach(member -> member.setPassword(null));

        return ResponseEntity.ok(familyMembers);
    }

    @PostMapping("/add-member")
    public ResponseEntity<?> addFamilyMember(@RequestBody Map<String, String> request, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        User admin = userRepository.findByEmail(principal.getName()).orElseThrow();
        upgradeLegacyUserToAdmin(admin);

        if (!"ADMIN".equals(admin.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Only Admins can add members"));
        }

        String email = request.get("email");
        String fullName = request.get("fullName");
        String role = request.get("role");

        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Email is required."));
        }

        String normalizedEmail = email.trim().toLowerCase();

        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Email is already registered."));
        }

        User newMember = new User();
        newMember.setFullName(fullName != null ? fullName.trim() : "");
        newMember.setEmail(normalizedEmail);
        newMember.setRole(role != null ? role : "VIEWER");
        newMember.setFamilyId(admin.getId());
        newMember.setPassword(passwordEncoder.encode("Family@123"));

        userRepository.save(newMember);

        return ResponseEntity.ok(Map.of("message", "Family member added successfully! Default password is 'Family@123'"));
    }

    @DeleteMapping("/remove-member/{memberId}")
    public ResponseEntity<?> removeFamilyMember(@PathVariable String memberId, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        User admin = userRepository.findByEmail(principal.getName()).orElseThrow();
        upgradeLegacyUserToAdmin(admin);

        if (!"ADMIN".equals(admin.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Only Admins can remove members"));
        }

        Optional<User> memberOptional = userRepository.findById(memberId);
        if (memberOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Member not found"));
        }

        User member = memberOptional.get();
        if (admin.getId().equals(member.getFamilyId())) {
            userRepository.delete(member);
            return ResponseEntity.ok(Map.of("message", "Family member removed successfully"));
        }

        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "You can only remove your own family members"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        User user = userRepository.findByEmail(principal.getName()).orElseThrow();
        upgradeLegacyUserToAdmin(user);

        user.setPassword(null);
        return ResponseEntity.ok(user);
    }
}
