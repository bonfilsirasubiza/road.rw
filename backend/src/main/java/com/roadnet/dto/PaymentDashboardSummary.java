package com.roadnet.dto;

import java.math.BigDecimal;

public class PaymentDashboardSummary {
    private BigDecimal totalRevenue;
    private BigDecimal pendingPayouts;
    private BigDecimal paidThisMonth;
    private BigDecimal totalRefunds;
    private long completedTransactions;
    private long pendingTransactions;
    private long failedTransactions;

    public PaymentDashboardSummary() {}

    public PaymentDashboardSummary(BigDecimal totalRevenue, BigDecimal pendingPayouts,
                                   BigDecimal paidThisMonth, BigDecimal totalRefunds,
                                   long completedTransactions, long pendingTransactions,
                                   long failedTransactions) {
        this.totalRevenue = totalRevenue;
        this.pendingPayouts = pendingPayouts;
        this.paidThisMonth = paidThisMonth;
        this.totalRefunds = totalRefunds;
        this.completedTransactions = completedTransactions;
        this.pendingTransactions = pendingTransactions;
        this.failedTransactions = failedTransactions;
    }

    public BigDecimal getTotalRevenue() { return totalRevenue; }
    public void setTotalRevenue(BigDecimal totalRevenue) { this.totalRevenue = totalRevenue; }
    public BigDecimal getPendingPayouts() { return pendingPayouts; }
    public void setPendingPayouts(BigDecimal pendingPayouts) { this.pendingPayouts = pendingPayouts; }
    public BigDecimal getPaidThisMonth() { return paidThisMonth; }
    public void setPaidThisMonth(BigDecimal paidThisMonth) { this.paidThisMonth = paidThisMonth; }
    public BigDecimal getTotalRefunds() { return totalRefunds; }
    public void setTotalRefunds(BigDecimal totalRefunds) { this.totalRefunds = totalRefunds; }
    public long getCompletedTransactions() { return completedTransactions; }
    public void setCompletedTransactions(long completedTransactions) { this.completedTransactions = completedTransactions; }
    public long getPendingTransactions() { return pendingTransactions; }
    public void setPendingTransactions(long pendingTransactions) { this.pendingTransactions = pendingTransactions; }
    public long getFailedTransactions() { return failedTransactions; }
    public void setFailedTransactions(long failedTransactions) { this.failedTransactions = failedTransactions; }
}
