package com.roadnet.wallet;

/** The provider refused or could not be reached. Never swallowed: money must be traceable. */
public class WalletProviderException extends RuntimeException {

    public WalletProviderException(String message) {
        super(message);
    }

    public WalletProviderException(String message, Throwable cause) {
        super(message, cause);
    }
}