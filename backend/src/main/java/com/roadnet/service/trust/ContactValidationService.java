package com.roadnet.service.trust;

import com.roadnet.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import javax.naming.NamingEnumeration;
import javax.naming.NamingException;
import javax.naming.directory.Attribute;
import javax.naming.directory.Attributes;
import javax.naming.directory.InitialDirContext;
import java.util.Arrays;
import java.util.Hashtable;
import java.util.List;
import java.util.Map;

/**
 * Real-world contact validation, performed on the official/public layer:
 * <ul>
 *   <li><b>Email</b> – RFC-ish format, then a DNS <code>MX</code> lookup against the
 *       domain&rsquo;s public nameservers plus a disposable/throwaway domain blocklist.
 *       A mailbox on a domain that has no MX records cannot exist in real life, so the
 *       address is rejected instead of just taking the literal string at face value.</li>
 *   <li><b>Phone</b> – E.164 shape, the country dial code from the official numbering
 *       plan (already seeded in the Country catalogue) and national-significant-digit
 *       ranges per ITU recommendation.</li>
 * </ul>
 * The MX check is intentionally fail-open on infrastructure errors (offline dev,
 * firewalled DNS) so the platform never bricks signup because of its own network.
 */
@Service
public class ContactValidationService {

    private static final Logger log = LoggerFactory.getLogger(ContactValidationService.class);

    private static final List<String> DISPOSABLE_DOMAINS = List.of(
            "mailinator.com", "guerrillamail.com", "guerrillamail.net", "sharklasers.com", "grr.la",
            "yopmail.com", "yopmail.fr", "yopmail.net", "temp-mail.org", "temps-mail.com",
            "throwaway.email", "10minutemail.com", "10minutemail.net", "tempmail.com", "tempmail.net",
            "trashmail.com", "trashmail.me", "mailnator.com", "getnada.com", "maildrop.cc",
            "mailnesia.com", "temporary-mail.net", "dispostable.com", "spamgourmet.com",
            "mailcatch.com", "mailexpire.com", "mytemp.email", "emailfake.com", "emltmp.com",
            "fakemail.net", "gmx.co", "notmailinator.com", "mailforspam.com", "mt2009.com",
            "dump-mail.com", "mailnull.com", "meltmail.com", "punkaddress.com", "spambox.us",
            "spamherelots.com", "mailmetrash.com", "0815.ru", "mintemail.com", "moakt.com",
            "estudytest.com", "askmailbox.com", "fakeinbox.com", "fakemailgenerator.com",
            "inboxbear.com", "jobposts.net", "luxusmail.org", "mailmoat.com", "maskedmails.com",
            "mintemail.net", "nwytg.net", "oneoffemail.com", "pincoot.com", "s0ny.net",
            "spamfree.eu", "tempinbox.com", "thankyou2010.com", "thexyz.ca", "topmailings.com",
            "tyldd.com", "uacro.com", "zippymail.info");

    /** ISO-2 → [minNationalDigits, maxNationalDigits] per the ITU national numbering plan. */
    private static final Map<String, int[]> NATIONAL_DIGITS = Map.ofEntries(
            Map.entry("RW", new int[]{8, 9}),
            Map.entry("BI", new int[]{8, 8}),
            Map.entry("KE", new int[]{9, 10}),
            Map.entry("UG", new int[]{9, 9}),
            Map.entry("TZ", new int[]{9, 9}),
            Map.entry("ET", new int[]{9, 9}),
            Map.entry("NG", new int[]{10, 10}),
            Map.entry("GH", new int[]{9, 9}),
            Map.entry("ZA", new int[]{9, 9}),
            Map.entry("ZM", new int[]{9, 9}),
            Map.entry("MW", new int[]{9, 9}),
            Map.entry("MZ", new int[]{9, 9}),
            Map.entry("AO", new int[]{9, 9}),
            Map.entry("CM", new int[]{9, 9}),
            Map.entry("CD", new int[]{9, 9}),
            Map.entry("CG", new int[]{9, 9}),
            Map.entry("SN", new int[]{9, 9}),
            Map.entry("ML", new int[]{8, 8}),
            Map.entry("BF", new int[]{8, 8}),
            Map.entry("GN", new int[]{9, 9}),
            Map.entry("MG", new int[]{9, 9}),
            Map.entry("TG", new int[]{8, 8}),
            Map.entry("BJ", new int[]{8, 11}),
            Map.entry("CI", new int[]{8, 10}),
            Map.entry("NE", new int[]{9, 9}),
            Map.entry("TD", new int[]{8, 8}),
            Map.entry("MR", new int[]{8, 8}),
            Map.entry("GA", new int[]{8, 8}),
            Map.entry("US", new int[]{10, 10}),
            Map.entry("CA", new int[]{10, 10}),
            Map.entry("GB", new int[]{10, 10}),
            Map.entry("FR", new int[]{9, 9}),
            Map.entry("BE", new int[]{8, 9}),
            Map.entry("DE", new int[]{6, 11}),
            Map.entry("IT", new int[]{6, 11}),
            Map.entry("ES", new int[]{9, 9}),
            Map.entry("NL", new int[]{9, 9}),
            Map.entry("IN", new int[]{10, 10}),
            Map.entry("AE", new int[]{9, 9}),
            Map.entry("QA", new int[]{8, 8}),
            Map.entry("SA", new int[]{9, 9}),
            Map.entry("EG", new int[]{8, 10}),
            Map.entry("MA", new int[]{9, 9}),
            Map.entry("TN", new int[]{8, 8}),
            Map.entry("DZ", new int[]{9, 9}));

    private final boolean mxCheckEnabled;

    /** MX results are cached per domain so DNS latency does not hit every signup. */
    private static final long MX_CACHE_TTL_MS = 60L * 60 * 1000;
    private static final int MX_CACHE_MAX = 4000;
    private final Map<String, MxCacheEntry> mxCache = new java.util.concurrent.ConcurrentHashMap<>();

    private static final class MxCacheEntry {
        final boolean mxOk;
        final long expiresAt;
        MxCacheEntry(boolean mxOk) {
            this.mxOk = mxOk;
            this.expiresAt = System.currentTimeMillis() + MX_CACHE_TTL_MS;
        }
    }

    public ContactValidationService(@Value("${roadnet.trust.email-mx-check:true}") boolean mxCheckEnabled) {
        this.mxCheckEnabled = mxCheckEnabled;
    }

    // ------------------------------------------------------------------ email

    /** Returns an explanatory message when the email is not a real mailbox, else {@code null}. */
    public String emailProblem(String email) {
        if (email == null || email.isBlank()) {
            return "Email is required";
        }
        String e = email.trim().toLowerCase();
        if (e.length() > 254) {
            return "Email is too long";
        }
        int at = e.indexOf('@');
        if (at <= 0 || at != e.lastIndexOf('@')) {
            return "Enter a valid email address";
        }
        String local = e.substring(0, at);
        String domain = e.substring(at + 1);
        if (local.length() > 64 || domain.length() < 4 || domain.length() > 253
                || !domain.matches("[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+")) {
            return "Enter a valid email address";
        }
        String base = baseDomain(domain);
        if (DISPOSABLE_DOMAINS.contains(base)) {
            return "This looks like a disposable email address. Please use a real email provider.";
        }
        if (DISPOSABLE_DOMAINS.contains(domain)) {
            return "This looks like a disposable email address. Please use a real email provider.";
        }
        if (mxCheckEnabled && !hasMx(domain)) {
            return "This email domain cannot receive mail. Please use a real, working email address.";
        }
        return null;
    }

    public void requireRealEmail(String email, String context) {
        String problem = emailProblem(email);
        if (problem != null) {
            log.warn("[{}] rejected unreal email '{}': {}", context, email, problem);
            throw new ApiException(problem, HttpStatus.BAD_REQUEST);
        }
    }

    private String baseDomain(String domain) {
        String[] labels = domain.split("\\.");
        if (labels.length <= 2) {
            return domain;
        }
        String lastTwo = labels[labels.length - 2] + "." + labels[labels.length - 1];
        if (labels[labels.length - 2].matches("(co|com|org|net|gov|ac|edu|ne|go|or|me|tv)") && labels.length >= 3) {
            return labels[labels.length - 3] + "." + lastTwo;
        }
        return lastTwo;
    }

    private boolean hasMx(String domain) {
        MxCacheEntry cached = mxCache.get(domain);
        if (cached != null && cached.expiresAt > System.currentTimeMillis()) {
            return cached.mxOk;
        }
        boolean found = lookupMx(domain);
        if (mxCache.size() < MX_CACHE_MAX) {
            mxCache.put(domain, new MxCacheEntry(found));
        }
        return found;
    }

    private boolean lookupMx(String domain) {
        try {
            Hashtable<String, String> env = new Hashtable<>();
            env.put("java.naming.factory.initial", "com.sun.jndi.dns.DnsContextFactory");
            InitialDirContext ctx = new InitialDirContext(env);
            try {
                Attributes attrs = ctx.getAttributes(domain, new String[]{"MX"});
                boolean found = attrs != null && attrs.get("MX") != null;
                log.debug("[mail-check] domain '{}' has MX: {}", domain, found);
                return found;
            } finally {
                ctx.close();
            }
        } catch (NamingException ex) {
            String msg = String.valueOf(ex.getMessage()).toLowerCase();
            boolean noSuchDomain = msg.contains("nxdomain") || msg.contains("no_such_object")
                    || msg.contains("error 3") || msg.contains("nodata");
            if (noSuchDomain) {
                log.debug("[mail-check] domain '{}' does not resolve/mail: {}", domain, msg);
                return false;
            }
            log.warn("[mail-check] DNS unreachable for '{}' (fail-open): {}", domain, msg);
            return true;
        } catch (RuntimeException ex) {
            log.warn("[mail-check] error for '{}' (fail-open): {}", domain, ex.getMessage());
            return true;
        }
    }

    // ------------------------------------------------------------------ phone

    /**
     * Returns an explanatory message when the phone is not a plausible real-world number,
     * else {@code null}. {@code dialCode} and {@code iso2} repeat the country's official
     * values from the Country catalogue (may be null when unknown).
     */
    public String phoneProblem(String phone, String dialCode, String iso2) {
        if (phone == null || phone.isBlank()) {
            return "Phone number is required";
        }
        String p = phone.trim().replaceAll("[\\s()-]", "");
        if (!p.matches("^\\+[1-9][0-9]{6,14}$")) {
            return "Enter a full phone number using the +country code format (e.g. +250 7xx xxx xxx)";
        }
        String national = p.substring(1);
        if (dialCode != null && !dialCode.isBlank()) {
            String dial = dialCode.replaceAll("^\\+", "");
            if (!national.startsWith(dial)) {
                return "The number does not match the " + iso2 + " dialing code +" + dial + ".";
            }
            String subscriber = national.substring(dial.length());
            int[] range = iso2 == null ? null : NATIONAL_DIGITS.get(iso2.toUpperCase());
            if (range != null) {
                if (!subscriber.matches("[0-9]{" + range[0] + "," + range[1] + "}")) {
                    return "The number of digits does not match a real " + iso2 + " phone number ("
                            + range[0] + "-" + range[1] + " digits after +" + dial + ").";
                }
            } else if (subscriber.length() < 6 || subscriber.length() > 12) {
                return "That phone number looks wrong. Please check the digits.";
            }
        }
        return null;
    }

    public void requireRealPhone(String phone, String dialCode, String iso2, String context) {
        String problem = phoneProblem(phone, dialCode, iso2);
        if (problem != null) {
            log.warn("[{}] rejected unreal phone '{}' ({}/{}): {}", context, phone, iso2, dialCode, problem);
            throw new ApiException(problem, HttpStatus.BAD_REQUEST);
        }
    }
}