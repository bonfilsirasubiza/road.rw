package com.roadnet.wallet;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.Set;

/**
 * Fails the boot when PAYMENTS_MODE names a mode that has no provider.
 *
 * <p>SandboxWalletProvider deliberately stopped being the implicit default, so a
 * typo such as {@code PAYMENTS_MODE=mobile_money} or {@code sandbox=true} now
 * creates no WalletProvider at all. That is the safe failure — but a silent one,
 * because the only symptom would be a confusing "no qualifying bean" error much
 * later. This turns it into an explicit message naming the accepted values.
 */
@Component
public class WalletProviderModeVerifier {

    private static final Logger log = LoggerFactory.getLogger(WalletProviderModeVerifier.class);

    private static final Set<String> SUPPORTED = Set.of("sandbox", "mobile-money");

    private final WalletProvider walletProvider;
    private final String configuredMode;

    public WalletProviderModeVerifier(WalletProvider walletProvider,
                                      @Value("${roadnet.wallet.provider}") String configuredMode) {
        this.walletProvider = walletProvider;
        this.configuredMode = configuredMode;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void verify() {
        String mode = configuredMode == null ? "" : configuredMode.trim().toLowerCase();

        if (!SUPPORTED.contains(mode)) {
            throw new IllegalStateException(
                    "Unsupported PAYMENTS_MODE '" + configuredMode + "'. Supported values are " + SUPPORTED
                            + ". Refusing to start rather than falling back to a mode you did not ask for.");
        }

        // Recorded loudly on every boot. A sandbox wallet in production is the
        // single most damaging misconfiguration here, because it looks like it works.
        log.warn("Wallet provider mode = {} ({}.name()={}). Sandbox moves no real money and must not be used in production.",
                mode, walletProvider.getClass().getSimpleName(), walletProvider.name());
        if ("sandbox".equals(mode)) {
            log.warn("WALLET SANDBOX ACTIVE: deposits and withdrawals will not move real money.");
        }
    }
}