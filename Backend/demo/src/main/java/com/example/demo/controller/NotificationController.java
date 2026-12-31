package com.example.demo.controller;

import com.example.demo.dto.NotificationDTO;
import com.example.demo.service.NotificationService;
import com.example.demo.service.TokenService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final TokenService tokenService;

    public NotificationController(NotificationService notificationService, TokenService tokenService) {
        this.notificationService = notificationService;
        this.tokenService = tokenService;
    }

    @PostMapping
    public ResponseEntity<NotificationDTO> addNotification(@RequestBody NotificationDTO notificationDTO,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        notificationDTO.setUserEmail(tokenService.requireUser(authorization).getEmail());
        NotificationDTO created = notificationService.addNotification(notificationDTO);
        return ResponseEntity.ok(created);
    }

    @GetMapping("/user/{userEmail}")
    public ResponseEntity<List<NotificationDTO>> getUserNotifications(@PathVariable String userEmail,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        List<NotificationDTO> notifications = notificationService.getUserNotifications(tokenService.requireSelf(authorization, userEmail));
        return ResponseEntity.ok(notifications);
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        notificationService.markAsRead(id, tokenService.requireUser(authorization).getEmail());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/user/{userEmail}/read-all")
    public ResponseEntity<Void> markAllAsRead(@PathVariable String userEmail,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        notificationService.markAllAsRead(tokenService.requireSelf(authorization, userEmail));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> removeNotification(@PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        notificationService.removeNotification(id, tokenService.requireUser(authorization).getEmail());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/user/{userEmail}")
    public ResponseEntity<Void> clearUserNotifications(@PathVariable String userEmail,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        notificationService.clearUserNotifications(tokenService.requireSelf(authorization, userEmail));
        return ResponseEntity.noContent().build();
    }
}
