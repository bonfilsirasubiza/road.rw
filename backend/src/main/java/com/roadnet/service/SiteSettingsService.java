package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.model.SiteSetting;
import com.roadnet.repository.SiteSettingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Platform-wide appearance and landing copy, editable by a SuperAdmin.
 *
 * <p>Values are stored as text and coerced on read against a small type set
 * (TEXT / BOOLEAN / NUMBER / COLOR / IMAGE), so adding a setting is a data
 * change rather than a schema change. Defaults live here in code, which means a
 * fresh install — or one where an admin cleared a value — still renders a
 * coherent page instead of a blank one.
 */
@Service
public class SiteSettingsService {

    public static final String TYPE_TEXT = "TEXT";
    public static final String TYPE_BOOLEAN = "BOOLEAN";
    public static final String TYPE_NUMBER = "NUMBER";
    public static final String TYPE_COLOR = "COLOR";
    public static final String TYPE_IMAGE = "IMAGE";

    private final SiteSettingRepository repository;
    private final AuditService auditService;

    public SiteSettingsService(SiteSettingRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    /** Setting key → (default value, type, group, human label). */
    private static final Map<String, Object[]> DEFAULTS = new LinkedHashMap<>();

    static {
        // Branding
        define("brand.name", "ROAD.rw", TYPE_TEXT, "BRAND", "Platform name");
        define("brand.tagline", "Human Connection Beyond Borders", TYPE_TEXT, "BRAND", "Tagline");
        define("brand.logoUrl", "", TYPE_IMAGE, "BRAND", "Logo");
        define("brand.primaryColor", "#E11D48", TYPE_COLOR, "BRAND", "Primary colour");
        define("brand.accentColor", "#BE123C", TYPE_COLOR, "BRAND", "Accent colour");
        define("brand.defaultTheme", "sunrise", TYPE_TEXT, "BRAND", "Default theme");
        define("brand.allowThemeToggle", true, TYPE_BOOLEAN, "BRAND", "Allow members to switch theme");

        // Layout
        define("layout.density", "comfortable", TYPE_TEXT, "LAYOUT", "Density");
        define("layout.radius", "10px", TYPE_TEXT, "LAYOUT", "Corner radius");
        define("layout.showCommunitySection", true, TYPE_BOOLEAN, "LAYOUT", "Show landing community section");
        define("layout.showEventsSection", true, TYPE_BOOLEAN, "LAYOUT", "Show landing events section");
        define("layout.showCityHubsSection", true, TYPE_BOOLEAN, "LAYOUT", "Show landing city hubs section");
        define("layout.showStatsSection", true, TYPE_BOOLEAN, "LAYOUT", "Show landing stats section");
        define("layout.footerText", "© ROAD.rw. All rights reserved.", TYPE_TEXT, "LAYOUT", "Footer text");

        // Landing hero. The headline and CTAs default to EMPTY on purpose: the
        // hero is a slideshow and each slide carries its own headline, body and
        // call to action. A non-empty default here silently overrode every slide
        // with one static headline, which read as duplicated/obsolete copy. An
        // admin can still set these to pin a single message across all slides.
        define("landing.heroImageUrl", "", TYPE_IMAGE, "HERO", "Hero image");
        define("landing.backgroundImageUrl", "", TYPE_IMAGE, "HERO", "Parallax page background image");
        define("landing.heroHeadline", "", TYPE_TEXT, "HERO", "Headline (blank = use per-slide headlines)");
        define("landing.heroSubheadline", "", TYPE_TEXT, "HERO", "Sub-headline (blank = use per-slide text)");
        define("landing.heroPrimaryCta", "", TYPE_TEXT, "HERO", "Primary button label (blank = per-slide)");
        define("landing.heroSecondaryCta", "", TYPE_TEXT, "HERO", "Secondary button label");
        define("landing.heroEnabled", true, TYPE_BOOLEAN, "HERO", "Show hero");

        // Landing section headings (blank = keep the built-in copy).
        define("landing.experiencesHeading", "", TYPE_TEXT, "SECTIONS", "Experiences heading");
        define("landing.experiencesSubheading", "", TYPE_TEXT, "SECTIONS", "Experiences sub-heading");
        define("landing.communityHeading", "", TYPE_TEXT, "SECTIONS", "Community heading");
        define("landing.howItWorksHeading", "", TYPE_TEXT, "SECTIONS", "How It Works heading");
        define("landing.faqHeading", "", TYPE_TEXT, "SECTIONS", "FAQ heading");

        // Contact / social. The dotted keys are the original names retained for
        // existing clients; the flat keys are the shared contract used by the
        // footer, How It Works, chatbot and contact areas.
        define("social.supportEmail", "support@roadnet.app", TYPE_TEXT, "SOCIAL", "Support email");
        define("social.facebookUrl", "", TYPE_TEXT, "SOCIAL", "Facebook link");
        define("social.instagramUrl", "", TYPE_TEXT, "SOCIAL", "Instagram link");
        define("social.xUrl", "", TYPE_TEXT, "SOCIAL", "X link");

        define("support_email", "support@roadnet.app", TYPE_TEXT, "CONTACT", "Support email");
        define("support_phone", "", TYPE_TEXT, "CONTACT", "Support phone");
        define("whatsapp", "", TYPE_TEXT, "CONTACT", "WhatsApp number");
        define("head_office_address", "Huye, Ngoma, Rwanda", TYPE_TEXT, "CONTACT", "Head office");
        define("working_hours", "Monday – Friday, 08:00 – 17:00", TYPE_TEXT, "CONTACT", "Working hours");
        define("social_facebook", "", TYPE_TEXT, "SOCIAL", "Facebook link");
        define("social_instagram", "", TYPE_TEXT, "SOCIAL", "Instagram link");
        define("social_x", "", TYPE_TEXT, "SOCIAL", "X link");
        define("default_currency_label", "FRW", TYPE_TEXT, "FINANCE", "Currency label");
        define("photo_hide_fee", 2000, TYPE_NUMBER, "FINANCE", "Photo-hide fee (FRW)");
    }

    private static void define(String key, Object value, String type, String group, String label) {
        DEFAULTS.put(key, new Object[]{value, type, group, label});
    }

    /**
     * The full settings map including every key, so the admin editor can render
     * a control for each one and the client never has to hard-code defaults.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getAll() {
        Map<String, SiteSetting> stored = new LinkedHashMap<>();
        for (SiteSetting setting : repository.findAll()) {
            stored.put(setting.getSettingKey(), setting);
        }

        Map<String, Object> values = new LinkedHashMap<>();
        List<Map<String, Object>> definitions = new ArrayList<>();
        for (Map.Entry<String, Object[]> entry : DEFAULTS.entrySet()) {
            String key = entry.getKey();
            Object[] meta = entry.getValue();
            Object fallback = meta[0];
            String type = (String) meta[1];

            SiteSetting row = stored.get(key);
            // A row with a null value counts as unset, so "reset to default"
            // and "never configured" behave identically.
            Object raw = row == null || row.getValue() == null ? fallback : row.getValue();
            values.put(key, coerce(String.valueOf(raw), type, fallback));

            Map<String, Object> definition = new LinkedHashMap<>();
            definition.put("key", key);
            definition.put("type", type);
            definition.put("group", meta[2]);
            definition.put("label", meta[3]);
            definition.put("default", fallback);
            definition.put("value", values.get(key));
            definition.put("updatedAt", row == null || row.getUpdatedAt() == null
                    ? null : row.getUpdatedAt().toString());
            definition.put("isDefault", row == null || row.getValue() == null);
            definitions.add(definition);
        }
        return Map.of("values", values, "definitions", definitions);
    }

    /** The public projection used by the landing page and the app shell. */
    @Transactional(readOnly = true)
    public Map<String, Object> getPublicValues() {
        return (Map<String, Object>) getAll().get("values");
    }

    @Transactional
    public Map<String, Object> update(Map<String, Object> payload, Long adminUserId, String ipAddress) {
        if (payload == null || payload.isEmpty()) {
            throw new ApiException("No settings supplied", HttpStatus.BAD_REQUEST);
        }

        Map<String, Object> before = getAll();
        Map<String, Object> applied = new LinkedHashMap<>();

        for (Map.Entry<String, Object> entry : payload.entrySet()) {
            String key = entry.getKey();
            Object[] meta = DEFAULTS.get(key);
            if (meta == null) {
                throw new ApiException("Unknown setting: " + key, HttpStatus.BAD_REQUEST);
            }
            String type = (String) meta[1];
            String value = entry.getValue() == null ? "" : entry.getValue().toString().trim();
            validate(key, type, value);
            if ("photo_hide_fee".equals(key)) {
                try {
                    if (Integer.parseInt(value) < 0) {
                        throw new NumberFormatException();
                    }
                } catch (NumberFormatException ex) {
                    throw new ApiException("photo_hide_fee must be a whole, non-negative amount in FRW",
                            HttpStatus.BAD_REQUEST);
                }
            }
            if ("support_email".equals(key) && !value.isEmpty()
                    && !value.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
                throw new ApiException("support_email must be a valid email address", HttpStatus.BAD_REQUEST);
            }

            SiteSetting setting = repository.findBySettingKey(key)
                    .orElseGet(() -> new SiteSetting(key, value, type, (String) meta[2]));
            setting.setValue(value);
            setting.setValueType(type);
            setting.setUpdatedBy(adminUserId);
            repository.save(setting);
            applied.put(key, coerce(value, type, meta[0]));
        }

        auditService.record(adminUserId, "SITE_SETTINGS_UPDATED", "SiteSetting",
                String.join(",", applied.keySet()),
                String.valueOf(before.get("values")), applied, ipAddress);

        return applied;
    }

    @Transactional
    public Map<String, Object> reset(List<String> keys, Long adminUserId, String ipAddress) {
        if (keys == null || keys.isEmpty()) {
            throw new ApiException("No settings supplied", HttpStatus.BAD_REQUEST);
        }
        Map<String, Object> applied = new LinkedHashMap<>();
        for (String key : keys) {
            Object[] meta = DEFAULTS.get(key);
            if (meta == null) {
                throw new ApiException("Unknown setting: " + key, HttpStatus.BAD_REQUEST);
            }
            SiteSetting setting = repository.findBySettingKey(key).orElse(null);
            if (setting != null) {
                setting.setValue(null);
                setting.setUpdatedBy(adminUserId);
                repository.save(setting);
            }
            applied.put(key, meta[0]);
        }
        auditService.record(adminUserId, "SITE_SETTINGS_RESET", "SiteSetting",
                String.join(",", applied.keySet()), null, applied, ipAddress);
        return applied;
    }

    private void validate(String key, String type, String value) {
        switch (type) {
            case TYPE_BOOLEAN -> {
                if (!"true".equalsIgnoreCase(value) && !"false".equalsIgnoreCase(value)) {
                    throw new ApiException(key + " must be true or false", HttpStatus.BAD_REQUEST);
                }
            }
            case TYPE_NUMBER -> {
                try {
                    Double.parseDouble(value);
                } catch (NumberFormatException ex) {
                    throw new ApiException(key + " must be a number", HttpStatus.BAD_REQUEST);
                }
            }
            case TYPE_COLOR -> {
                if (!value.isEmpty() && !value.matches("^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")) {
                    throw new ApiException(key + " must be a hex colour such as #E11D48", HttpStatus.BAD_REQUEST);
                }
            }
            default -> {
                if (value.length() > 4000) {
                    throw new ApiException(key + " is too long", HttpStatus.BAD_REQUEST);
                }
            }
        }
    }

    private Object coerce(String raw, String type, Object fallback) {
        if (raw == null) {
            return fallback;
        }
        return switch (type) {
            case TYPE_BOOLEAN -> Boolean.parseBoolean(raw);
            case TYPE_NUMBER -> {
                try {
                    yield Double.parseDouble(raw);
                } catch (NumberFormatException ex) {
                    yield fallback;
                }
            }
            default -> raw;
        };
    }
}
