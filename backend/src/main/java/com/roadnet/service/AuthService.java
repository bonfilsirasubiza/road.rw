package com.roadnet.service;

import com.roadnet.dto.AuthResponse;
import com.roadnet.dto.LoginRequest;
import com.roadnet.dto.PartnerApplyRequest;
import com.roadnet.dto.RegisterRequest;
import com.roadnet.dto.UserResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.Country;
import com.roadnet.model.Language;
import com.roadnet.model.User;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.enums.AccountType;
import com.roadnet.model.enums.NotificationType;
import com.roadnet.model.enums.Role;
import com.roadnet.model.enums.UserStatus;
import com.roadnet.model.organization.OrganizationStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.model.provider.ProviderType;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.LanguageRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.security.JwtService;
import com.roadnet.service.trust.AccountTrustService;
import com.roadnet.service.trust.ContactValidationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.List;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserMapper userMapper;
    private final CountryRepository countryRepository;
    private final LanguageRepository languageRepository;
    private final MailService mailService;
    private final AccountTrustService accountTrustService;
    private final ContactValidationService contactValidation;
    private final ProviderProfileRepository providerProfileRepository;
    private final OrganizationRepository organizationRepository;
    private final NotificationService notificationService;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       UserMapper userMapper,
                       CountryRepository countryRepository,
                       LanguageRepository languageRepository,
                       MailService mailService,
                       AccountTrustService accountTrustService,
                       ContactValidationService contactValidation,
                       ProviderProfileRepository providerProfileRepository,
                       OrganizationRepository organizationRepository,
                       NotificationService notificationService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userMapper = userMapper;
        this.countryRepository = countryRepository;
        this.languageRepository = languageRepository;
        this.mailService = mailService;
        this.accountTrustService = accountTrustService;
        this.contactValidation = contactValidation;
        this.providerProfileRepository = providerProfileRepository;
        this.organizationRepository = organizationRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String username = request.getUsername().trim();

        contactValidation.requireRealEmail(email, "register");

        AccountType requestedType = request.getAccountType();
        if (requestedType == AccountType.PROVIDER || requestedType == AccountType.ORGANISATION_AGENCY) {
            throw new ApiException(
                    "Provider and Organisation accounts are created through the verified partner application process. Please contact us to apply.",
                    HttpStatus.FORBIDDEN);
        }

        if (userRepository.existsByEmail(email)) {
            throw new ApiException("An account with this email already exists", HttpStatus.CONFLICT);
        }
        if (userRepository.existsByUsername(username)) {
            throw new ApiException("This username is already taken", HttpStatus.CONFLICT);
        }
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ApiException("Passwords do not match", HttpStatus.BAD_REQUEST);
        }
        if (request.getDob() != null && Period.between(request.getDob(), LocalDate.now()).getYears() < 18) {
            throw new ApiException("You must be at least 18 years old to register", HttpStatus.BAD_REQUEST);
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setAccountType(request.getAccountType() == null ? AccountType.INDIVIDUAL : request.getAccountType());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        String displayName = request.getDisplayName() == null || request.getDisplayName().isBlank()
                ? username
                : request.getDisplayName().trim();
        user.setDisplayName(displayName);
        user.setVerified(false);
        user.setProfileCompleted(false);
        user.setDob(request.getDob());
        user.setGender(request.getGender());
        user.setCity(trimToNull(request.getCity()));
        user.setAddress(trimToNull(request.getAddress()));
        user.setMaritalStatus(request.getMaritalStatus());
        user.setProfession(trimToNull(request.getProfession()));
        user.setNationality(trimToNull(request.getNationality()));
        user.setBio(trimToNull(request.getBio()));
        if (request.getCountry() != null && !request.getCountry().isBlank()) {
            Country country = countryRepository.findByNameIgnoreCase(request.getCountry().trim())
                    .orElseThrow(() -> new ApiException(
                            "Selected country is not valid. Please choose from the available countries.",
                            HttpStatus.BAD_REQUEST));
            user.setCountry(country);
        }
        if (request.getLanguages() != null && !request.getLanguages().isEmpty()) {
            user.setLanguages(resolveLanguages(request.getLanguages()));
        }

        User saved = userRepository.save(user);

        attributeReferral(saved, request.getReferralCode());

        // Send email verification code after registration
        sendEmailVerification(saved);

        // Welcome email (only actually delivered when mail is enabled)
        sendWelcomeEmail(saved);

        // Don't generate token yet - user needs to verify email first
        return new AuthResponse(null, userMapper.toResponse(saved));
    }

    /**
     * Stores optional signup referral attribution. Accepts either a member's
     * 8-character referral code or a legacy numeric referrer id. An unknown,
     * self-referential or malformed code is ignored — registration still
     * succeeds, because the invite link is non-essential to account creation.
     */
    private void attributeReferral(User user, String rawCode) {
        if (rawCode == null || rawCode.isBlank()) {
            return;
        }
        String code = rawCode.trim();
        User referrer = userRepository.findFirstByReferralCode(code)
                .orElseGet(() -> {
                    try {
                        return userRepository.findById(Long.parseLong(code)).orElse(null);
                    } catch (NumberFormatException e) {
                        return null;
                    }
                });
        if (referrer == null || referrer.getId().equals(user.getId())) {
            log.warn("[AUTH] signup referral code '{}' could not be resolved for user {}", code, user.getId());
            return;
        }
        user.setReferredById(referrer.getId());
        userRepository.save(user);
    }

    /**
     * Public partner application (Providers / Organisation Agencies). The account
     * starts in PENDING and its portal profile in PENDING_ADMIN_REVIEW so it lands
     * in the admin review queue. A token is issued so the partner can complete
     * onboarding and upload verification documents while awaiting approval.
     */
    @Transactional
    public AuthResponse partnerApply(PartnerApplyRequest request) {
        if (request.getAccountType() != AccountType.PROVIDER
                && request.getAccountType() != AccountType.ORGANISATION_AGENCY) {
            throw new ApiException("Partner applications must be PROVIDER or ORGANISATION_AGENCY",
                    HttpStatus.BAD_REQUEST);
        }

        String email = request.getEmail() == null ? null : request.getEmail().trim().toLowerCase();
        String username = request.getUsername() == null ? null : request.getUsername().trim();

        contactValidation.requireRealEmail(email, "partner-apply");

        if (userRepository.existsByEmail(email)) {
            throw new ApiException("An account with this email already exists", HttpStatus.CONFLICT);
        }
        if (userRepository.existsByUsername(username)) {
            throw new ApiException("This username is already taken", HttpStatus.CONFLICT);
        }
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ApiException("Passwords do not match", HttpStatus.BAD_REQUEST);
        }

        if (request.getAccountType() == AccountType.ORGANISATION_AGENCY
                && (request.getCountry() == null || request.getCountry().isBlank())) {
            throw new ApiException("Organisation applications require a country of operation", HttpStatus.BAD_REQUEST);
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setAccountType(request.getAccountType());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setDisplayName(request.getBusinessName().trim());
        user.setVerified(false);
        user.setProfileCompleted(false);
        user.setStatus(UserStatus.PENDING);
        if (request.getCountry() != null && !request.getCountry().isBlank()) {
            countryRepository.findByNameIgnoreCase(request.getCountry().trim())
                    .ifPresent(user::setCountry);
        }
        if (request.getCity() != null && !request.getCity().isBlank()) {
            user.setCity(request.getCity().trim());
        }
        if (request.getDescription() != null && !request.getDescription().isBlank()) {
            user.setBio(request.getDescription().trim());
        }
        User saved = userRepository.save(user);

        if (request.getAccountType() == AccountType.PROVIDER) {
            ProviderProfile profile = new ProviderProfile();
            profile.setUserId(saved.getId());
            profile.setProviderType(ProviderType.INDIVIDUAL);
            profile.setBusinessName(request.getBusinessName().trim());
            profile.setCountry(request.getCountry());
            profile.setCity(request.getCity());
            profile.setStatus(ProviderStatus.PENDING_ADMIN_REVIEW);
            providerProfileRepository.save(profile);
        } else {
            Organization org = new Organization();
            org.setOwnerUserId(saved.getId());
            org.setBusinessName(request.getBusinessName().trim());
            org.setCountryOfRegistration(request.getCountry());
            org.setDescription(request.getDescription());
            org.setStatus(OrganizationStatus.PENDING_ADMIN_REVIEW);
            organizationRepository.save(org);
        }

        String token = jwtService.generateToken(saved);
        notifyAdmins("New partner application", saved.getDisplayName()
                + " applied to join the platform as a "
                + (request.getAccountType() == AccountType.PROVIDER ? "Provider" : "Organisation") + ".",
                NotificationType.PARTNER_APPLICATION_RECEIVED);
        return new AuthResponse(token, userMapper.toResponse(saved));
    }

    private void notifyAdmins(String title, String message, NotificationType type) {
        try {
            for (User admin : userRepository.findByRole(Role.SUPER_ADMIN)) {
                notificationService.createNotification(admin.getId(), type, title, message, null);
            }
        } catch (RuntimeException ex) {
            log.warn("[AUTH] admin notifications for partner application skipped: {}", ex.getMessage());
        }
    }

    private void sendEmailVerification(User user) {
        try {
            accountTrustService.sendEmailVerification(user.getEmail(), "127.0.0.1");
            log.info("[AUTH] Email verification sent for '{}'", user.getEmail());
        } catch (RuntimeException ex) {
            log.warn("[AUTH] email verification could not be prepared for '{}': {}", user.getEmail(), ex.getMessage());
        }
    }

    private void sendWelcomeEmail(User user) {
        try {
            mailService.sendWelcome(user);
        } catch (RuntimeException ex) {
            log.warn("[AUTH] welcome email could not be prepared for '{}': {}", user.getEmail(), ex.getMessage());
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private List<Language> resolveLanguages(List<String> names) {
        List<Language> result = new ArrayList<>();
        for (String raw : names) {
            if (raw == null || raw.isBlank()) {
                continue;
            }
            String name = raw.trim();
            Language lang = languageRepository.findByNameIgnoreCase(name)
                    .orElseThrow(() -> new ApiException("Unknown language: " + name, HttpStatus.BAD_REQUEST));
            result.add(lang);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public boolean usernameExists(String username) {
        return userRepository.existsByUsername(username);
    }

    @Transactional(readOnly = true)
    public boolean emailExists(String email) {
        return userRepository.existsByEmail(email);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String identifier = request.getIdentifier().trim().toLowerCase();
        User user = userRepository.findByUsernameOrEmail(identifier, identifier)
                .orElseThrow(() -> new ApiException("Invalid email/username or password", HttpStatus.UNAUTHORIZED));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new ApiException("Invalid email/username or password", HttpStatus.UNAUTHORIZED);
        }

        if (user.getStatus() == UserStatus.SUSPENDED) {
            throw new ApiException("Your account has been suspended", HttpStatus.FORBIDDEN);
        }
        if (user.getStatus() == UserStatus.BANNED) {
            throw new ApiException("Your account has been banned", HttpStatus.FORBIDDEN);
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, userMapper.toResponse(user));
    }
}
