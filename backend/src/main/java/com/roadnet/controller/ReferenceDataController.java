package com.roadnet.controller;

import com.roadnet.dto.CountryResponse;
import com.roadnet.dto.InterestResponse;
import com.roadnet.dto.LanguageResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Interest;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.InterestRepository;
import com.roadnet.repository.LanguageRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ReferenceDataController {

    private final CountryRepository countryRepository;
    private final InterestRepository interestRepository;
    private final LanguageRepository languageRepository;

    public ReferenceDataController(CountryRepository countryRepository,
                                   InterestRepository interestRepository,
                                   LanguageRepository languageRepository) {
        this.countryRepository = countryRepository;
        this.interestRepository = interestRepository;
        this.languageRepository = languageRepository;
    }

    @GetMapping("/countries")
    public List<CountryResponse> countries() {
        return countryRepository.findAll().stream()
                .map(c -> new CountryResponse(c.getId(), c.getName(), c.getCode(), c.getFlag(), c.getPhoneCode()))
                .sorted((a, b) -> a.name().compareToIgnoreCase(b.name()))
                .toList();
    }

    @GetMapping("/countries/search")
    public List<CountryResponse> searchCountries(@RequestParam(name = "q", required = false) String q) {
        if (q == null || q.isBlank()) {
            return countries();
        }
        return countryRepository.findByNameContainingIgnoreCaseOrderByNameAsc(q.trim()).stream()
                .map(c -> new CountryResponse(c.getId(), c.getName(), c.getCode(), c.getFlag(), c.getPhoneCode()))
                .toList();
    }

    @GetMapping("/interests")
    public List<InterestResponse> interests() {
        return interestRepository.findAllByOrderByNameAsc().stream()
                .map(i -> new InterestResponse(i.getId(), i.getName(), i.isCustom()))
                .toList();
    }

    @PostMapping("/interests")
    public InterestResponse createInterest(@RequestBody Map<String, String> body) {
        String name = body.get("name");
        if (name == null || name.isBlank()) {
            throw new ApiException("Interest name is required", HttpStatus.BAD_REQUEST);
        }
        name = name.trim();
        if (name.length() > 60) {
            throw new ApiException("Interest name must be at most 60 characters", HttpStatus.BAD_REQUEST);
        }
        if (interestRepository.existsByNameIgnoreCase(name)) {
            throw new ApiException("This interest already exists", HttpStatus.CONFLICT);
        }
        Interest saved = interestRepository.save(new Interest(name, true));
        return new InterestResponse(saved.getId(), saved.getName(), saved.isCustom());
    }

    @GetMapping("/languages")
    public List<LanguageResponse> languages(@RequestParam(name = "q", required = false) String q) {
        List<LanguageResponse> all = languageRepository.findAllByOrderByNameAsc().stream()
                .map(l -> new LanguageResponse(l.getId(), l.getName(), l.getCode()))
                .toList();
        if (q == null || q.isBlank()) {
            return all;
        }
        String needle = q.trim().toLowerCase();
        return all.stream()
                .filter(l -> l.name().toLowerCase().contains(needle))
                .toList();
    }
}