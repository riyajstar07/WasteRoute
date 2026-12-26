package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** A coupon a user took. The user shows the code at the shop; it can be used once. */
@Entity
@Table(name = "coupon_claims")
public class CouponClaim {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "user_id")
    private User user;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "coupon_id")
    private Coupon coupon;
    @Column(nullable = false, unique = true, length = 20)
    private String code;
    @Column(name = "claimed_at", nullable = false)
    private LocalDateTime claimedAt = LocalDateTime.now();
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;
    @Column(name = "used_at")
    private LocalDateTime usedAt;

    protected CouponClaim() {}

    public CouponClaim(User user, Coupon coupon, String code, LocalDateTime expiresAt) {
        this.user = user;
        this.coupon = coupon;
        this.code = code;
        this.expiresAt = expiresAt;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public Coupon getCoupon() { return coupon; }
    public String getCode() { return code; }
    public LocalDateTime getClaimedAt() { return claimedAt; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public LocalDateTime getUsedAt() { return usedAt; }
}
