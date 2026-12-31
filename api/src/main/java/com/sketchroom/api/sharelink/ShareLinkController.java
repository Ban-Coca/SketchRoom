package com.sketchroom.api.sharelink;

import com.sketchroom.api.board.BoardAccessService;
import com.sketchroom.api.board.Role;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
@Transactional
public class ShareLinkController {
    private final ShareLinkRepository links;
    private final BoardAccessService boardAccess;
    private final SecureRandom random = new SecureRandom();

    public ShareLinkController(ShareLinkRepository links, BoardAccessService boardAccess) {
        this.links = links;
        this.boardAccess = boardAccess;
    }

    record CreateLink(@NotNull LinkRole role) {}
    record LinkDto(UUID id, LinkRole role, String token, Instant expiresAt) {
        static LinkDto of(ShareLink l) {
            return new LinkDto(l.getId(), l.getRole(), l.getToken(), l.getExpiresAt());
        }
    }
    record Joined(UUID boardId) {}

    @PostMapping("/boards/{boardId}/links")
    @ResponseStatus(HttpStatus.CREATED)
    LinkDto create(@PathVariable UUID boardId, @Valid @RequestBody CreateLink body,
                   @AuthenticationPrincipal Jwt jwt) {
        requireOwner(boardId, jwt);
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        return LinkDto.of(links.save(new ShareLink(
                boardId, body.role(), token, Instant.now().plus(7, ChronoUnit.DAYS))));
    }

    @GetMapping("/boards/{boardId}/links")
    List<LinkDto> list(@PathVariable UUID boardId, @AuthenticationPrincipal Jwt jwt) {
        requireOwner(boardId, jwt);
        return links.findByBoardId(boardId).stream().map(LinkDto::of).toList();
    }

    @DeleteMapping("/boards/{boardId}/links/{linkId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void revoke(@PathVariable UUID boardId, @PathVariable UUID linkId,
                @AuthenticationPrincipal Jwt jwt) {
        requireOwner(boardId, jwt);
        if (links.deleteByIdAndBoardId(linkId, boardId) == 0) throw notFound();
    }

    @PostMapping("/share-links/{token}/accept")
    Joined accept(@PathVariable String token, @AuthenticationPrincipal Jwt jwt) {
        ShareLink link = links.findByToken(token)
                .filter(l -> l.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(this::notFound);
        links.join(link.getBoardId(), userId(jwt), link.getRole().name());
        return new Joined(link.getBoardId());
    }

    private void requireOwner(UUID boardId, Jwt jwt) {
        boardAccess.requireRole(boardId, userId(jwt), Role.OWNER);
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
