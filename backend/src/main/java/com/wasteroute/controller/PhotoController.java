package com.wasteroute.controller;

import com.wasteroute.entity.Photo;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.PhotoRepository;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

/** Sends uploaded photos. Names are random and a photo never changes, so browsers may keep it for a year. */
@RestController
public class PhotoController {
    private final PhotoRepository photos;

    public PhotoController(PhotoRepository photos) { this.photos = photos; }

    @GetMapping("/uploads/{name}")
    public ResponseEntity<byte[]> photo(@PathVariable String name) {
        Photo p = photos.findById(name).orElseThrow(() -> ApiException.notFound("Photo"));
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(p.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable()).body(p.getData());
    }
}
