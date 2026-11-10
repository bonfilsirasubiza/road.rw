package com.roadnet.dto.provider;

import java.math.BigDecimal;

public class PayoutResponse {

    private Long id;
    private BigDecimal amount;
    private String currency;
    private String status;
    private String requestedAt;
    private String paidOutAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getRequestedAt() {
        return requestedAt;
    }

    public void setRequestedAt(String requestedAt) {
        this.requestedAt = requestedAt;
    }

    public String getPaidOutAt() {
        return paidOutAt;
    }

    public void setPaidOutAt(String paidOutAt) {
        this.paidOutAt = paidOutAt;
    }
}