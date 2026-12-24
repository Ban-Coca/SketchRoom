package com.sketchroom.api;

import org.springframework.http.MediaType;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.jwt.secret=test-secret-0123456789-0123456789")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class AuthIntegrationTest {
    @Autowired
    MockMvc mvc;

    @Test
    void cookieAloneCannotWrite() throws Exception {
        var session = mvc.perform(post("/api/auth/signup").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
              {"email":"a@example.com","displayName":"Ana","password":"correct-horse"}"""))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getCookie("sketchroom_token");

        // no controller yet, but the CSRF filter runs first. A 404 here means the hole is open.
        assert session != null;
        mvc.perform(post("/api/boards").cookie(session)).andExpect(status().isForbidden());
    }
}
