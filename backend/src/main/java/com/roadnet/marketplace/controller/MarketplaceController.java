package com.roadnet.marketplace.controller;

import com.roadnet.marketplace.model.MarketplaceCategory;
import com.roadnet.marketplace.service.MarketplaceService;
import com.roadnet.model.User;
import com.roadnet.security.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@RestController("roadMarketplaceController")
@RequestMapping("/api/marketplace")
public class MarketplaceController {

    private final MarketplaceService marketplace;

    public MarketplaceController(MarketplaceService marketplace) {
        this.marketplace = marketplace;
    }

    @GetMapping
    public List<Map<String, Object>> list(@RequestParam(required = false) MarketplaceCategory category,
                                          @RequestParam(required = false) String city) {
        return marketplace.list(category, city);
    }

    @GetMapping("/categories")
    public List<Map<String, String>> categories() {
        return Stream.of(MarketplaceCategory.values())
                .map(c -> Map.of("key", c.name(), "label", c.getLabel()))
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public Map<String, Object> detail(@PathVariable Long id) {
        return marketplace.detail(id);
    }

    @PostMapping("/{id}/redeem")
    public Map<String, Object> redeem(@PathVariable Long id) {
        return marketplace.redeem(uid(), id);
    }

    @GetMapping("/mine")
    public List<Map<String, Object>> mine() {
        return marketplace.myVouchers(uid());
    }

    @GetMapping("/provider/my")
    public List<Map<String, Object>> providerList() {
        return marketplace.providerList(uid());
    }

    @PostMapping("/provider")
    public Map<String, Object> providerCreate(@RequestBody Map<String, Object> body) {
        return marketplace.providerCreate(uid(), body);
    }

    private Long uid() {
        User u = CurrentUser.get();
        return u == null ? null : u.getId();
    }
}