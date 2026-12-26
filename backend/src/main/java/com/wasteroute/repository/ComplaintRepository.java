package com.wasteroute.repository;

import com.wasteroute.entity.Complaint;
import com.wasteroute.entity.Enums;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Complaint> findAllByOrderByCreatedAtDesc();
    List<Complaint> findByStatusOrderByCreatedAtDesc(Enums.ComplaintStatus status);
    List<Complaint> findByAssignedVehicleIdOrderByCreatedAtDesc(Long vehicleId);
    long countByStatusNot(Enums.ComplaintStatus status);

    /** Plain SQL because TiDB rejects the "for update of <alias>" that Hibernate writes for @Lock. */
    @Query(value = "select * from complaints where id = :id for update", nativeQuery = true)
    Optional<Complaint> lockById(@Param("id") Long id);

    long countByUserIdAndRejectedAtIsNotNull(Long userId);
    long countByUserIdAndStatusAndRejectedAtIsNull(Long userId, Enums.ComplaintStatus status);
    long countByUserIdAndCitizenPointsGreaterThanAndCreatedAtBetween(Long userId, int points, LocalDateTime from, LocalDateTime to);
    long countByUserIdAndCleanedByIdAndResolvedAtGreaterThanEqual(Long userId, Long cleanedById, LocalDateTime from);

    /** Earlier reports that were still open, or less than a day old, when this one was sent. */
    @Query("""
            select c from Complaint c where c.id < :id and c.rejectedAt is null
            and (c.resolvedAt is null or c.resolvedAt > :sentAt or c.createdAt > :dayBefore)
            and c.latitude between :latMin and :latMax""")
    List<Complaint> earlierNearby(@Param("id") Long id, @Param("sentAt") LocalDateTime sentAt, @Param("dayBefore") LocalDateTime dayBefore,
                                  @Param("latMin") double latMin, @Param("latMax") double latMax);

    interface Rating {
        Double getAverage();
        Long getTotal();
    }

    @Query("select avg(c.stars) as average, count(c.stars) as total from Complaint c where c.cleanedBy.id = :userId and c.stars is not null")
    Rating rating(@Param("userId") Long userId);
}
