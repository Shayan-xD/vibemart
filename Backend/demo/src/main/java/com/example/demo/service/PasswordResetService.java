package com.example.demo.service;

import com.example.demo.model.PasswordResetToken;
import com.example.demo.model.User;
import com.example.demo.repository.PasswordResetTokenRepository;
import com.example.demo.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class PasswordResetService {

    private static final Logger logger = LoggerFactory.getLogger(PasswordResetService.class);
    private static final Duration LIFETIME = Duration.ofMinutes(15);

    private final SecureRandom random = new SecureRandom();
    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Value("${spring.mail.username:}")
    private String sender;

    public PasswordResetService(UserRepository userRepository, PasswordResetTokenRepository tokenRepository,
                                BCryptPasswordEncoder passwordEncoder, JavaMailSender mailSender) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
    }

    // Runs in the background, so the answer takes the same time whether or not the email has an account
    @Async
    public void sendLink(String email) {
        Optional<User> found = userRepository.findByEmail(email);
        if (found.isEmpty()) {
            return;
        }
        if (sender.isBlank()) {
            logger.error("Password reset email not sent: set spring.mail.username and spring.mail.password in secrets.properties");
            return;
        }
        User user = found.get();
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokenRepository.deleteForUser(user.getId());
        tokenRepository.save(new PasswordResetToken(user.getId(), hash(token), Instant.now().plus(LIFETIME)));

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(sender);
        message.setTo(user.getEmail());
        message.setSubject("Reset your VibeMart password");
        // The token sits after the # so browsers never send it to a server or to other sites
        message.setText("Hello " + user.getName() + ",\n\n"
                + "Open this link to choose a new VibeMart password:\n\n"
                + frontendUrl + "/reset-password#token=" + token + "\n\n"
                + "The link works once and expires in " + LIFETIME.toMinutes() + " minutes.\n"
                + "If you did not ask for this, ignore this email. Your password stays the same.\n");
        try {
            mailSender.send(message);
        } catch (MailException e) {
            // The class name is enough to find the cause. The message can contain the address.
            logger.error("Password reset email not sent: {}", e.getClass().getSimpleName());
        }
    }

    @Transactional
    public void reset(String token, String newPassword) {
        PasswordRules.check(newPassword);
        String tokenHash = hash(token == null ? "" : token);
        PasswordResetToken saved = tokenRepository.findByTokenHash(tokenHash)
                .filter(found -> found.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(PasswordResetService::invalidLink);
        if (tokenRepository.consume(tokenHash) != 1) {
            throw invalidLink();
        }
        User user = userRepository.findById(saved.getUserId()).orElseThrow(PasswordResetService::invalidLink);
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    private static ResponseStatusException invalidLink() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "This link has expired or was already used. Request a new one.");
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
