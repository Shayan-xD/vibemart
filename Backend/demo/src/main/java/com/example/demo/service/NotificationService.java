package com.example.demo.service;

import com.example.demo.dto.NotificationDTO;
import com.example.demo.dto.OrderResponseDTO;

import java.util.List;

public interface NotificationService {
    NotificationDTO addNotification(NotificationDTO notificationDTO);
    List<NotificationDTO> getUserNotifications(String userEmail);
    void addOrderUpdate(OrderResponseDTO order);
    void markAsRead(Long id, String userEmail);
    void markAllAsRead(String userEmail);
    void removeNotification(Long id, String userEmail);
    void clearUserNotifications(String userEmail);
}
