package com.roadnet.repository;

import com.roadnet.model.Preference;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PreferenceRepository extends JpaRepository<Preference, Long> {

    Optional<Preference> findByUserId(Long userId);

    List<Preference> findByUserIdIn(Collection<Long> userIds);
}
