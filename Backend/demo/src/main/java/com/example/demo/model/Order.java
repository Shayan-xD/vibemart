package com.example.demo.model;

import com.example.demo.service.OrderTotals;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
public class Order {
    @Id
    @Column(name = "order_id")
    private String orderId;

    @Column(name = "user_email", nullable = false)
    private String userEmail;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    @Column(name = "total_amount", nullable = false)
    private double totalAmount;

    // Worked out by the server. Empty on orders placed before it did that.
    private Double subtotal;
    private Double tax;
    private Double shipping;

    // True while the items are kept out of the shop's stock for this order
    private Boolean stockHeld;

    @Column(name = "currency", nullable = false)
    private String currency;

    @Embedded
    private ShippingAddress shippingAddress;

    @Column(name = "status", nullable = false)
    private String status;

    @Embedded
    private PaymentInfo paymentInfo;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Constructors
    public Order() {}

    // Add item method to ensure bidirectional relationship
    public void addItem(OrderItem item) {
        items.add(item);
        item.setOrder(this);
    }

    // Getters and setters
    public String getOrderId() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }
    public String getUserEmail() { return userEmail; }
    public void setUserEmail(String userEmail) { this.userEmail = userEmail; }
    public List<OrderItem> getItems() { return items; }
    public void setItems(List<OrderItem> items) { this.items = items; }
    public double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(double totalAmount) { this.totalAmount = totalAmount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public ShippingAddress getShippingAddress() { return shippingAddress; }
    public void setShippingAddress(ShippingAddress shippingAddress) { this.shippingAddress = shippingAddress; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public PaymentInfo getPaymentInfo() { return paymentInfo; }
    public void setPaymentInfo(PaymentInfo paymentInfo) { this.paymentInfo = paymentInfo; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public Double getSubtotal() { return subtotal; }
    public Double getTax() { return tax; }
    public Double getShipping() { return shipping; }

    public void setTotals(OrderTotals totals) {
        this.subtotal = totals.subtotal().doubleValue();
        this.tax = totals.tax().doubleValue();
        this.shipping = totals.shipping().doubleValue();
        this.totalAmount = totals.total().doubleValue();
    }

    public boolean isStockHeld() { return Boolean.TRUE.equals(stockHeld); }
    public void setStockHeld(boolean stockHeld) { this.stockHeld = stockHeld; }

    // An unpaid order that is still open
    public boolean isCancellable() {
        return !(paymentInfo != null && paymentInfo.isPaid()) && List.of("pending", "failed", "requires_action").contains(status);
    }

    // Older orders have a total that came from the browser, so they cannot be paid any more
    public boolean isPayable() { return isCancellable() && subtotal != null; }
}
