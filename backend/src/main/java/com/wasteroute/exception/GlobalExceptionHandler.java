package com.wasteroute.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private ResponseEntity<Map<String, Object>> body(HttpStatus status, String code, String message,
                                                     List<Map<String, String>> fieldErrors, Object extra, HttpServletRequest req) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("success", false);
        m.put("message", message);
        m.put("errorCode", code);
        m.put("fieldErrors", fieldErrors == null ? List.of() : fieldErrors);
        if (extra != null) m.put("alternatives", extra);
        m.put("timestamp", LocalDateTime.now().withNano(0).toString());
        m.put("path", req.getRequestURI());
        return ResponseEntity.status(status).body(m);
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, Object>> api(ApiException e, HttpServletRequest req) {
        return body(e.getStatus(), e.getErrorCode(), e.getMessage(), null, e.getExtra(), req);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> invalid(MethodArgumentNotValidException e, HttpServletRequest req) {
        List<Map<String, String>> fe = e.getBindingResult().getFieldErrors().stream()
                .map(f -> Map.of("field", f.getField(), "message", String.valueOf(f.getDefaultMessage()))).toList();
        return body(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Please check the highlighted fields", fe, null, req);
    }

    @ExceptionHandler({MissingServletRequestParameterException.class, MethodArgumentTypeMismatchException.class,
            HttpMessageNotReadableException.class, IllegalArgumentException.class,
            MissingServletRequestPartException.class, org.springframework.web.HttpMediaTypeNotSupportedException.class})
    public ResponseEntity<Map<String, Object>> badRequest(Exception e, HttpServletRequest req) {
        return body(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Invalid request: " + e.getMessage(), null, null, req);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> tooBig(Exception e, HttpServletRequest req) {
        return body(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Photo must be smaller than 5 MB", null, null, req);
    }

    @ExceptionHandler({AccessDeniedException.class, AuthorizationDeniedException.class})
    public ResponseEntity<Map<String, Object>> denied(Exception e, HttpServletRequest req) {
        return body(HttpStatus.FORBIDDEN, "FORBIDDEN", "You are not allowed to do this", null, null, req);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> other(Exception e, HttpServletRequest req) {
        log.error("Unhandled error on {}", req.getRequestURI(), e);
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "SERVER_ERROR", "Something went wrong. Please try again.", null, null, req);
    }

    @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
    public org.springframework.http.ResponseEntity<java.util.Map<String, Object>> notFoundPath(
            org.springframework.web.servlet.resource.NoResourceFoundException ex) {
        return org.springframework.http.ResponseEntity.status(404)
                .body(java.util.Map.of("success", false, "errorCode", "NOT_FOUND", "message", "Not found"));
    }
}
