package com.example.demo.controller;

import com.example.demo.dto.CustomerDTO;
import com.example.demo.dto.ReviewResponseDTO;
import com.example.demo.service.AdminService;
import com.example.demo.service.RateLimiter;
import com.example.demo.service.ReviewService;
import com.example.demo.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

// Everything under /api/admin except the login needs an admin token, see SecurityConfig
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final RateLimiter rateLimiter;
    private final UserService userService;
    private final ReviewService reviewService;

    public AdminController(AdminService adminService, RateLimiter rateLimiter, UserService userService, ReviewService reviewService) {
        this.adminService = adminService;
        this.rateLimiter = rateLimiter;
        this.userService = userService;
        this.reviewService = reviewService;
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

    @GetMapping("/customers")
    public List<CustomerDTO> customers() {
        return userService.getCustomers();
    }

    @GetMapping("/reviews")
    public List<ReviewResponseDTO> reviews() {
        return reviewService.getAllReviewsForAdmin();
    }

    @PatchMapping("/reviews/{id}")
    public ReviewResponseDTO hideReview(@PathVariable Long id, @RequestParam boolean hidden) {
        return reviewService.setHidden(id, hidden);
    }

    @DeleteMapping("/reviews/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReview(@PathVariable Long id) {
        reviewService.deleteReviewAsAdmin(id);
    }
}
