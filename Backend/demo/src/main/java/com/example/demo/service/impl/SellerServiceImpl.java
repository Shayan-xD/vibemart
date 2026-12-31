package com.example.demo.service.impl;

import com.example.demo.dto.SellerDTO;
import com.example.demo.dto.SellerResponseDTO;
import com.example.demo.mapper.SellerMapper;
import com.example.demo.model.Seller;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.SellerRepository;
import com.example.demo.service.SellerService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import jakarta.transaction.Transactional;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SellerServiceImpl implements SellerService {

    private final SellerRepository sellerRepository;
    private final ProductRepository productRepository;
    private final SellerMapper sellerMapper;

    public SellerServiceImpl(SellerRepository sellerRepository, ProductRepository productRepository, SellerMapper sellerMapper) {
        this.sellerRepository = sellerRepository;
        this.productRepository = productRepository;
        this.sellerMapper = sellerMapper;
    }

    @Override
    @Transactional
    public SellerResponseDTO addSeller(SellerDTO sellerDTO) {
        check(sellerDTO);
        if (sellerRepository.existsByEmail(sellerDTO.getEmail())) {
            throw problem(HttpStatus.CONFLICT, "Another seller already uses this email.");
        }
        Seller seller = sellerMapper.toEntity(sellerDTO);
        return sellerMapper.toDTO(sellerRepository.save(seller));
    }

    @Override
    @Transactional
    public void deleteSeller(Long id) {
        if (!sellerRepository.existsById(id)) {
            throw problem(HttpStatus.NOT_FOUND, "This seller no longer exists.");
        }
        sellerRepository.deleteById(id);
    }

    @Override
    @Transactional
    public SellerResponseDTO updateSeller(Long id, SellerDTO sellerDTO) {
        check(sellerDTO);
        Seller seller = sellerRepository.findById(id)
                .orElseThrow(() -> problem(HttpStatus.NOT_FOUND, "This seller no longer exists."));

        if (!seller.getEmail().equals(sellerDTO.getEmail()) && sellerRepository.existsByEmail(sellerDTO.getEmail())) {
            throw problem(HttpStatus.CONFLICT, "Another seller already uses this email.");
        }

        // Products point to their seller by email, so they move along when it changes
        if (!seller.getEmail().equals(sellerDTO.getEmail())) {
            productRepository.findBySellerEmail(seller.getEmail()).forEach(product -> product.setSellerEmail(sellerDTO.getEmail()));
        }
        seller.setCompany(sellerDTO.getCompany());
        seller.setEmail(sellerDTO.getEmail());
        seller.setStatus(sellerDTO.getStatus());

        return sellerMapper.toDTO(sellerRepository.save(seller));
    }

    @Override
    public List<SellerResponseDTO> getAllSellers() {
        return sellerRepository.findAll().stream()
                .map(sellerMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public SellerResponseDTO getSellerById(Long id) {
        Seller seller = sellerRepository.findById(id)
                .orElseThrow(() -> problem(HttpStatus.NOT_FOUND, "This seller no longer exists."));
        return sellerMapper.toDTO(seller);
    }

    private static void check(SellerDTO seller) {
        if (seller.getStatus() == null) seller.setStatus("active");
        if (seller.getCompany() == null || seller.getCompany().isBlank()) {
            throw problem(HttpStatus.BAD_REQUEST, "Enter the company name.");
        }
        if (seller.getEmail() == null || !seller.getEmail().matches("\\S+@\\S+\\.\\S+")) {
            throw problem(HttpStatus.BAD_REQUEST, "Enter an email such as name@shop.com.");
        }
        if (!seller.getStatus().equals("active") && !seller.getStatus().equals("inactive")) {
            throw problem(HttpStatus.BAD_REQUEST, "Choose active or inactive.");
        }
    }

    private static ResponseStatusException problem(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }
}
