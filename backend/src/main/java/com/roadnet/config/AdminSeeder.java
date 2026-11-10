package com.roadnet.config;

import com.roadnet.model.User;
import com.roadnet.model.enums.Gender;
import com.roadnet.model.enums.Role;
import com.roadnet.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Component
@ConditionalOnProperty(name = "roadnet.seed.demo-enabled", havingValue = "true", matchIfMissing = true)
public class AdminSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    public static final String ADMIN_EMAIL =
            System.getenv().getOrDefault("ROADNET_SEED_ADMIN_EMAIL", "admin@gmail.com");
    public static final String ADMIN_PASSWORD =
            System.getenv().getOrDefault("ROADNET_SEED_ADMIN_PASSWORD", "Admin@12345");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.findByEmail(ADMIN_EMAIL).isPresent()) {
            return;
        }

        User admin = new User();
        admin.setEmail(ADMIN_EMAIL);
        admin.setUsername(User.usernameFromEmail(ADMIN_EMAIL));
        admin.setPasswordHash(passwordEncoder.encode(ADMIN_PASSWORD));
        admin.setDisplayName("RoadNet Admin");
        admin.setDob(LocalDate.of(1985, 1, 1));
        admin.setGender(Gender.UNDISCLOSED);
        admin.setCountry(null);
        admin.setCity(null);
        admin.setRole(Role.SUPER_ADMIN);
        admin.setVerified(true);
        userRepository.save(admin);

        log.info("Seeded SUPER_ADMIN account: {}", ADMIN_EMAIL);
    }
}