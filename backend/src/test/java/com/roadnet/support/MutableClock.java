package com.roadnet.support;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

/**
 * A {@link Clock} whose "now" the test controls.
 *
 * <p>Replaces {@code Clock.systemUTC()} in the test context so that time-based
 * business rules (OTP TTLs, subscription expiry, cooldown windows, request
 * deadlines) can be advanced deterministically instead of with
 * {@code Thread.sleep}. It is reset to its start instant before every test by
 * {@link AbstractIntegrationTest}.
 */
public class MutableClock extends Clock {

    /** A fixed, unmistakable reference instant used as the default test "now". */
    public static final Instant DEFAULT_INSTANT = Instant.parse("2026-01-01T00:00:00Z");

    private volatile Instant instant;
    private final ZoneId zone;

    public MutableClock(Instant instant, ZoneId zone) {
        this.instant = instant;
        this.zone = zone;
    }

    public static MutableClock startingAtDefault() {
        return new MutableClock(DEFAULT_INSTANT, ZoneOffset.UTC);
    }

    /** Restores the reference instant; called before each test. */
    public void reset() {
        this.instant = DEFAULT_INSTANT;
    }

    public void set(Instant newInstant) {
        this.instant = newInstant;
    }

    public void advance(Duration duration) {
        this.instant = this.instant.plus(duration);
    }

    public void rewind(Duration duration) {
        this.instant = this.instant.minus(duration);
    }

    @Override
    public Instant instant() {
        return instant;
    }

    @Override
    public ZoneId getZone() {
        return zone;
    }

    @Override
    public Clock withZone(ZoneId newZone) {
        return new MutableClock(instant, newZone);
    }
}
