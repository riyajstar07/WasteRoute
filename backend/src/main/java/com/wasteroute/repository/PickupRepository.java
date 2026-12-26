package com.wasteroute.repository;

import com.wasteroute.entity.Pickup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PickupRepository extends JpaRepository<Pickup, Long> {
    /** Plain SQL because TiDB rejects the "for update of <alias>" that Hibernate writes for @Lock. */
    @Query(value = "select * from pickups where id = :id for update", nativeQuery = true)
    Optional<Pickup> lockById(@Param("id") Long id);

    @Query(value = "select * from pickups where vehicle_id = :vehicleId and status = 'COLLECTED' order by collected_at, id for update", nativeQuery = true)
    List<Pickup> lockOnBoard(@Param("vehicleId") Long vehicleId);

    List<Pickup> findBySiteIdAndStatusInOrderByIdDesc(Long siteId, Collection<Pickup.Status> statuses);
    List<Pickup> findByVehicleIdAndStatusInOrderById(Long vehicleId, Collection<Pickup.Status> statuses);
    List<Pickup> findTop50ByStatusOrderById(Pickup.Status status);
    List<Pickup> findBySiteIdAndCollectedAtGreaterThanEqualAndCollectedAtLessThanOrderByCollectedAt(Long siteId, LocalDateTime from, LocalDateTime to);
    Optional<Pickup> findByToken(String token);
}
