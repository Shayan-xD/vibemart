package com.example.demo.dto;

// What the admin panel shows about a shopper's account
public record CustomerDTO(Long id, String name, String email, String city, String country) {
}
