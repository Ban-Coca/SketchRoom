package com.sketchroom.api;

import com.sketchroom.api.board.BoardMember;
import com.sketchroom.api.board.BoardMemberRepository;
import com.sketchroom.api.board.Role;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.jwt.secret=test-secret-0123456789-0123456789")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class BoardPermissionMatrixTest {
    @Autowired
    MockMvc mvc;
    @Autowired
    BoardMemberRepository members;

    record TestUser(UUID id, Cookie cookie) {}
    TestUser owner, editor, viewer, outsider;
    UUID boardId;

    @BeforeEach
    void setUp() throws Exception {
        owner = signUp(); editor = signUp(); viewer = signUp(); outsider = signUp();
        String body = mvc.perform(post("/api/boards").with(csrf()).cookie(owner.cookie())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Plan\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        boardId = UUID.fromString(JsonPath.read(body, "$.id"));
        members.save(new BoardMember(boardId, editor.id(), Role.EDITOR));
        members.save(new BoardMember(boardId, viewer.id(), Role.VIEWER));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({
            // action,      owner, editor, viewer, outsider, anonymous
            "get,           200,   200,    200,    404,      401",
            "rename,        200,   403,    403,    404,      401",
            "delete,        204,   403,    403,    404,      401",
            "members,       200,   200,    200,    404,      401",
            "removeViewer,  204,   403,    403,    404,      401",
    })
    void matrix(String action, int asOwner, int asEditor, int asViewer, int asOutsider, int asAnonymous)
            throws Exception {
        check(action, editor.cookie(), asEditor);
        check(action, viewer.cookie(), asViewer);
        check(action, outsider.cookie(), asOutsider);
        check(action, null, asAnonymous);
        check(action, owner.cookie(), asOwner); // last, because it changes data
    }

    private void check(String action, Cookie cookie, int expected) throws Exception {
        var request = switch (action) {
            case "get" -> get("/api/boards/{id}", boardId);
            case "rename" -> patch("/api/boards/{id}", boardId)
                    .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"New\"}");
            case "delete" -> delete("/api/boards/{id}", boardId);
            case "members" -> get("/api/boards/{id}/members", boardId);
            case "removeViewer" -> delete("/api/boards/{id}/members/{m}", boardId, viewer.id());
            default -> throw new IllegalArgumentException(action);
        };
        if (cookie != null) request.cookie(cookie);
        mvc.perform(request.with(csrf())).andExpect(status().is(expected));
    }

    private TestUser signUp() throws Exception {
        String email = UUID.randomUUID() + "@example.com";
        var response = mvc.perform(post("/api/auth/signup").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"displayName\":\"T\",\"password\":\"correct-horse\"}".formatted(email)))
                .andExpect(status().isCreated())
                .andReturn().getResponse();
        return new TestUser(UUID.fromString(JsonPath.read(response.getContentAsString(), "$.id")),
                response.getCookie("sketchroom_token"));
    }
}
