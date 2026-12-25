package com.sketchroom.api.board.dto;

import com.sketchroom.api.board.Role;

import java.time.Instant;
import java.util.UUID;

public record MemberResponse(UUID userId, String displayName, Role role, Instant joinedAt) {}