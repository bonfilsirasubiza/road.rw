package com.roadnet.controller;

import com.roadnet.dto.DiasporaMappingRequest;
import com.roadnet.dto.GeoModeRequest;
import com.roadnet.dto.TaxonomyRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.DiscoveryService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','TRUST_SAFETY_MODERATOR','CONTENT_MODERATOR')")
public class DiscoveryController {

    private final DiscoveryService discoveryService;

    public DiscoveryController(DiscoveryService discoveryService) {
        this.discoveryService = discoveryService;
    }

    // ---- Geo modes ----

    @GetMapping("/discovery/geo-modes")
    public ResponseEntity<List<Map<String, Object>>> geoModes() {
        return ResponseEntity.ok(discoveryService.listGeoModes());
    }

    @PutMapping("/discovery/geo-modes")
    public ResponseEntity<Map<String, Object>> updateGeoMode(@Valid @RequestBody GeoModeRequest request, HttpServletRequest http) {
        return ResponseEntity.ok(discoveryService.updateGeoMode(currentAdminId(), request, http.getRemoteAddr()));
    }

    // ---- Taxonomy ----

    @GetMapping("/taxonomy/{type}")
    public ResponseEntity<List<Map<String, Object>>> listTaxonomy(@PathVariable String type) {
        return ResponseEntity.ok(discoveryService.listTaxonomy(type));
    }

    @PostMapping("/taxonomy/{type}")
    public ResponseEntity<Map<String, Object>> createTaxonomy(@PathVariable String type, @Valid @RequestBody TaxonomyRequest request) {
        return ResponseEntity.ok(discoveryService.createTaxonomy(type, request));
    }

    @PutMapping("/taxonomy/{type}/{id}")
    public ResponseEntity<Map<String, Object>> updateTaxonomy(@PathVariable String type, @PathVariable Long id, @Valid @RequestBody TaxonomyRequest request) {
        return ResponseEntity.ok(discoveryService.updateTaxonomy(type, id, request));
    }

    @DeleteMapping("/taxonomy/{type}/{id}")
    public ResponseEntity<Map<String, String>> deactivateTaxonomy(@PathVariable String type, @PathVariable Long id) {
        discoveryService.deactivateTaxonomy(type, id);
        return ResponseEntity.ok(Map.of("action", "DEACTIVATED"));
    }

    @GetMapping("/discovery/taxonomy")
    public ResponseEntity<Map<String, Object>> taxonomyShell() {
        return ResponseEntity.ok(discoveryService.listTaxonomyShell());
    }

    // ---- Diaspora mappings ----

    @GetMapping("/discovery/diaspora-mappings")
    public ResponseEntity<List<Map<String, Object>>> diasporaMappings() {
        return ResponseEntity.ok(discoveryService.listDiasporaMappings());
    }

    @PostMapping("/discovery/diaspora-mappings")
    public ResponseEntity<Map<String, Object>> createDiasporaMapping(@Valid @RequestBody DiasporaMappingRequest request, HttpServletRequest http) {
        return ResponseEntity.ok(discoveryService.createDiasporaMapping(currentAdminId(), request, http.getRemoteAddr()));
    }

    @DeleteMapping("/discovery/diaspora-mappings/{id}")
    public ResponseEntity<Map<String, String>> deleteDiasporaMapping(@PathVariable Long id, HttpServletRequest http) {
        return ResponseEntity.ok(discoveryService.deleteDiasporaMapping(currentAdminId(), id, http.getRemoteAddr()));
    }

    // ---- Search metrics ----

    @GetMapping("/discovery/search-metrics")
    public ResponseEntity<List<Map<String, Object>>> searchMetrics() {
        return ResponseEntity.ok(discoveryService.searchMetrics());
    }

    private Long currentAdminId() {
        User admin = CurrentUser.get();
        if (admin == null) {
            throw new ApiException("Not authenticated", HttpStatus.UNAUTHORIZED);
        }
        return admin.getId();
    }
}
