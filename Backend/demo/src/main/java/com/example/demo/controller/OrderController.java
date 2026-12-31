package com.example.demo.controller;

import com.example.demo.dto.OrderDTO;
import com.example.demo.dto.OrderResponseDTO;
import com.example.demo.service.NotificationService;
import com.example.demo.service.OrderService;
import com.example.demo.service.TokenService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService orderService;
    private final TokenService tokenService;
    private final NotificationService notificationService;

    public OrderController(OrderService orderService, TokenService tokenService, NotificationService notificationService) {
        this.orderService = orderService;
        this.tokenService = tokenService;
        this.notificationService = notificationService;
    }

    @PostMapping
    public ResponseEntity<OrderResponseDTO> placeOrder(@RequestBody OrderDTO orderDTO,
                                                       @RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok(orderService.placeOrder(shopper(authorization), orderDTO));
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<OrderResponseDTO> getOrder(@PathVariable String orderId,
                                                     @RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok(orderService.getOrder(shopper(authorization), orderId));
    }

    @DeleteMapping("/{orderId}")
    public ResponseEntity<OrderResponseDTO> cancelOrder(@PathVariable String orderId,
                                                        @RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok(orderService.cancelOrder(shopper(authorization), orderId));
    }

    @GetMapping("/user/{userEmail}")
    public ResponseEntity<List<OrderResponseDTO>> getOrdersByUser(@PathVariable String userEmail,
                                                                  @RequestHeader(value = "Authorization", required = false) String authorization) {
        if (!shopper(authorization).equalsIgnoreCase(userEmail)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only see your own orders.");
        }
        return ResponseEntity.ok(orderService.getOrdersByUserEmail(userEmail));
    }

    // The two requests below are for the admin only, see SecurityConfig
    @PatchMapping("/{orderId}/status")
    public ResponseEntity<OrderResponseDTO> updateOrderStatus(@PathVariable String orderId, @RequestParam String status) {
        OrderResponseDTO updatedOrder = orderService.updateOrderStatus(orderId, status);
        notificationService.addOrderUpdate(updatedOrder);
        return ResponseEntity.ok(updatedOrder);
    }

    @GetMapping("/getAllOrders")
    public ResponseEntity<List<OrderResponseDTO>> getAllOrders() {
        List<OrderResponseDTO> orders = orderService.getAllOrders();
        return ResponseEntity.ok(orders);
    }

    private String shopper(String authorization) {
        return tokenService.requireUser(authorization).getEmail();
    }
}
