package com.roadnet.rewards.model;

import com.roadnet.model.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "wallet_ledger_entries")
public class WalletLedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private WalletLedgerKind kind;

    /** Signed: positive credit, negative debit. */
    @Column(nullable = false)
    private long delta;

    @Column(nullable = false)
    private long balance;

    @Column(length = 255)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private com.roadnet.model.enums.TransactionStatus status = com.roadnet.model.enums.TransactionStatus.COMPLETED;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public WalletLedgerEntry() {}

    public WalletLedgerEntry(User user, long delta, long balance, WalletLedgerKind kind, String description) {
        this.user = user;
        this.delta = delta;
        this.balance = balance;
        this.kind = kind;
        this.description = description;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public WalletLedgerKind getKind() { return kind; }
    public long getDelta() { return delta; }
    public long getBalance() { return balance; }
    public String getDescription() { return description; }
    public com.roadnet.model.enums.TransactionStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setUser(User user) { this.user = user; }
    public void setKind(WalletLedgerKind kind) { this.kind = kind; }
    public void setDelta(long delta) { this.delta = delta; }
    public void setBalance(long balance) { this.balance = balance; }
    public void setDescription(String description) { this.description = description; }
    public void setStatus(com.roadnet.model.enums.TransactionStatus status) { this.status = status; }
}