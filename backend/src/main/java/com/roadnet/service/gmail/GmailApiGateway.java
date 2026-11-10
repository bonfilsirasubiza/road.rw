package com.roadnet.service.gmail;

import com.roadnet.dto.GmailMessageSummary;

import java.io.IOException;
import java.util.List;

/**
 * Thin read-only gateway to the Gmail API. Implementations must never reveal
 * credentials or tokens in exceptions or return values.
 */
public interface GmailApiGateway {

    /** Lists the most recent inbox messages (metadata + snippet only). */
    List<GmailMessageSummary> listRecent(int max) throws IOException;

    /** Fetches a single inbox message summary by id. */
    GmailMessageSummary get(String id) throws IOException;

    /** Builds the Google consent URL using the minimum gmail.readonly scope. */
    String authorizationUrl();

    /**
     * Builds the Google consent URL (loopback redirect) including a CSRF
     * {@code state} whose value must come back unchanged with the code.
     */
    String authorizationUrl(String state);

    /**
     * Exchanges an authorization code for a refresh token.
     *
     * @return the refresh token (a secret; callers must store it securely)
     */
    String exchangeCode(String code) throws IOException;
}