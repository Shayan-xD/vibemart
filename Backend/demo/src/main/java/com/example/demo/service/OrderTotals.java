package com.example.demo.service;

import com.example.demo.model.OrderItem;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

// What an order costs. The cart page shows the same sums (cartTotals.js), but only this one is charged.
public record OrderTotals(BigDecimal subtotal, BigDecimal tax, BigDecimal shipping, BigDecimal total) {

    private static final BigDecimal TAX_RATE = new BigDecimal("0.08");
    private static final BigDecimal FREE_SHIPPING_FROM = new BigDecimal("16.67");
    private static final BigDecimal SHIPPING = new BigDecimal("1.67");

    public static OrderTotals of(List<OrderItem> items) {
        BigDecimal subtotal = items.stream()
                .map(item -> BigDecimal.valueOf(item.getPrice()).multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal tax = subtotal.multiply(TAX_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal beforeShipping = subtotal.add(tax);
        BigDecimal shipping = beforeShipping.compareTo(FREE_SHIPPING_FROM) >= 0 ? BigDecimal.ZERO.setScale(2) : SHIPPING;
        return new OrderTotals(subtotal, tax, shipping, beforeShipping.add(shipping));
    }

    // Prices are stored as text such as "1,299.99"
    public static BigDecimal price(String text) {
        try {
            return new BigDecimal(text.replaceAll("[^0-9.]", ""));
        } catch (NumberFormatException | NullPointerException e) {
            throw new IllegalStateException("A product has no valid price");
        }
    }
}
