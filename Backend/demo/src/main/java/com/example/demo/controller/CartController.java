package com.example.demo.controller;

import com.example.demo.dto.CartDTO;
import com.example.demo.dto.CartItemDTO;
import com.example.demo.service.CartService;
import com.example.demo.service.TokenService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/carts")
public class CartController {

    private final CartService cartService;
    private final TokenService tokenService;

    public CartController(CartService cartService, TokenService tokenService) {
        this.cartService = cartService;
        this.tokenService = tokenService;
    }

    @PostMapping("/{userEmail}/items")
    public ResponseEntity<CartDTO> addItemToCart(@PathVariable String userEmail, @RequestBody CartItemDTO itemDTO,
                                                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        CartDTO updatedCart = cartService.addItemToCart(tokenService.requireSelf(authorization, userEmail), itemDTO);
        return ResponseEntity.ok(updatedCart);
    }

    @PutMapping("/{userEmail}/items/{productId}")
    public ResponseEntity<CartDTO> updateItemQuantity(@PathVariable String userEmail, @PathVariable Long productId,
                                                      @RequestParam int quantity,
                                                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        CartDTO updatedCart = cartService.updateItemQuantity(tokenService.requireSelf(authorization, userEmail), productId, quantity);
        return ResponseEntity.ok(updatedCart);
    }

    @DeleteMapping("/{userEmail}/items/{productId}")
    public ResponseEntity<CartDTO> removeItemFromCart(@PathVariable String userEmail, @PathVariable Long productId,
                                                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        CartDTO updatedCart = cartService.removeItemFromCart(tokenService.requireSelf(authorization, userEmail), productId);
        return ResponseEntity.ok(updatedCart);
    }

    @DeleteMapping("/{userEmail}")
    public ResponseEntity<Void> clearCart(@PathVariable String userEmail,
                                                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        cartService.clearCart(tokenService.requireSelf(authorization, userEmail));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{userEmail}")
    public ResponseEntity<CartDTO> getCartByUserEmail(@PathVariable String userEmail,
                                                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        CartDTO cart = cartService.getCartByUserEmail(tokenService.requireSelf(authorization, userEmail));
        return ResponseEntity.ok(cart);
    }
}
