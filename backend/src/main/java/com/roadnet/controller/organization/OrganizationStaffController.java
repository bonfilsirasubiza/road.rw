package com.roadnet.controller.organization;

import com.roadnet.dto.organization.StaffInviteRequest;
import com.roadnet.dto.organization.StaffMemberResponse;
import com.roadnet.dto.organization.StaffScopeUpdateRequest;
import com.roadnet.security.CurrentUser;
import com.roadnet.service.organization.OrganizationStaffService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/organization/staff")
public class OrganizationStaffController {

    private final OrganizationStaffService staffService;

    public OrganizationStaffController(OrganizationStaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    public List<StaffMemberResponse> list() {
        return staffService.list(CurrentUser.get());
    }

    @PostMapping("/invite")
    public ResponseEntity<StaffMemberResponse> invite(@Valid @RequestBody StaffInviteRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(staffService.invite(CurrentUser.get(), request));
    }

    @PutMapping("/{roleId}/scope")
    public StaffMemberResponse updateScope(@PathVariable Long roleId, @RequestBody StaffScopeUpdateRequest request) {
        return staffService.updateScope(CurrentUser.get(), roleId, request);
    }

    @PutMapping("/{roleId}/role")
    public StaffMemberResponse changeRole(@PathVariable Long roleId,
                                          @RequestParam String role) {
        return staffService.changeRole(CurrentUser.get(), roleId, role);
    }

    @DeleteMapping("/{roleId}")
    public ResponseEntity<Void> remove(@PathVariable Long roleId) {
        staffService.remove(CurrentUser.get(), roleId);
        return ResponseEntity.noContent().build();
    }
}