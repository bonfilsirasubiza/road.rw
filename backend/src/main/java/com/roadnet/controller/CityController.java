package com.roadnet.controller;

import com.roadnet.dto.CityResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.City;
import com.roadnet.model.Country;
import com.roadnet.repository.CityRepository;
import com.roadnet.repository.CountryRepository;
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
@RequestMapping("/api/cities")
public class CityController {

    private final CityRepository cityRepository;
    private final CountryRepository countryRepository;

    public CityController(CityRepository cityRepository, CountryRepository countryRepository) {
        this.cityRepository = cityRepository;
        this.countryRepository = countryRepository;
    }

    @GetMapping("/by-country")
    public List<CityResponse> citiesByCountry(@RequestParam(name = "countryId") Long countryId) {
        return cityRepository.findByCountryIdOrderByNameAsc(countryId).stream()
                .map(c -> new CityResponse(c.getId(), c.getName(), c.getCountry().getId(), c.getCountry().getName()))
                .toList();
    }

    @GetMapping("/search")
    public List<CityResponse> searchCities(@RequestParam(name = "countryId") Long countryId,
                                           @RequestParam(name = "q", required = false) String q) {
        if (q == null || q.isBlank()) {
            return citiesByCountry(countryId);
        }
        return cityRepository.findByCountryIdAndNameContainingIgnoreCaseOrderByNameAsc(countryId, q.trim()).stream()
                .map(c -> new CityResponse(c.getId(), c.getName(), c.getCountry().getId(), c.getCountry().getName()))
                .toList();
    }

    @PostMapping
    public CityResponse createCity(@RequestBody Map<String, String> body) {
        String name = body.get("name");
        String countryIdRaw = body.get("countryId");
        if (name == null || name.isBlank()) {
            throw new ApiException("City name is required", HttpStatus.BAD_REQUEST);
        }
        if (countryIdRaw == null) {
            throw new ApiException("countryId is required", HttpStatus.BAD_REQUEST);
        }
        Long countryId;
        try {
            countryId = Long.parseLong(countryIdRaw);
        } catch (NumberFormatException e) {
            throw new ApiException("countryId must be a number", HttpStatus.BAD_REQUEST);
        }
        Country country = countryRepository.findById(countryId)
                .orElseThrow(() -> new ApiException("Country not found", HttpStatus.NOT_FOUND));
        name = name.trim();
        if (name.length() > 100) {
            throw new ApiException("City name must be at most 100 characters", HttpStatus.BAD_REQUEST);
        }
        if (cityRepository.existsByNameIgnoreCaseAndCountryId(name, countryId)) {
            throw new ApiException("This city already exists for the selected country", HttpStatus.CONFLICT);
        }
        City saved = cityRepository.save(new City(name, country));
        return new CityResponse(saved.getId(), saved.getName(), country.getId(), country.getName());
    }
}
