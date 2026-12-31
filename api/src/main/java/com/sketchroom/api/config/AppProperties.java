package com.sketchroom.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties("app")
public record AppProperties (String webOrigin, Jwt jwt, Cookie cookie){
    public record Jwt(String secret, Duration ttl){}
    public record Cookie(String name, boolean secure){}
}
