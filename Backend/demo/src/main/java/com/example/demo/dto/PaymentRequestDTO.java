package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;

// Only says which order to pay. The amount comes from the saved order.
public class PaymentRequestDTO {
    @NotBlank(message = "Order ID is required")
    private String orderId;

    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }
}
