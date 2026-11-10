package com.roadnet.config;

import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import com.roadnet.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdminSeederTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
    private final AdminSeeder seeder = new AdminSeeder(userRepository, passwordEncoder);

    @Test
    void seedsSuperAdminWithVerifiedRoleWhenMissing() {
        when(userRepository.findByEmail(AdminSeeder.ADMIN_EMAIL)).thenReturn(Optional.empty());
        when(passwordEncoder.encode(AdminSeeder.ADMIN_PASSWORD)).thenReturn("encoded-hash");

        seeder.run();

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User admin = captor.getValue();
        assertThat(admin.getEmail()).isEqualTo(AdminSeeder.ADMIN_EMAIL);
        assertThat(admin.getUsername()).isEqualTo(User.usernameFromEmail(AdminSeeder.ADMIN_EMAIL));
        assertThat(admin.getPasswordHash()).isEqualTo("encoded-hash");
        assertThat(admin.getRole()).isEqualTo(Role.SUPER_ADMIN);
        assertThat(admin.isVerified()).isTrue();
    }

    @Test
    void doesNotDuplicateAdminWhenAlreadyPresent() {
        when(userRepository.findByEmail(AdminSeeder.ADMIN_EMAIL))
                .thenReturn(Optional.of(new User()));

        seeder.run();

        verify(userRepository, never()).save(org.mockito.ArgumentMatchers.any());
    }
}