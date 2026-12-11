package com.wasteroute.repository;

import com.wasteroute.entity.DumpLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface DumpLogRepository extends JpaRepository<DumpLog, Long> {
    Page<DumpLog> findByDriverIdOrderByDumpedAtDesc(Long driverId, Pageable pageable);

    @Query("select coalesce(sum(d.loadTons), 0) from DumpLog d where d.point.id = :pointId and d.dumpedAt > :since")
    double sumSince(@Param("pointId") Long pointId, @Param("since") LocalDateTime since);

    @Query("select coalesce(sum(d.loadTons), 0) from DumpLog d where d.dumpedAt > :since")
    double totalSince(@Param("since") LocalDateTime since);

    List<DumpLog> findByDumpedAtAfter(LocalDateTime since);

    long countByDumpedAtAfter(LocalDateTime since);

    List<DumpLog> findTop200ByOrderByDumpedAtDesc();
}
