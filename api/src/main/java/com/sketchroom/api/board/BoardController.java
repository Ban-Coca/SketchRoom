package com.sketchroom.api.board;

import com.sketchroom.api.board.dto.BoardRequest;
import com.sketchroom.api.board.dto.BoardResponse;
import com.sketchroom.api.board.dto.MemberResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping("/api/boards")
public class BoardController {
    private final BoardService service;

    public BoardController(BoardService service) { this.service = service; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    BoardResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BoardRequest req) {
        return service.create(userId(jwt), req.title());
    }

    @GetMapping
    List<BoardResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(userId(jwt));
    }

    @GetMapping("/{boardId}")
    BoardResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID boardId) {
        return service.get(userId(jwt), boardId);
    }

    @PatchMapping("/{boardId}")
    BoardResponse rename(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID boardId,
                         @Valid @RequestBody BoardRequest req) {
        return service.rename(userId(jwt), boardId, req.title());
    }

    @DeleteMapping("/{boardId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID boardId) {
        service.delete(userId(jwt), boardId);
    }

    @GetMapping("/{boardId}/members")
    List<MemberResponse> members(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID boardId) {
        return service.members(userId(jwt), boardId);
    }

    @DeleteMapping("/{boardId}/members/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeMember(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID boardId,
                      @PathVariable UUID memberId) {
        service.removeMember(userId(jwt), boardId, memberId);
    }

    private static UUID userId(Jwt jwt) { return UUID.fromString(Objects.requireNonNull(jwt.getSubject())); }
}
