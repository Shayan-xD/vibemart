package com.example.demo.service;

import com.example.demo.dto.UserResponseDTO;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Date;

// Creates login tokens and finds out who a request comes from
@Service
public class TokenService {

    private final UserService userService;

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${jwt.expiration}")
    private long jwtExpiration;

    public TokenService(UserService userService) {
        this.userService = userService;
    }

    public String create(String email) {
        return Jwts.builder()
                .setSubject(email)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + jwtExpiration))
                .signWith(SignatureAlgorithm.HS512, jwtSecret)
                .compact();
    }

    public UserResponseDTO requireUser(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in");
        }
        Claims claims;
        try {
            claims = Jwts.parser()
                    .setSigningKey(jwtSecret)
                    .build()
                    .parseSignedClaims(authorization.substring(7))
                    .getPayload();
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Your login has expired. Please log in again");
        }
        if (claims.get(AdminService.SCOPE) != null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in with a shopper account");
        }
        return userService.findByEmail(claims.getSubject())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "This account no longer exists"));
    }

    /** Returns the shopper's email if the address in the request is their own. */
    public String requireSelf(String authorization, String email) {
        String own = requireUser(authorization).getEmail();
        if (!own.equalsIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only use your own account.");
        }
        return own;
    }

    // The email of the shopper who is looking, or null for a guest
    public String viewer(String authorization) {
        try {
            return requireUser(authorization).getEmail();
        } catch (ResponseStatusException e) {
            return null;
        }
    }

    public void requireOwner(String authorization, Long userId) {
        if (!requireUser(authorization).getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only change your own account.");
        }
    }
}
