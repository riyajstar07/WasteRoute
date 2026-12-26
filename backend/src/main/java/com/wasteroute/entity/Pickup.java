package com.wasteroute.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDateTime;

/**
 * Waste handed over at a site's gate and followed to the dumping point.
 * The weights are written once, when the site gives its code to the driver; no endpoint changes them afterwards.
 */
@Entity
@Table(name = "pickups", indexes = {
        @Index(name = "idx_pickup_site_time", columnList = "site_id,collected_at"),
        @Index(name = "idx_pickup_vehicle_status", columnList = "vehicle_id,status")})
public class Pickup {
    public enum Status { REQUESTED, ACCEPTED, COLLECTED, DELIVERED, CANCELLED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "site_id")
    private Site site;
    // plain text in the database, so a new status needs no table change
    @Enumerated(EnumType.STRING) @JdbcTypeCode(SqlTypes.VARCHAR) @Column(nullable = false, length = 12)
    private Status status = Status.REQUESTED;
    @Column(name = "estimated_kg", nullable = false)
    private double estimatedKg;
    @Column(length = 200)
    private String note;
    /** The site tells this to the driver after checking the weights, so the record needs both sides. */
    @Column(nullable = false, length = 4)
    private String code;
    @Column(name = "wrong_codes", nullable = false)
    private int wrongCodes;
    /** Opens the public receipt. */
    @Column(nullable = false, unique = true, length = 32)
    private String token;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;
    @Column(name = "wet_kg", nullable = false)
    private double wetKg;
    @Column(name = "dry_kg", nullable = false)
    private double dryKg;
    @Column(name = "sanitary_kg", nullable = false)
    private double sanitaryKg;
    @Column(name = "special_kg", nullable = false)
    private double specialKg;
    @Column(name = "photo_url", length = 300)
    private String photoUrl;
    @Column(name = "requested_at", nullable = false)
    private LocalDateTime requestedAt = LocalDateTime.now();
    @Column(name = "collected_at")
    private LocalDateTime collectedAt;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "dump_log_id")
    private DumpLog dumpLog;

    public double totalKg() { return wetKg + dryKg + sanitaryKg + specialKg; }

    public Long getId() { return id; }
    public LocalDateTime getRequestedAt() { return requestedAt; }
    public Site getSite() { return site; }
    public void setSite(Site site) { this.site = site; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public double getEstimatedKg() { return estimatedKg; }
    public void setEstimatedKg(double estimatedKg) { this.estimatedKg = estimatedKg; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public int getWrongCodes() { return wrongCodes; }
    public void setWrongCodes(int wrongCodes) { this.wrongCodes = wrongCodes; }
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
    public Vehicle getVehicle() { return vehicle; }
    public void setVehicle(Vehicle vehicle) { this.vehicle = vehicle; }
    public double getWetKg() { return wetKg; }
    public void setWetKg(double wetKg) { this.wetKg = wetKg; }
    public double getDryKg() { return dryKg; }
    public void setDryKg(double dryKg) { this.dryKg = dryKg; }
    public double getSanitaryKg() { return sanitaryKg; }
    public void setSanitaryKg(double sanitaryKg) { this.sanitaryKg = sanitaryKg; }
    public double getSpecialKg() { return specialKg; }
    public void setSpecialKg(double specialKg) { this.specialKg = specialKg; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public LocalDateTime getCollectedAt() { return collectedAt; }
    public void setCollectedAt(LocalDateTime collectedAt) { this.collectedAt = collectedAt; }
    public DumpLog getDumpLog() { return dumpLog; }
    public void setDumpLog(DumpLog dumpLog) { this.dumpLog = dumpLog; }
}
