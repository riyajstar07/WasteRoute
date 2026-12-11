package com.wasteroute.repository;

import com.wasteroute.entity.Clearing;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface ClearingRepository extends JpaRepository<Clearing, Long> {
    List<Clearing> findByClearedByIdOrderByClearedAtDesc(Long userId);
    List<Clearing> findByClearedAtAfter(LocalDateTime since);
}
