package com.wasteroute.repository;

import com.wasteroute.entity.Enums;
import com.wasteroute.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByPhone(String phone);
    boolean existsByPhone(String phone);
    List<User> findByRole(Enums.Role role);
    List<User> findByRoleAndZoneId(Enums.Role role, Long zoneId);

    @Modifying(flushAutomatically = true)
    @Query("update User u set u.pointsBalance = coalesce(u.pointsBalance, 0) + :points where u.id = :id")
    int addPoints(@Param("id") Long id, @Param("points") int points);

    /** Checks and spends in one statement, so the balance can never go below zero. Returns 0 if there are not enough points. */
    @Modifying(flushAutomatically = true)
    @Query("update User u set u.pointsBalance = u.pointsBalance - :points where u.id = :id and u.pointsBalance >= :points")
    int spendPoints(@Param("id") Long id, @Param("points") int points);
}
