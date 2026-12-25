package com.sketchroom.api.board;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class BoardAccessService {
    private final BoardMemberRepository members;

    public BoardAccessService(BoardMemberRepository members) {
        this.members = members;
    }

    public Role requireRole(UUID boardId, UUID userId, Role minimum) {
        var member = members.findById(new BoardMemberId(boardId, userId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Board not found"));
        if(!member.getRole().atLeast(minimum)){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You don't have permission for this");
        }

        return member.getRole();
    }
}
