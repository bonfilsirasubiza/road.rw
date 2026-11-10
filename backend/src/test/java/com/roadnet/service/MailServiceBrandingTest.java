package com.roadnet.service;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Phase 2: every HTML email must carry the Phase 1 brand mark as an inline CID
 * image so it renders in clients (Gmail) that block hosted images.
 */
class MailServiceBrandingTest {

    private MailService newService(JavaMailSender sender) {
        MailService service = new MailService(sender);
        ReflectionTestUtils.setField(service, "enabled", true);
        ReflectionTestUtils.setField(service, "from", "no-reply@roadnet.test");
        ReflectionTestUtils.setField(service, "fromName", "ROAD.rw");
        ReflectionTestUtils.setField(service, "frontendUrl", "http://localhost:5173");
        return service;
    }

    @Test
    void htmlEmailsEmbedTheBrandLogoInline() throws Exception {
        JavaMailSender sender = mock(JavaMailSender.class);
        MimeMessage message = new MimeMessage((Session) null);
        when(sender.createMimeMessage()).thenReturn(message);

        MailService service = newService(sender);

        assertEquals("sent", service.sendTestCode("tester@example.com"));
        verify(sender).send(message);

        message.saveChanges();
        assertTrue(message.getContentType().toLowerCase().contains("multipart"),
                "expected a multipart message, was " + message.getContentType());

        MimeMultipart multipart = (MimeMultipart) message.getContent();
        MediaFlags flags = inspect(multipart);

        assertTrue(flags.htmlReferencesCid, "HTML body should reference the inline logo via cid:roadnet-logo");
        assertTrue(flags.carriesPng, "message should carry the inline brand logo image part");
    }

    private static final class MediaFlags {
        boolean htmlReferencesCid;
        boolean carriesPng;
    }

    private MediaFlags inspect(MimeMultipart multipart) throws Exception {
        MediaFlags flags = new MediaFlags();
        for (int i = 0; i < multipart.getCount(); i++) {
            var part = multipart.getBodyPart(i);
            String contentType = part.getContentType().toLowerCase();
            if (contentType.startsWith("multipart/")) {
                MediaFlags nested = inspect((MimeMultipart) part.getContent());
                flags.htmlReferencesCid |= nested.htmlReferencesCid;
                flags.carriesPng |= nested.carriesPng;
            } else if (contentType.startsWith("text/html")) {
                flags.htmlReferencesCid |= ((String) part.getContent()).contains("cid:roadnet-logo");
            } else if (contentType.startsWith("image/png")) {
                flags.carriesPng = true;
            }
        }
        return flags;
    }
}
