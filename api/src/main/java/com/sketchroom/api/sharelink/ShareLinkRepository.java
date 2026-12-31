package com.sketchroom.api.sharelink;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ShareLinkRepository extends JpaRepository<ShareLink, UUID> {
    List<ShareLink> findByBoardId(UUID uuid);
    Optional<ShareLink> findByToken(String token);
    long deleteByIdAndBoardId(UUID id, UUID boardId);

    @Modifying
    @Query(value = """
            insert into board_members (board_id, user_id, role, joined_at)
            values (:boardId, :userId, :role, now())
            on conflict (board_id, user_id) do update set role = excluded.role
            where board_members.role = 'VIEWER' and excluded.role = 'EDITOR'
            """, nativeQuery = true)
    void join(UUID boardId, UUID userId, String role);


}
