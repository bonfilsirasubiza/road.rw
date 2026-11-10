package com.roadnet.service.gmail;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.fail;

class GmailTokenStoreTest {

    @TempDir
    Path tempDir;

    private GmailTokenStore store(GmailInboxProperties props) {
        return new GmailTokenStore(props);
    }

    @Test
    void storesAndLoadsRefreshTokenFromFile() throws Exception {
        GmailInboxProperties props = new GmailInboxProperties();
        Path file = tempDir.resolve("nested").resolve("token");
        props.setTokenFile(file.toString());

        GmailTokenStore store = store(props);
        store.storeRefreshToken("  supersekrit  ");

        assertThat(Files.readString(file)).isEqualTo("supersekrit");
        assertThat(store.loadRefreshToken()).isEqualTo("supersekrit");
        assertThat(store.isAuthorized()).isTrue();
    }

    @Test
    void environmentTokenWinsOverFile() throws Exception {
        GmailInboxProperties props = new GmailInboxProperties();
        Path file = tempDir.resolve("token");
        Files.writeString(file, "from-file");
        props.setTokenFile(file.toString());
        props.setRefreshToken("from-env");

        assertThat(store(props).loadRefreshToken()).isEqualTo("from-env");
    }

    @Test
    void returnsNullWhenTokenFileMissing() {
        GmailInboxProperties props = new GmailInboxProperties();
        props.setTokenFile(tempDir.resolve("missing").toString());
        assertThat(store(props).loadRefreshToken()).isNull();
        assertThat(store(props).isAuthorized()).isFalse();
    }

    @Test
    void rejectsBlankToken() {
        GmailInboxProperties props = new GmailInboxProperties();
        props.setTokenFile(tempDir.resolve("t").toString());
        try {
            store(props).storeRefreshToken("   ");
            fail("Expected IllegalArgumentException");
        } catch (IllegalArgumentException ex) {
            assertThat(ex.getMessage()).contains("blank");
        }
    }
}