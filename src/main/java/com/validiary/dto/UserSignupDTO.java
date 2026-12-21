package com.validiary.dto;

import lombok.Data;

@Data
public class UserSignupDTO {
    private String fullName;
    private String email;
    private String mobileNumber;
    private String password;
}