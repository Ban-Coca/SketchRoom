package com.sketchroom.api.board;

import com.sketchroom.api.board.dto.BoardResponse;
import com.sketchroom.api.board.dto.MemberResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class BoardService {
    private final BoardRepository boards;
    private final BoardMemberRepository members;
    private final BoardAccessService access;

    public BoardService(BoardRepository boards, BoardMemberRepository members, BoardAccessService access){
        this.boards = boards;
        this.members = members;
        this.access = access;
    }

    public BoardResponse create(UUID userId, String title) {
        var board = boards.save(new Board(userId, title.trim()));
        members.save(new BoardMember(board.getId(), userId, Role.OWNER));
        return toResponse(board, Role.OWNER);
    }

    public List<BoardResponse> list(UUID userId) {
        return members.findBoardsFor(userId);
    }

    public BoardResponse get(UUID userId, UUID boardId) {
        Role role = access.requireRole(boardId, userId, Role.VIEWER);
        return toResponse(find(boardId), role);
    }

    public BoardResponse rename(UUID userId, UUID boardId, String title) {
        Role role = access.requireRole(boardId, userId, Role.OWNER);
        var board = find(boardId);
        board.rename(title.trim()); // saved when the transaction commits
        return toResponse(board, role);
    }

    public void delete(UUID userId, UUID boardId) {
        access.requireRole(boardId, userId, Role.OWNER);
        boards.deleteById(boardId); // the database cascades to members, links and snapshot
    }

    public List<MemberResponse> members(UUID userId, UUID boardId) {
        access.requireRole(boardId, userId, Role.VIEWER);
        return members.findMembers(boardId);
    }

    public void removeMember(UUID userId, UUID boardId, UUID targetId) {
        access.requireRole(boardId, userId, Role.OWNER);
        var target = members.findById(new BoardMemberId(boardId, targetId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found"));
        if (target.getRole() == Role.OWNER) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The owner can't be removed");
        }
        members.delete(target);
    }

    private Board find(UUID id) {
        return boards.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Board not found"));
    }

    private static BoardResponse toResponse(Board b, Role role) {
        return new BoardResponse(b.getId(), b.getTitle(), role, b.getUpdatedAt());
    }
}
