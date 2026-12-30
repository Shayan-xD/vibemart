package com.example.demo.service;

import com.example.demo.dto.PaymentResponseDTO;
import com.example.demo.model.Order;

public interface PaymentService {
    /** Starts or continues the payment of an unpaid order, always for the total saved on the order. */
    PaymentResponseDTO startPayment(String userEmail, String orderId);
    /** Makes sure an unpaid order can no longer be paid. If Stripe already has the money, the order becomes paid instead. */
    void closePayment(Order order);
    void handleWebhook(String payload, String sigHeader);
}
