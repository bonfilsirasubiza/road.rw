package com.roadnet.service;

import com.roadnet.dto.UpdateRequest;
import com.roadnet.dto.UserResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.repository.UserRepository;
import com.roadnet.security.SecurityUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;

    public UserService(UserRepository userRepository, UserMapper userMapper) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
    }

    @Transactional(readOnly = true)
    public UserDetails loadUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
        return new SecurityUser(user);
    }

    public User findByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
    }

    public User loadUserById(Long id) {
        return userRepository.findById(id).orElse(null);
    }

    @Transactional
    public UserResponse updateProfile(User user, UpdateRequest request) {
        // Compatibility-critical fields are immutable after profile completion.
        if (user.isProfileCompleted()) {
            rejectProtectedFields(request);
        }

        if (request.getDisplayName() != null && !request.getDisplayName().isBlank()) {
            user.setDisplayName(request.getDisplayName().trim());
        }

        userRepository.save(user);
        return userMapper.toResponse(user);
    }

    private void rejectProtectedFields(UpdateRequest request) {
        if (request.getGender() != null) {
            throw new ApiException("Gender cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
        if (request.getDob() != null) {
            throw new ApiException("Date of birth cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
        if (request.getCountry() != null) {
            throw new ApiException("Country cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
        if (request.getCity() != null) {
            throw new ApiException("City cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
        if (request.getAddress() != null) {
            throw new ApiException("Address cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
        if (request.getBio() != null) {
            throw new ApiException("About Me cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
        if (request.getMaritalStatus() != null) {
            throw new ApiException("Marital status cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
        if (request.getLanguages() != null && !request.getLanguages().isEmpty()) {
            throw new ApiException(
                    "Languages are added only and cannot be replaced. Use the add-language endpoint.",
                    HttpStatus.BAD_REQUEST);
        }
        if (request.getInterests() != null && !request.getInterests().isEmpty()) {
            throw new ApiException("Interests cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
        if (request.getLifestyle() != null && !request.getLifestyle().isEmpty()) {
            throw new ApiException("Lifestyle cannot be changed after profile completion", HttpStatus.BAD_REQUEST);
        }
    }
}