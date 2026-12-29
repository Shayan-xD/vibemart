package com.example.demo.repository;

import com.example.demo.model.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    // Returns 1 only for the request that really removed it, so a token works once even if sent twice at the same time
    @Modifying
    @Transactional
    @Query("delete from PasswordResetToken t where t.tokenHash = ?1")
    int consume(String tokenHash);

    @Modifying
    @Transactional
    @Query("delete from PasswordResetToken t where t.userId = ?1")
    void deleteForUser(Long userId);
}
