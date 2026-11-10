package com.roadnet.support;

import com.roadnet.model.User;
import com.roadnet.model.enums.AccountType;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.repository.UserRepository;

import java.util.concurrent.atomic.AtomicLong;

/**
 * Builds and persists well-formed entities for tests.
 *
 * <p>Everything gets a unique suffix so tests never collide on the unique
 * constraints ({@code username}, {@code email}) and do not need to clean up
 * between cases. Extend this as new domains need fixtures.
 */
public class TestDataFactory {

    private static final AtomicLong SEQUENCE = new AtomicLong();

    /** A valid BCrypt hash; token-based tests never actually authenticate with it. */
    private static final String UNUSED_PASSWORD_HASH =
            "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

    private final UserRepository users;

    public TestDataFactory(UserRepository users) {
        this.users = users;
    }

    public String uniqueSuffix() {
        return System.nanoTime() + "-" + SEQUENCE.incrementAndGet();
    }

    /** A transient, valid {@link User} with role {@code USER}. Not yet persisted. */
    public User newUser() {
        return newUser(Role.USER);
    }

    /** A transient, valid {@link User} with the given role. Not yet persisted. */
    public User newUser(Role role) {
        String suffix = uniqueSuffix();
        User user = new User();
        user.setUsername("t" + suffix);
        user.setEmail("t" + suffix + "@test.roadnet.local");
        user.setPasswordHash(UNUSED_PASSWORD_HASH);
        user.setDisplayName("Test User " + suffix);
        user.setAccountType(AccountType.INDIVIDUAL);
        user.setRole(role);
        user.setStatus(UserStatus.ACTIVE);
        user.setVerified(true);
        return user;
    }

    public User persist(User user) {
        return users.save(user);
    }

    /** Convenience: build and persist a user with the given role in one call. */
    public User createUser(Role role) {
        return persist(newUser(role));
    }

    public User createUser() {
        return persist(newUser(Role.USER));
    }
}
