package com.roadnet.rewards.model;

public enum WalletLedgerKind {
    TOP_UP,
    CARD_SENT,
    CARD_RECEIVED,
    REDEMPTION,
    REFUND,
    PROFILE_LIKE,
    ADMIN_CREDIT,
    ADMIN_DEBIT,
    /** Paid photo-privacy fee. */
    PRIVACY_FEE,
    /** Platform-retained share of a gift (25% of the card value). */
    PLATFORM_FEE_EARNED,
    /** 20% platform fee withheld from a cash-out request. */
    WITHDRAWAL_FEE,
    /** Return of a reserved cash-out amount when a request is rejected or cancelled. */
    WITHDRAWAL_REFUND
}
