package com.validiary.service;

import com.validiary.dto.UserLoginDTO;
import com.validiary.dto.UserSignupDTO;
import com.validiary.entity.User;
import com.validiary.repository.UserRepository;
import com.validiary.security.JwtUtils;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtils jwtUtils;

    @InjectMocks
    private AuthService authService;

    @Test
    void registerRejectsMissingFields() {
        UserSignupDTO dto = new UserSignupDTO();
        dto.setFullName("Test User");
        dto.setEmail("test@example.com");
        dto.setPassword("secret");

        ResponseEntity<?> response = authService.registerUser(dto);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
    }

    @Test
    void registerRejectsDuplicateEmailNormalized() {
        UserSignupDTO dto = new UserSignupDTO();
        dto.setFullName("Test User");
        dto.setEmail("  Test@Example.COM ");
        dto.setMobileNumber("9876543210");
        dto.setPassword("secret");

        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(new User()));

        ResponseEntity<?> response = authService.registerUser(dto);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals(Map.of("error", "Email already registered"), response.getBody());
    }

    @Test
    void registerNormalizesEmailEncodesPasswordAndDefaultsRoleToAdmin() {
        UserSignupDTO dto = new UserSignupDTO();
        dto.setFullName("  Jane Doe ");
        dto.setEmail("  Jane@Example.COM ");
        dto.setMobileNumber(" 9876543210 ");
        dto.setPassword("Pass@123");

        when(userRepository.findByEmail("jane@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("Pass@123")).thenReturn("encoded-pass");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseEntity<?> response = authService.registerUser(dto);

        assertEquals(HttpStatus.OK, response.getStatusCode());

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertEquals("Jane Doe", saved.getFullName());
        assertEquals("jane@example.com", saved.getEmail());
        assertEquals("9876543210", saved.getMobileNumber());
        assertEquals("encoded-pass", saved.getPassword());
        assertEquals("ADMIN", saved.getRole());
    }

    @Test
    void loginNormalizesEmailAndReturnsJwt() {
        User existing = new User();
        existing.setEmail("jane@example.com");
        existing.setFullName("Jane Doe");
        existing.setPassword("encoded-pass");
        existing.setRole("ADMIN");

        UserLoginDTO dto = new UserLoginDTO();
        dto.setEmail("  JANE@Example.COM ");
        dto.setPassword("Pass@123");

        when(userRepository.findByEmail("jane@example.com")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("Pass@123", "encoded-pass")).thenReturn(true);
        when(jwtUtils.generateToken("jane@example.com")).thenReturn("jwt-token-123");

        ResponseEntity<?> response = authService.loginUser(dto);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("jwt-token-123", ((Map<?, ?>) response.getBody()).get("token"));
    }
}
