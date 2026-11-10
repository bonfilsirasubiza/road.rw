package com.roadnet.event;

public record WalletBalanceChanged(Long userId, Long balanceMinor, Long pointsBalance) {}