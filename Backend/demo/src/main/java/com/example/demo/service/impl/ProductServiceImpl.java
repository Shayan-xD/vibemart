package com.example.demo.service.impl;

import com.example.demo.dto.ProductDTO;
import com.example.demo.dto.ProductResponseDTO;
import com.example.demo.mapper.ProductMapper;
import com.example.demo.model.Product;
import com.example.demo.repository.ProductRepository;
import com.example.demo.service.ProductService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import jakarta.transaction.Transactional;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;

    public ProductServiceImpl(ProductRepository productRepository, ProductMapper productMapper) {
        this.productRepository = productRepository;
        this.productMapper = productMapper;
    }

    @Override
    @Transactional
    public ProductResponseDTO addProduct(ProductDTO productDTO) {
        Product product = productMapper.toEntity(productDTO);
        product.setCreatedAt(LocalDateTime.now());
        product = productRepository.save(product);
        ProductResponseDTO responseDTO = productMapper.toDTO(product);
        return responseDTO;
    }

    @Override
    @Transactional
    public void deleteProduct(Long id) {
        if (!productRepository.existsById(id)) throw notFound();
        productRepository.deleteById(id);
    }

    @Override
    @Transactional
    public synchronized ProductResponseDTO updateProduct(Long id, ProductDTO productDTO) {
        Product product = productRepository.findById(id).orElseThrow(ProductServiceImpl::notFound);
        product.setName(productDTO.getName());
        product.setCategory(productDTO.getCategory());
        product.setSubCategory(productDTO.getSubCategory());
        product.setPrice(productDTO.getPrice());
        product.setImage(productDTO.getImage());
        product.setFeature(productDTO.getFeature());
        product.setDescription(productDTO.getDescription());
        product.setSellerEmail(productDTO.getSellerEmail());
        product.setLifestyleImages(productDTO.getLifestyleImages() != null ? new ArrayList<>(productDTO.getLifestyleImages()) : new ArrayList<>());

        // Shoppers may have taken stock while the form was open, so only the admin's own change is applied
        int before = productDTO.getStockBefore() != null ? productDTO.getStockBefore() : product.getStockQuantity();
        product.setStockQuantity(Math.max(0, product.getStockQuantity() + productDTO.getStockQuantity() - before));
        return productMapper.toDTO(productRepository.save(product));
    }

    @Override
    public void check(ProductDTO product) {
        require(filled(product.getName()), "Enter a name.");
        require(filled(product.getCategory()) && filled(product.getSubCategory()), "Choose a category and a subcategory.");
        require(filled(product.getSellerEmail()), "Choose a seller.");
        require(filled(product.getImage()), "Add a photo.");
        require(product.getStockQuantity() >= 0, "Enter a whole number for the stock.");
        require(product.getPrice() != null && product.getPrice().matches("\\d{1,6}(\\.\\d{1,2})?") && Double.parseDouble(product.getPrice()) > 0,
                "Enter a price such as 29.99.");
        require(product.getName().length() <= 255, "The name can be at most 255 characters.");
        require(product.getFeature() == null || product.getFeature().length() <= 255, "The features can be at most 255 characters together.");
    }

    private static boolean filled(String text) {
        return text != null && !text.isBlank();
    }

    private static void require(boolean valid, String message) {
        if (!valid) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "This product no longer exists.");
    }

    @Override
    @Transactional
    public synchronized void reduceProductQuantity(Long productId, int quantity) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        if (product.getStockQuantity() < quantity) {
            throw new RuntimeException("Insufficient stock");
        }

        product.setStockQuantity(product.getStockQuantity() - quantity);
        productRepository.save(product);
    }

    @Override
    @Transactional
    public synchronized void increaseProductQuantity(Long productId, int quantity) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        product.setStockQuantity(product.getStockQuantity() + quantity);
        productRepository.save(product);
    }

    @Override
    public List<ProductResponseDTO> getAllProducts() {
        return productRepository.findAll().stream()
                .map(productMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public ProductResponseDTO getProductById(Long id) {
        return productMapper.toDTO(productRepository.findById(id).orElseThrow(ProductServiceImpl::notFound));
    }
}
