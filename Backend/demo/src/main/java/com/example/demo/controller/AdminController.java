package com.example.demo.controller;

import com.example.demo.service.AdminService;
import com.example.demo.service.RateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

// Everything under /api/admin except the login needs an admin token, see SecurityConfig
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final RateLimiter rateLimiter;

    public AdminController(AdminService adminService, RateLimiter rateLimiter) {
        this.adminService = adminService;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/login")
    public Map<String, String> login(@RequestBody Map<String, String> body, HttpServletRequest request) {
        if (!rateLimiter.allow("admin-login:" + request.getRemoteAddr(), 5, 20)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many tries. Wait a few minutes and try again.");
        }
        return Map.of("token", adminService.login(body.get("email"), body.get("password")));
    }

    // Lets the admin panel check a saved login after a refresh
    @GetMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void me() {
    }
}
