package com.roadnet.config;

import com.roadnet.model.AdminRole;
import com.roadnet.model.FeatureFlag;
import com.roadnet.model.SecuritySetting;
import com.roadnet.repository.AdminRoleRepository;
import com.roadnet.repository.FeatureFlagRepository;
import com.roadnet.repository.SecuritySettingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@Order(60)
public class SystemSettingsSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SystemSettingsSeeder.class);

    private final AdminRoleRepository adminRoleRepository;
    private final SecuritySettingRepository securitySettingRepository;
    private final FeatureFlagRepository featureFlagRepository;

    public SystemSettingsSeeder(AdminRoleRepository adminRoleRepository,
                                SecuritySettingRepository securitySettingRepository,
                                FeatureFlagRepository featureFlagRepository) {
        this.adminRoleRepository = adminRoleRepository;
        this.securitySettingRepository = securitySettingRepository;
        this.featureFlagRepository = featureFlagRepository;
    }

    @Override
    public void run(String... args) {
        if (adminRoleRepository.count() == 0) {
            seedRoles();
        }
        if (securitySettingRepository.count() == 0) {
            seedSecuritySettings();
        }
        if (featureFlagRepository.count() == 0) {
            seedFeatureFlags();
        }
        log.info("Seeded system settings (roles, security settings, feature flags)");
    }

    private void seedRoles() {
        List<Map<String, String>> roles = List.of(
                Map.of("name", "SUPER_ADMIN", "description", "Full platform control",
                        "perms", "{\"users\":\"crud\",\"analytics\":\"read\",\"system\":\"crud\",\"finance\":\"crud\",\"safety\":\"crud\",\"content\":\"crud\"}"),
                Map.of("name", "TRUST_SAFETY_MODERATOR", "description", "Safety & trust operations",
                        "perms", "{\"users\":\"crud\",\"analytics\":\"read\",\"system\":\"read\",\"finance\":\"none\",\"safety\":\"crud\",\"content\":\"read\"}"),
                Map.of("name", "CONTENT_MODERATOR", "description", "Content review & moderation",
                        "perms", "{\"users\":\"read\",\"analytics\":\"none\",\"system\":\"none\",\"finance\":\"none\",\"safety\":\"read\",\"content\":\"crud\"}"),
                Map.of("name", "FINANCE_ADMIN", "description", "Financial operations",
                        "perms", "{\"users\":\"read\",\"analytics\":\"read\",\"system\":\"read\",\"finance\":\"crud\",\"safety\":\"none\",\"content\":\"none\"}"),
                Map.of("name", "SUPPORT_AGENT", "description", "Member support",
                        "perms", "{\"users\":\"crud\",\"analytics\":\"none\",\"system\":\"none\",\"finance\":\"read\",\"safety\":\"read\",\"content\":\"read\"}"),
                Map.of("name", "ANALYST_READONLY", "description", "Read-only analytics access",
                        "perms", "{\"users\":\"read\",\"analytics\":\"crud\",\"system\":\"none\",\"finance\":\"read\",\"safety\":\"read\",\"content\":\"read\"}")
        );
        for (Map<String, String> r : roles) {
            AdminRole role = new AdminRole();
            role.setName(r.get("name"));
            role.setPermissions(r.get("perms"));
            role.setDescription(r.get("description"));
            adminRoleRepository.save(role);
        }
    }

    private void seedSecuritySettings() {
        String[][] settings = {
                {"LOGIN_RATE_LIMIT", "5"},
                {"INTRO_RATE_LIMIT", "10"},
                {"API_RATE_LIMIT", "100"},
                {"UPLOAD_MAX_SIZE_MB", "10"},
                {"ALLOWED_FILE_TYPES", "jpg,png,webp,mp4"},
                {"AGE_GATE_MIN_AGE", "18"}
        };
        for (String[] s : settings) {
            SecuritySetting setting = new SecuritySetting();
            setting.setKey(s[0]);
            setting.setValue(s[1]);
            setting.setUpdatedByAdminId(null);
            securitySettingRepository.save(setting);
        }
    }

    private void seedFeatureFlags() {
        String[][] flags = {
                {"AI_MATCHING", "false", "Enable AI-computed compatibility scores"},
                {"VIDEO_INTROS", "false", "Enable 30-second video introductions in profiles"},
                {"MARKETPLACE", "false", "Enable business/services marketplace listings"},
                {"REMITTANCE", "true", "Enable diaspora remittance & payments"},
                {"LIVE_EVENTS", "false", "Enable hosted live events and meetups"},
                {"REFERRALS", "true", "Enable member-to-member referral rewards"}
        };
        for (String[] f : flags) {
            FeatureFlag flag = new FeatureFlag();
            flag.setKey(f[0]);
            flag.setEnabled(Boolean.parseBoolean(f[1]));
            flag.setDescription(f[2]);
            featureFlagRepository.save(flag);
        }
    }
}
