package com.sketchroom.api.auth;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.web.util.WebUtils;

public class CookieBearerTokenResolver implements BearerTokenResolver{
    private final String cookieName;

    public CookieBearerTokenResolver(String cookieName) { this.cookieName = cookieName; }

    @Override
    public String resolve(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (path.startsWith("/api/auth/") || path.equals("/api/csrf")) return null;
        var cookie = WebUtils.getCookie(request, cookieName);
        return cookie == null || cookie.getValue().isBlank() ? null : cookie.getValue();
    }
}
