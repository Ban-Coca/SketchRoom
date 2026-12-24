package com.sketchroom.api.auth;

import com.sketchroom.api.config.AppProperties;
import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.sql.Time;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
public class TokenService {
    private final JwtEncoder encoder;
    private final AppProperties props;

    public TokenService(JwtEncoder encoder, AppProperties props){
        this.encoder = encoder;
        this.props = props;
    }

    public ResponseCookie sessionCookie(UUID userId) {
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder()
                .subject(userId.toString())
                .issuedAt(now)
                .expiresAt(now.plus(props.jwt().ttl()))
                .build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return cookie(token, props.jwt().ttl());
    }

    public ResponseCookie clearedCookie() {
        return cookie("", Duration.ZERO);
    }

    private ResponseCookie cookie(String value, Duration max) {
        return ResponseCookie.from(props.cookie().name(), value)
                .httpOnly(true).secure(props.cookie().secure())
                .sameSite("Lax").path("/").maxAge(max)
                .build();
    }
}
