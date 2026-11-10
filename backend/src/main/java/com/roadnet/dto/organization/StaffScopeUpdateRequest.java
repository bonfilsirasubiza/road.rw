package com.roadnet.dto.organization;

import java.util.List;

public class StaffScopeUpdateRequest {

    private List<Long> scopedProviderIds;

    public List<Long> getScopedProviderIds() {
        return scopedProviderIds;
    }

    public void setScopedProviderIds(List<Long> scopedProviderIds) {
        this.scopedProviderIds = scopedProviderIds;
    }
}