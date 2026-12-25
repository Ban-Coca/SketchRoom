package com.sketchroom.api.board;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "board_members")
public class BoardMember {
    @EmbeddedId
    private BoardMemberId id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt = Instant.now();

    protected BoardMember() {}

    public BoardMember(UUID boardId, UUID userId, Role role){
        this.id = new BoardMemberId(boardId, userId);
        this.role = role;
    }

    public Role getRole(){
        return role;
    }
}
