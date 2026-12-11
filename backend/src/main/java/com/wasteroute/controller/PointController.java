package com.wasteroute.controller;

import com.wasteroute.dto.Views.ClearingView;
import com.wasteroute.dto.Views.PointView;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.ClearingService;
import com.wasteroute.service.PointService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/points")
public class PointController {
    private final PointService points;
    private final ClearingService clearing;

    public PointController(PointService points, ClearingService clearing) {
        this.points = points;
        this.clearing = clearing;
    }

    @GetMapping
    public List<PointView> list(@RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng,
                                @RequestParam(required = false) Double radiusKm) {
        return points.list(lat, lng, radiusKm);
    }

    @GetMapping("/{id}")
    public PointView get(@PathVariable Long id, @RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng) {
        return points.get(id, lat, lng);
    }

    @GetMapping("/nearest-available")
    @PreAuthorize("hasRole('DRIVER')")
    public List<PointView> nearest(@RequestParam double lat, @RequestParam double lng, @RequestParam double load) {
        if (load <= 0 || load > 50) throw new IllegalArgumentException("load must be between 0 and 50 tons");
        return points.nearestAvailable(lat, lng, load, 3, null);
    }

    @PostMapping(value = "/{id}/clear", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('TRUCK')")
    @ResponseStatus(HttpStatus.CREATED)
    public ClearingView clear(@AuthenticationPrincipal AuthUser au, @PathVariable Long id,
                              @RequestParam(required = false) Double clearedTons, @RequestParam MultipartFile photo) {
        return clearing.clear(au, id, clearedTons, photo);
    }
}
