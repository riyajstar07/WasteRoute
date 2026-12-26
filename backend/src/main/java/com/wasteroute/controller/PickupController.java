package com.wasteroute.controller;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.PickupView;
import com.wasteroute.dto.Views.ReceiptView;
import com.wasteroute.dto.Views.RegisterView;
import com.wasteroute.dto.Views.SiteView;
import com.wasteroute.security.AuthUser;
import com.wasteroute.service.PickupService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class PickupController {
    private final PickupService pickups;

    public PickupController(PickupService pickups) { this.pickups = pickups; }

    @GetMapping("/site")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<SiteView> site(@AuthenticationPrincipal AuthUser au) {
        return pickups.mySite(au).map(ResponseEntity::ok).orElse(ResponseEntity.noContent().build());
    }

    @PutMapping("/site")
    @PreAuthorize("hasRole('CITIZEN')")
    public SiteView saveSite(@AuthenticationPrincipal AuthUser au, @Valid @RequestBody Requests.Site r) { return pickups.saveSite(au, r); }

    @GetMapping("/pickups/my")
    @PreAuthorize("hasRole('CITIZEN')")
    public List<PickupView> open(@AuthenticationPrincipal AuthUser au) { return pickups.open(au); }

    @PostMapping("/pickups")
    @PreAuthorize("hasRole('CITIZEN')")
    @ResponseStatus(HttpStatus.CREATED)
    public PickupView request(@AuthenticationPrincipal AuthUser au, @Valid @RequestBody Requests.PickupRequest r) { return pickups.request(au, r); }

    @DeleteMapping("/pickups/{id}")
    @PreAuthorize("hasRole('CITIZEN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@AuthenticationPrincipal AuthUser au, @PathVariable Long id) { pickups.cancel(au, id); }

    @GetMapping("/pickups/register")
    @PreAuthorize("hasRole('CITIZEN')")
    public RegisterView register(@AuthenticationPrincipal AuthUser au, @RequestParam @DateTimeFormat(pattern = "yyyy-MM") YearMonth month) {
        return pickups.register(au, month);
    }

    @GetMapping("/pickups/driver")
    @PreAuthorize("hasRole('DRIVER')")
    public List<PickupView> forDriver(@AuthenticationPrincipal AuthUser au, @RequestParam double lat, @RequestParam double lng) {
        return pickups.forDriver(au, lat, lng);
    }

    @PostMapping("/pickups/{id}/accept")
    @PreAuthorize("hasRole('DRIVER')")
    public PickupView accept(@AuthenticationPrincipal AuthUser au, @PathVariable Long id) { return pickups.accept(au, id); }

    @PostMapping("/pickups/{id}/release")
    @PreAuthorize("hasRole('DRIVER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void release(@AuthenticationPrincipal AuthUser au, @PathVariable Long id) { pickups.release(au, id); }

    @PostMapping(value = "/pickups/{id}/collect", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('DRIVER')")
    public PickupView collect(@AuthenticationPrincipal AuthUser au, @PathVariable Long id, @Valid @ModelAttribute Requests.PickupCollect r,
                              @RequestParam(required = false) MultipartFile photo) {
        return pickups.collect(au, id, r, photo);
    }

    @GetMapping("/public/receipts/{token}")
    public ReceiptView receipt(@PathVariable String token) { return pickups.receipt(token); }
}
