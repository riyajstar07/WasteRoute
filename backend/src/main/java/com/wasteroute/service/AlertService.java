package com.wasteroute.service;

import com.wasteroute.entity.*;
import com.wasteroute.repository.NotificationRepository;
import com.wasteroute.repository.UserRepository;
import org.springframework.stereotype.Service;

/** In-app notifications for trucks, admins, drivers and citizens. */
@Service
public class AlertService {
    private final NotificationRepository notifications;
    private final UserRepository users;

    public AlertService(NotificationRepository notifications, UserRepository users) {
        this.notifications = notifications;
        this.users = users;
    }

    public void notify(User user, Enums.NotificationType type, String message) {
        if (user != null) notifications.save(new Notification(user, type, message));
    }

    /** Trucks of the point's zone; if the point has no zone, every truck. */
    public void notifyTrucks(DumpPoint p, Enums.NotificationType type, String message) {
        var list = p.getZone() == null ? users.findByRole(Enums.Role.TRUCK)
                : users.findByRoleAndZoneId(Enums.Role.TRUCK, p.getZone().getId());
        if (list.isEmpty()) list = users.findByRole(Enums.Role.TRUCK);
        list.forEach(u -> notify(u, type, message));
    }

    public void notifyAdmins(Enums.NotificationType type, String message) {
        users.findByRole(Enums.Role.ADMIN).forEach(u -> notify(u, type, message));
    }
}
