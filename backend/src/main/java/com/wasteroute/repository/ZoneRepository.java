package com.wasteroute.repository;

import com.wasteroute.entity.Zone;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ZoneRepository extends JpaRepository<Zone, Long> {
    boolean existsByName(String name);
}
