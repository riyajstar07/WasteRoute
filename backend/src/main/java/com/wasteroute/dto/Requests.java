package com.wasteroute.dto;

import com.wasteroute.entity.Enums;
import jakarta.validation.constraints.*;

/** Request bodies (validated with Bean Validation). */
public final class Requests {
    private Requests() {}

    public record Login(
            @NotBlank(message = "Phone is required") String phone,
            @NotBlank(message = "Password is required") String password) {}

    public record Register(
            @NotBlank(message = "Name is required") @Size(max = 80) String name,
            @NotBlank @Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits") String phone,
            @Email(message = "Email is not valid") String email,
            @NotBlank @Size(min = 8, message = "Password must be at least 8 characters") String password) {}

    public record ChangePassword(
            @NotBlank String oldPassword,
            @NotBlank @Size(min = 8, message = "Password must be at least 8 characters") String newPassword) {}

    public record Point(
            @NotBlank(message = "Name is required") @Size(max = 100) String name,
            @Size(max = 200) String address,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @NotNull @Positive(message = "Capacity must be more than 0") @DecimalMax("100") Double capacityTons,
            Long zoneId) {}

    public record Reserve(@NotNull(message = "pointId is required") Long pointId) {}

    public record Dump(
            @NotBlank(message = "QR code is required") String qrToken,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @Positive(message = "Load must be more than 0") Double loadTons) {}

    public record Vehicle(
            @NotBlank @Size(max = 20) String regNumber,
            @NotNull Enums.VehicleType type,
            @NotNull @Positive @DecimalMax("50") Double capacityTons,
            Long driverId,
            Long zoneId) {}

    public record Zone(@NotBlank @Size(max = 80) String name) {}

    public record CreateUser(
            @NotBlank @Size(max = 80) String name,
            @NotBlank @Pattern(regexp = "\\d{10}", message = "Phone must be 10 digits") String phone,
            @NotBlank @Size(min = 8, message = "Password must be at least 8 characters") String password,
            @NotNull Enums.Role role,
            Long zoneId) {}

    public record UserStatus(@NotNull Enums.UserStatus status) {}

    public record ComplaintUpdate(Enums.ComplaintStatus status, Long assignedVehicleId) {}

    public record AiCommand(
            @NotBlank @Size(max = 500) String text,
            Double latitude,
            Double longitude) {}

    public record AiChat(
            @NotBlank @Size(max = 500) String message,
            Double latitude,
            Double longitude) {}
}
