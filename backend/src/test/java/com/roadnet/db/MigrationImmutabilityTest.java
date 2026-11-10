package com.roadnet.db;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.zip.CRC32;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Guards one rule: a migration that has already been applied must never be edited.
 *
 * <p>Flyway stores a CRC32 checksum of each migration in {@code flyway_schema_history}
 * the first time it runs it. On every later startup it recomputes the checksum of the
 * file on the classpath and compares. If they differ, Flyway validation fails and the
 * whole application fails to start &mdash; the process exits and the host crash-loops.
 * Editing even a comment changes the checksum, so "it is only a comment" is not safe.
 *
 * <p>That is exactly the production incident this test exists to prevent: the
 * {@code ROAD.rw} brand sweep edited the header comment of {@code V1__baseline.sql}
 * after it had already been applied, so the deployed service failed Flyway validation
 * on startup with "Migration checksum mismatch for migration version 1".
 * See {@code docs/DEPLOYMENT-DIAGNOSIS.md}.
 *
 * <p>The expected values are the checksums recorded in {@code flyway_schema_history}
 * for the migrations that have shipped (V1..V{@value #HIGHEST_APPLIED_VERSION}). To change the
 * schema, add a NEW {@code V34__*.sql} (or higher) &mdash; never touch a file listed here.
 * Migrations newer than {@value #HIGHEST_APPLIED_VERSION} are ignored by this test, so adding
 * new ones never breaks it; only editing a listed one does.
 */
class MigrationImmutabilityTest {

    private static final int HIGHEST_APPLIED_VERSION = 33;

    /** version -> Flyway checksum recorded in flyway_schema_history. Frozen. */
    private static final Map<Integer, Integer> APPLIED_CHECKSUMS = Map.ofEntries(
            Map.entry(1, 1758729494),
            Map.entry(2, 660206835),
            Map.entry(3, -411928324),
            Map.entry(4, 1243140180),
            Map.entry(5, 21095617),
            Map.entry(6, -1493766816),
            Map.entry(7, 197190860),
            Map.entry(8, 1507075762),
            Map.entry(9, 1659829956),
            Map.entry(10, -295820996),
            Map.entry(11, 1085796777),
            Map.entry(12, 1228676581),
            Map.entry(13, 1193857073),
            Map.entry(14, 1374839002),
            Map.entry(15, 1002787761),
            Map.entry(16, -1877895721),
            Map.entry(17, -1197357855),
            Map.entry(18, 1509917425),
            Map.entry(19, -1759466546),
            Map.entry(20, 2073148131),
            Map.entry(21, -22867883),
            Map.entry(22, 2107444461),
            Map.entry(23, 532200688),
            Map.entry(24, -855553091),
            Map.entry(25, -1350325580),
            Map.entry(26, 138245080),
            Map.entry(27, -1372504780),
            Map.entry(28, 1899393973),
            Map.entry(29, -306155805),
            Map.entry(30, 840595703),
            Map.entry(31, -202717779),
            Map.entry(32, 256594333),
            Map.entry(33, 901455399)
    );

    private final PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();

    @Test
    void everyAppliedMigrationStillHasItsRecordedChecksum() throws Exception {
        for (Map.Entry<Integer, Integer> entry : APPLIED_CHECKSUMS.entrySet()) {
            int version = entry.getKey();
            Resource[] resources = resolver.getResources("classpath*:db/migration/V" + version + "__*.sql");

            assertThat(resources)
                    .as("V%d must still exist exactly once; it is recorded as applied", version)
                    .hasSize(1);

            int actual;
            try (InputStream in = resources[0].getInputStream()) {
                actual = FlywayChecksum.of(in);
            }

            assertThat(actual)
                    .as("V%d was edited after it was applied: its Flyway checksum changed from %d to %d, "
                                    + "which makes Spring Boot fail Flyway validation on startup. Never edit an "
                                    + "already-applied migration; add a new V%d__*.sql instead "
                                    + "(see docs/DEPLOYMENT-DIAGNOSIS.md).",
                            version, entry.getValue(), actual, HIGHEST_APPLIED_VERSION + 1)
                    .isEqualTo(entry.getValue());
        }
    }

    /** The exact CRC32 Flyway computes: line-by-line (line terminators removed), UTF-8 BOM skipped. */
    static final class FlywayChecksum {

        private FlywayChecksum() {
        }

        static int of(InputStream in) throws IOException {
            byte[] data = in.readAllBytes();
            int offset = 0;
            if (data.length >= 3
                    && (data[0] & 0xFF) == 0xEF
                    && (data[1] & 0xFF) == 0xBB
                    && (data[2] & 0xFF) == 0xBF) {
                offset = 3;
            }
            String text = new String(data, offset, data.length - offset, StandardCharsets.UTF_8);
            CRC32 crc32 = new CRC32();
            crc32.update(text.replaceAll("\\r\\n|\\r|\\n", "").getBytes(StandardCharsets.UTF_8));
            return (int) crc32.getValue();
        }
    }
}
