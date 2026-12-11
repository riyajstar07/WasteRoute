package com.wasteroute.controller;

import com.wasteroute.dto.Views.ClearingView;
import com.wasteroute.dto.Views.PointView;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.ClearingService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/truck")
public class TruckController {
    private final ClearingService clearing;

    public TruckController(ClearingService clearing) { this.clearing = clearing; }

    @GetMapping("/pending-points")
    public List<PointView> pending(@AuthenticationPrincipal AuthUser au,
                                   @RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng) {
        return clearing.pending(au, lat, lng);
    }

    @GetMapping("/clearings/my")
    public List<ClearingView> mine(@AuthenticationPrincipal AuthUser au) { return clearing.mine(au); }
}
