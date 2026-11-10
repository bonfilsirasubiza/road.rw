package com.roadnet.repository;

import com.roadnet.model.ManagedAppointment;
import com.roadnet.model.ManagedProfileLink;
import com.roadnet.model.enums.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ManagedAppointmentRepository
        extends JpaRepository<ManagedAppointment, Long> {

    List<ManagedAppointment> findByManagedProfileLinkOrderByScheduledAtDesc(
            ManagedProfileLink link);

    @Query("select a from ManagedAppointment a "
            + "where a.managedProfileLink = :link and a.status in :statuses "
            + "and a.scheduledAt >= :from order by a.scheduledAt asc")
    List<ManagedAppointment> findUpcoming(
            @Param("link") ManagedProfileLink link,
            @Param("statuses") List<AppointmentStatus> statuses,
            @Param("from") LocalDateTime from);

    long countByManagedProfileLinkAndStatusIn(
            ManagedProfileLink link, List<AppointmentStatus> statuses);

    long countByManagedProfileLink(ManagedProfileLink link);
}