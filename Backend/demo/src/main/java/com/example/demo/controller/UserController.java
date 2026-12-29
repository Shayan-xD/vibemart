package com.example.demo.controller;

import com.example.demo.dto.UpdateUserRequest;
import com.example.demo.dto.UserDTO;
import com.example.demo.dto.UserResponseDTO;
import com.example.demo.service.CloudinaryService;
import com.example.demo.service.TokenService;
import com.example.demo.service.UserService;
import java.io.IOException;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/users")
//@CrossOrigin(origins = "http://localhost:3000", methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE, RequestMethod.OPTIONS}, allowCredentials = "true")
public class UserController {

    private final UserService userService;
    private final CloudinaryService cloudinaryService;

    private final TokenService tokenService;

    public UserController(UserService userService, CloudinaryService cloudinaryService, TokenService tokenService) {
        this.userService = userService;
        this.cloudinaryService = cloudinaryService;
        this.tokenService = tokenService;
    }

    @PostMapping
    public ResponseEntity<UserResponseDTO> createUser(@RequestBody UserDTO userDTO) {
        UserResponseDTO createdUser = userService.createUser(userDTO);
        return new ResponseEntity<>(createdUser, HttpStatus.CREATED);
    }

    @PostMapping("/upload-image")
    public ResponseEntity<String> uploadImage(@RequestParam("file") MultipartFile file) {
        try {
            String imageUrl = cloudinaryService.uploadFile(file);
            return ResponseEntity.ok(imageUrl);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to upload image: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponseDTO> updateUser(@PathVariable Long id, @RequestBody UserDTO userDTO,
                                                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        tokenService.requireOwner(authorization, id);
        UserResponseDTO updatedUser = userService.updateUser(id, userDTO);
        return ResponseEntity.ok(updatedUser);
    }

    @PatchMapping("/{id}/name-address")
    public ResponseEntity<UserResponseDTO> updateNameAndAddress(
            @PathVariable Long id,
            @RequestBody UpdateUserRequest updateRequest,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        tokenService.requireOwner(authorization, id);

        UserResponseDTO updatedUser = userService.updateNameAndAddress(
                id,
                updateRequest.getName(),
                updateRequest.getShippingAddress()
        );
        return ResponseEntity.ok(updatedUser);
    }


    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id,
                                           @RequestHeader(value = "Authorization", required = false) String authorization) {
        tokenService.requireOwner(authorization, id);
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponseDTO> getUserById(@PathVariable Long id,
                                                       @RequestHeader(value = "Authorization", required = false) String authorization) {
        tokenService.requireOwner(authorization, id);
        UserResponseDTO user = userService.getUserById(id);
        return ResponseEntity.ok(user);
    }

    // Returns the user the token belongs to, so the site can restore a login after a refresh.
    @GetMapping("/me")
    public ResponseEntity<UserResponseDTO> getCurrentUser(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        return ResponseEntity.ok(tokenService.requireUser(authorization));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> loginRequest) {
        UserResponseDTO user = userService.login(loginRequest.get("email"), loginRequest.get("password"));
        return ResponseEntity.ok(Map.of("user", user, "token", tokenService.create(user.getEmail())));
    }
}
