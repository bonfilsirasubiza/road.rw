package com.roadnet.config;

/**
 * Landing content is seeded by Flyway ({@code V46__landing_public_content.sql}).
 *
 * <p>This type is retained as the documented seam for future runtime seeding;
 * it intentionally has no component annotation so it cannot run a second,
 * conflicting seed on every boot.
 */
public final class LandingDataSeeder {

    private LandingDataSeeder() {
    }
}
