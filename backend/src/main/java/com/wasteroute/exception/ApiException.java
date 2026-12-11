package com.wasteroute.exception;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {
    private final HttpStatus status;
    private final String errorCode;
    private final Object extra;

    public ApiException(HttpStatus status, String errorCode, String message) {
        this(status, errorCode, message, null);
    }
    public ApiException(HttpStatus status, String errorCode, String message, Object extra) {
        super(message);
        this.status = status; this.errorCode = errorCode; this.extra = extra;
    }
    public static ApiException notFound(String what) {
        return new ApiException(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", what + " not found");
    }
    public HttpStatus getStatus() { return status; }
    public String getErrorCode() { return errorCode; }
    public Object getExtra() { return extra; }
}
