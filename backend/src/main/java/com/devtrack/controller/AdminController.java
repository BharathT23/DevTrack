package com.devtrack.controller;

import com.devtrack.dto.UserRoleUpdateRequest;
import com.devtrack.dto.UserSummaryResponse;
import com.devtrack.entity.Role;
import com.devtrack.entity.User;
import com.devtrack.repository.UserRepository;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;

    public AdminController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserSummaryResponse>> getAllUsers() {
        List<UserSummaryResponse> users = userRepository.findAll()
                .stream()
                .map(UserSummaryResponse::new)
                .toList();

        return ResponseEntity.ok(users);
    }

    @PutMapping("/users/{id}/role")
    @Transactional
    public ResponseEntity<UserSummaryResponse> updateUserRole(
            @PathVariable Long id,
            @Valid @RequestBody UserRoleUpdateRequest request,
            Authentication authentication) {

        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        // Prevent administrators from changing their own access level.
        if (target.getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "You cannot change your own role");
        }

        final Role requestedRole;
        try {
            requestedRole = Role.valueOf(request.getRole().trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException | NullPointerException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Role must be ADMIN or EMPLOYEE");
        }

        if (target.getRole() == requestedRole) {
            return ResponseEntity.ok(new UserSummaryResponse(target));
        }

        // Never allow the workspace to end up without an administrator.
        if (target.getRole() == Role.ADMIN
                && requestedRole == Role.EMPLOYEE
                && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "The last administrator cannot be demoted");
        }

        target.setRole(requestedRole);
        User saved = userRepository.save(target);

        return ResponseEntity.ok(new UserSummaryResponse(saved));
    }

    @DeleteMapping("/users/{id}")
    @Transactional
    public ResponseEntity<Void> deleteUser(@PathVariable Long id, Authentication authentication) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        if (target.getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "You cannot delete your own account");
        }

        if (target.getRole() == Role.ADMIN
                && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "The last administrator cannot be deleted");
        }

        userRepository.delete(target);
        return ResponseEntity.noContent().build();
    }
}
