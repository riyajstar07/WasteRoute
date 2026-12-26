package com.wasteroute.controller;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.ComplaintView;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/complaints")
public class ComplaintController {
    private final ComplaintService complaints;

    public ComplaintController(ComplaintService complaints) { this.complaints = complaints; }

    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("hasRole('CITIZEN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ComplaintView create(@AuthenticationPrincipal AuthUser au, @RequestParam MultipartFile photo,
                                @RequestParam double latitude, @RequestParam double longitude,
                                @RequestParam(required = false) String description,
                                @RequestParam(required = false) String wasteType,
                                @RequestParam(required = false) String size) {
        return complaints.create(au, photo, latitude, longitude, description, wasteType, size);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CITIZEN')")
    public List<ComplaintView> mine(@AuthenticationPrincipal AuthUser au) { return complaints.mine(au); }

    @PostMapping("/{id}/rate")
    @PreAuthorize("hasRole('CITIZEN')")
    public ComplaintView rate(@AuthenticationPrincipal AuthUser au, @PathVariable Long id, @Valid @RequestBody Requests.Rate r) {
        return complaints.rate(au, id, r.stars());
    }

    @GetMapping("/assigned")
    @PreAuthorize("hasAnyRole('DRIVER','TRUCK')")
    public List<ComplaintView> assigned(@AuthenticationPrincipal AuthUser au) { return complaints.assignedToMe(au); }

    @PostMapping(value = "/{id}/resolve", consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('DRIVER','TRUCK')")
    public ComplaintView resolve(@AuthenticationPrincipal AuthUser au, @PathVariable Long id,
                                 @RequestParam(required = false) MultipartFile photo) {
        return complaints.resolveByVehicle(au, id, photo);
    }
}
