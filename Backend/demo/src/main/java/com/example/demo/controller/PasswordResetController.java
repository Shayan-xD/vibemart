package com.example.demo.controller;

import com.example.demo.service.PasswordResetService;
import com.example.demo.service.RateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/password-reset")
public class PasswordResetController {

    private final PasswordResetService passwordResetService;
    private final RateLimiter rateLimiter;

    public PasswordResetController(PasswordResetService passwordResetService, RateLimiter rateLimiter) {
        this.passwordResetService = passwordResetService;
        this.rateLimiter = rateLimiter;
    }

    // The answer is always the same, so nobody can use it to find out who has an account
    @PostMapping("/request")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void request(@RequestBody Map<String, String> body, HttpServletRequest request) {
        String email = body.getOrDefault("email", "").trim();
        if (email.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter your email address.");
        }
        if (!rateLimiter.allow("ip:" + request.getRemoteAddr(), 10, 30)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many requests. Wait a few minutes and try again.");
        }
        if (rateLimiter.allow("email:" + email.toLowerCase(Locale.ROOT), 1, 5)) {
            passwordResetService.sendLink(email);
        }
    }

    @PostMapping("/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirm(@RequestBody Map<String, String> body) {
        passwordResetService.reset(body.get("token"), body.get("password"));
    }
}
