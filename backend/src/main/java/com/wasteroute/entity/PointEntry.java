package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** One line in a user's points history. Earned points are positive, spent points negative. */
@Entity
@Table(name = "point_entries", indexes = @Index(name = "idx_point_entries_user", columnList = "user_id, created_at"))
public class PointEntry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.EAGER, optional = false) @JoinColumn(name = "user_id")
    private User user;
    @Column(nullable = false)
    private int points;
    /** What the points are for, e.g. REPORT:12. Unique, so the same work can never be paid twice. */
    @Column(name = "ref_key", nullable = false, unique = true, length = 60)
    private String refKey;
    @Column(nullable = false, length = 160)
    private String note;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    protected PointEntry() {}

    public PointEntry(User user, int points, String refKey, String note) {
        this.user = user;
        this.points = points;
        this.refKey = refKey;
        this.note = note;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public int getPoints() { return points; }
    public String getRefKey() { return refKey; }
    public String getNote() { return note; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
