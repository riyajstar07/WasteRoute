package com.wasteroute.service;

import com.wasteroute.dto.Requests;
import com.wasteroute.dto.Views.ComplaintView;
import com.wasteroute.entity.*;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.ComplaintRepository;
import com.wasteroute.repository.VehicleRepository;
import com.wasteroute.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
public class ComplaintService {
    private static final Set<String> TYPES = Set.of("HOUSEHOLD", "PLASTIC", "CONSTRUCTION", "GARDEN", "DEAD_ANIMAL", "MIXED", "OTHER");
    private static final Set<String> SIZES = Set.of("SMALL", "MEDIUM", "LARGE");
    private final ComplaintRepository complaints;
    private final VehicleRepository vehicles;
    private final CurrentUserService current;
    private final StorageService storage;
    private final AlertService alerts;

    public ComplaintService(ComplaintRepository complaints, VehicleRepository vehicles, CurrentUserService current,
                            StorageService storage, AlertService alerts) {
        this.complaints = complaints;
        this.vehicles = vehicles;
        this.current = current;
        this.storage = storage;
        this.alerts = alerts;
    }

    @Transactional
    public ComplaintView create(AuthUser au, MultipartFile photo, double lat, double lng, String description,
                                String wasteType, String size) {
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Location is not valid");
        }
        Complaint c = new Complaint();
        c.setUser(current.user(au));
        c.setPhotoUrl(storage.save(photo));
        c.setLatitude(lat);
        c.setLongitude(lng);
        c.setDescription(description == null ? null : description.substring(0, Math.min(500, description.length())));
        c.setWasteType(wasteType != null && TYPES.contains(wasteType.toUpperCase()) ? wasteType.toUpperCase() : "OTHER");
        c.setSize(size != null && SIZES.contains(size.toUpperCase()) ? size.toUpperCase() : "MEDIUM");
        complaints.save(c);
        alerts.notifyAdmins(Enums.NotificationType.COMPLAINT, "New roadside dumping report #" + c.getId()
                + " (" + c.getSize().toLowerCase() + ", " + c.getWasteType().toLowerCase().replace('_', ' ') + ")");
        return ComplaintView.of(c);
    }

    @Transactional(readOnly = true)
    public List<ComplaintView> mine(AuthUser au) {
        return complaints.findByUserIdOrderByCreatedAtDesc(au.id()).stream().map(ComplaintView::of).toList();
    }

    @Transactional(readOnly = true)
    public List<ComplaintView> assignedToMe(AuthUser au) {
        return vehicles.findFirstByDriverIdAndActiveTrue(au.id())
                .map(v -> complaints.findByAssignedVehicleIdOrderByCreatedAtDesc(v.getId()).stream().map(ComplaintView::of).toList())
                .orElse(List.of());
    }

    /** The driver or truck the report was assigned to marks it cleaned, with a photo of the clean spot as proof. */
    @Transactional
    public ComplaintView resolveByVehicle(AuthUser au, Long id, MultipartFile photo) {
        Vehicle mine = vehicles.findFirstByDriverIdAndActiveTrue(au.id())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "NO_VEHICLE", "No vehicle is assigned to you"));
        Complaint c = complaints.findById(id).orElseThrow(() -> ApiException.notFound("Complaint"));
        if (c.getAssignedVehicle() == null || !c.getAssignedVehicle().getId().equals(mine.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "NOT_ASSIGNED_TO_YOU", "This report is not assigned to your vehicle");
        }
        if (c.getStatus() == Enums.ComplaintStatus.RESOLVED) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_RESOLVED", "This report is already marked cleaned");
        }
        c.setCleanedPhotoUrl(storage.save(photo));
        c.setStatus(Enums.ComplaintStatus.RESOLVED);
        c.setResolvedAt(LocalDateTime.now());
        alerts.notify(c.getUser(), Enums.NotificationType.INFO,
                "Your report #" + c.getId() + " has been cleaned by vehicle " + mine.getRegNumber() + ". Thank you!");
        alerts.notifyAdmins(Enums.NotificationType.INFO,
                "Report #" + c.getId() + " marked cleaned by " + mine.getRegNumber() + " (photo attached)");
        return ComplaintView.of(c);
    }

    @Transactional(readOnly = true)
    public List<ComplaintView> all(Enums.ComplaintStatus status) {
        var list = status == null ? complaints.findAllByOrderByCreatedAtDesc() : complaints.findByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(ComplaintView::of).toList();
    }

    @Transactional
    public ComplaintView update(Long id, Requests.ComplaintUpdate req) {
        Complaint c = complaints.findById(id).orElseThrow(() -> ApiException.notFound("Complaint"));
        if (req.assignedVehicleId() != null) {
            Vehicle v = vehicles.findById(req.assignedVehicleId()).orElseThrow(() -> ApiException.notFound("Vehicle"));
            c.setAssignedVehicle(v);
            if (c.getStatus() == Enums.ComplaintStatus.OPEN) c.setStatus(Enums.ComplaintStatus.ASSIGNED);
            alerts.notify(v.getDriver(), Enums.NotificationType.COMPLAINT,
                    "Roadside waste report #" + c.getId() + " assigned to you. Open Complaints to see the location.");
            alerts.notify(c.getUser(), Enums.NotificationType.INFO, "Your report #" + c.getId() + " has been assigned to vehicle " + v.getRegNumber());
        }
        if (req.status() != null && req.status() != c.getStatus()) {
            c.setStatus(req.status());
            if (req.status() == Enums.ComplaintStatus.RESOLVED) {
                c.setResolvedAt(LocalDateTime.now());
                alerts.notify(c.getUser(), Enums.NotificationType.INFO, "Your report #" + c.getId() + " is resolved. Thank you!");
            }
        }
        return ComplaintView.of(c);
    }
}
