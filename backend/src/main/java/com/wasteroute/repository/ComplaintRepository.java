package com.wasteroute.repository;

import com.wasteroute.entity.Complaint;
import com.wasteroute.entity.Enums;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Complaint> findAllByOrderByCreatedAtDesc();
    List<Complaint> findByStatusOrderByCreatedAtDesc(Enums.ComplaintStatus status);
    List<Complaint> findByAssignedVehicleIdOrderByCreatedAtDesc(Long vehicleId);
    long countByStatusNot(Enums.ComplaintStatus status);
}
