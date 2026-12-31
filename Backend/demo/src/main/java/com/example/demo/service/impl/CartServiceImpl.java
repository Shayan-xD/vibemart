package com.example.demo.service.impl;

import com.example.demo.model.Product;
import com.example.demo.service.ProductService;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.example.demo.dto.CartDTO;
import com.example.demo.dto.CartItemDTO;
import com.example.demo.model.Cart;
import com.example.demo.model.CartItem;
import com.example.demo.repository.CartRepository;
import com.example.demo.repository.ProductRepository;
import com.example.demo.service.CartService;
import com.example.demo.service.OrderTotals;
import org.springframework.stereotype.Service;

import jakarta.transaction.Transactional;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CartServiceImpl implements CartService {

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;

    public CartServiceImpl(CartRepository cartRepository, ProductRepository productRepository, ProductService productService) {
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
        this.productService = productService;
    }

    // What is in a cart is already out of the shop's stock, so both change together or not at all.
    @Override
    @Transactional
    public CartDTO addItemToCart(String userEmail, CartItemDTO newItem) {
        requireQuantity(newItem.getQuantity(), 1);
        Product product = productRepository.findById(newItem.getProductId())
                .orElseThrow(() -> problem(HttpStatus.NOT_FOUND, "This product is no longer sold."));
        takeStock(product.getId(), newItem.getQuantity());

        Cart cart = cartRepository.findByUserEmail(userEmail).orElseGet(() -> {
            Cart newCart = new Cart();
            newCart.setUserEmail(userEmail);
            return newCart;
        });
        CartItem inCart = find(cart, product.getId());
        if (inCart != null) {
            inCart.setQuantity(inCart.getQuantity() + newItem.getQuantity());
        } else {
            cart.getCartItems().add(new CartItem(product.getId(), product.getName(),
                    OrderTotals.price(product.getPrice()).doubleValue(), newItem.getQuantity(), product.getImage(), newItem.getAddedAt()));
        }
        cartRepository.save(cart);
        return toDTO(cart);
    }

    @Override
    @Transactional
    public CartDTO updateItemQuantity(String userEmail, Long productId, int quantity) {
        requireQuantity(quantity, 0);
        Cart cart = requireCart(userEmail);
        CartItem item = find(cart, productId);
        if (item != null) {
            int change = quantity - item.getQuantity();
            if (change > 0) takeStock(productId, change);
            if (change < 0) returnStock(productId, -change);
            if (quantity == 0) cart.getCartItems().remove(item);
            else item.setQuantity(quantity);
            cartRepository.save(cart);
        }
        return toDTO(cart);
    }

    @Override
    @Transactional
    public CartDTO removeItemFromCart(String userEmail, Long productId) {
        return updateItemQuantity(userEmail, productId, 0);
    }

    @Override
    @Transactional
    public void clearCart(String userEmail) {
        cartRepository.findByUserEmail(userEmail).ifPresent(cart -> {
            cart.getCartItems().forEach(item -> returnStock(item.getProductId(), item.getQuantity()));
            cart.getCartItems().clear();
            cartRepository.save(cart);
        });
    }

    private Cart requireCart(String userEmail) {
        return cartRepository.findByUserEmail(userEmail).orElseThrow(() -> problem(HttpStatus.NOT_FOUND, "Your cart is empty."));
    }

    private static CartItem find(Cart cart, Long productId) {
        return cart.getCartItems().stream().filter(item -> productId.equals(item.getProductId())).findFirst().orElse(null);
    }

    private static void requireQuantity(int quantity, int min) {
        if (quantity < min || quantity > 10_000) {
            throw problem(HttpStatus.BAD_REQUEST, "Choose a valid quantity.");
        }
    }

    private void takeStock(Long productId, int quantity) {
        try {
            productService.reduceProductQuantity(productId, quantity);
        } catch (RuntimeException e) {
            throw problem(HttpStatus.CONFLICT, "There is not enough stock left.");
        }
    }

    // A product that is no longer sold has no stock to give back to
    private void returnStock(Long productId, int quantity) {
        if (productRepository.existsById(productId)) {
            productService.increaseProductQuantity(productId, quantity);
        }
    }

    private static ResponseStatusException problem(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }

    @Override
    public CartDTO getCartByUserEmail(String userEmail) {
        Optional<Cart> cartOpt = cartRepository.findByUserEmail(userEmail);
        return cartOpt.map(this::toDTO).orElse(null);
    }

    private CartDTO toDTO(Cart cart) {
        List<CartItemDTO> dtos = cart.getCartItems().stream().map(item -> {
            CartItemDTO dto = new CartItemDTO();
            dto.setProductId(item.getProductId());
            dto.setName(item.getName());
            // Today's price, because that is what the order will cost
            dto.setPrice(productRepository.findById(item.getProductId())
                    .map(product -> OrderTotals.price(product.getPrice()).doubleValue())
                    .orElse(item.getPrice()));
            dto.setQuantity(item.getQuantity());
            dto.setImage(item.getImage());
            dto.setAddedAt(item.getAddedAt());
            return dto;
        }).collect(Collectors.toList());

        CartDTO cartDTO = new CartDTO();
        cartDTO.setUserEmail(cart.getUserEmail());
        cartDTO.setCartItems(dtos);
        return cartDTO;
    }
}
