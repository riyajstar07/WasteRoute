package com.wasteroute.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** An uploaded photo. Kept in the database because free servers wipe their disk on every restart. */
@Entity
@Table(name = "photos")
public class Photo {
    @Id @Column(length = 60)
    private String name;
    @Column(name = "content_type", nullable = false, length = 30)
    private String contentType;
    @Lob @Column(nullable = false, length = 16_000_000)
    private byte[] data;
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    protected Photo() {}

    public Photo(String name, String contentType, byte[] data) {
        this.name = name;
        this.contentType = contentType;
        this.data = data;
    }

    public String getContentType() { return contentType; }
    public byte[] getData() { return data; }
}
