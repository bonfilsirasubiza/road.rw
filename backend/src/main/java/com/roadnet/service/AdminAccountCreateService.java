package com.roadnet.service;

import com.roadnet.dto.AdminAccountCreateRequest;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Country;
import com.roadnet.model.User;
import com.roadnet.model.enums.AccountType;
import com.roadnet.model.enums.OrganizationStatus;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.model.provider.ProviderType;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AdminAccountCreateService {

    private static final String PASSWORD_CHARS =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ProviderProfileRepository profileRepository;
    private final OrganizationRepository organizationRepository;
    private final CountryRepository countryRepository;
    private final MailService mailService;
    private final AuditService auditService;

    public AdminAccountCreateService(UserRepository userRepository,
                                     PasswordEncoder passwordEncoder,
                                     ProviderProfileRepository profileRepository,
                                     OrganizationRepository organizationRepository,
                                     CountryRepository countryRepository,
                                     MailService mailService,
                                     AuditService auditService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.profileRepository = profileRepository;
        this.organizationRepository = organizationRepository;
        this.countryRepository = countryRepository;
        this.mailService = mailService;
        this.auditService = auditService;
    }

    @Transactional
    public Map<String, Object> create(Long adminUserId, AdminAccountCreateRequest request, String ip) {
        AccountType type = request.getAccountType();
        if (type != AccountType.PROVIDER && type != AccountType.ORGANISATION_AGENCY) {
            throw new ApiException("Only PROVIDER or ORGANISATION_AGENCY accounts can be created here", HttpStatus.BAD_REQUEST);
        }

        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ApiException("An account with this email already exists", HttpStatus.CONFLICT);
        }

        String username = makeUsernameUnique(request.getUsername(), email);
        String tempPassword = generateTempPassword();
        String name = request.getName().trim();

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setDisplayName(name);
        user.setAccountType(type);
        user.setPasswordHash(passwordEncoder.encode(tempPassword));
        // Not verified yet. An admin provisioning a business is not proof that
        // the inbox is reachable, and `verified` is what renders the green check
        // on member-facing surfaces. Every other creation path (register, Road
        // Manager add-person) starts false and is flipped only by a confirmed
        // email/phone OTP or an approved identity submission.
        user.setVerified(false);
        user.setProfileCompleted(false);
        // Same reasoning as the Road Manager add-person path: this temp password is
        // emailed in plaintext, so it must not be allowed to become the member's
        // standing credential.
        user.setMustChangePassword(true);
        if (request.getCountry() != null && !request.getCountry().isBlank()) {
            countryRepository.findByNameIgnoreCase(request.getCountry().trim()).ifPresent(user::setCountry);
        }
        if (request.getCity() != null && !request.getCity().isBlank()) {
            user.setCity(request.getCity().trim());
        }
        User saved = userRepository.save(user);

        String businessName = name;
        if (type == AccountType.PROVIDER) {
            ProviderProfile profile = new ProviderProfile();
            profile.setUserId(saved.getId());
            profile.setProviderType(ProviderType.INDIVIDUAL);
            profile.setBusinessName(businessName);
            profile.setCountry(request.getCountry());
            profile.setCity(request.getCity());
            profile.setStatus(ProviderStatus.ACTIVE);
            profileRepository.save(profile);
        } else {
            Organization org = new Organization();
            org.setOwnerUserId(saved.getId());
            org.setBusinessName(businessName);
            org.setStatus(com.roadnet.model.organization.OrganizationStatus.ACTIVE);
            organizationRepository.save(org);
        }

        auditService.record(adminUserId, "ACCOUNT_CREATE", type.name(), String.valueOf(saved.getId()),
                null, Map.of("username", username, "email", email, "name", name), ip);

        sendAcceptanceEmail(email, name, username, tempPassword, type, request.getMessage());

        // The generated password is deliberately NOT part of this response.
        // Returning it put a live credential in the HTTP response body, and
        // therefore in any proxy log, browser devtools history and client-side
        // error report — while the admin UI never displayed it anyway, so it
        // bought nothing. Delivery is the acceptance email, which carries a
        // reset path rather than requiring the member to keep this value.
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", saved.getId());
        result.put("username", username);
        result.put("email", email);
        result.put("accountType", type.name());
        result.put("name", name);
        result.put("credentialsDeliveredByEmail", true);
        return result;
    }

    private String makeUsernameUnique(String requested, String email) {
        String base = User.usernameFromEmail(requested != null && !requested.isBlank() ? requested : email);
        String candidate = base;
        int i = 1;
        while (userRepository.existsByUsername(candidate)) {
            candidate = base + (i++) + (int) (Math.random() * 90 + 10);
            if (candidate.length() > 50) candidate = candidate.substring(0, 50);
        }
        return candidate;
    }

    private String generateTempPassword() {
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder(16);
        for (int i = 0; i < 16; i++) {
            sb.append(PASSWORD_CHARS.charAt(random.nextInt(PASSWORD_CHARS.length())));
        }
        return sb.toString();
    }

    private void sendAcceptanceEmail(String email, String name, String username, String tempPassword, AccountType type, String message) {
        String typeLabel = type == AccountType.PROVIDER ? "Provider" : "Organisation";
        String portal = type == AccountType.PROVIDER ? "https://road.rw/provider/login" : "https://road.rw/organization/login";
        String body = buildEmail(email, name, username, tempPassword, typeLabel, portal, message);
        mailService.sendPlainText(email,
                "Your " + typeLabel + " account is ready on ROAD.rw",
                body);
    }

    private String buildEmail(String email, String name, String username, String tempPassword, String typeLabel, String portal, String message) {
        StringBuilder sb = new StringBuilder();
        sb.append("Hello ").append(name).append(",\n\n");
        sb.append("Congratulations! Your ").append(typeLabel).append(" account on ROAD.rw has been created and accepted.\n\n");
        if (message != null && !message.isBlank()) {
            sb.append("Message from the ROAD.rw team: ").append(message.trim()).append("\n\n");
        }
        sb.append("Sign-in credentials:\n");
        sb.append("  Email:    ").append(email).append("\n");
        sb.append("  Username: ").append(username).append("\n");
        sb.append("  Temporary Password: ").append(tempPassword).append("\n\n");
        sb.append("We strongly recommend signing in and changing your password immediately after first login.\n\n");
        sb.append("Sign in at: ").append(portal).append("\n\n");
        sb.append("This account was created by a ROAD.rw Super Administrator.\n");
        sb.append("If you did not expect this email, please contact support immediately.\n\n");
        sb.append("Welcome aboard,\nThe ROAD.rw Team\n");
        return sb.toString();
    }
}