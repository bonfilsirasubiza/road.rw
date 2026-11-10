package com.roadnet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

public class WeightSetRequest {

    @NotBlank(message = "name is required")
    private String name;

    @NotNull(message = "weights are required")
    private Map<String, Object> weights;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Map<String, Object> getWeights() { return weights; }
    public void setWeights(Map<String, Object> weights) { this.weights = weights; }
}
