package com.wasteroute.repository;

import com.wasteroute.entity.CouponClaim;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CouponClaimRepository extends JpaRepository<CouponClaim, Long> {
    List<CouponClaim> findByUserIdOrderByClaimedAtDesc(Long userId);
    List<CouponClaim> findTop100ByOrderByClaimedAtDesc();
    Optional<CouponClaim> findByCode(String code);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update CouponClaim c set c.usedAt = :now where c.code = :code and c.usedAt is null and c.expiresAt > :now")
    int markUsed(@Param("code") String code, @Param("now") LocalDateTime now);
}
