package com.example.demo.controller;

import com.example.demo.dto.ProductDTO;
import com.example.demo.dto.ProductResponseDTO;
import com.example.demo.service.CloudinaryService;
import com.example.demo.service.ProductService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Base64;
import java.util.List;

// Everyone can read products. Changing them needs an admin token, see SecurityConfig.
@RestController
@RequestMapping("/api/products")
public class ProductController {

    private static final int MAX_PHOTO_BYTES = 10 * 1024 * 1024;

    private final ProductService productService;
    private final CloudinaryService cloudinaryService;

    public ProductController(ProductService productService, CloudinaryService cloudinaryService) {
        this.productService = productService;
        this.cloudinaryService = cloudinaryService;
    }

    @GetMapping("/all")
    public List<ProductResponseDTO> getAllProducts() {
        return productService.getAllProducts();
    }

    @GetMapping("/get/{id}")
    public ProductResponseDTO getProductById(@PathVariable Long id) {
        return productService.getProductById(id);
    }

    @PostMapping("/add")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductResponseDTO addProduct(@RequestBody ProductDTO product) {
        productService.check(product);
        savePhotos(product);
        return productService.addProduct(product);
    }

    @PutMapping("/update/{id}")
    public ProductResponseDTO updateProduct(@PathVariable Long id, @RequestBody ProductDTO product) {
        productService.getProductById(id);
        productService.check(product);
        savePhotos(product);
        return productService.updateProduct(id, product);
    }

    @DeleteMapping("/delete/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
    }

    // New photos arrive as data URLs and are stored on Cloudinary. Photos that are already stored stay as they are.
    private void savePhotos(ProductDTO product) {
        product.setImage(savePhoto(product.getImage()));
        if (product.getLifestyleImages() != null) {
            product.setLifestyleImages(product.getLifestyleImages().stream().map(this::savePhoto).toList());
        }
    }

    private String savePhoto(String photo) {
        if (photo == null || !photo.startsWith("data:")) return photo;
        byte[] bytes;
        try {
            if (!photo.startsWith("data:image/")) throw new IllegalArgumentException("not an image");
            bytes = Base64.getDecoder().decode(photo.substring(photo.indexOf(',') + 1));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This photo can't be read. Choose a JPG or PNG file.");
        }
        if (bytes.length > MAX_PHOTO_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This photo is larger than 10 MB. Choose a smaller one.");
        }
        try {
            return cloudinaryService.uploadImage(bytes);
        } catch (Exception e) {
            System.err.println("Product photo upload failed: " + e.getMessage());
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "The photo was not uploaded. Try again, or choose another one.");
        }
    }
}
