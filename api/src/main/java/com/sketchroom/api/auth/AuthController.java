package com.sketchroom.api.auth;

import com.sketchroom.api.auth.dto.LoginRequest;
import com.sketchroom.api.auth.dto.SignupRequest;
import com.sketchroom.api.user.User;
import com.sketchroom.api.user.dto.UserResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthService auth;
    private final TokenService tokens;

    public AuthController(AuthService auth, TokenService tokens) {
        this.auth = auth;
        this.tokens = tokens;
    }

    @GetMapping("/csrf")
    ResponseEntity<Void> csrf(CsrfToken token) {
        token.getToken(); // forces the XSRF-TOKEN cookie to be written
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auth/signup")
    ResponseEntity<UserResponse> signup(@Valid @RequestBody SignupRequest req) {
        return signedIn(HttpStatus.CREATED, auth.signup(req));
    }

    @PostMapping("/auth/login")
    ResponseEntity<UserResponse> login(@Valid @RequestBody LoginRequest req) {
        return signedIn(HttpStatus.OK, auth.login(req));
    }

    @PostMapping("/auth/logout")
    ResponseEntity<Void> logout() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, tokens.clearedCookie().toString()).build();
    }

    private ResponseEntity<UserResponse> signedIn(HttpStatus status, User user) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, tokens.sessionCookie(user.getId()).toString())
                .body(UserResponse.from(user));
    }
}
