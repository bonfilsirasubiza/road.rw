package com.roadnet.repository;

import com.roadnet.model.SecuritySetting;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SecuritySettingRepository extends JpaRepository<SecuritySetting, Long> {
    Optional<SecuritySetting> findByKey(String key);
}
