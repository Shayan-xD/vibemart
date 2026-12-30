package com.example.demo.service;

import com.example.demo.dto.OrderDTO;
import com.example.demo.dto.OrderResponseDTO;

import java.util.List;

public interface OrderService {
    OrderResponseDTO placeOrder(String userEmail, OrderDTO orderDTO);
    /** The result is still "confirmed" when Stripe says the order was paid in the meantime. */
    OrderResponseDTO cancelOrder(String userEmail, String orderId);
    OrderResponseDTO getOrder(String userEmail, String orderId);
    OrderResponseDTO updateOrderStatus(String orderId, String status);
    List<OrderResponseDTO> getOrdersByUserEmail(String userEmail);
    List<OrderResponseDTO> getAllOrders();
}
