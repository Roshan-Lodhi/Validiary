package com.validiary.controller;

import com.validiary.dto.UserLoginDTO;
import com.validiary.dto.UserSignupDTO;
import com.validiary.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(originPatterns = {"${FRONTEND_URL:http://localhost:5173}", "https://*.vercel.app"}, allowCredentials = "true")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping({"/register", "/signup"})
    public ResponseEntity<?> register(@RequestBody UserSignupDTO signupDTO) {
        return authService.registerUser(signupDTO);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody UserLoginDTO loginDTO) {
        return authService.loginUser(loginDTO);
    }
}
