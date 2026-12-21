package com.validiary.service;

import com.validiary.dto.UserLoginDTO;
import com.validiary.dto.UserSignupDTO;
import com.validiary.entity.User;
import com.validiary.repository.UserRepository;
import com.validiary.security.JwtUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Optional;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtils jwtUtils;

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    public ResponseEntity<?> registerUser(UserSignupDTO signupDTO) {
        if (signupDTO == null
                || isBlank(signupDTO.getFullName())
                || isBlank(signupDTO.getEmail())
                || isBlank(signupDTO.getMobileNumber())
                || isBlank(signupDTO.getPassword())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Full name, email, mobile number, and password are required."));
        }

        String normalizedEmail = normalizeEmail(signupDTO.getEmail());

        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Email already registered"));
        }

        User newUser = new User();
        newUser.setFullName(signupDTO.getFullName().trim());
        newUser.setEmail(normalizedEmail);
        newUser.setMobileNumber(signupDTO.getMobileNumber().trim());
        newUser.setPassword(passwordEncoder.encode(signupDTO.getPassword()));
        newUser.setRole("ADMIN");

        userRepository.save(newUser);

        return ResponseEntity.ok(Map.of("message", "Account created successfully!"));
    }

    public ResponseEntity<?> loginUser(UserLoginDTO loginDTO) {
        if (loginDTO == null || isBlank(loginDTO.getEmail()) || isBlank(loginDTO.getPassword())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Email and password are required."));
        }

        String normalizedEmail = normalizeEmail(loginDTO.getEmail());
        Optional<User> userOptional = userRepository.findByEmail(normalizedEmail);

        if (userOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid email or password."));
        }

        User existingUser = userOptional.get();
        if (!passwordEncoder.matches(loginDTO.getPassword(), existingUser.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid email or password."));
        }

        String token = jwtUtils.generateToken(existingUser.getEmail());
        return ResponseEntity.ok(Map.of(
                "token", token,
                "email", existingUser.getEmail(),
                "fullName", existingUser.getFullName() != null ? existingUser.getFullName() : "",
                "role", existingUser.getRole() != null ? existingUser.getRole() : "ADMIN"
        ));
    }
}
