package com.wasteroute.repository;

import com.wasteroute.entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface CouponRepository extends JpaRepository<Coupon, Long> {
    List<Coupon> findByActiveTrueOrderByCostPointsAsc();
    List<Coupon> findAllByOrderByCostPointsAsc();

    /** Takes one from stock in a single statement, so two people cannot get the last coupon. */
    @Modifying(flushAutomatically = true)
    @Query("update Coupon c set c.stock = c.stock - 1 where c.id = :id and c.active = true and c.stock > 0")
    int takeOne(@Param("id") Long id);
}
