package com.sketchroom.api.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class RequestIdFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(RequestIdFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        String id = req.getHeader("X-Request-Id");
        if(id == null || !id.matches("[A-Za-z0-9-]{1,64}")){
            chain.doFilter(req, res);
            return;
        }

        MDC.put("requestId", id);

        try{
            chain.doFilter(req, res);
            log.info("{} {} -> {}", req.getMethod(), req.getRequestURI(), res.getStatus());
        } finally {
            MDC.remove("requestId");
        }
    }
}
