package com.example.demo.service.impl;

import com.example.demo.dto.NotificationDTO;
import com.example.demo.dto.OrderResponseDTO;
import com.example.demo.model.Notification;
import com.example.demo.repository.NotificationRepository;
import com.example.demo.service.NotificationService;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.transaction.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final ObjectMapper objectMapper;

    public NotificationServiceImpl(NotificationRepository notificationRepository, ObjectMapper objectMapper) {
        this.notificationRepository = notificationRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional
    public NotificationDTO addNotification(NotificationDTO dto) {
        Notification notification = new Notification();
        notification.setType(dto.getType());
        notification.setTitle(dto.getTitle());
        notification.setMessage(dto.getMessage());
        notification.setUserEmail(dto.getUserEmail());
        notification.setData(dto.getData());
        notification.setRead(false);
        notification.setCreatedAt(LocalDateTime.now());

        Notification saved = notificationRepository.save(notification);
        return toDTO(saved);
    }

    @Override
    public List<NotificationDTO> getUserNotifications(String userEmail) {
        return notificationRepository.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void markAsRead(Long id, String userEmail) {
        own(id, userEmail).ifPresent(notification -> {
            if (!notification.isRead()) {
                notification.setRead(true);
                notificationRepository.save(notification);
            }
        });
    }

    @Override
    @Transactional
    public void markAllAsRead(String userEmail) {
        List<Notification> notifications = notificationRepository.findByUserEmailOrderByCreatedAtDesc(userEmail);
        notifications.stream()
                .filter(notification -> !notification.isRead())
                .forEach(notification -> notification.setRead(true));
        notificationRepository.saveAll(notifications);
    }

    @Override
    @Transactional
    public void removeNotification(Long id, String userEmail) {
        own(id, userEmail).ifPresent(notificationRepository::delete);
    }

    @Override
    @Transactional
    public void clearUserNotifications(String userEmail) {
        List<Notification> notifications = notificationRepository.findByUserEmailOrderByCreatedAtDesc(userEmail);
        notificationRepository.deleteAll(notifications);
    }

    // Tells the shopper about a status the admin has set
    @Override
    @Transactional
    public void addOrderUpdate(OrderResponseDTO order) {
        String title;
        String text;
        switch (order.getStatus()) {
            case "confirmed" -> { title = "Order confirmed"; text = "Payment for order #%s is confirmed."; }
            case "processing" -> { title = "Order being prepared"; text = "Order #%s is being prepared."; }
            case "shipped" -> { title = "Order shipped"; text = "Order #%s has been shipped."; }
            case "delivered" -> { title = "Order delivered"; text = "Order #%s has been delivered."; }
            default -> { return; }
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("orderId", order.getOrderId());
        data.put("totalAmount", order.getTotalAmount());
        data.put("status", order.getStatus());

        NotificationDTO notification = new NotificationDTO();
        notification.setType("order");
        notification.setTitle(title);
        notification.setMessage(text.formatted(order.getOrderId().substring(0, Math.min(8, order.getOrderId().length()))));
        notification.setUserEmail(order.getUserEmail());
        try {
            notification.setData(objectMapper.writeValueAsString(data));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
        addNotification(notification);
    }

    private Optional<Notification> own(Long id, String userEmail) {
        return notificationRepository.findById(id)
                .filter(notification -> userEmail.equalsIgnoreCase(notification.getUserEmail()));
    }

    private NotificationDTO toDTO(Notification notification) {
        NotificationDTO dto = new NotificationDTO();
        dto.setId(notification.getId());
        dto.setType(notification.getType());
        dto.setTitle(notification.getTitle());
        dto.setMessage(notification.getMessage());
        dto.setUserEmail(notification.getUserEmail());
        dto.setData(notification.getData());
        dto.setRead(notification.isRead());
        dto.setCreatedAt(notification.getCreatedAt());
        return dto;
    }
}
