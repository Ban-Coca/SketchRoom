package com.sketchroom.api.board;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.util.UUID;

@Embeddable
public record BoardMemberId(
        @Column(name = "board_id") UUID boardId,
        @Column(name = "user_id") UUID userId) {}
