package com.sketchroom.api.board.dto;

import com.sketchroom.api.board.Role;

import java.time.Instant;
import java.util.UUID;

public record BoardResponse(UUID id,String title, Role role, Instant updatedAt) { }
