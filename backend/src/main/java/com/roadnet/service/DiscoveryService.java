package com.roadnet.service;

import com.roadnet.dto.DiasporaMappingRequest;
import com.roadnet.dto.GeoModeRequest;
import com.roadnet.dto.TaxonomyRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Country;
import com.roadnet.model.DiasporaMapping;
import com.roadnet.model.GeoMatchModeConfig;
import com.roadnet.model.Interest;
import com.roadnet.model.Intention;
import com.roadnet.model.Language;
import com.roadnet.model.Region;
import com.roadnet.model.User;
import com.roadnet.model.enums.GeoMatchMode;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.DiasporaMappingRepository;
import com.roadnet.repository.GeoMatchModeConfigRepository;
import com.roadnet.repository.InterestRepository;
import com.roadnet.repository.IntentionRepository;
import com.roadnet.repository.LanguageRepository;
import com.roadnet.repository.RegionRepository;
import com.roadnet.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Service
public class DiscoveryService {

    private final GeoMatchModeConfigRepository geoModeRepository;
    private final CountryRepository countryRepository;
    private final RegionRepository regionRepository;
    private final LanguageRepository languageRepository;
    private final InterestRepository interestRepository;
    private final IntentionRepository intentionRepository;
    private final DiasporaMappingRepository diasporaRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public DiscoveryService(GeoMatchModeConfigRepository geoModeRepository,
                            CountryRepository countryRepository,
                            RegionRepository regionRepository,
                            LanguageRepository languageRepository,
                            InterestRepository interestRepository,
                            IntentionRepository intentionRepository,
                            DiasporaMappingRepository diasporaRepository,
                            UserRepository userRepository,
                            AuditService auditService) {
        this.geoModeRepository = geoModeRepository;
        this.countryRepository = countryRepository;
        this.regionRepository = regionRepository;
        this.languageRepository = languageRepository;
        this.interestRepository = interestRepository;
        this.intentionRepository = intentionRepository;
        this.diasporaRepository = diasporaRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    // ---- Geo modes ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listGeoModes() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (GeoMatchModeConfig cfg : geoModeRepository.findAllByOrderByIdAsc()) {
            result.add(geoModeRow(cfg));
        }
        return result;
    }

    @Transactional
    public Map<String, Object> updateGeoMode(Long adminUserId, GeoModeRequest request, String ip) {
        GeoMatchMode mode;
        try {
            mode = GeoMatchMode.valueOf(request.getMode().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException("Invalid geo mode: " + request.getMode(), HttpStatus.BAD_REQUEST);
        }
        GeoMatchModeConfig cfg = geoModeRepository.findByMode(mode)
                .orElseGet(() -> {
                    GeoMatchModeConfig c = new GeoMatchModeConfig();
                    c.setMode(mode);
                    return c;
                });
        boolean before = cfg.isEnabled();
        cfg.setEnabled(request.getEnabled());
        cfg.setScopeRegionId(request.getScopeRegionId());
        geoModeRepository.save(cfg);
        auditService.record(adminUserId, "GEO_MODE_UPDATE", "GEO_MATCH_MODE_CONFIG",
                mode.name(), Map.of("enabled", before), Map.of("enabled", cfg.isEnabled()), ip);
        return geoModeRow(cfg);
    }

    private Map<String, Object> geoModeRow(GeoMatchModeConfig cfg) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", cfg.getId());
        row.put("mode", cfg.getMode().name());
        row.put("enabled", cfg.isEnabled());
        row.put("scopeRegionId", cfg.getScopeRegionId());
        return row;
    }

    // ---- Taxonomy CRUD ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listTaxonomy(String type) {
        List<Map<String, Object>> result = new ArrayList<>();
        forByIdentity(type).get().forEach(e -> result.add(taxoRow(e)));
        return result;
    }

    @Transactional
    public Map<String, Object> createTaxonomy(String type, TaxonomyRequest request) {
        Map<String, Object> created = doCreate(type, request);
        auditService.record(0L, "TAXONOMY_CREATE", type, String.valueOf(created.get("id")),
                null, Map.of("name", request.getName(), "code", request.getCode()), "system");
        return created;
    }

    @Transactional
    public Map<String, Object> updateTaxonomy(String type, Long id, TaxonomyRequest request) {
        Map<String, Object> updated = doUpdate(type, id, request);
        auditService.record(0L, "TAXONOMY_UPDATE", type, String.valueOf(id),
                Map.of("name", updated.get("name")), Map.of("name", request.getName()), "system");
        return updated;
    }

    @Transactional
    public void deactivateTaxonomy(String type, Long id) {
        doDeactivate(type, id);
        auditService.record(0L, "TAXONOMY_DEACTIVATE", type, String.valueOf(id), null, null, "system");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listTaxonomyShell() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("countries", listTaxonomy("countries"));
        result.put("regions", listTaxonomy("regions"));
        result.put("languages", listTaxonomy("languages"));
        result.put("interests", listTaxonomy("interests"));
        result.put("intentions", listTaxonomy("intentions"));
        return result;
    }

    private Map<String, Object> doCreate(String type, TaxonomyRequest request) {
        switch (type) {
            case "countries": {
                Country e = new Country();
                e.setName(request.getName());
                e.setCode(request.getCode());
                return taxoRow(countryRepository.save(e));
            }
            case "regions": {
                Region e = new Region();
                e.setName(request.getName());
                e.setCode(request.getCode());
                e.setActive(request.getActive() == null || request.getActive());
                return taxoRow(regionRepository.save(e));
            }
            case "languages": {
                Language e = new Language();
                e.setName(request.getName());
                e.setCode(request.getCode());
                return taxoRow(languageRepository.save(e));
            }
            case "interests": {
                Interest e = new Interest();
                e.setName(request.getName());
                return taxoRow(interestRepository.save(e));
            }
            case "intentions": {
                Intention e = new Intention();
                e.setName(request.getName());
                e.setCode(request.getCode());
                e.setActive(request.getActive() == null || request.getActive());
                return taxoRow(intentionRepository.save(e));
            }
            default:
                throw new ApiException("Unknown taxonomy type: " + type, HttpStatus.BAD_REQUEST);
        }
    }

    private Map<String, Object> doUpdate(String type, Long id, TaxonomyRequest request) {
        switch (type) {
            case "countries": {
                Country e = countryRepository.findById(id).orElseThrow(() -> notFound(type, id));
                e.setName(request.getName());
                e.setCode(request.getCode());
                return taxoRow(countryRepository.save(e));
            }
            case "regions": {
                Region e = regionRepository.findById(id).orElseThrow(() -> notFound(type, id));
                e.setName(request.getName());
                e.setCode(request.getCode());
                if (request.getActive() != null) e.setActive(request.getActive());
                return taxoRow(regionRepository.save(e));
            }
            case "languages": {
                Language e = languageRepository.findById(id).orElseThrow(() -> notFound(type, id));
                e.setName(request.getName());
                e.setCode(request.getCode());
                return taxoRow(languageRepository.save(e));
            }
            case "interests": {
                Interest e = interestRepository.findById(id).orElseThrow(() -> notFound(type, id));
                e.setName(request.getName());
                return taxoRow(interestRepository.save(e));
            }
            case "intentions": {
                Intention e = intentionRepository.findById(id).orElseThrow(() -> notFound(type, id));
                e.setName(request.getName());
                e.setCode(request.getCode());
                if (request.getActive() != null) e.setActive(request.getActive());
                return taxoRow(intentionRepository.save(e));
            }
            default:
                throw new ApiException("Unknown taxonomy type: " + type, HttpStatus.BAD_REQUEST);
        }
    }

    private void doDeactivate(String type, Long id) {
        switch (type) {
            case "regions": {
                Region e = regionRepository.findById(id).orElseThrow(() -> notFound(type, id));
                e.setActive(false);
                regionRepository.save(e);
                return;
            }
            case "intentions": {
                Intention e = intentionRepository.findById(id).orElseThrow(() -> notFound(type, id));
                e.setActive(false);
                intentionRepository.save(e);
                return;
            }
            case "countries":
            case "languages":
            case "interests":
                throw new ApiException("Taxonomy type '" + type + "' has no active flag in the current data model",
                        HttpStatus.BAD_REQUEST);
            default:
                throw new ApiException("Unknown taxonomy type: " + type, HttpStatus.BAD_REQUEST);
        }
    }

    private ApiException notFound(String type, Long id) {
        return new ApiException(type + " entry not found: " + id, HttpStatus.NOT_FOUND);
    }

    private Supplier<List<?>> forByIdentity(String type) {
        switch (type) {
            case "countries": return countryRepository::findAll;
            case "regions": return regionRepository::findAll;
            case "languages": return languageRepository::findAll;
            case "interests": return interestRepository::findAll;
            case "intentions": return intentionRepository::findAll;
            default: throw new ApiException("Unknown taxonomy type: " + type, HttpStatus.BAD_REQUEST);
        }
    }

    private Map<String, Object> taxoRow(Object entity) {
        Map<String, Object> row = new LinkedHashMap<>();
        if (entity instanceof Country c) {
            row.put("id", c.getId());
            row.put("name", c.getName());
            row.put("code", c.getCode());
            row.put("flag", c.getFlag());
        } else if (entity instanceof Region r) {
            row.put("id", r.getId());
            row.put("name", r.getName());
            row.put("code", r.getCode());
            row.put("active", r.isActive());
        } else if (entity instanceof Language l) {
            row.put("id", l.getId());
            row.put("name", l.getName());
            row.put("code", l.getCode());
        } else if (entity instanceof Interest i) {
            row.put("id", i.getId());
            row.put("name", i.getName());
        } else if (entity instanceof Intention it) {
            row.put("id", it.getId());
            row.put("name", it.getName());
            row.put("code", it.getCode());
            row.put("active", it.isActive());
        }
        return row;
    }

    // ---- Diaspora mappings ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listDiasporaMappings() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (DiasporaMapping dm : diasporaRepository.findAllByOrderByIdAsc()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", dm.getId());
            row.put("originCountryId", dm.getOriginCountryId());
            row.put("residenceCountryId", dm.getResidenceCountryId());
            row.put("active", dm.isActive());
            countryRepository.findById(dm.getOriginCountryId())
                    .ifPresent(c -> row.put("originCountry", c.getName()));
            countryRepository.findById(dm.getResidenceCountryId())
                    .ifPresent(c -> row.put("residenceCountry", c.getName()));
            result.add(row);
        }
        return result;
    }

    @Transactional
    public Map<String, Object> createDiasporaMapping(Long adminUserId, DiasporaMappingRequest request, String ip) {
        countryRepository.findById(request.getOriginCountryId())
                .orElseThrow(() -> new ApiException("Origin country not found", HttpStatus.NOT_FOUND));
        countryRepository.findById(request.getResidenceCountryId())
                .orElseThrow(() -> new ApiException("Residence country not found", HttpStatus.NOT_FOUND));
        if (request.getOriginCountryId().equals(request.getResidenceCountryId())) {
            throw new ApiException("Origin and residence cannot be the same", HttpStatus.BAD_REQUEST);
        }
        DiasporaMapping dm = diasporaRepository
                .findByOriginCountryIdAndResidenceCountryId(request.getOriginCountryId(), request.getResidenceCountryId())
                .orElseGet(DiasporaMapping::new);
        dm.setOriginCountryId(request.getOriginCountryId());
        dm.setResidenceCountryId(request.getResidenceCountryId());
        dm.setActive(true);
        DiasporaMapping saved = diasporaRepository.save(dm);
        auditService.record(adminUserId, "DIASPORA_MAPPING_CREATE", "DIASPORA_MAPPING",
                String.valueOf(saved.getId()), null, Map.of("origin", request.getOriginCountryId(), "residence", request.getResidenceCountryId()), ip);

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", saved.getId());
        row.put("originCountryId", saved.getOriginCountryId());
        row.put("residenceCountryId", saved.getResidenceCountryId());
        row.put("active", saved.isActive());
        return row;
    }

    @Transactional
    public Map<String, String> deleteDiasporaMapping(Long adminUserId, Long id, String ip) {
        DiasporaMapping dm = diasporaRepository.findById(id)
                .orElseThrow(() -> new ApiException("Mapping not found: " + id, HttpStatus.NOT_FOUND));
        diasporaRepository.delete(dm);
        auditService.record(adminUserId, "DIASPORA_MAPPING_DELETE", "DIASPORA_MAPPING",
                String.valueOf(id), null, Map.of("deleted", true), ip);
        return Map.of("action", "DELETED");
    }

    // ---- Search metrics ----

    @Transactional(readOnly = true)
    public List<Map<String, Object>> searchMetrics() {
        List<Map<String, Object>> rows = new ArrayList<>();
        List<User> users = userRepository.findAll();

        long discoverable = users.stream().filter(User::isDiscoverable).count();
        long profilesCompleted = users.stream().filter(User::isProfileCompleted).count();
        long verified = users.stream().filter(User::isVerified).count();
        rows.add(metric("Discoverable users", "Discoverable", "Yes", discoverable));
        rows.add(metric("Discoverable users", "Profile completed", "Yes", profilesCompleted));
        rows.add(metric("Discoverable users", "Verified", "Yes", verified));

        Map<String, Long> byCountry = users.stream()
                .filter(u -> u.getCountry() != null)
                .collect(Collectors.groupingBy(u -> u.getCountry().getName(), Collectors.counting()));
        byCountry.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(5)
                .forEach(e -> rows.add(metric("By country", "Country", e.getKey(), e.getValue())));

        Map<String, Long> byAccountType = users.stream()
                .collect(Collectors.groupingBy(u -> u.getAccountType().name(), Collectors.counting()));
        byAccountType.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .forEach(e -> rows.add(metric("By account type", "Account type", e.getKey(), e.getValue())));

        return rows;
    }

    private Map<String, Object> metric(String category, String filter, String value, long count) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("category", category);
        row.put("filter", filter);
        row.put("value", value);
        row.put("count", count);
        return row;
    }
}
