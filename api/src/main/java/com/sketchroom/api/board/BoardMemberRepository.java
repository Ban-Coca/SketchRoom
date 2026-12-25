package com.sketchroom.api.board;

import com.sketchroom.api.board.dto.BoardResponse;
import com.sketchroom.api.board.dto.MemberResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface BoardMemberRepository extends JpaRepository<BoardMember, BoardMemberId> {

    @Query("""
        select new com.sketchroom.api.board.dto.BoardResponse(b.id, b.title, m.role, b.updatedAt)
        from BoardMember m join Board b on b.id = m.id.boardId
        where m.id.userId = :userId
        order by b.updatedAt desc""")
    List<BoardResponse> findBoardsFor(UUID userId);

    @Query("""
        select new com.sketchroom.api.board.dto.MemberResponse(u.id, u.displayName, m.role, m.joinedAt)
        from BoardMember m join User u on u.id = m.id.userId
        where m.id.boardId = :boardId
        order by m.joinedAt""")
    List<MemberResponse> findMembers(UUID boardId);
}
