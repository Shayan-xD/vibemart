package com.example.demo.service.impl;

import com.example.demo.dto.PaymentResponseDTO;
import com.example.demo.model.Order;
import com.example.demo.model.PaymentInfo;
import com.example.demo.repository.OrderRepository;
import com.example.demo.service.PaymentService;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.RequestOptions;
import com.stripe.net.Webhook;
import com.stripe.param.PaymentIntentCreateParams;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PaymentServiceImpl implements PaymentService {
    private static final Logger logger = LoggerFactory.getLogger(PaymentServiceImpl.class);

    private final OrderRepository orderRepository;

    @Value("${stripe.webhook.secret}")
    private String webhookSecret;

    public PaymentServiceImpl(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Override
    @Transactional
    public PaymentResponseDTO startPayment(String userEmail, String orderId) {
        Order order = orderRepository.findForUpdate(orderId)
                .filter(found -> found.getUserEmail().equalsIgnoreCase(userEmail))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "We could not find this order."));
        try {
            PaymentIntent intent = currentIntent(order);
            if (intent != null && "succeeded".equals(intent.getStatus()) && order.isCancellable()) {
                markPaid(order, intent); // Stripe has the money, but its message never arrived
            }
            if (isPaid(order)) {
                return new PaymentResponseDTO(null, orderId);
            }
            if (!order.isPayable()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This order can no longer be paid. Use Buy again to order the items.");
            }
            if (intent != null && List.of("processing", "succeeded").contains(intent.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A payment for this order is still being checked. Wait a few minutes before you try again.");
            }
            if (intent != null && !matches(order, intent)) {
                if (!"canceled".equals(intent.getStatus())) intent.cancel();
                intent = null;
            }
            if (intent == null || "canceled".equals(intent.getStatus())) {
                intent = createIntent(order);
            }
            return new PaymentResponseDTO(intent.getClientSecret(), orderId);
        } catch (StripeException e) {
            throw stripeProblem(orderId, e);
        }
    }

    @Override
    @Transactional
    public void closePayment(Order order) {
        try {
            PaymentIntent intent = currentIntent(order);
            if (intent == null || "canceled".equals(intent.getStatus())) return;
            if ("succeeded".equals(intent.getStatus())) {
                if (!markPaid(order, intent)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "This order has a payment that needs checking, so it was not cancelled.");
                }
            } else if ("processing".equals(intent.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A payment for this order is still being checked. Try again in a few minutes.");
            } else {
                intent.cancel();
            }
        } catch (StripeException e) {
            throw stripeProblem(order.getOrderId(), e);
        }
    }

    @Override
    @Transactional
    public void handleWebhook(String payload, String sigHeader) {
        Event event;
        try {
            event = Webhook.constructEvent(payload, sigHeader, webhookSecret);
        } catch (SignatureVerificationException e) {
            throw new IllegalArgumentException("Webhook signature verification failed", e);
        }
        if (!(event.getData().getObject() instanceof PaymentIntent intent)) {
            return;
        }
        String orderId = intent.getMetadata().get("order_id");
        Order order = orderId == null ? null : orderRepository.findForUpdate(orderId).orElse(null);
        if (order == null) {
            logger.warn("Stripe event {} ({}) has no matching order", event.getId(), event.getType());
            return;
        }
        switch (event.getType()) {
            case "payment_intent.succeeded" -> markPaid(order, intent);
            case "payment_intent.payment_failed" -> markUnpaid(order, intent, "failed");
            case "payment_intent.requires_action" -> markUnpaid(order, intent, "requires_action");
            default -> logger.info("Stripe event type {} is not used", event.getType());
        }
    }

    // The only place that marks an order paid. Safe to repeat, and never moves an order backwards.
    private boolean markPaid(Order order, PaymentIntent intent) {
        if (isPaid(order)) return true;
        Long received = intent.getAmountReceived();
        if (!matches(order, intent) || received == null || received != cents(order)) {
            logger.error("Order {} NOT marked paid: payment {} received {} {}, the order costs {} {}. Check it in Stripe.",
                    order.getOrderId(), intent.getId(), received, intent.getCurrency(), cents(order), order.getCurrency());
            return false;
        }
        boolean wasOpen = order.isCancellable();
        PaymentInfo info = paymentInfo(order);
        info.setPaymentIntentId(intent.getId());
        info.setPaid(true);
        if (wasOpen) {
            order.setStatus("confirmed");
        } else {
            logger.error("Order {} was paid while its status is {}. It may need a refund in Stripe.", order.getOrderId(), order.getStatus());
        }
        save(order);
        return true;
    }

    private void markUnpaid(Order order, PaymentIntent intent, String status) {
        boolean current = intent.getId().equals(paymentInfo(order).getPaymentIntentId());
        if (current && order.isCancellable()) {
            order.setStatus(status);
            save(order);
        }
    }

    private void save(Order order) {
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
        logger.info("Order {} is now {}, paid: {}", order.getOrderId(), order.getStatus(), isPaid(order));
    }

    private PaymentIntent currentIntent(Order order) throws StripeException {
        String id = paymentInfo(order).getPaymentIntentId();
        return id == null ? null : PaymentIntent.retrieve(id);
    }

    private PaymentIntent createIntent(Order order) throws StripeException {
        PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                .setAmount(cents(order))
                .setCurrency(order.getCurrency().toLowerCase())
                .setAutomaticPaymentMethods(PaymentIntentCreateParams.AutomaticPaymentMethods.builder().setEnabled(true).build())
                .putMetadata("order_id", order.getOrderId())
                .putMetadata("user_email", order.getUserEmail())
                .build();
        // The same key gives the same payment back, so a repeated request cannot start a second one
        String key = "order-" + order.getOrderId() + "-after-" + paymentInfo(order).getPaymentIntentId();
        PaymentIntent intent = PaymentIntent.create(params, RequestOptions.builder().setIdempotencyKey(key).build());
        paymentInfo(order).setPaymentIntentId(intent.getId());
        orderRepository.save(order);
        return intent;
    }

    private static PaymentInfo paymentInfo(Order order) {
        if (order.getPaymentInfo() == null) order.setPaymentInfo(new PaymentInfo(null, false));
        return order.getPaymentInfo();
    }

    private static boolean isPaid(Order order) {
        return paymentInfo(order).isPaid();
    }

    private static boolean matches(Order order, PaymentIntent intent) {
        return intent.getAmount() == cents(order) && order.getCurrency().equalsIgnoreCase(intent.getCurrency());
    }

    private static long cents(Order order) {
        return Math.round(order.getTotalAmount() * 100);
    }

    private static ResponseStatusException stripeProblem(String orderId, StripeException e) {
        logger.error("Stripe request failed for order {}: {} {}", orderId, e.getClass().getSimpleName(), e.getCode());
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Stripe did not answer. Try again.");
    }
}
