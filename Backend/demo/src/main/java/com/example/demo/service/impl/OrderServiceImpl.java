package com.example.demo.service.impl;

import com.example.demo.dto.OrderDTO;
import com.example.demo.dto.OrderItemDTO;
import com.example.demo.dto.OrderResponseDTO;
import com.example.demo.dto.ShippingAddressDTO;
import com.example.demo.mapper.OrderMapper;
import com.example.demo.model.Cart;
import com.example.demo.model.CartItem;
import com.example.demo.model.Order;
import com.example.demo.model.OrderItem;
import com.example.demo.model.PaymentInfo;
import com.example.demo.model.Product;
import com.example.demo.repository.CartRepository;
import com.example.demo.repository.OrderRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.service.OrderService;
import com.example.demo.service.OrderTotals;
import com.example.demo.service.PaymentService;
import com.example.demo.service.ProductService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import jakarta.transaction.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class OrderServiceImpl implements OrderService {
    private final OrderRepository orderRepository;
    private final OrderMapper orderMapper;
    private final ProductRepository productRepository;
    private final ProductService productService;
    private final CartRepository cartRepository;
    private final PaymentService paymentService;
    private static final Logger logger = LoggerFactory.getLogger(OrderServiceImpl.class);

    public OrderServiceImpl(OrderRepository orderRepository, OrderMapper orderMapper, ProductRepository productRepository,
                            ProductService productService, CartRepository cartRepository, PaymentService paymentService) {
        this.orderRepository = orderRepository;
        this.orderMapper = orderMapper;
        this.productRepository = productRepository;
        this.productService = productService;
        this.cartRepository = cartRepository;
        this.paymentService = paymentService;
    }

    // Helper method to determine valid next statuses
    private List<String> getNextAvailableStatuses(String currentStatus, boolean isPaid) {
        if (!isPaid && !currentStatus.equalsIgnoreCase("cancelled")) {
            return List.of(); // Unpaid orders cannot progress beyond pending or cancelled
        }

        switch (currentStatus.toLowerCase()) {
            case "pending":
                return isPaid ? List.of("confirmed") : List.of();
            case "confirmed":
                return List.of("processing");
            case "processing":
                return List.of("shipped");
            case "shipped":
                return List.of("delivered");
            case "delivered":
            case "cancelled":
                return List.of(); // Final states
            default:
                return List.of();
        }
    }

    // Only product ids, quantities and the address are taken from the browser. Names, prices and totals come from the shop.
    @Override
    @Transactional
    public OrderResponseDTO placeOrder(String userEmail, OrderDTO request) {
        if (!"USD".equals(request.getCurrency())) {
            throw problem(HttpStatus.BAD_REQUEST, "Orders can only be paid in US dollars.");
        }
        requireCompleteAddress(request.getShippingAddress());

        Order order = new Order();
        order.setOrderId(generateOrderId());
        order.setUserEmail(userEmail);
        order.setCurrency("USD");
        order.setShippingAddress(orderMapper.toEntity(request.getShippingAddress()));
        order.setPaymentInfo(new PaymentInfo(null, false));
        order.setStatus("pending");
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(order.getCreatedAt());

        quantities(request).forEach((productId, quantity) -> {
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> problem(HttpStatus.CONFLICT, "A product in your cart is no longer sold. Remove it and try again."));
            order.addItem(new OrderItem(productId, product.getName(), OrderTotals.price(product.getPrice()).doubleValue(), quantity, product.getImage()));
        });
        OrderTotals totals = OrderTotals.of(order.getItems());
        // The browser's total is only compared, so nobody pays an amount they did not see
        if (totals.total().compareTo(BigDecimal.valueOf(request.getTotalAmount()).setScale(2, RoundingMode.HALF_UP)) != 0) {
            throw problem(HttpStatus.CONFLICT, "A price in your cart has changed. Close this window to see the new total.");
        }
        order.setTotals(totals);
        moveStockToOrder(userEmail, order);

        Order savedOrder = orderRepository.save(order);
        logger.info("Order created with ID: {}, total: {}", savedOrder.getOrderId(), savedOrder.getTotalAmount());
        return orderMapper.toDTO(savedOrder);
    }

    private static Map<Long, Integer> quantities(OrderDTO request) {
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw problem(HttpStatus.BAD_REQUEST, "Your cart is empty.");
        }
        Map<Long, Integer> quantities = new LinkedHashMap<>();
        for (OrderItemDTO item : request.getItems()) {
            if (item.getQuantity() < 1 || item.getQuantity() > 10_000) {
                throw problem(HttpStatus.BAD_REQUEST, "Choose a valid quantity for every item.");
            }
            quantities.merge(item.getProductId(), item.getQuantity(), Integer::sum);
        }
        return quantities;
    }

    // Items in a cart are already taken out of the shop's stock, so they move from the cart to the order.
    // Anything that was not in the cart is taken from the stock now.
    private void moveStockToOrder(String userEmail, Order order) {
        Cart cart = cartRepository.findByUserEmail(userEmail).orElse(null);
        List<CartItem> left = cart == null ? new ArrayList<>() : new ArrayList<>(cart.getCartItems());
        for (OrderItem item : order.getItems()) {
            CartItem inCart = left.stream().filter(c -> c.getProductId() == item.getProductId()).findFirst().orElse(null);
            int moved = inCart == null ? 0 : Math.min(inCart.getQuantity(), item.getQuantity());
            if (inCart != null) {
                inCart.setQuantity(inCart.getQuantity() - moved);
                if (inCart.getQuantity() == 0) left.remove(inCart);
            }
            if (moved < item.getQuantity()) {
                try {
                    productService.reduceProductQuantity(item.getProductId(), item.getQuantity() - moved);
                } catch (RuntimeException e) {
                    throw problem(HttpStatus.CONFLICT, "There is not enough stock left of " + item.getName() + ".");
                }
            }
        }
        if (cart != null) {
            cart.setCartItems(left);
            cartRepository.save(cart);
        }
        order.setStockHeld(true);
    }

    @Override
    @Transactional
    public OrderResponseDTO cancelOrder(String userEmail, String orderId) {
        Order order = orderRepository.findForUpdate(orderId).filter(found -> belongsTo(found, userEmail)).orElseThrow(OrderServiceImpl::notFound);
        if (!order.isCancellable()) {
            throw problem(HttpStatus.CONFLICT, "This order can no longer be cancelled.");
        }
        paymentService.closePayment(order);
        if (order.isCancellable()) { // no longer true if Stripe turned out to have the payment
            order.setStatus("cancelled");
            order.setUpdatedAt(LocalDateTime.now());
            if (order.isStockHeld()) {
                order.getItems().stream()
                        .filter(item -> productRepository.existsById(item.getProductId()))
                        .forEach(item -> productService.increaseProductQuantity(item.getProductId(), item.getQuantity()));
                order.setStockHeld(false);
            }
        }
        Order savedOrder = orderRepository.save(order);
        logger.info("Cancel requested for order {}, status: {}", orderId, savedOrder.getStatus());
        return orderMapper.toDTO(savedOrder);
    }

    @Override
    @Transactional
    public OrderResponseDTO getOrder(String userEmail, String orderId) {
        return orderRepository.findById(orderId).filter(found -> belongsTo(found, userEmail)).map(orderMapper::toDTO).orElseThrow(OrderServiceImpl::notFound);
    }

    // Somebody else's order gets the same answer as one that does not exist
    private static boolean belongsTo(Order order, String userEmail) {
        return order.getUserEmail().equalsIgnoreCase(userEmail);
    }

    private static ResponseStatusException notFound() {
        return problem(HttpStatus.NOT_FOUND, "We could not find this order.");
    }

    private static ResponseStatusException problem(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }

    private static void requireCompleteAddress(ShippingAddressDTO address) {
        boolean complete = address != null && Stream.of(address.getAddressLine1(), address.getCity(), address.getState(), address.getPostalCode(), address.getCountry())
                .noneMatch(line -> line == null || line.isBlank());
        if (!complete) {
            throw problem(HttpStatus.BAD_REQUEST, "Add your full shipping address before you pay.");
        }
    }

    @Override
    @Transactional
    public OrderResponseDTO updateOrderStatus(String orderId, String status) {
        // Validate status
        if (!List.of("pending", "cancelled", "confirmed", "processing", "shipped", "delivered", "failed", "requires_action").contains(status)) {
            throw new IllegalArgumentException("Invalid status: " + status);
        }

        Order order = orderRepository.findForUpdate(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        // Ensure PaymentInfo is initialized
        if (order.getPaymentInfo() == null) {
            logger.warn("PaymentInfo is null for orderId: {}, initializing", orderId);
            order.setPaymentInfo(new PaymentInfo(null, false));
            order.getPaymentInfo().setMethod("Stripe");
        }

        // Validate status transition
        boolean isPaid = order.getPaymentInfo().isPaid();
        List<String> allowedStatuses = getNextAvailableStatuses(order.getStatus(), isPaid);
        if (!allowedStatuses.contains(status)) {
            throw new IllegalArgumentException(
                    String.format("Cannot change status from %s to %s. %s",
                            order.getStatus(),
                            status,
                            !isPaid && !status.equals("cancelled") ? "Order must be paid first." : "Invalid status transition.")
            );
        }

        // Update status
        order.setStatus(status);
        if (status.equals("confirmed")) {
            logger.info("Setting paymentInfo.paid to true for orderId: {}", orderId);
            order.getPaymentInfo().setPaid(true);
        }
        order.setUpdatedAt(LocalDateTime.now());
        Order savedOrder = orderRepository.save(order);
        logger.info("Order updated with ID: {}, status: {}, paid: {}",
                orderId, savedOrder.getStatus(), savedOrder.getPaymentInfo().isPaid());
        return orderMapper.toDTO(savedOrder);
    }

    @Override
    public List<OrderResponseDTO> getOrdersByUserEmail(String userEmail) {
        List<OrderResponseDTO> orders = orderRepository.findByUserEmailIgnoreCaseOrderByCreatedAtDesc(userEmail).stream()
                .map(orderMapper::toDTO)
                .collect(Collectors.toList());
        logger.info("Fetched {} orders for one shopper", orders.size());
        return orders;
    }

    @Override
    public List<OrderResponseDTO> getAllOrders() {
        List<OrderResponseDTO> orders = orderRepository.findAll().stream()
                .map(orderMapper::toDTO)
                .collect(Collectors.toList());
        logger.info("Fetched {} orders", orders.size());
        return orders;
    }

    private String generateOrderId() {
        return UUID.randomUUID().toString();
    }
}