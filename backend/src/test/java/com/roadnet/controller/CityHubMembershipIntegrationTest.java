package com.roadnet.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.roadnet.model.User;
import com.roadnet.model.enums.Role;
import com.roadnet.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Joining a hub is a Super Admin reviewed request, not an instant membership:
 * a member's join creates a PENDING request without changing the hub's member
 * count, the request is idempotent and canonicalised, and only a SUPER_ADMIN
 * approval materialises the persisted membership. Leaving reverses it. Runs
 * against real PostgreSQL so the unique constraints and counted-once union are
 * exercised for real.
 */
class CityHubMembershipIntegrationTest extends AbstractIntegrationTest {

    private static final String KIGALI_JOIN = "/api/cities/hubs/Kigali/join";
    private static final String HUBS = "/api/cities/hubs";
    private static final String ADMIN_REQUESTS = "/api/admin/hub-requests";

    @Test
    void joiningAHubCreatesPendingRequestWithoutGrantingMembership() throws Exception {
        User user = data.createUser();
        long base = kigaliPeople(user);

        MvcResult result = mockMvc.perform(post(KIGALI_JOIN).with(as(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.city").value("Kigali"))
                .andExpect(jsonPath("$.joined").value(false))
                .andExpect(jsonPath("$.members").value((int) base))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.pendingApproval").value(true))
                .andExpect(jsonPath("$.requestId").isNumber())
                .andReturn();

        long requestId = objectMapper.readTree(result.getResponse().getContentAsString())
                .path("requestId").asLong();

        JsonNode row = kigaliRow(user);
        assertThat(row.path("joined").asBoolean()).as("hubs list reports not joined yet").isFalse();
        assertThat(row.path("people").asLong()).as("member count unchanged").isEqualTo(base);
        assertThat(db.count("SELECT count(*) FROM hub_memberships WHERE user_id = ?", user.getId()))
                .as("no membership before approval").isZero();
        assertThat(db.count(
                "SELECT count(*) FROM hub_join_requests WHERE id = ? AND status = 'PENDING'",
                requestId))
                .as("one pending request").isEqualTo(1);
    }

    @Test
    void approvingARequestMaterialisesMembershipAndMovesTheCountByOne() throws Exception {
        User user = data.createUser();
        User admin = data.createUser(Role.SUPER_ADMIN);
        long base = kigaliPeople(user);

        long requestId = join(user);

        mockMvc.perform(post(ADMIN_REQUESTS + "/" + requestId + "/approve").with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        JsonNode row = kigaliRow(user);
        assertThat(row.path("joined").asBoolean()).as("hubs list reports joined").isTrue();
        assertThat(row.path("people").asLong()).as("member count persisted").isEqualTo(base + 1);
        assertThat(db.count("SELECT count(*) FROM hub_memberships WHERE user_id = ?", user.getId()))
                .as("one membership row").isEqualTo(1);

        mockMvc.perform(get("/api/cities/hubs/joined").with(as(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem("Kigali")));
    }

    @Test
    void theCityIsCanonicalisedSoCaseDoesNotCreateASecondRequest() throws Exception {
        User user = data.createUser();

        mockMvc.perform(post("/api/cities/hubs/kigali/join").with(as(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.city").value("Kigali"))
                .andExpect(jsonPath("$.status").value("PENDING"));

        long requestId = join(user, KIGALI_JOIN);

        assertThat(db.count(
                "SELECT count(*) FROM hub_join_requests WHERE user_id = ? AND city = 'Kigali'",
                user.getId()))
                .as("one canonical request row").isEqualTo(1);
        assertThat(db.count("SELECT count(*) FROM hub_join_requests WHERE user_id = ?", user.getId()))
                .as("case does not create a second request").isEqualTo(1);
        assertThat(requestId).isPositive();
    }

    @Test
    void joiningTwiceIsIdempotentAndNeverStacksRequests() throws Exception {
        User user = data.createUser();
        long base = kigaliPeople(user);

        long first = join(user);

        mockMvc.perform(post(KIGALI_JOIN).with(as(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requestId").value((int) first))
                .andExpect(jsonPath("$.members").value((int) base));

        assertThat(db.count("SELECT count(*) FROM hub_join_requests WHERE user_id = ?", user.getId()))
                .as("still a single request").isEqualTo(1);
        assertThat(kigaliPeople(user)).as("count unchanged by the second join").isEqualTo(base);
    }

    @Test
    void leavingAfterApprovalReversesTheMembershipAndIsIdempotent() throws Exception {
        User user = data.createUser();
        User admin = data.createUser(Role.SUPER_ADMIN);
        long base = kigaliPeople(user);

        long requestId = join(user);
        approve(admin, requestId);

        mockMvc.perform(delete(KIGALI_JOIN).with(as(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.joined").value(false))
                .andExpect(jsonPath("$.members").value((int) base));

        mockMvc.perform(delete(KIGALI_JOIN).with(as(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.members").value((int) base));

        assertThat(kigaliRow(user).path("joined").asBoolean()).as("no longer joined").isFalse();
        assertThat(db.count("SELECT count(*) FROM hub_memberships WHERE user_id = ?", user.getId()))
                .as("membership removed").isZero();
    }

    @Test
    void anUnknownCityIsRejectedRatherThanInventingAHub() throws Exception {
        User user = data.createUser();

        mockMvc.perform(post("/api/cities/hubs/Atlantis/join").with(as(user)))
                .andExpect(status().isNotFound());
    }

    @Test
    void twoUsersJoiningCreateTwoPendingRequestsAndDoNotCountAsMembers() throws Exception {
        User a = data.createUser();
        User b = data.createUser();
        long base = kigaliPeople(a);

        join(a);
        join(b);

        assertThat(kigaliPeople(a)).as("pending requests do not count as members").isEqualTo(base);

        assertThat(db.count(
                "SELECT count(*) FROM hub_join_requests WHERE user_id IN (?, ?) AND status = 'PENDING'",
                a.getId(), b.getId()))
                .as("one pending request per user").isEqualTo(2);
    }

    // ------------------------------------------------------------------ helpers

    private long join(User user) throws Exception {
        return join(user, KIGALI_JOIN);
    }

    private long join(User user, String path) throws Exception {
        String body = mockMvc.perform(post(path).with(as(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).path("requestId").asLong();
    }

    private void approve(User admin, long requestId) throws Exception {
        mockMvc.perform(post(ADMIN_REQUESTS + "/" + requestId + "/approve").with(as(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
    }

    private long kigaliPeople(User user) throws Exception {
        return kigaliRow(user).path("people").asLong();
    }

    private JsonNode kigaliRow(User user) throws Exception {
        String body = mockMvc.perform(get(HUBS).with(as(user)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode hubs = objectMapper.readTree(body);
        for (JsonNode hub : hubs) {
            if ("Kigali".equals(hub.path("name").asText())) return hub;
        }
        throw new AssertionError("Kigali hub missing from /api/cities/hubs");
    }
}
