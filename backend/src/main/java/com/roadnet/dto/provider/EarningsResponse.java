package com.roadnet.dto.provider;

import java.math.BigDecimal;
import java.util.List;

public class EarningsResponse {

    private BigDecimal availableBalance;
    private BigDecimal totalGross;
    private BigDecimal totalFees;
    private BigDecimal totalPaidOut;
    private String currency;
    private List<PayoutResponse> payouts;

    public BigDecimal getAvailableBalance() {
        return availableBalance;
    }

    public void setAvailableBalance(BigDecimal availableBalance) {
        this.availableBalance = availableBalance;
    }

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

    public BigDecimal getTotalPaidOut() {
        return totalPaidOut;
    }

    public void setTotalPaidOut(BigDecimal totalPaidOut) {
        this.totalPaidOut = totalPaidOut;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public List<PayoutResponse> getPayouts() {
        return payouts;
    }

    public void setPayouts(List<PayoutResponse> payouts) {
        this.payouts = payouts;
    }
}