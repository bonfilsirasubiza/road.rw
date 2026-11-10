package com.roadnet.repository;

import com.roadnet.model.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long>, JpaSpecificationExecutor<AuditLog> {

    List<AuditLog> findByAdminUserId(Long adminUserId);

    List<AuditLog> findByEntityTypeAndEntityId(String entityType, String entityId);

    Page<AuditLog> findByEntityTypeAndEntityId(String entityType, String entityId, Pageable pageable);

    static Specification<AuditLog> filter(Long adminUserId, String action, String entityType,
                                          LocalDateTime dateFrom, LocalDateTime dateTo) {
        return (root, query, cb) -> {
            ArrayList<jakarta.persistence.criteria.Predicate> ps = new ArrayList<>();
            if (adminUserId != null) {
                ps.add(cb.equal(root.get("adminUserId"), adminUserId));
            }
            if (action != null && !action.isBlank()) {
                ps.add(cb.equal(root.get("action"), action));
            }
            if (entityType != null && !entityType.isBlank()) {
                ps.add(cb.equal(root.get("entityType"), entityType));
            }
            if (dateFrom != null) {
                ps.add(cb.greaterThanOrEqualTo(root.get("createdAt"), dateFrom));
            }
            if (dateTo != null) {
                ps.add(cb.lessThanOrEqualTo(root.get("createdAt"), dateTo));
            }
            query.orderBy(cb.desc(root.get("createdAt")));
            return cb.and(ps.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
