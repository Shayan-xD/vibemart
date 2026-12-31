package com.example.demo.controller;

import com.example.demo.dto.ReviewDTO;
import com.example.demo.dto.ReviewResponseDTO;
import com.example.demo.service.ReviewService;
import com.example.demo.service.TokenService;
import com.example.demo.dto.UserResponseDTO;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;
    private final TokenService tokenService;

    public ReviewController(ReviewService reviewService, TokenService tokenService) {
        this.reviewService = reviewService;
        this.tokenService = tokenService;
    }

    @PostMapping
    public ResponseEntity<ReviewResponseDTO> addReview(@RequestBody ReviewDTO reviewDTO,
                                                       @RequestHeader(value = "Authorization", required = false) String authorization) {
        UserResponseDTO author = tokenService.requireUser(authorization);
        reviewDTO.setUserEmail(author.getEmail());
        reviewDTO.setAuthor(author.getName());
        ReviewResponseDTO createdReview = reviewService.addReview(reviewDTO);
        return new ResponseEntity<>(createdReview, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ReviewResponseDTO> updateReview(@PathVariable Long id,
                                                          @RequestHeader(value = "Authorization", required = false) String authorization,
                                                          @RequestBody ReviewDTO reviewDTO) {
        ReviewResponseDTO updatedReview = reviewService.updateReview(id, tokenService.requireUser(authorization).getEmail(), reviewDTO);
        return ResponseEntity.ok(forViewer(updatedReview, tokenService.viewer(authorization)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReview(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String authorization) {
        reviewService.deleteReview(id, tokenService.requireUser(authorization).getEmail());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/like")
    public ResponseEntity<ReviewResponseDTO> likeReview(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String authorization) {
        ReviewResponseDTO likedReview = reviewService.likeReview(id, tokenService.requireUser(authorization).getEmail());
        return ResponseEntity.ok(forViewer(likedReview, tokenService.viewer(authorization)));
    }

    @PostMapping("/{id}/helpful")
    public ResponseEntity<ReviewResponseDTO> markHelpful(@PathVariable Long id, @RequestHeader(value = "Authorization", required = false) String authorization) {
        ReviewResponseDTO helpfulReview = reviewService.markHelpful(id, tokenService.requireUser(authorization).getEmail());
        return ResponseEntity.ok(forViewer(helpfulReview, tokenService.viewer(authorization)));
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<List<ReviewResponseDTO>> getReviewsByProductId(@PathVariable Long productId, @RequestHeader(value = "Authorization", required = false) String authorization) {
        List<ReviewResponseDTO> reviews = reviewService.getReviewsByProductId(productId);
        return ResponseEntity.ok(forViewer(reviews, tokenService.viewer(authorization)));
    }

    @GetMapping("/all")
    public ResponseEntity<List<ReviewResponseDTO>> getAllReviews(@RequestHeader(value = "Authorization", required = false) String authorization) {
        List<ReviewResponseDTO> reviews = reviewService.getAllReviews();
        return ResponseEntity.ok(forViewer(reviews, tokenService.viewer(authorization)));
    }

    private static List<ReviewResponseDTO> forViewer(List<ReviewResponseDTO> reviews, String email) {
        reviews.forEach(review -> forViewer(review, email));
        return reviews;
    }

    // Shoppers only get their own email back, never the emails of other people
    private static ReviewResponseDTO forViewer(ReviewResponseDTO review, String email) {
        if (email == null || !email.equals(review.getUserEmail())) review.setUserEmail(null);
        review.setLikedBy(onlyOwn(review.getLikedBy(), email));
        review.setMarkedHelpfulBy(onlyOwn(review.getMarkedHelpfulBy(), email));
        return review;
    }

    private static List<String> onlyOwn(List<String> emails, String email) {
        return email != null && emails != null && emails.contains(email) ? List.of(email) : List.of();
    }
}
