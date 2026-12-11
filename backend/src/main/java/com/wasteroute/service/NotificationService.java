package com.wasteroute.service;

import com.wasteroute.dto.Views.NotificationView;
import com.wasteroute.exception.ApiException;
import com.wasteroute.repository.NotificationRepository;
import com.wasteroute.security.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class NotificationService {
    private final NotificationRepository repo;

    public NotificationService(NotificationRepository repo) { this.repo = repo; }

    @Transactional(readOnly = true)
    public Map<String, Object> mine(AuthUser au) {
        List<NotificationView> list = repo.findTop50ByUserIdOrderByCreatedAtDesc(au.id()).stream().map(NotificationView::of).toList();
        return Map.of("unread", repo.countByUserIdAndReadFalse(au.id()), "items", list);
    }

    @Transactional
    public void markRead(AuthUser au, Long id) {
        var n = repo.findById(id).orElseThrow(() -> ApiException.notFound("Notification"));
        if (!n.getUser().getId().equals(au.id())) throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Not your notification");
        n.setRead(true);
    }

    @Transactional
    public void markAllRead(AuthUser au) {
        repo.findTop50ByUserIdOrderByCreatedAtDesc(au.id()).forEach(n -> n.setRead(true));
    }
}
