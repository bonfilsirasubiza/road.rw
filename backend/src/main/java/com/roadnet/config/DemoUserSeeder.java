package com.roadnet.config;

import com.roadnet.model.User;
import com.roadnet.model.enums.Gender;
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
public class DemoUserSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUserSeeder.class);

    public static final String DEMO_USERNAME = "ravi.sharma";
    public static final String DEMO_EMAIL = "ravi.sharma@example.com";
    public static final String DEMO_PASSWORD = "SeedPass123!";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoUserSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.findByEmail(DEMO_EMAIL).isPresent()
                || userRepository.findByUsername(DEMO_USERNAME).isPresent()) {
            return;
        }

        User user = new User();
        user.setUsername(DEMO_USERNAME);
        user.setEmail(DEMO_EMAIL);
        user.setPasswordHash(passwordEncoder.encode(DEMO_PASSWORD));
        user.setDisplayName("Ravi Sharma");
        user.setDob(LocalDate.of(1992, 5, 17));
        user.setGender(Gender.MALE);
        user.setCity("Nairobi");
        user.setVerified(true);
        user.setProfileCompleted(true);
        userRepository.save(user);

        log.info("Seeded demo user: {} (password: {})", DEMO_USERNAME, DEMO_PASSWORD);
    }
}