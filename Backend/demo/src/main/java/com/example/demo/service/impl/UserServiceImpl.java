package com.example.demo.service.impl;

import java.util.List;
import com.example.demo.dto.CustomerDTO;
import com.example.demo.dto.UserDTO;
import com.example.demo.dto.UserResponseDTO;
import com.example.demo.mapper.UserMapper;
import com.example.demo.model.ShippingAddress;
import com.example.demo.model.User;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.PasswordRules;
import com.example.demo.service.UserService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;


import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Optional;

@Service
public class UserServiceImpl implements UserService {


    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final BCryptPasswordEncoder passwordEncoder;

    public UserServiceImpl(UserRepository userRepository, UserMapper userMapper, BCryptPasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public UserResponseDTO createUser(UserDTO userDTO) {
        String email = userDTO.getEmail() == null ? "" : userDTO.getEmail().trim();
        if (userDTO.getName() == null || userDTO.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter your name.");
        }
        if (!email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter an email address like name@example.com.");
        }
        PasswordRules.check(userDTO.getPassword());
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists. Log in instead.");
        }

        User user = userMapper.toEntity(userDTO);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(userDTO.getPassword()));
        return userMapper.toDTO(userRepository.save(user));
    }

    // Never touches the email or password, even if they are sent. Passwords only change through a reset.
    @Override
    @Transactional
    public UserResponseDTO updateUser(Long id, UserDTO userDTO) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This account no longer exists."));

        if (userDTO.getName() != null) user.setName(userDTO.getName());
        if (userDTO.getImage() != null) user.setImage(userDTO.getImage());
        if (userDTO.getShippingAddress() != null) user.setShippingAddress(userDTO.getShippingAddress());

        return userMapper.toDTO(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserResponseDTO updateNameAndAddress(Long id, String name, ShippingAddress shippingAddress) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This account no longer exists."));

        // Only update if the value is not null
        if (name != null && !name.trim().isEmpty()) {
            user.setName(name);
        }

        if (shippingAddress != null) {
            user.setShippingAddress(shippingAddress);
        }

        User savedUser = userRepository.save(user);

        UserResponseDTO dto = userMapper.toDTO(savedUser);

        return dto;
    }


    @Override
    @Transactional
    public void deleteUser(Long id) {
        userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This account no longer exists."));
        userRepository.deleteById(id);
    }

    @Override
    public UserResponseDTO getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This account no longer exists."));
        return userMapper.toDTO(user);
    }

    @Override
    public Optional<UserResponseDTO> findByEmail(String email) {
        return userRepository.findByEmail(email).map(userMapper::toDTO);
    }

    @Override
    @Transactional
    public UserResponseDTO login(String email, String password) {
        User user = userRepository.findByEmail(email == null ? "" : email.trim())
                .filter(found -> passwordMatches(password, found.getPassword()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The email or password is not correct."));

        // Accounts made before passwords were hashed are upgraded the first time they log in
        if (!isHashed(user.getPassword()) && password.getBytes(StandardCharsets.UTF_8).length <= PasswordRules.MAX_BYTES) {
            user.setPassword(passwordEncoder.encode(password));
            userRepository.save(user);
        }
        return userMapper.toDTO(user);
    }

    private boolean passwordMatches(String typed, String stored) {
        // A blank stored password never works. Those accounts need a password reset.
        if (typed == null || typed.isBlank() || stored == null || stored.isBlank()) {
            return false;
        }
        if (isHashed(stored)) {
            return passwordEncoder.matches(typed, stored);
        }
        return MessageDigest.isEqual(typed.getBytes(StandardCharsets.UTF_8), stored.getBytes(StandardCharsets.UTF_8));
    }

    private static boolean isHashed(String stored) {
        return stored.matches("\\$2[aby]\\$\\d{2}\\$.{53}");
    }

    @Override
    public List<CustomerDTO> getCustomers() {
        return userRepository.findAll().stream().map(user -> {
            ShippingAddress address = user.getShippingAddress();
            return new CustomerDTO(user.getId(), user.getName(), user.getEmail(),
                    address == null ? null : address.getCity(), address == null ? null : address.getCountry());
        }).toList();
    }
}
