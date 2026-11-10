package com.roadnet.config;

import com.roadnet.model.User;
import com.roadnet.repository.UserRepository;
import com.roadnet.service.DiscoverService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Warms up JIT-compiled hot paths (bcrypt + discover query graph) right after
 * boot so the very first real user request is not the one paying tiered
 * compilation cost. Every warmup step is best-effort and never breaks boot.
 */
@Component
public class StartupWarmup {
    private static final Logger log = LoggerFactory.getLogger(StartupWarmup.class);

    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;
    private final DiscoverService discoverService;

    public StartupWarmup(PasswordEncoder passwordEncoder, UserRepository userRepository,
                         DiscoverService discoverService) {
        this.passwordEncoder = passwordEncoder;
        this.userRepository = userRepository;
        this.discoverService = discoverService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void warm() {
        try {
            passwordEncoder.encode("startup-warmup-bcrypt-jit");
        } catch (Exception e) {
            log.debug("Warmup: bcrypt skipped: {}", e.getMessage());
        }
        try {
            Optional<User> demo = userRepository.findByEmail("ravi.sharma@example.com");
            demo.ifPresent(user -> discoverService.getDiscoverCandidates(user.getId(), 0, 6, 75,
                    new DiscoverService.DiscoverFilters(null, null, null, null, null, null)));
        } catch (Exception e) {
            log.debug("Warmup: discover skipped: {}", e.getMessage());
        }
        log.info("Startup warmup complete (bcrypt + discover path)");
    }
}