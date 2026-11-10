package com.roadnet.service.trust;

import com.roadnet.model.SecurityEventLog;
import com.roadnet.repository.SecurityEventLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

/**
 * Records security / trust lifecycle events (OTP issued, verified, failed,
 * reset requested/completed…) into {@code security_event_logs} for audit.
 * Distinct from the admin-facing {@code AuditService} because user-side events
 * have no admin actor.
 */
@Service
public class SecurityEventService {

    private final SecurityEventLogRepository repository;

    public SecurityEventService(SecurityEventLogRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void record(String type, Long userId, String target, String ipAddress, Map<String, Object> details) {
        SecurityEventLog event = new SecurityEventLog();
        event.setType(type);
        StringBuilder sb = new StringBuilder();
        if (userId != null) {
            sb.append("userId=").append(userId).append(' ');
        }
        if (target != null && !target.isBlank()) {
            sb.append("target=").append(target).append(' ');
        }
        if (details != null && !details.isEmpty()) {
            sb.append(details);
        }
        event.setDetails(sb.toString().trim());
        event.setIpAddress(ipAddress);
        repository.save(event);
    }
}