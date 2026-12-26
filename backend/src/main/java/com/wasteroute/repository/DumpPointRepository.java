package com.wasteroute.repository;

import com.wasteroute.entity.DumpPoint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface DumpPointRepository extends JpaRepository<DumpPoint, Long> {
    List<DumpPoint> findByActiveTrue();
    Optional<DumpPoint> findByQrToken(String qrToken);

    /** Row lock (SELECT ... FOR UPDATE) so two drivers cannot take the same space. */
    /** Plain SQL because TiDB rejects the "for update of <alias>" that Hibernate writes for @Lock. */
    @Query(value = "select * from dump_points where id = :id for update", nativeQuery = true)
    Optional<DumpPoint> lockById(@Param("id") Long id);

    @Query("select p from DumpPoint p where p.active = true and p.redSince is not null and p.escalated = false and p.redSince < :before")
    List<DumpPoint> findToEscalate(@Param("before") LocalDateTime before);
}
