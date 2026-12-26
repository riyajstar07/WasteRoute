package com.wasteroute.controller;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.*;
import com.wasteroute.entity.Enums;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.RewardService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Points wallet, shop coupons and leaderboard. The /admin paths need the ADMIN role (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1")
public class RewardController {
    private static final String EARNERS = "hasAnyRole('CITIZEN','DRIVER','TRUCK')";
    private final RewardService rewards;

    public RewardController(RewardService rewards) { this.rewards = rewards; }

    @GetMapping("/rewards/me")
    @PreAuthorize(EARNERS)
    public WalletView wallet(@AuthenticationPrincipal AuthUser au) { return rewards.wallet(au); }

    @GetMapping("/rewards/coupons")
    public List<CouponView> coupons() { return rewards.activeCoupons(); }

    @PostMapping("/rewards/coupons/{id}/claim")
    @PreAuthorize(EARNERS)
    @ResponseStatus(HttpStatus.CREATED)
    public ClaimView claim(@AuthenticationPrincipal AuthUser au, @PathVariable Long id) { return rewards.claim(au, id); }

    @GetMapping("/rewards/leaderboard")
    public List<LeaderRow> leaderboard(@AuthenticationPrincipal AuthUser au, @RequestParam Enums.Role role) {
        return rewards.leaderboard(au, role);
    }

    @GetMapping("/admin/coupons")
    public List<CouponView> allCoupons() { return rewards.allCoupons(); }

    @PostMapping("/admin/coupons")
    @ResponseStatus(HttpStatus.CREATED)
    public CouponView create(@Valid @RequestBody Requests.NewCoupon r) { return rewards.createCoupon(r); }

    @PatchMapping("/admin/coupons/{id}")
    public CouponView update(@PathVariable Long id, @Valid @RequestBody Requests.CouponUpdate r) { return rewards.updateCoupon(id, r); }

    @GetMapping("/admin/coupon-claims")
    public List<ClaimView> claims() { return rewards.recentClaims(); }

    @PostMapping("/admin/coupon-claims/use")
    public ClaimView use(@Valid @RequestBody Requests.CouponCode r) { return rewards.useCode(r.code()); }
}
