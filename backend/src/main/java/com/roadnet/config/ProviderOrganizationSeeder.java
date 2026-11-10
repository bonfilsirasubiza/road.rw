package com.roadnet.config;

import com.roadnet.model.Country;
import com.roadnet.model.Language;
import com.roadnet.model.User;
import com.roadnet.model.enums.AccountType;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.MaritalStatus;
import com.roadnet.model.organization.Organization;
import com.roadnet.model.organization.OrganizationStaffRole;
import com.roadnet.model.organization.OrganizationStatus;
import com.roadnet.model.organization.OrganizationVerificationStatus;
import com.roadnet.model.organization.OrganizationVerificationSubmission;
import com.roadnet.model.organization.StaffRole;
import com.roadnet.model.provider.AvailabilitySlot;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.Listing;
import com.roadnet.model.provider.ListingStatus;
import com.roadnet.model.provider.ProviderProfile;
import com.roadnet.model.provider.ProviderStatus;
import com.roadnet.model.provider.ProviderType;
import com.roadnet.model.provider.ReportStatus;
import com.roadnet.model.provider.ReportType;
import com.roadnet.model.provider.Review;
import com.roadnet.model.provider.ReviewStatus;
import com.roadnet.model.provider.SafetyReport;
import com.roadnet.model.provider.ServiceCategory;
import com.roadnet.model.provider.VerificationStatus;
import com.roadnet.model.provider.VerificationSubmission;
import com.roadnet.model.provider.VerificationType;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.LanguageRepository;
import com.roadnet.repository.organization.OrganizationRepository;
import com.roadnet.repository.organization.OrganizationStaffRoleRepository;
import com.roadnet.repository.organization.OrganizationVerificationSubmissionRepository;
import com.roadnet.repository.provider.AvailabilitySlotRepository;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.ProviderProfileRepository;
import com.roadnet.repository.provider.ReviewRepository;
import com.roadnet.repository.provider.SafetyReportRepository;
import com.roadnet.repository.provider.VerificationSubmissionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Seeds Provider + Organization feature demo data on startup. This is
 * independent of {@link DataSeeder} (Individual users): it only runs when the
 * seed accounts are absent, so it never duplicates on restart and safely adds
 * demo data even into an already-populated environment (e.g. a DB filled by
 * earlier manual testing, where the provider/organization tables are not empty).
 *
 * All seeded passwords are the well-known dev value documented in
 * docs/SEED-DATA.md ({@link #SEED_PASSWORD}). Managed-profile backing users are
 * headless ({@code NO_LOGIN-MANAGED}) exactly like the app's own
 * {@code OrganizationService.resolveManagedUser}.
 */
@Component
@Order(4)
@ConditionalOnProperty(name = "roadnet.seed.demo-enabled", havingValue = "true", matchIfMissing = true)
public class ProviderOrganizationSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(ProviderOrganizationSeeder.class);
    private static final String SEED_PASSWORD =
            System.getenv().getOrDefault("ROADNET_SEED_PROVIDER_PASSWORD", "Password123!");

    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;
    private final CountryRepository countryRepository;
    private final LanguageRepository languageRepository;
    private final ProviderProfileRepository profileRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationStaffRoleRepository staffRoleRepository;
    private final OrganizationVerificationSubmissionRepository orgVerificationRepository;
    private final VerificationSubmissionRepository verificationRepository;
    private final ListingRepository listingRepository;
    private final AvailabilitySlotRepository slotRepository;
    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;
    private final SafetyReportRepository safetyReportRepository;

    public ProviderOrganizationSeeder(PasswordEncoder passwordEncoder,
                                      UserRepository userRepository,
                                      CountryRepository countryRepository,
                                      LanguageRepository languageRepository,
                                      ProviderProfileRepository profileRepository,
                                      OrganizationRepository organizationRepository,
                                      OrganizationStaffRoleRepository staffRoleRepository,
                                      OrganizationVerificationSubmissionRepository orgVerificationRepository,
                                      VerificationSubmissionRepository verificationRepository,
                                      ListingRepository listingRepository,
                                      AvailabilitySlotRepository slotRepository,
                                      BookingRepository bookingRepository,
                                      ReviewRepository reviewRepository,
                                      SafetyReportRepository safetyReportRepository) {
        this.passwordEncoder = passwordEncoder;
        this.userRepository = userRepository;
        this.countryRepository = countryRepository;
        this.languageRepository = languageRepository;
        this.profileRepository = profileRepository;
        this.organizationRepository = organizationRepository;
        this.staffRoleRepository = staffRoleRepository;
        this.orgVerificationRepository = orgVerificationRepository;
        this.verificationRepository = verificationRepository;
        this.listingRepository = listingRepository;
        this.slotRepository = slotRepository;
        this.bookingRepository = bookingRepository;
        this.reviewRepository = reviewRepository;
        this.safetyReportRepository = safetyReportRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedClients();
        seedStandaloneProviders();
        seedMoreClients();
        seedMoreProviders();
        seedOrganization();
        seedSecondOrganization();
        log.info("Provider/Organization seed complete (shared password: {})", SEED_PASSWORD);
    }

    private boolean allPresent(String... emails) {
        for (String email : emails) {
            if (userRepository.findByEmail(email).isEmpty()) {
                return false;
            }
        }
        return true;
    }

    // -------------------------------------------------------------------------
    // Individual users who act as clients (bookings + reviews)
    // -------------------------------------------------------------------------
    private void seedClients() {
        if (allPresent("camille.laurent@example.com")) {
            log.info("Provider/Organization bulk clients skipped: already seeded");
            return;
        }
        newClient("camille.laurent@example.com", "Camille Laurent", LocalDate.of(1995, 3, 14),
                Gender.FEMALE, "France", "Paris", List.of("French", "English"), MaritalStatus.SINGLE,
                "Photographer", "Travel photographer drawn to light, textiles and slow streets.");
        newClient("noah.adeyemi@example.com", "Noah Adeyemi", LocalDate.of(1992, 11, 2),
                Gender.MALE, "United Kingdom", "London", List.of("English"), MaritalStatus.SINGLE,
                "Architect", "Architect sketching his way through historic cities on weekends.");
        newClient("priya.raghavan@example.com", "Priya Raghavan", LocalDate.of(1998, 6, 27),
                Gender.FEMALE, "India", "Bengaluru", List.of("English", "Hindi", "Tamil"), MaritalStatus.SINGLE,
                "Product Designer", "Designer who plans trips entirely around local food and craft.");
        newClient("mateo.almeida@example.com", "Mateo Almeida", LocalDate.of(1990, 8, 19),
                Gender.MALE, "Brazil", "Rio de Janeiro", List.of("Portuguese", "English", "Spanish"), MaritalStatus.SEPARATED,
                "Chef", "Chef curious about every regional kitchen he can reach by train.");
        newClient("hana.kobayashi@example.com", "Hana Kobayashi", LocalDate.of(1994, 12, 5),
                Gender.FEMALE, "Japan", "Osaka", List.of("Japanese", "English"), MaritalStatus.SINGLE,
                "Interpreter", "Interpreter who turns business trips into city-scale food adventures.");
    }

    private User newClient(String email, String name, LocalDate dob, Gender gender, String country,
                           String city, List<String> languages, MaritalStatus marital,
                           String profession, String bio) {
        User user = baseUser(email, name, dob, gender, country, city, languages, marital, profession, bio);
        return userRepository.save(user);
    }

    // -------------------------------------------------------------------------
    // Standalone providers (not under any organization)
    // -------------------------------------------------------------------------
    private void seedStandaloneProviders() {
        if (allPresent("amara.diallo@example.com")) {
            log.info("Provider/Organization bulk standalone providers skipped: already seeded");
            return;
        }
        seedWellnessProvider();
        seedTravelProvider();
        seedEventsPendingProvider();
    }

    private void seedWellnessProvider() {
        User user = providerUser(
                "amara.diallo@example.com", "Amara Diallo", LocalDate.of(1988, 4, 22),
                Gender.FEMALE, "Senegal", "Dakar", List.of("French", "Wolof", "English"),
                "Wellness Practitioner", "Certified spa therapist blending Senegalese rituals with modern sound healing.");

        ProviderProfile profile = newProfile(user, null, ProviderType.INDIVIDUAL, "Dakar Serenity Wellness",
                "Senegal", "Dakar", "Dakar, Senegal", List.of("French", "English"), ProviderStatus.ACTIVE,
                "Holistic spa and sound-bath studio on the Cape Verde peninsula, "
                        + "specialising in deep-rest rituals and couple-friendly sessions.",
                List.of(ServiceCategory.WELLNESS, ServiceCategory.COUPLE_EXPERIENCE));
        profileRepository.save(profile);
        submitProviderVerification(profile.getId(), VerificationType.BUSINESS_DOC);

        Listing spa = newListing(user.getId(), "Spa & Sound Bath Ritual",
                "A 90-minute private ritual: warm sea-salt soak, salt stone massage and a closing "
                        + "gong bath under the studio's mangrove ceiling.",
                ServiceCategory.WELLNESS, "120.00", "EUR", false, 90,
                "Dakar Serenity Wellness", "14.6928", "-17.4938");
        Listing retreat = newListing(user.getId(), "Wellness Reset Retreat",
                "A full-day guided reset: coastal yoga, breathwork, herbal bath and a private "
                        + "chef-prepared tasting menu. Max 4 guests.",
                ServiceCategory.WELLNESS, "450.00", "EUR", true, 540,
                "Dakar Serenity Wellness", "14.6928", "-17.4938");
        spa.setStatus(ListingStatus.LIVE);
        retreat.setStatus(ListingStatus.LIVE);
        listingRepository.save(spa);
        listingRepository.save(retreat);

        AvailabilitySlot completedSlot = slot(spa.getId(), user.getId(), past(6), 120); // past → completed booking
        AvailabilitySlot confirmedSlot = slot(spa.getId(), user.getId(), future(3), 90);  // upcoming, locked
        AvailabilitySlot requestedSlot = slot(spa.getId(), user.getId(), future(5), 90);  // pending, unlocked
        AvailabilitySlot retreatSlot = slot(retreat.getId(), user.getId(), future(7), 540);
        slotRepository.save(completedSlot);
        slotRepository.save(confirmedSlot);
        slotRepository.save(requestedSlot);
        slotRepository.save(retreatSlot);

        User camille = byEmail("camille.laurent@example.com");
        User noah = byEmail("noah.adeyemi@example.com");
        User priya = byEmail("priya.raghavan@example.com");

        Booking completed = booking(user.getId(), camille.getId(), spa.getId(), completedSlot.getId(),
                BookingStatus.COMPLETED, 2, "First visit — amazingly calm.");
        bookingRepository.save(completed);
        review(user.getId(), camille.getId(), spa.getId(), 5,
                "The sound bath was unlike anything I have tried. Amara is a wonderful host.",
                ReviewStatus.RESPONDED, "Merci Camille — it was a joy hosting you. Come back for the coastal ritual!");

        Booking confirmed = booking(user.getId(), noah.getId(), spa.getId(), confirmedSlot.getId(),
                BookingStatus.CONFIRMED, 1, "Booking for my wife's birthday treat.");
        confirmedSlot.setLocked(true);
        confirmedSlot.setBookingReference("BK-AMARA-2026");
        slotRepository.save(confirmedSlot);
        bookingRepository.save(confirmed);

        Booking requested = booking(user.getId(), priya.getId(), spa.getId(), requestedSlot.getId(),
                BookingStatus.REQUESTED, 2, "Second guest prefers an early afternoon slot if possible.");
        bookingRepository.save(requested);

        Booking retreatConfirmed = booking(user.getId(), noah.getId(), retreat.getId(), retreatSlot.getId(),
                BookingStatus.CONFIRMED, 3, "Full-day reset for three friends.", "BK-AMARA-RETREAT-2026");
        retreatSlot.setLocked(true);
        retreatSlot.setBookingReference("BK-AMARA-RETREAT-2026");
        slotRepository.save(retreatSlot);
        bookingRepository.save(retreatConfirmed);

        safetyReport(camille.getId(), user.getId(), ReportType.REPORT, "HARASSMENT",
                "Uncomfortable pushy messages after a booking was cancelled.", ReportStatus.UNDER_REVIEW);
    }

    private void seedTravelProvider() {
        User user = providerUser(
                "tomasz.nowak@example.com", "Tomasz Nowak", LocalDate.of(1986, 9, 11),
                Gender.MALE, "Poland", "Krakow", List.of("Polish", "English", "German"),
                "Tour Guide", "Licensed guide telling the human stories behind Krakow's old town and the mines.");

        ProviderProfile profile = newProfile(user, null, ProviderType.INDIVIDUAL, "Krakow Heritage Walks",
                "Poland", "Krakow", "Krakow, Poland", List.of("English", "Polish", "German"), ProviderStatus.ACTIVE,
                "Small-group walking tours led by a Vistula-born historian with a soft spot for hidden courtyards.",
                List.of(ServiceCategory.TRAVEL_EXPERIENCES, ServiceCategory.CULTURAL_EXPERIENCES));
        profileRepository.save(profile);
        submitProviderVerification(profile.getId(), VerificationType.ID);

        Listing courtyard = newListing(user.getId(), "Old Town Hidden Courtyards Walk",
                "Two unhurried hours through the medieval courtyards, arcades and house legends most "
                        + "visitors never find. Max 8 people.",
                ServiceCategory.TRAVEL_EXPERIENCES, "75.00", "EUR", false, 120,
                "Rynek Glowny, Krakow", "50.0619", "19.9368");
        Listing mine = newListing(user.getId(), "Wieliczka Salt Mine Day Trip",
                "A curated half-day into the UNESCO salt cathedral with transport and a late lunch included.",
                ServiceCategory.TRAVEL_EXPERIENCES, "140.00", "EUR", false, 480,
                "Wieliczka Salt Mine", "49.9835", "20.0563");
        courtyard.setStatus(ListingStatus.LIVE);
        mine.setStatus(ListingStatus.LIVE);
        listingRepository.save(courtyard);
        listingRepository.save(mine);

        AvailabilitySlot s1 = slot(courtyard.getId(), user.getId(), future(2), 120);
        AvailabilitySlot s2 = slot(mine.getId(), user.getId(), future(4), 480);
        slotRepository.save(s1);
        slotRepository.save(s2);

        User mateo = byEmail("mateo.almeida@example.com");

        Booking completed = booking(user.getId(), mateo.getId(), courtyard.getId(), s1.getId(),
                BookingStatus.COMPLETED, 4, "Group of four on a conference side-trip.");
        bookingRepository.save(completed);
        review(user.getId(), mateo.getId(), courtyard.getId(), 5,
                "Tomasz made Krakow feel personal. The courtyards were the highlight of the trip.",
                ReviewStatus.ACTIVE, null);
    }

    private void seedEventsPendingProvider() {
        User user = providerUser(
                "lena.fischer@example.com", "Lena Fischer", LocalDate.of(1990, 3, 8),
                Gender.FEMALE, "Germany", "Berlin", List.of("German", "English"),
                "Events Curator", "Curating intimate candlelit concerts in Berlin's church and factory spaces.");

        // Left PENDING_ADMIN_REVIEW so the pending-approval flow is demoable.
        ProviderProfile profile = newProfile(user, null, ProviderType.INDIVIDUAL, "Berlin Candlelit Concert Series",
                "Germany", "Berlin", "Berlin, Germany", List.of("German", "English"), ProviderStatus.PENDING_ADMIN_REVIEW,
                "Semi-acoustic concerts staged in restored industrial halls, always under candlelight.",
                List.of(ServiceCategory.EVENTS, ServiceCategory.SOCIAL_ACTIVITIES));
        profileRepository.save(profile);

        Listing concert = newListing(user.getId(), "Candlelit Quartet Evening",
                "A string quartet playing glasshouse classics in a restored explosives factory, 300 candles.",
                ServiceCategory.EVENTS, "65.00", "EUR", false, 120,
                "Kraftwerk Berlin", "52.5316", "13.4371");
        // Listing stays PENDING_APPROVAL to mirror the provider's own verification state.
        listingRepository.save(concert);
    }

    // -------------------------------------------------------------------------
    // One ACTIVE Organization with 3 managed profiles + staff
    // -------------------------------------------------------------------------
    private void seedOrganization() {
        if (allPresent("idrissa.kone@example.com")) {
            log.info("Provider/Organization bulk org skipped: already seeded");
            return;
        }
        User owner = organisationUser(
                "idrissa.kone@example.com", "Idrissa Koné", LocalDate.of(1982, 5, 9),
                Gender.MALE, "Côte d'Ivoire", "Abidjan", List.of("French", "English"),
                "Travel Agency Director", "Founder of a boutique agency curating desert and coastal experiences across West Africa.");

        Organization org = new Organization();
        org.setOwnerUserId(owner.getId());
        org.setBusinessName("AfroSafari Experiences");
        org.setBusinessType("AGENCY");
        org.setCountryOfRegistration("CI");
        org.setDescription("Boutique travel agency curating curated desert, culinary and cultural "
                + "experiences across West Africa — now expanding across the continent.");
        org.setLogoUrl("https://cdn.roadnet.org/afrosafari.svg");
        org.setLanguagesSupported(List.of("English", "French"));
        org.setCategoriesOffered(List.of(ServiceCategory.TRAVEL_EXPERIENCES,
                ServiceCategory.CULTURAL_EXPERIENCES, ServiceCategory.EVENTS));
        org.setStatus(OrganizationStatus.ACTIVE);
        organizationRepository.save(org);

        OrganizationVerificationSubmission sub = new OrganizationVerificationSubmission();
        sub.setOrganizationId(org.getId());
        sub.setBusinessDocUrl("https://docs.roadnet.org/afrosafari-register.pdf");
        sub.setOwnerIdDocUrl("https://docs.roadnet.org/kone-passport.png");
        sub.setTaxIdentifier("CI-2221440");
        sub.setStatus(OrganizationVerificationStatus.APPROVED);
        orgVerificationRepository.save(sub);

        // --- Three managed profiles spanning different categories (headless users) ---
        User mp1User = managedUser("managed.atlas@roadnet.org", "Atlas Desert Tours", "Morocco", "Marrakech");
        ProviderProfile mp1 = newProfile(mp1User, org.getId(), ProviderType.INDIVIDUAL, "Atlas Desert Tours",
                "Morocco", "Marrakech", "Marrakech, Morocco", List.of("French", "Arabic", "English"),
                ProviderStatus.ACTIVE,
                "Multi-day guided tours across the High Atlas and Sahara with local Berber families.",
                List.of(ServiceCategory.TRAVEL_EXPERIENCES));
        profileRepository.save(mp1);

        User mp2User = managedUser("managed.maghreb@roadnet.org", "Maghreb Culinary Nights", "Tunisia", "Tunis");
        ProviderProfile mp2 = newProfile(mp2User, org.getId(), ProviderType.INDIVIDUAL, "Maghreb Culinary Nights",
                "Tunisia", "Tunis", "Sidi Bou Said, Tunisia", List.of("Arabic", "French", "English"),
                ProviderStatus.ACTIVE,
                "Seasonal supper clubs pairing Tunisian home-cooking with live oud and family stories.",
                List.of(ServiceCategory.EVENTS, ServiceCategory.SOCIAL_ACTIVITIES));
        profileRepository.save(mp2);

        User mp3User = managedUser("managed.sahara@roadnet.org", "Sahara Cultural Encounters", "Mali", "Timbuktu");
        ProviderProfile mp3 = newProfile(mp3User, org.getId(), ProviderType.ORGANIZATION, "Sahara Cultural Encounters",
                "Mali", "Timbuktu", "Timbuktu, Mali", List.of("French", "Tamasheq", "English"),
                ProviderStatus.ACTIVE,
                "Community-based cultural programmes: Songhai storytelling, mud-architecture walks "
                        + "and desert craft workshops.",
                List.of(ServiceCategory.CULTURAL_EXPERIENCES));
        profileRepository.save(mp3);

        // --- Staff: 1 MANAGER (full roster) + 1 scoped STAFF (only MP1) ---
        User manager = staffUser("zoe.barrett@example.com", "Zoe Barrett", LocalDate.of(1985, 2, 17),
                Gender.FEMALE, "United Kingdom", "London", List.of("English", "French"), "Operations Lead",
                "Operations lead across all of AfroSafari's agency portfolio.");
        staffRole(manager.getId(), org.getId(), StaffRole.MANAGER, null);

        User scopedStaff = staffUser("karim.benali@example.com", "Karim Benali", LocalDate.of(1990, 7, 30),
                Gender.MALE, "Morocco", "Casablanca", List.of("Arabic", "French", "English"), "Desk Manager",
                "Handles the Marrakech/Atlas desk — Atlas Desert Tours only.");
        staffRole(scopedStaff.getId(), org.getId(), StaffRole.STAFF, List.of(mp1.getId()));

        // --- Listings + availability across the managed profiles ---
        Listing atlasListing = newListing(mp1User.getId(), "Atlas Berber Trails — 3 Day Trek",
                "Three days riding mule trails between Berber villages with family meals and a night "
                        + "under the stars in the High Atlas.",
                ServiceCategory.TRAVEL_EXPERIENCES, "580.00", "EUR", false, 2880,
                "Imil Valley, Marrakech", "31.3500", "-7.5400");
        atlasListing.setStatus(ListingStatus.LIVE);
        listingRepository.save(atlasListing);

        Listing culinaryListing = newListing(mp2User.getId(), "Sidi Bou Said Supper Club",
                "A five-course seasonal Tunisian dinner on a rooftop at dusk, with oud and mint tea "
                        + "to finish. Max 10 guests.",
                ServiceCategory.EVENTS, "95.00", "EUR", false, 240,
                "Sidi Bou Said, Tunis", "36.8680", "10.3420");
        culinaryListing.setStatus(ListingStatus.LIVE);
        listingRepository.save(culinaryListing);

        AvailabilitySlot atlasDone = slot(atlasListing.getId(), mp1User.getId(), past(4), 600);
        AvailabilitySlot atlasUpcoming = slot(atlasListing.getId(), mp1User.getId(), future(5), 600);
        AvailabilitySlot culinaryUpcoming = slot(culinaryListing.getId(), mp2User.getId(), future(6), 240);
        slotRepository.save(atlasDone);
        slotRepository.save(atlasUpcoming);
        slotRepository.save(culinaryUpcoming);

        // --- Cross-profile bookings: one completed on MP1, one upcoming on MP2 ---
        User mateo = byEmail("mateo.almeida@example.com");
        User hana = byEmail("hana.kobayashi@example.com");

        Booking completedOrg = booking(mp1User.getId(), mateo.getId(), atlasListing.getId(), atlasDone.getId(),
                BookingStatus.COMPLETED, 2, "Two travellers; both moderately fit.");
        bookingRepository.save(completedOrg);
        review(mp1User.getId(), mateo.getId(), atlasListing.getId(), 5,
                "The Atlas trek was the trip of a lifetime — the families were so welcoming.",
                ReviewStatus.ACTIVE, null);

        Booking confirmedOrg = booking(mp2User.getId(), hana.getId(), culinaryListing.getId(), culinaryUpcoming.getId(),
                BookingStatus.CONFIRMED, 4, "Four colleagues attending a conference.",
                "BK-AFROSAFARI-2026");
        culinaryUpcoming.setLocked(true);
        culinaryUpcoming.setBookingReference("BK-AFROSAFARI-2026");
        slotRepository.save(culinaryUpcoming);
        bookingRepository.save(confirmedOrg);
    }

    // -------------------------------------------------------------------------
    // Additional bulk clients (broader demographic spread, all 18+)
    // -------------------------------------------------------------------------
    private void seedMoreClients() {
        if (allPresent("sofia.novak@example.com")) {
            log.info("Provider/Organization seed: extra clients already present");
            return;
        }
        newClient("sofia.novak@example.com", "Sofia Novak", LocalDate.of(1991, 1, 17),
                Gender.FEMALE, "Czech Republic", "Prague", List.of("Czech", "English"), MaritalStatus.SINGLE,
                "Data Analyst", "Weekend explorer collecting local markets wherever her sprint trips land.");
        newClient("lucas.fernandez@example.com", "Lucas Fernandez", LocalDate.of(1989, 7, 8),
                Gender.MALE, "Spain", "Barcelona", List.of("Spanish", "Catalan", "English"), MaritalStatus.MARRIED,
                "Restaurateur", "Runs a tapas bar and visits kitchens abroad for flavour research.");
        newClient("amara.okeke@example.com", "Amara Okeke", LocalDate.of(1996, 4, 3),
                Gender.FEMALE, "Nigeria", "Lagos", List.of("English", "Igbo", "Yoruba"), MaritalStatus.SINGLE,
                "Product Manager", "Loves retreat-style travel that pairs crafts with calm.");
        newClient("kenji.tanaka@example.com", "Kenji Tanaka", LocalDate.of(1987, 12, 28),
                Gender.MALE, "Japan", "Kyoto", List.of("Japanese", "English"), MaritalStatus.MARRIED,
                "Ceramist", "Studies local potters and glazes on every holiday.");
        newClient("emily.dubois@example.com", "Emily Dubois", LocalDate.of(1993, 5, 21),
                Gender.FEMALE, "France", "Lyon", List.of("French", "English"), MaritalStatus.SINGLE,
                "Sommelier", "Tracks down regional vineyards and supper clubs.");
        newClient("mohammed.haddad@example.com", "Mohammed Haddad", LocalDate.of(1990, 9, 30),
                Gender.MALE, "Egypt", "Cairo", List.of("Arabic", "French", "English"), MaritalStatus.MARRIED,
                "Historian", "Maps cities through food, calligraphy and old trade routes.");
        newClient("isabella.rossi@example.com", "Isabella Rossi", LocalDate.of(1994, 2, 11),
                Gender.FEMALE, "Italy", "Milan", List.of("Italian", "English"), MaritalStatus.SINGLE,
                "Fashion Buyer", "Collects fabric craft and boutique experiences.");
        newClient("david.kim@example.com", "David Kim", LocalDate.of(1985, 10, 5),
                Gender.MALE, "South Korea", "Seoul", List.of("Korean", "English"), MaritalStatus.MARRIED,
                "Startup Founder", "Books escape weekends that reset after long product cycles.");
        newClient("aisha.khan@example.com", "Aisha Khan", LocalDate.of(1992, 6, 14),
                Gender.FEMALE, "Pakistan", "Lahore", List.of("Urdu", "English", "Punjabi"), MaritalStatus.SINGLE,
                "Journalist", "Travels for stories and quietly excellent local guides.");
        newClient("peter.mueller@example.com", "Peter Müller", LocalDate.of(1988, 8, 25),
                Gender.MALE, "Germany", "Hamburg", List.of("German", "English"), MaritalStatus.DIVORCED,
                "Engineer", "Prefers structured half-day experiences over open itineraries.");
        newClient("emma.johnson@example.com", "Emma Johnson", LocalDate.of(1997, 11, 9),
                Gender.FEMALE, "Australia", "Sydney", List.of("English"), MaritalStatus.SINGLE,
                "Nurse", "After care-shifts she books gentle spa and walking escapes.");
        newClient("diego.martinez@example.com", "Diego Martinez", LocalDate.of(1986, 3, 2),
                Gender.MALE, "Mexico", "Puebla", List.of("Spanish", "English"), MaritalStatus.MARRIED,
                "Gastronomer", "Hunts regional moles and street-food traditions.");

        // A couple of the new clients also book on existing standalone providers (booking + review).
        User sofia = byEmail("sofia.novak@example.com");
        User amaraDiallo = byEmail("amara.diallo@example.com");
        Listing spa = listingRepository.findAll().stream()
                .filter(l -> l.getProviderUserId().equals(amaraDiallo.getId()))
                .findFirst().orElse(null);
        if (spa != null) {
            User camille = byEmail("camille.laurent@example.com");
            User amaraOkeke = byEmail("amara.okeke@example.com");
            // Reserve an extra future slot on Amara's spa listing, done on the fly for these two.
            AvailabilitySlot sf = slot(spa.getId(), amaraDiallo.getId(), future(9), 90);
            AvailabilitySlot ok = slot(spa.getId(), amaraDiallo.getId(), future(10), 90);
            slotRepository.save(sf);
            slotRepository.save(ok);
            bookingRepository.save(booking(amaraDiallo.getId(), sofia.getId(), spa.getId(), sf.getId(),
                    BookingStatus.REQUESTED, 1, "First visit after a long work sprint."));
            bookingRepository.save(booking(amaraDiallo.getId(), amaraOkeke.getId(), spa.getId(), ok.getId(),
                    BookingStatus.REQUESTED, 2, "Trying the sound bath with a friend."));
        }
    }

    // -------------------------------------------------------------------------
    // Additional standalone providers across categories + statuses
    // -------------------------------------------------------------------------
    private void seedMoreProviders() {
        if (allPresent("yin.mei@example.com")) {
            log.info("Provider/Organization extra standalone providers skipped: already seeded");
            return;
        }
        seedMassageProvider();
        seedCoupleProvider();
        seedSocialSuspendedProvider();
        seedCulturalProvider();
    }

    private void seedMassageProvider() {
        User user = providerUser(
                "yin.mei@example.com", "Yin Mei", LocalDate.of(1984, 6, 12),
                Gender.FEMALE, "Thailand", "Chiang Mai", List.of("Thai", "English"),
                "Thai Massage Therapist", "Ancient Thai massage lineage with a focus on deep-tissue and pre-natal range.");

        ProviderProfile profile = newProfile(user, null, ProviderType.INDIVIDUAL, "Mai Thai Massage Atelier",
                "Thailand", "Chiang Mai", "Chiang Mai, Thailand", List.of("Thai", "English"), ProviderStatus.ACTIVE,
                "Private Thai massage studio near the old city moat, treating one client per session for focused attention.",
                List.of(ServiceCategory.MASSAGE, ServiceCategory.WELLNESS));
        profileRepository.save(profile);
        submitProviderVerification(profile.getId(), VerificationType.BUSINESS_DOC);

        Listing thai = newListing(user.getId(), "Traditional Thai Massage — 90 min",
                "A full traditional Thai sequence combining rhythmic acupressure, stretching and breathwork. "
                        + "Single-client private room.",
                ServiceCategory.MASSAGE, "85.00", "EUR", false, 90,
                "Mai Thai Atelier, Chiang Mai", "18.7883", "98.9853");
        Listing prenatal = newListing(user.getId(), "Soothing Prenatal Massage",
                "A gentle side-lying session tailored to comfort and circulation for expectant parents.",
                ServiceCategory.WELLNESS, "95.00", "EUR", false, 90,
                "Mai Thai Atelier, Chiang Mai", "18.7883", "98.9853");
        thai.setStatus(ListingStatus.LIVE);
        prenatal.setStatus(ListingStatus.LIVE);
        listingRepository.save(thai);
        listingRepository.save(prenatal);

        User emily = byEmail("emily.dubois@example.com");
        User aisha = byEmail("aisha.khan@example.com");
        AvailabilitySlot done = slot(thai.getId(), user.getId(), past(3), 90);
        AvailabilitySlot upcoming = slot(prenatal.getId(), user.getId(), future(2), 90);
        slotRepository.save(done);
        slotRepository.save(upcoming);

        bookingRepository.save(booking(user.getId(), emily.getId(), thai.getId(), done.getId(),
                BookingStatus.COMPLETED, 1, "Deep consultative session — extremely professional."));
        review(user.getId(), emily.getId(), thai.getId(), 5,
                "Yin Mei's pressure was precise and the studio immaculately calm.", ReviewStatus.ACTIVE, null);
        bookingRepository.save(booking(user.getId(), aisha.getId(), prenatal.getId(), upcoming.getId(),
                BookingStatus.CONFIRMED, 1, "Booking for my first visit."));
        upcoming.setLocked(true);
        upcoming.setBookingReference("BK-MAI-2026");
        slotRepository.save(upcoming);
    }

    private void seedCoupleProvider() {
        User user = providerUser(
                "gabrielle.rousseau@example.com", "Gabrielle Rousseau", LocalDate.of(1987, 4, 18),
                Gender.FEMALE, "France", "Nice", List.of("French", "English"),
                "Retreat Host", "Designs private sensory experiences for couples overlooking the Mediterranean.");

        ProviderProfile profile = newProfile(user, null, ProviderType.INDIVIDUAL, "Riviera Couples Atelier",
                "France", "Nice", "Nice, France", List.of("French", "English"), ProviderStatus.ACTIVE,
                "Sunset dinners, coastal saunas and couple-only sound sessions on the Côte d'Azur.",
                List.of(ServiceCategory.COUPLE_EXPERIENCE, ServiceCategory.SOCIAL_ACTIVITIES));
        profileRepository.save(profile);
        submitProviderVerification(profile.getId(), VerificationType.ID);

        Listing sunset = newListing(user.getId(), "Riviera Sunset Couples Dinner",
                "A private cliff-top table, seasonal Provençal menu and a toast as the sun drops over the Esterel.",
                ServiceCategory.COUPLE_EXPERIENCE, "220.00", "EUR", false, 180,
                "Cap d'Antibes", "43.5506", "7.1291");
        Listing sauna = newListing(user.getId(), "Coastal Sauna & Cold Plunge Duo",
                "A two-hour couple ritual around a barrel sauna and cold plunge on a quiet coveside deck.",
                ServiceCategory.COUPLE_EXPERIENCE, "180.00", "EUR", false, 120,
                "Villefranche-sur-Mer", "43.7042", "7.3121");
        sunset.setStatus(ListingStatus.LIVE);
        sauna.setStatus(ListingStatus.LIVE);
        listingRepository.save(sunset);
        listingRepository.save(sauna);

        User kenji = byEmail("kenji.tanaka@example.com");
        User david = byEmail("david.kim@example.com");
        AvailabilitySlot sunSlot = slot(sunset.getId(), user.getId(), future(3), 180);
        AvailabilitySlot saunaSlot = slot(sauna.getId(), user.getId(), future(5), 120);
        slotRepository.save(sunSlot);
        slotRepository.save(saunaSlot);

        bookingRepository.save(booking(user.getId(), kenji.getId(), sunset.getId(), sunSlot.getId(),
                BookingStatus.REQUESTED, 2, "Anniversary evening for two."));
        bookingRepository.save(booking(user.getId(), david.getId(), sauna.getId(), saunaSlot.getId(),
                BookingStatus.REQUESTED, 2, "Couple escape after a busy launch."));
    }

    private void seedSocialSuspendedProvider() {
        User user = providerUser(
                "omar.salim@example.com", "Omar Salim", LocalDate.of(1991, 3, 22),
                Gender.MALE, "Lebanon", "Beirut", List.of("Arabic", "French", "English"),
                "Social Host", "Hosts rooftop social dinners colliding strangers into friends.");

        // SUSPENDED -> on-behalf bookings blocked; demonstrates suspension state.
        ProviderProfile profile = newProfile(user, null, ProviderType.INDIVIDUAL, "Beirut Rooftop Socials",
                "Lebanon", "Beirut", "Hamra, Beirut", List.of("Arabic", "English"), ProviderStatus.SUSPENDED,
                "Open-air communal dinners with live mezze, storytelling and a shared long table.",
                List.of(ServiceCategory.SOCIAL_ACTIVITIES, ServiceCategory.EVENTS));
        profileRepository.save(profile);

        Listing rooftop = newListing(user.getId(), "Long Table Rooftop Social",
                "A 20-seat long-table dinner on a rooftop with mezze, music and strangers-turned-friends.",
                ServiceCategory.SOCIAL_ACTIVITIES, "60.00", "EUR", false, 240,
                "Rooftop, Hamra", "33.8938", "35.5018");
        listingRepository.save(rooftop); // not LIVE because profile is SUSPENDED
    }

    private void seedCulturalProvider() {
        User user = providerUser(
                "valeria.santos@example.com", "Valeria Santos", LocalDate.of(1989, 8, 14),
                Gender.FEMALE, "Brazil", "Salvador", List.of("Portuguese", "English"),
                "Cultural Curator", "Curates Afro-Brazilian walking tours through Pelorinho and Candomblé history.");

        ProviderProfile profile = newProfile(user, null, ProviderType.INDIVIDUAL, "Pelorinho Histórico Walks",
                "Brazil", "Salvador", "Salvador, Brazil", List.of("Portuguese", "English"), ProviderStatus.ACTIVE,
                "Half-day cultural walks tracing the African roots, music and architecture of Bahia's old city.",
                List.of(ServiceCategory.CULTURAL_EXPERIENCES, ServiceCategory.SOCIAL_ACTIVITIES));
        profileRepository.save(profile);
        submitProviderVerification(profile.getId(), VerificationType.ID);

        Listing walk = newListing(user.getId(), "Afro-Brazilian Heritage Walk",
                "Four streets, three centuries: candomblé houses, market music and the artists of Pelorinho.",
                ServiceCategory.CULTURAL_EXPERIENCES, "55.00", "EUR", false, 180,
                "Pelorinho, Salvador", "-12.9731", "-38.5106");
        walk.setStatus(ListingStatus.LIVE);
        listingRepository.save(walk);

        User mateo = byEmail("mateo.almeida@example.com");
        User diego = byEmail("diego.martinez@example.com");
        AvailabilitySlot done = slot(walk.getId(), user.getId(), past(2), 180);
        AvailabilitySlot upcoming = slot(walk.getId(), user.getId(), future(4), 180);
        slotRepository.save(done);
        slotRepository.save(upcoming);

        bookingRepository.save(booking(user.getId(), mateo.getId(), walk.getId(), done.getId(),
                BookingStatus.COMPLETED, 1, "Wonderful, deeply researched tour."));
        review(user.getId(), mateo.getId(), walk.getId(), 5,
                "Valeria knows every doorway and its story — a highlight of Salvador.", ReviewStatus.ACTIVE, null);
        bookingRepository.save(booking(user.getId(), diego.getId(), walk.getId(), upcoming.getId(),
                BookingStatus.CONFIRMED, 2, "Bringing a colleague along."));
        upcoming.setLocked(true);
        upcoming.setBookingReference("BK-PELO-2026");
        slotRepository.save(upcoming);
    }

    // -------------------------------------------------------------------------
    // A second (ACTIVE) organization + a PENDING_ADMIN_REVIEW organization
    // -------------------------------------------------------------------------
    private void seedSecondOrganization() {
        if (allPresent("aisha.mensah@example.com")) {
            log.info("Provider/Organization seed: extra orgs already present");
            return;
        }
        seedSecondActiveOrg();
        seedPendingOrg();
    }

    private void seedSecondActiveOrg() {
        User owner = organisationUser(
                "aisha.mensah@example.com", "Aisha Mensah", LocalDate.of(1983, 9, 5),
                Gender.FEMALE, "Ghana", "Accra", List.of("English", "Twi", "French"),
                "Spa Group Director", "Leads a wellness collective across three Ghanaian retreat centres.");

        Organization org = new Organization();
        org.setOwnerUserId(owner.getId());
        org.setBusinessName("Aurora Wellness Collective");
        org.setBusinessType("WELLNESS_COLLECTIVE");
        org.setCountryOfRegistration("GH");
        org.setDescription("A collective of therapists, cooks and wellness hosts running retreats "
                + "along Ghana's coastal belt and its inland garden cities.");
        org.setLogoUrl("https://cdn.roadnet.org/aurora.svg");
        org.setLanguagesSupported(List.of("English", "Twi", "French"));
        org.setCategoriesOffered(List.of(ServiceCategory.WELLNESS, ServiceCategory.COUPLE_EXPERIENCE,
                ServiceCategory.EVENTS));
        org.setStatus(OrganizationStatus.ACTIVE);
        organizationRepository.save(org);

        OrganizationVerificationSubmission sub = new OrganizationVerificationSubmission();
        sub.setOrganizationId(org.getId());
        sub.setBusinessDocUrl("https://docs.roadnet.org/aurora-register.pdf");
        sub.setOwnerIdDocUrl("https://docs.roadnet.org/mensah-passport.png");
        sub.setTaxIdentifier("GH-5502331");
        sub.setStatus(OrganizationVerificationStatus.APPROVED);
        orgVerificationRepository.save(sub);

        // Managed profiles with headless users
        User mp1User = managedUser("managed.coastal@roadnet.org", "Cape Coast Wellness", "Ghana", "Cape Coast");
        ProviderProfile mp1 = newProfile(mp1User, org.getId(), ProviderType.ORGANIZATION, "Cape Coast Wellness",
                "Ghana", "Cape Coast", "Cape Coast, Ghana", List.of("English", "Fante"), ProviderStatus.ACTIVE,
                "Coastal yoga, bath-house rituals and garden-to-table reset programmes on Ghana's shore.",
                List.of(ServiceCategory.WELLNESS, ServiceCategory.COUPLE_EXPERIENCE));
        profileRepository.save(mp1);

        Listing coastal = newListing(mp1User.getId(), "Cape Coast Reset Weekend",
                "Two days of coastal yoga, salt-bath ritual and a plant-driven tasting menu. Max 6 guests.",
                ServiceCategory.WELLNESS, "620.00", "EUR", false, 2880,
                "Cape Coast, Ghana", "5.1053", "-1.2466");
        coastal.setStatus(ListingStatus.LIVE);
        listingRepository.save(coastal);

        User lucas = byEmail("lucas.fernandez@example.com");
        User emma = byEmail("emma.johnson@example.com");
        AvailabilitySlot done = slot(coastal.getId(), mp1User.getId(), past(5), 2880);
        AvailabilitySlot upcoming = slot(coastal.getId(), mp1User.getId(), future(8), 2880);
        slotRepository.save(done);
        slotRepository.save(upcoming);

        bookingRepository.save(booking(mp1User.getId(), lucas.getId(), coastal.getId(), done.getId(),
                BookingStatus.COMPLETED, 2, "Restorative weekend, very well organised."));
        review(mp1User.getId(), lucas.getId(), coastal.getId(), 5,
                "Genuinely calming — the bath ritual alone is worth it.", ReviewStatus.ACTIVE, null);
        bookingRepository.save(booking(mp1User.getId(), emma.getId(), coastal.getId(), upcoming.getId(),
                BookingStatus.CONFIRMED, 1, "Post-shift decompression."));
        upcoming.setLocked(true);
        upcoming.setBookingReference("BK-AURORA-2026");
        slotRepository.save(upcoming);

        // Staff: 1 MANAGER
        User manager = staffUser("kwesi.owusu@example.com", "Kwesi Owusu", LocalDate.of(1986, 12, 1),
                Gender.MALE, "Ghana", "Accra", List.of("English", "Twi"), "Operations Manager",
                "Runs daily operations for the Cape Coast wellness centre.");
        staffRole(manager.getId(), org.getId(), StaffRole.MANAGER, null);

        // Safety report against a managed profile host (target = headless managed user)
        safetyReport(emma.getId(), mp1User.getId(), ReportType.REPORT, "COMMUNICATION",
                "Slow reply to a last-minute scheduling question before travel.", ReportStatus.OPEN);
    }

    private void seedPendingOrg() {
        User owner = organisationUser(
                "thabo.ndlovu@example.com", "Thabo Ndlovu", LocalDate.of(1980, 2, 27),
                Gender.MALE, "South Africa", "Johannesburg", List.of("English", "Zulu", "Afrikaans"),
                "Experience Agency Founder", "Building an agency for township food and music experiences.");

        Organization org = new Organization();
        org.setOwnerUserId(owner.getId());
        org.setBusinessName("Jozi Culture Collective");
        org.setBusinessType("AGENCY");
        org.setCountryOfRegistration("ZA");
        org.setDescription("A proposed collective for township food trails, amapiano nights and craft markets "
                + "— pending review by the platform team.");
        org.setLogoUrl("https://cdn.roadnet.org/jozi.svg");
        org.setLanguagesSupported(List.of("English", "Zulu"));
        org.setCategoriesOffered(List.of(ServiceCategory.SOCIAL_ACTIVITIES, ServiceCategory.EVENTS,
                ServiceCategory.CULTURAL_EXPERIENCES));
        org.setStatus(OrganizationStatus.PENDING_ADMIN_REVIEW);
        organizationRepository.save(org);

        // No approved org-verification (still pending), no managed profiles yet.
    }
    private static final String[] SEED_FACES = {
        "/assets/images/1494790108377-be9c29b29330.jpg",
        "/assets/images/1500648767791-00dcc994a43e.jpg",
        "/assets/images/1516589178581-6cd7833ae3b2.jpg",
        "/assets/images/1529333166437-7750a6dd5a70.jpg",
        "/assets/images/1511795409834-ef04bbd61622.jpg",
        "/assets/images/1500534314209-a25ddb2bd429.jpg",
        "/assets/images/1529156069898-49953e39b3ac.jpg"
    };

    private String seedFaceFor(String email) {
        return SEED_FACES[Math.floorMod(email.hashCode(), SEED_FACES.length)];
    }

    private User baseUser(String email, String name, LocalDate dob, Gender gender, String country,
                          String city, List<String> languages, MaritalStatus marital,
                          String profession, String bio) {
        User user = new User();
        user.setUsername(email.split("@")[0]);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(SEED_PASSWORD));
        user.setDisplayName(name);
        user.setDob(dob);
        user.setGender(gender);
        user.setCountry(resolveCountry(country));
        user.setCity(city);
        user.setLanguages(resolveLanguages(languages));
        user.setMaritalStatus(marital);
        user.setProfession(profession);
        user.setBio(bio);
        user.setProfileImage(seedFaceFor(email));
        user.setVerified(true);
        return user;
    }

    private User providerUser(String email, String name, LocalDate dob, Gender gender, String country,
                              String city, List<String> languages, String profession, String bio) {
        User user = baseUser(email, name, dob, gender, country, city, languages,
                MaritalStatus.UNDISCLOSED, profession, bio);
        user.setAccountType(AccountType.PROVIDER);
        return userRepository.save(user);
    }

    private User organisationUser(String email, String name, LocalDate dob, Gender gender, String country,
                                  String city, List<String> languages, String profession, String bio) {
        User user = baseUser(email, name, dob, gender, country, city, languages,
                MaritalStatus.UNDISCLOSED, profession, bio);
        user.setAccountType(AccountType.ORGANISATION_AGENCY);
        return userRepository.save(user);
    }

    private User staffUser(String email, String name, LocalDate dob, Gender gender, String country,
                           String city, List<String> languages, String profession, String bio) {
        User user = baseUser(email, name, dob, gender, country, city, languages,
                MaritalStatus.SINGLE, profession, bio);
        user.setAccountType(AccountType.ORGANISATION_AGENCY);
        return userRepository.save(user);
    }

    /** Headless backing user for a managed provider profile (no real login). */
    private User managedUser(String email, String displayName, String country, String city) {
        User user = new User();
        user.setUsername(email.split("@")[0]);
        user.setEmail(email);
        user.setPasswordHash("NO_LOGIN-MANAGED");
        user.setDisplayName(displayName);
        user.setDob(LocalDate.of(1990, 1, 1));
        user.setGender(Gender.UNDISCLOSED);
        user.setCountry(resolveCountry(country));
        user.setCity(city);
        user.setMaritalStatus(MaritalStatus.UNDISCLOSED);
        user.setVerified(true);
        return userRepository.save(user);
    }

    private Country resolveCountry(String name) {
        return countryRepository.findByNameIgnoreCase(name)
                .orElse(null);
    }

    private List<Language> resolveLanguages(List<String> names) {
        if (names == null || names.isEmpty()) {
            return List.of();
        }
        return names.stream()
                .map(n -> languageRepository.findByNameIgnoreCase(n.trim()).orElse(null))
                .filter(java.util.Objects::nonNull)
                .collect(java.util.stream.Collectors.toList());
    }

    private ProviderProfile newProfile(User user, Long organizationId, ProviderType type, String businessName,
                                       String country, String city, String region, List<String> languages,
                                       ProviderStatus status, String bio, List<ServiceCategory> categories) {
        ProviderProfile profile = new ProviderProfile();
        profile.setUserId(user.getId());
        profile.setOrganizationId(organizationId);
        profile.setProviderType(type);
        profile.setBusinessName(businessName);
        profile.setCountry(country);
        profile.setCity(city);
        profile.setRegion(region);
        profile.setLanguages(List.copyOf(languages));
        profile.setBio(bio);
        profile.setCategoriesOffered(List.copyOf(categories));
        profile.setStatus(status);
        return profile;
    }

    private Listing newListing(Long providerUserId, String title, String description, ServiceCategory category,
                               String price, String currency, boolean virtual, int durationMinutes,
                               String locationName, String lat, String lng) {
        Listing listing = new Listing();
        listing.setProviderUserId(providerUserId);
        listing.setTitle(title);
        listing.setDescription(description);
        listing.setCategory(category);
        listing.setPrice(new BigDecimal(price));
        listing.setCurrency(currency);
        listing.setVirtual(virtual);
        listing.setDurationMinutes(durationMinutes);
        listing.setLocationName(locationName);
        if (lat != null && !lat.isBlank()) {
            listing.setLatitude(new BigDecimal(lat));
            listing.setLongitude(new BigDecimal(lng));
        }
        listing.setTags(List.of());
        return listing;
    }

    private AvailabilitySlot slot(Long listingId, Long providerUserId, Instant start, int durationMinutes) {
        AvailabilitySlot slot = new AvailabilitySlot();
        slot.setListingId(listingId);
        slot.setProviderUserId(providerUserId);
        slot.setStartTime(start);
        slot.setDurationMinutes(durationMinutes);
        return slot;
    }

    private Booking booking(Long providerUserId, Long clientUserId, Long listingId, Long slotId,
                            BookingStatus status, int guests, String note) {
        return booking(providerUserId, clientUserId, listingId, slotId, status, guests, note, null);
    }

    private Booking booking(Long providerUserId, Long clientUserId, Long listingId, Long slotId,
                            BookingStatus status, int guests, String note, String reference) {
        Booking booking = new Booking();
        booking.setProviderUserId(providerUserId);
        booking.setClientUserId(clientUserId);
        booking.setListingId(listingId);
        booking.setSlotId(slotId);
        booking.setStatus(status);
        booking.setGuests(guests);
        booking.setNote(note);
        return booking;
    }

    private void review(Long providerUserId, Long clientUserId, Long listingId, int rating, String comment,
                        ReviewStatus status, String providerResponse) {
        Review review = new Review();
        review.setProviderUserId(providerUserId);
        review.setClientUserId(clientUserId);
        review.setListingId(listingId);
        review.setRating(rating);
        review.setComment(comment);
        review.setStatus(status);
        review.setProviderResponse(providerResponse);
        reviewRepository.save(review);
    }

    private void submitProviderVerification(Long profileId, VerificationType type) {
        VerificationSubmission submission = new VerificationSubmission();
        submission.setProviderProfileId(profileId);
        submission.setType(type);
        submission.setDocumentUrl("https://docs.roadnet.org/verify-" + profileId + ".png");
        submission.setStatus(VerificationStatus.APPROVED);
        verificationRepository.save(submission);
    }

    private void staffRole(Long userId, Long organizationId, StaffRole role, List<Long> scope) {
        OrganizationStaffRole staff = new OrganizationStaffRole();
        staff.setOrganizationId(organizationId);
        staff.setUserId(userId);
        staff.setInternalRole(role);
        if (scope != null && !scope.isEmpty()) {
            staff.setScopedProviderIds(List.copyOf(scope));
        }
        staff.setStatus("ACTIVE");
        staffRoleRepository.save(staff);
    }

    private void safetyReport(Long reporterUserId, Long targetUserId, ReportType type, String category,
                              String description, ReportStatus status) {
        SafetyReport report = new SafetyReport();
        report.setReporterUserId(reporterUserId);
        report.setTargetUserId(targetUserId);
        report.setType(type);
        report.setCategory(category);
        report.setDescription(description);
        report.setStatus(status);
        safetyReportRepository.save(report);
    }

    private User byEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("Seed user missing: " + email));
    }

    private static Instant past(int days) {
        return Instant.now().minusSeconds((long) days * 86400L + ThreadLocalRandom.current().nextLong(60, 3600));
    }

    private static Instant future(int days) {
        return Instant.now().plusSeconds((long) days * 86400L + ThreadLocalRandom.current().nextLong(60, 3600));
    }
}