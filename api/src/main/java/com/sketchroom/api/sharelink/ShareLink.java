package com.sketchroom.api.sharelink;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "share_links")
public class ShareLink {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "board_id", nullable = false)
    private UUID boardId;

    @Enumerated(EnumType.STRING)
    private LinkRole role;

    private String token;
    @Column(name = "expires_at")
    private Instant expiresAt;

    public ShareLink() {
    }

    public ShareLink(UUID boardId, LinkRole role, String token, Instant expiresAt) {
        this.role = role;
        this.boardId = boardId;
        this.token = token;
        this.expiresAt = expiresAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getBoardId() {
        return boardId;
    }

    public LinkRole getRole() {
        return role;
    }

    public String getToken() {
        return token;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }
}
