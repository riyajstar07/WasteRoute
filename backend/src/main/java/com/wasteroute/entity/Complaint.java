package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "complaints")
public class Complaint {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "user_id")
    private User user;
    private double latitude;
    private double longitude;
    @Column(name = "photo_url", length = 200)
    private String photoUrl;
    @Column(length = 500)
    private String description;
    @Column(name = "waste_type", length = 30)
    private String wasteType;
    @Column(length = 10)
    private String size;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10)
    private Enums.ComplaintStatus status = Enums.ComplaintStatus.OPEN;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "assigned_vehicle_id")
    private Vehicle assignedVehicle;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;
    @Column(name = "cleaned_photo_url", length = 300)
    private String cleanedPhotoUrl;
    /** Driver of the vehicle that cleaned it; gets the citizen's stars. */
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "cleaned_by_id")
    private User cleanedBy;
    private Integer stars;
    /** Set when the admin closes the report as fake. The status is RESOLVED too, so it leaves every open list. */
    @Column(name = "rejected_at")
    private LocalDateTime rejectedAt;
    @Column(name = "citizen_points")
    private Integer citizenPoints;
    /** Why the citizen got no points, in words they can read. */
    @Column(name = "points_note", length = 160)
    private String pointsNote;

    public User getCleanedBy() { return cleanedBy; }
    public void setCleanedBy(User cleanedBy) { this.cleanedBy = cleanedBy; }
    public Integer getStars() { return stars; }
    public void setStars(Integer stars) { this.stars = stars; }
    public LocalDateTime getRejectedAt() { return rejectedAt; }
    public void setRejectedAt(LocalDateTime rejectedAt) { this.rejectedAt = rejectedAt; }
    public Integer getCitizenPoints() { return citizenPoints; }
    public void setCitizenPoints(Integer citizenPoints) { this.citizenPoints = citizenPoints; }
    public String getPointsNote() { return pointsNote; }
    public void setPointsNote(String pointsNote) { this.pointsNote = pointsNote; }

    public String getCleanedPhotoUrl() { return cleanedPhotoUrl; }
    public void setCleanedPhotoUrl(String cleanedPhotoUrl) { this.cleanedPhotoUrl = cleanedPhotoUrl; }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }
    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getWasteType() { return wasteType; }
    public void setWasteType(String wasteType) { this.wasteType = wasteType; }
    public String getSize() { return size; }
    public void setSize(String size) { this.size = size; }
    public Enums.ComplaintStatus getStatus() { return status; }
    public void setStatus(Enums.ComplaintStatus status) { this.status = status; }
    public Vehicle getAssignedVehicle() { return assignedVehicle; }
    public void setAssignedVehicle(Vehicle assignedVehicle) { this.assignedVehicle = assignedVehicle; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
}
