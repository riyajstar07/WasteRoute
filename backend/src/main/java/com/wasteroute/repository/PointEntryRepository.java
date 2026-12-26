package com.wasteroute.repository;

import com.wasteroute.entity.Enums;
import com.wasteroute.entity.PointEntry;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface PointEntryRepository extends JpaRepository<PointEntry, Long> {
    boolean existsByRefKey(String refKey);
    List<PointEntry> findTop30ByUserIdOrderByCreatedAtDescIdDesc(Long userId);
    long countByUserIdAndRefKeyStartingWithAndCreatedAtGreaterThanEqual(Long userId, String prefix, LocalDateTime from);

    interface Score {
        Long getUserId();
        String getName();
        Long getTotal();
    }

    /** Points earned since a date. Spending points on coupons does not lower anyone's place. */
    @Query("""
            select e.user.id as userId, e.user.name as name, sum(e.points) as total from PointEntry e
            where e.points > 0 and e.createdAt >= :from and e.user.role = :role and e.user.status = com.wasteroute.entity.Enums.UserStatus.ACTIVE
            group by e.user.id, e.user.name order by sum(e.points) desc, e.user.id asc""")
    List<Score> scores(@Param("role") Enums.Role role, @Param("from") LocalDateTime from, Pageable page);
}
