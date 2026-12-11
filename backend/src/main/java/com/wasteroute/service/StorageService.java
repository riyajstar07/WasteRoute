package com.wasteroute.service;

import com.wasteroute.config.AppProperties;
import com.wasteroute.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

/** Saves uploaded photos with random names; only JPG/PNG/WEBP up to 5 MB. */
@Service
public class StorageService {
    private final Path dir;

    public StorageService(AppProperties props) throws IOException {
        this.dir = Path.of(props.uploadDir()).toAbsolutePath();
        Files.createDirectories(dir);
    }

    public String save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Photo is required");
        }
        String ext = extension(file.getContentType());
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Photo must be smaller than 5 MB");
        }
        String name = UUID.randomUUID() + ext;
        try {
            file.transferTo(dir.resolve(name));
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "UPLOAD_FAILED", "Could not save the photo");
        }
        return "/uploads/" + name;
    }

    public static String extension(String contentType) {
        if ("image/jpeg".equals(contentType)) return ".jpg";
        if ("image/png".equals(contentType)) return ".png";
        if ("image/webp".equals(contentType)) return ".webp";
        throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Only JPG, PNG or WEBP photos are allowed");
    }
}
