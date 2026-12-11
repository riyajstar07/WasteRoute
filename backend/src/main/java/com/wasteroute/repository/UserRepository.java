package com.wasteroute.repository;

import com.wasteroute.entity.Enums;
import com.wasteroute.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByPhone(String phone);
    boolean existsByPhone(String phone);
    List<User> findByRole(Enums.Role role);
    List<User> findByRoleAndZoneId(Enums.Role role, Long zoneId);
}
