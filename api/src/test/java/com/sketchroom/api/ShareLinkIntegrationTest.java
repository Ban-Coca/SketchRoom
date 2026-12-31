package com.sketchroom.api;

import com.jayway.jsonpath.JsonPath;
import com.sketchroom.api.board.BoardMember;
import com.sketchroom.api.board.BoardMemberId;
import com.sketchroom.api.board.BoardMemberRepository;
import com.sketchroom.api.board.Role;
import com.sketchroom.api.sharelink.LinkRole;
import com.sketchroom.api.sharelink.ShareLink;
import com.sketchroom.api.sharelink.ShareLinkRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.jwt.secret=test-secret-0123456789-0123456789")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ShareLinkIntegrationTest {
    @Autowired
    MockMvc mvc;
    @Autowired
    BoardMemberRepository members;
    @Autowired
    ShareLinkRepository links;

    record TestUser(UUID id, Cookie cookie) {}
    TestUser owner, editor, viewer, outsider;
    UUID boardId;

    @BeforeEach
    void setUp() throws Exception {
        owner = signUp();
        editor = signUp();
        viewer = signUp();
        outsider = signUp();
        String board = mvc.perform(post("/api/boards").with(csrf()).cookie(owner.cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Share test\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        boardId = UUID.fromString(JsonPath.read(board, "$.id"));
        members.save(new BoardMember(boardId, editor.id(), Role.EDITOR));
        members.save(new BoardMember(boardId, viewer.id(), Role.VIEWER));
    }

    @Test
    void ownerCanCreateListAndRevokeInvitation() throws Exception {
        String response = mvc.perform(post(linksPath()).with(csrf()).cookie(owner.cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"VIEWER\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("VIEWER"))
                .andReturn().getResponse().getContentAsString();
        UUID linkId = UUID.fromString(JsonPath.read(response, "$.id"));
        String token = JsonPath.read(response, "$.token");
        assertTrue(links.existsById(linkId));
        assertEquals(LinkRole.VIEWER, links.findById(linkId).orElseThrow().getRole());

        mvc.perform(get(linksPath()).with(csrf()).cookie(owner.cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(linkId.toString()));

        mvc.perform(delete(linkPath(linkId)).with(csrf()).cookie(owner.cookie()))
                .andExpect(status().isNoContent());
        assertFalse(links.existsById(linkId));
        mvc.perform(post("/api/share-links/{token}/accept", token).with(csrf()).cookie(outsider.cookie()))
                .andExpect(status().isNotFound());
    }

    @Test
    void editorsAndViewersCannotManageInvitations() throws Exception {
        ShareLink link = saveLink(LinkRole.EDITOR, "existing-link");
        for (TestUser user : new TestUser[]{editor, viewer}) {
            mvc.perform(post(linksPath()).with(csrf()).cookie(user.cookie())
                            .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"VIEWER\"}"))
                    .andExpect(status().isForbidden());
            mvc.perform(get(linksPath()).with(csrf()).cookie(user.cookie()))
                    .andExpect(status().isForbidden());
            mvc.perform(delete(linkPath(link.getId())).with(csrf()).cookie(user.cookie()))
                    .andExpect(status().isForbidden());
        }
        assertTrue(links.existsById(link.getId()));
        assertEquals(1, links.findByBoardId(boardId).size());
    }

    @Test
    void nonMemberCannotManageInvitations() throws Exception {
        ShareLink link = saveLink(LinkRole.VIEWER, "outsider-link");
        mvc.perform(post(linksPath()).with(csrf()).cookie(outsider.cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"VIEWER\"}"))
                .andExpect(status().isNotFound());
        mvc.perform(get(linksPath()).with(csrf()).cookie(outsider.cookie()))
                .andExpect(status().isNotFound());
        mvc.perform(delete(linkPath(link.getId())).with(csrf()).cookie(outsider.cookie()))
                .andExpect(status().isNotFound());
        assertTrue(links.existsById(link.getId()));
    }

    @Test
    void protectedInvitationEndpointsRequireAuthentication() throws Exception {
        ShareLink link = saveLink(LinkRole.VIEWER, "anonymous-link");
        mvc.perform(post(linksPath()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"VIEWER\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(linksPath()).with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(delete(linkPath(link.getId())).with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/share-links/{token}/accept", link.getToken()).with(csrf()))
                .andExpect(status().isUnauthorized());
        assertTrue(links.existsById(link.getId()));
    }

    @Test
    void ownerCannotCreateOwnerInvitation() throws Exception {
        mvc.perform(post(linksPath()).with(csrf()).cookie(owner.cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"OWNER\"}"))
                .andExpect(status().isBadRequest());
        assertTrue(links.findByBoardId(boardId).isEmpty());
    }

    @Test
    void expiredRevokedAndUnknownTokensCannotBeAccepted() throws Exception {
        ShareLink expired = links.save(new ShareLink(boardId, LinkRole.VIEWER, "expired-" + UUID.randomUUID(),
                Instant.now().minusSeconds(1)));
        ShareLink revoked = saveLink(LinkRole.EDITOR, "revoked-link");
        mvc.perform(delete(linkPath(revoked.getId())).with(csrf()).cookie(owner.cookie()))
                .andExpect(status().isNoContent());

        for (String token : new String[]{expired.getToken(), revoked.getToken(), "missing-" + UUID.randomUUID()}) {
            mvc.perform(post("/api/share-links/{token}/accept", token).with(csrf()).cookie(outsider.cookie()))
                    .andExpect(status().isNotFound());
        }
        assertTrue(links.existsById(expired.getId()));
        assertFalse(links.existsById(revoked.getId()));
        assertTrue(members.findById(new BoardMemberId(boardId, outsider.id())).isEmpty());
    }

    @Test
    void ownerKeepsOwnerRoleWhenAcceptingViewerInvitation() throws Exception {
        String invitation = mvc.perform(post(linksPath()).with(csrf()).cookie(owner.cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"VIEWER\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String token = JsonPath.read(invitation, "$.token");

        mvc.perform(post("/api/share-links/{token}/accept", token).with(csrf()).cookie(owner.cookie()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.boardId").value(boardId.toString()));

        assertEquals(Role.OWNER,
                members.findById(new BoardMemberId(boardId, owner.id())).orElseThrow().getRole());
    }

    @Test
    void sessionCookieWithoutCsrfHeaderCannotCreateInvitation() throws Exception {
        mvc.perform(post(linksPath()).cookie(owner.cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"VIEWER\"}"))
                .andExpect(status().isForbidden());
        assertTrue(links.findByBoardId(boardId).isEmpty());
    }

    private ShareLink saveLink(LinkRole role, String tokenPrefix) {
        return links.save(new ShareLink(boardId, role, tokenPrefix + "-" + UUID.randomUUID(),
                Instant.now().plusSeconds(3600)));
    }

    private String linksPath() {
        return "/api/boards/" + boardId + "/links";
    }

    private String linkPath(UUID linkId) {
        return linksPath() + "/" + linkId;
    }

    private TestUser signUp() throws Exception {
        String email = UUID.randomUUID() + "@example.com";
        var response = mvc.perform(post("/api/auth/signup").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"displayName\":\"T\",\"password\":\"correct-horse\"}"
                                .formatted(email)))
                .andExpect(status().isCreated())
                .andReturn().getResponse();
        return new TestUser(UUID.fromString(JsonPath.read(response.getContentAsString(), "$.id")),
                response.getCookie("sketchroom_token"));
    }
}
