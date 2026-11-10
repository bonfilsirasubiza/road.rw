package com.roadnet.security;

import com.roadnet.model.User;
import com.roadnet.model.enums.UserStatus;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public class SecurityUser implements UserDetails {

    private final User user;

    public SecurityUser(User user) {
        this.user = user;
    }

    public User getUser() {
        return user;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        String role = user.getRole() == null ? "USER" : user.getRole().name();
        return List.of(new SimpleGrantedAuthority("ROLE_" + role));
    }

    @Override
    public String getPassword() {
        return user.getPasswordHash();
    }

    @Override
    public String getUsername() {
        return user.getEmail();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    /**
     * The single definition of "this account may use protected areas".
     *
     * <p>Every transport has to agree on this. The HTTP filter consults it via
     * {@link #isEnabled()}; the chat WebSocket authenticates itself outside the
     * filter chain and calls it directly. When the two disagreed, a suspended
     * account was refused by REST but could still hold an open socket and keep
     * sending frames.
     *
     * <p>Fails CLOSED on a null status. The column is {@code NOT NULL} so the
     * case is unreachable from the database, but an authentication predicate
     * must not grant access because a field it did not understand was empty.
     */
    public static boolean isAccessAllowed(UserStatus status) {
        return status == UserStatus.ACTIVE || status == UserStatus.PENDING;
    }

    @Override
    public boolean isEnabled() {
        return isAccessAllowed(user.getStatus());
    }
}
