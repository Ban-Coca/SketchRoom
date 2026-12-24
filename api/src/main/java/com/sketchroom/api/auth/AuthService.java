package com.sketchroom.api.auth;

import com.sketchroom.api.auth.dto.LoginRequest;
import com.sketchroom.api.auth.dto.SignupRequest;
import com.sketchroom.api.user.User;
import com.sketchroom.api.user.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
        this.dummyHash = encoder.encode("timing-equalizer");
    }

    public User signup(SignupRequest request) {
        if(tooLong(request.password())) throw  new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password too long");
        var user = new User(normalize(request.email()), request.displayName().trim(), encoder.encode(request.password()));

        try {
            return users.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) { // the unique index on lower(email)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }
    }

    public User login(LoginRequest req) {
        var user = users.findByEmail(normalize(req.email()));
        String hash = user.map(User::getPasswordHash).orElse(dummyHash); // same work for unknown emails
        boolean ok = !tooLong(req.password()) && encoder.matches(req.password(), hash);
        if (!ok || user.isEmpty()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        return user.get();
    }

    private static String normalize(String email) { return email.trim().toLowerCase(Locale.ROOT); }
    private static boolean tooLong(String pw) { return pw.getBytes(StandardCharsets.UTF_8).length > 72; }

}
