package com.roadnet.security;

import com.roadnet.model.User;
import com.roadnet.model.enums.UserStatus;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The "may this account use protected areas" predicate.
 *
 * <p>This is the rule the chat WebSocket authenticates with, because it runs
 * outside the servlet filter chain. It previously rejected only DELETED, so a
 * SUSPENDED or BANNED member could keep an open socket and send frames after
 * REST had already refused them — and a null status was treated as ENABLED,
 * which is the wrong direction for a failure.
 */
class SecurityUserTest {

    @Test
    void activeAndPendingAccountsMayAuthenticate() {
        assertThat(SecurityUser.isAccessAllowed(UserStatus.ACTIVE)).isTrue();
        assertThat(SecurityUser.isAccessAllowed(UserStatus.PENDING)).isTrue();
    }

    @Test
    void restrictedAccountsMayNotAuthenticate() {
        assertThat(SecurityUser.isAccessAllowed(UserStatus.SUSPENDED)).isFalse();
        assertThat(SecurityUser.isAccessAllowed(UserStatus.BANNED)).isFalse();
        assertThat(SecurityUser.isAccessAllowed(UserStatus.DELETED)).isFalse();
    }

    @Test
    void anUnknownStatusIsDeniedRatherThanGranted() {
        assertThat(SecurityUser.isAccessAllowed(null))
                .as("the column is NOT NULL so this is unreachable from the database, but an "
                        + "authentication predicate must not grant access on a value it did not "
                        + "understand")
                .isFalse();
    }

    @Test
    void principalReportsDisabledWhenTheAccountIsRestricted() {
        User user = new User();
        user.setStatus(UserStatus.SUSPENDED);
        assertThat(new SecurityUser(user).isEnabled()).isFalse();

        user.setStatus(UserStatus.ACTIVE);
        assertThat(new SecurityUser(user).isEnabled()).isTrue();
    }

    @Test
    void revokeSessionsInvalidatesAlreadyIssuedTokens() {
        User user = new User();
        int before = user.getTokenVersion();

        user.revokeSessions();

        assertThat(user.getTokenVersion())
                .as("both the HTTP filter and the chat socket compare this counter against the token "
                        + "claim, so a suspend that does not increment it leaves live tokens working "
                        + "until they expire on their own")
                .isEqualTo(before + 1);
    }
}