package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "clearings")
public class Clearing {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "point_id")
    private DumpPoint point;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "truck_id")
    private Vehicle truck;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "cleared_by")
    private User clearedBy;
    @Column(name = "cleared_tons", nullable = false)
    private double clearedTons;
    @Column(name = "photo_url", length = 200)
    private String photoUrl;
    @Column(name = "cleared_at", nullable = false)
    private LocalDateTime clearedAt = LocalDateTime.now();
    @Column(name = "red_since")
    private LocalDateTime redSince;

    public Long getId() { return id; }
    public DumpPoint getPoint() { return point; }
    public void setPoint(DumpPoint point) { this.point = point; }
    public Vehicle getTruck() { return truck; }
    public void setTruck(Vehicle truck) { this.truck = truck; }
    public User getClearedBy() { return clearedBy; }
    public void setClearedBy(User clearedBy) { this.clearedBy = clearedBy; }
    public double getClearedTons() { return clearedTons; }
    public void setClearedTons(double clearedTons) { this.clearedTons = clearedTons; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public LocalDateTime getClearedAt() { return clearedAt; }
    public void setClearedAt(LocalDateTime clearedAt) { this.clearedAt = clearedAt; }
    public LocalDateTime getRedSince() { return redSince; }
    public void setRedSince(LocalDateTime redSince) { this.redSince = redSince; }
}
