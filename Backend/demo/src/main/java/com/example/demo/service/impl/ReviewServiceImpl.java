package com.example.demo.service.impl;

import com.example.demo.dto.ReviewDTO;
import com.example.demo.dto.ReviewResponseDTO;
import com.example.demo.mapper.ReviewMapper;
import com.example.demo.model.Review;
import com.example.demo.repository.ProductRepository;
import com.example.demo.repository.ReviewRepository;
import com.example.demo.repository.UserRepository;
import com.example.demo.service.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import jakarta.transaction.Transactional;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ReviewServiceImpl implements ReviewService {

    private final ReviewRepository reviewRepository;
    private static final int MAX_TITLE_LENGTH = 255;
    private static final int MAX_CONTENT_LENGTH = 2000;

    private final ReviewMapper reviewMapper;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public ReviewServiceImpl(ReviewRepository reviewRepository, ReviewMapper reviewMapper,
                             UserRepository userRepository, ProductRepository productRepository) {
        this.reviewRepository = reviewRepository;
        this.reviewMapper = reviewMapper;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    private static void validate(ReviewDTO dto) {
        if (dto.getRating() < 1 || dto.getRating() > 5) {
            throw badRequest("Choose a rating from 1 to 5 stars");
        }
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw badRequest("Add a title to your review");
        }
        if (dto.getTitle().length() > MAX_TITLE_LENGTH) {
            throw badRequest("The title can be at most " + MAX_TITLE_LENGTH + " characters");
        }
        if (dto.getContent() == null || dto.getContent().isBlank()) {
            throw badRequest("Write something in your review");
        }
        if (dto.getContent().length() > MAX_CONTENT_LENGTH) {
            throw badRequest("The review can be at most " + MAX_CONTENT_LENGTH + " characters");
        }
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    @Override
    @Transactional
    public ReviewResponseDTO addReview(ReviewDTO reviewDTO) {
        validate(reviewDTO);
        if (reviewDTO.getUserEmail() == null || !userRepository.existsByEmail(reviewDTO.getUserEmail())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Log in to write a review");
        }
        if (reviewDTO.getProductId() == null || !productRepository.existsById(reviewDTO.getProductId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "This product no longer exists");
        }

        Optional<Review> existing = reviewRepository.findByUserEmailAndProductId(reviewDTO.getUserEmail(), reviewDTO.getProductId());
        if (existing.isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, existing.get().isHidden() ? "The shop has hidden your review of this product." : "You have already reviewed this product. Edit your existing review instead");
        }

        Review review = reviewMapper.toEntity(reviewDTO);
        // These are earned later, not sent by the browser
        review.setVerified(false);
        review.setBadge(null);
        review.setLikes(0);
        review.setHelpful(0);
        review.setComments(0);
        review.setLikedBy(new ArrayList<>());
        review.setMarkedHelpfulBy(new ArrayList<>());
        review.setDate(LocalDate.now());
        review = reviewRepository.save(review);
        return reviewMapper.toDTO(review);
    }

    @Override
    @Transactional
    public ReviewResponseDTO updateReview(Long id, String userEmail, ReviewDTO reviewDTO) {
        validate(reviewDTO);
        Review review = requireReview(id);

        if (!review.getUserEmail().equals(userEmail)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only change your own review");
        }

        review.setTitle(reviewDTO.getTitle());
        review.setContent(reviewDTO.getContent());
        review.setRating(reviewDTO.getRating());
        review.setDate(LocalDate.now());

        return reviewMapper.toDTO(reviewRepository.save(review));
    }

    @Override
    @Transactional
    public void deleteReview(Long id, String userEmail) {
        Review review = requireReview(id);

        if (!review.getUserEmail().equals(userEmail)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only change your own review");
        }

        reviewRepository.deleteById(id);
    }

    @Override
    @Transactional
    public ReviewResponseDTO likeReview(Long id, String userEmail) {
        Review review = requireReview(id);
        if (review.getLikedBy().contains(userEmail)) {
            review.setLikes(Math.max(0, review.getLikes() - 1));
            review.getLikedBy().remove(userEmail);
        } else {
            review.setLikes(review.getLikes() + 1);
            review.getLikedBy().add(userEmail);
        }
        return reviewMapper.toDTO(reviewRepository.save(review));
    }

    @Override
    @Transactional
    public ReviewResponseDTO markHelpful(Long id, String userEmail) {
        Review review = requireReview(id);
        if (review.getMarkedHelpfulBy().contains(userEmail)) {
            review.setHelpful(Math.max(0, review.getHelpful() - 1));
            review.getMarkedHelpfulBy().remove(userEmail);
        } else {
            review.setHelpful(review.getHelpful() + 1);
            review.getMarkedHelpfulBy().add(userEmail);
        }
        return reviewMapper.toDTO(reviewRepository.save(review));
    }

    @Override
    public List<ReviewResponseDTO> getReviewsByProductId(Long productId) {
        return reviewRepository.findAll().stream()
                .filter(r -> r.getProductId().equals(productId) && !r.isHidden())
                .map(reviewMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<ReviewResponseDTO> getAllReviews() {
        return reviewRepository.findAll().stream()
                .filter(review -> !review.isHidden())
                .map(reviewMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Override
    public List<ReviewResponseDTO> getAllReviewsForAdmin() {
        return reviewRepository.findAll().stream().map(reviewMapper::toDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ReviewResponseDTO setHidden(Long id, boolean hidden) {
        Review review = requireReview(id);
        review.setHidden(hidden);
        return reviewMapper.toDTO(reviewRepository.save(review));
    }

    @Override
    @Transactional
    public void deleteReviewAsAdmin(Long id) {
        reviewRepository.delete(requireReview(id));
    }

    private Review requireReview(Long id) {
        return reviewRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This review no longer exists"));
    }
}
