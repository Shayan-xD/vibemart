package com.example.demo.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

public final class PasswordRules {

    // BCrypt ignores everything after 72 bytes
    public static final int MAX_BYTES = 72;

    private PasswordRules() {
    }

    public static void check(String password) {
        if (password == null || password.length() < 8 || password.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use at least 8 characters for your password.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This password is too long. Use up to 72 characters.");
        }
    }
}
