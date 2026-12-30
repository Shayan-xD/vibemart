package com.example.demo.repository;

import com.example.demo.model.Order;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, String> {

    List<Order> findByUserEmailIgnoreCaseOrderByCreatedAtDesc(String userEmail);

    // Paying, cancelling and Stripe's messages can happen at the same moment, so they wait for each other
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.orderId = ?1")
    Optional<Order> findForUpdate(String orderId);
}
