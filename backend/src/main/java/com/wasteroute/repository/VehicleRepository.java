package com.wasteroute.repository;

import com.wasteroute.entity.Enums;
import com.wasteroute.entity.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {
    Optional<Vehicle> findFirstByDriverIdAndActiveTrue(Long driverId);
    List<Vehicle> findByTypeAndActiveTrue(Enums.VehicleType type);
    boolean existsByRegNumber(String regNumber);
}
