package com.example.demo.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.DigestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Date;

// The admin is not a shopper account. The email and the password hash live in secrets.properties.
@Service
public class AdminService {

    static final String SCOPE = "scope";
    private static final String ADMIN = "admin";
    private static final String PASSWORD_ID = "pid";
    private static final Duration LOGIN_LASTS = Duration.ofHours(8);

    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String passwordHash;
    private final String jwtSecret;

    public AdminService(PasswordEncoder passwordEncoder, AdminPasswordSetup passwordSetup,
                        @Value("${admin.email:}") String email,
                        @Value("${admin.password-hash:}") String savedHash,
                        @Value("${jwt.secret}") String jwtSecret) {
        this.passwordEncoder = passwordEncoder;
        this.email = email.trim();
        this.passwordHash = passwordSetup.hashNewPassword().orElse(savedHash.trim());
        this.jwtSecret = jwtSecret;
    }

    public String login(String typedEmail, String typedPassword) {
        if (email.isEmpty() || passwordHash.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "The admin login is not set up yet. The README explains how.");
        }
        // Both are always checked, so the answer never shows which one was wrong
        boolean rightEmail = typedEmail != null && email.equalsIgnoreCase(typedEmail.trim());
        boolean rightPassword = passwordEncoder.matches(typedPassword == null ? "" : typedPassword, passwordHash);
        if (!rightEmail || !rightPassword) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The email or password is wrong.");
        }
        return Jwts.builder()
                .setSubject(ADMIN)
                .claim(SCOPE, ADMIN)
                .claim(PASSWORD_ID, passwordId())
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + LOGIN_LASTS.toMillis()))
                .signWith(SignatureAlgorithm.HS512, jwtSecret)
                .compact();
    }

    public boolean isAdmin(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ") || passwordHash.isEmpty()) return false;
        try {
            Claims claims = Jwts.parser().setSigningKey(jwtSecret).build()
                    .parseSignedClaims(authorization.substring(7)).getPayload();
            return ADMIN.equals(claims.get(SCOPE)) && passwordId().equals(claims.get(PASSWORD_ID));
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    // Changes with the password, so a new password ends every older admin login
    private String passwordId() {
        return DigestUtils.md5DigestAsHex(passwordHash.getBytes(StandardCharsets.UTF_8));
    }
}
