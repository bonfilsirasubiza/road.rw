package com.roadnet.dto.organization;

import java.math.BigDecimal;
import java.util.List;

public class OrganizationEarningsResponse {

    private BigDecimal totalGross;
    private BigDecimal totalFees;
    private BigDecimal totalNet;
    private String currency;
    private List<OrganizationEarningsPerProfile> perProfile;

    public BigDecimal getTotalGross() {
        return totalGross;
    }

    public void setTotalGross(BigDecimal totalGross) {
        this.totalGross = totalGross;
    }

    public BigDecimal getTotalFees() {
        return totalFees;
    }

    public void setTotalFees(BigDecimal totalFees) {
        this.totalFees = totalFees;
    }

    public BigDecimal getTotalNet() {
        return totalNet;
    }

    public void setTotalNet(BigDecimal totalNet) {
        this.totalNet = totalNet;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public List<OrganizationEarningsPerProfile> getPerProfile() {
        return perProfile;
    }

    public void setPerProfile(List<OrganizationEarningsPerProfile> perProfile) {
        this.perProfile = perProfile;
    }
}