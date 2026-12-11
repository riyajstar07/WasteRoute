package com.wasteroute.repository;

import com.wasteroute.entity.Enums;
import com.wasteroute.entity.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    @Query("select coalesce(sum(r.loadTons), 0) from Reservation r where r.point.id = :pointId and r.status = com.wasteroute.entity.Enums.ReservationStatus.ACTIVE and r.expiresAt > :now")
    double sumActive(@Param("pointId") Long pointId, @Param("now") LocalDateTime now);

    Optional<Reservation> findFirstByVehicleIdAndStatusOrderByCreatedAtDesc(Long vehicleId, Enums.ReservationStatus status);

    List<Reservation> findByStatusAndExpiresAtBefore(Enums.ReservationStatus status, LocalDateTime time);

    List<Reservation> findTop100ByOrderByCreatedAtDesc();
}
