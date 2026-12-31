package com.example.demo.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// The admin types a new password after "admin.password=" in secrets.properties. The next start replaces it with its hash.
@Component
public class AdminPasswordSetup {

    private static final Logger logger = LoggerFactory.getLogger(AdminPasswordSetup.class);
    private static final int MIN_LENGTH = 12;
    private static final Pattern PASSWORD = Pattern.compile("^\\s*admin\\.password\\s*[=:](.*)$");
    private static final Pattern HASH = Pattern.compile("^\\s*admin\\.password-hash\\s*[=:].*$");
    // The same places as spring.config.import in application.properties
    private static final List<String> FILES = List.of("secrets.properties", "demo/secrets.properties", "Backend/demo/secrets.properties");

    private final PasswordEncoder passwordEncoder;

    public AdminPasswordSetup(PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
    }

    /** Hashes a newly typed password and returns the hash, or nothing if no usable new password was typed. */
    public Optional<String> hashNewPassword() {
        Optional<String> result = Optional.empty();
        for (String name : FILES) {
            Path file = Path.of(name).toAbsolutePath();
            if (Files.isRegularFile(file)) {
                try {
                    Optional<String> hash = hashIn(file);
                    if (hash.isPresent()) result = hash;
                } catch (IOException e) {
                    logger.error("The new admin password could not be saved as a hash, so it is not in use: {}", e.getClass().getSimpleName());
                }
            }
        }
        return result;
    }

    private Optional<String> hashIn(Path file) throws IOException {
        // Properties files are read as ISO-8859-1. The same charset keeps every other line exactly as it was.
        String text = Files.readString(file, StandardCharsets.ISO_8859_1);
        String newline = text.contains("\r\n") ? "\r\n" : "\n";
        String password = "";
        List<String> kept = new ArrayList<>();
        for (String line : text.split("\\r?\\n", -1)) {
            Matcher typed = PASSWORD.matcher(line);
            if (typed.matches()) {
                password = typed.group(1).trim();
            } else if (!HASH.matcher(line).matches()) {
                kept.add(line);
            }
        }
        if (password.isEmpty()) return Optional.empty();
        String problem = problemWith(password);
        if (problem != null) {
            logger.error("The new admin password was not accepted: {}", problem);
            return Optional.empty();
        }

        String hash = passwordEncoder.encode(password);
        while (!kept.isEmpty() && kept.get(kept.size() - 1).isBlank()) kept.remove(kept.size() - 1);
        kept.add("admin.password-hash=" + hash);
        kept.add("");
        Path draft = file.resolveSibling("secrets.properties.tmp");
        try {
            Files.writeString(draft, String.join(newline, kept), StandardCharsets.ISO_8859_1);
            Files.move(draft, file, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(draft);
        }
        logger.info("The new admin password is saved as a hash. The typed password is no longer in the file.");
        return Optional.of(hash);
    }

    private static String problemWith(String password) {
        if (password.length() < MIN_LENGTH) return "use at least " + MIN_LENGTH + " characters.";
        if (password.length() > PasswordRules.MAX_BYTES) return "use at most " + PasswordRules.MAX_BYTES + " characters.";
        if (!password.chars().allMatch(c -> c >= ' ' && c <= '~')) return "use only English letters, numbers and symbols.";
        if (password.endsWith("\\")) return "it cannot end with a backslash.";
        return null;
    }
}
