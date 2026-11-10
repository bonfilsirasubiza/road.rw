package com.roadnet.repository;

import com.roadnet.model.Message;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findByConnectionIdOrderByCreatedAtAsc(Long connectionId);

    List<Message> findTop40ByConnectionIdOrderByIdDesc(Long connectionId);

    List<Message> findTop40ByConnectionIdAndIdLessThanOrderByIdDesc(Long connectionId, Long beforeId);

    Optional<Message> findByIdAndConnectionId(Long id, Long connectionId);

    long countByConnectionIdAndReceiverIdAndReadFalse(Long connectionId, Long receiverId);

    List<Message> findByConnectionIdAndAttachmentUrl(Long connectionId, String attachmentUrl);

    List<Message> findByReceiverIdAndReadFalseOrderByCreatedAtAsc(Long receiverId);

    long countByReceiverIdAndReadFalse(Long receiverId);

    /**
     * Keyword search within one thread.
     *
     * <p>Excludes protected messages at the query, not in the controller. The
     * controller blanks a protected body before serialising, so filtering there
     * instead would have looked correct while still letting the row appear —
     * which reveals that a protected message matched the query, and that is
     * itself content the sender chose to withhold. A reader who cannot see a
     * protected body should not be able to probe for it one keyword at a time.
     *
     * <p>Deliberately not excluding the member's OWN protected messages: they
     * wrote them and can already read them in the thread. Asymmetry here is
     * deliberate — the query cannot know who is searching without threading the
     * viewer through, and the full thread view already shows the sender their
     * own content.
     */
    @Query("select m from Message m where m.connectionId = :connectionId and m.deleted = false "
            + "and m.protectedMessage = false "
            + "and lower(m.content) like lower(concat('%', :q, '%')) order by m.createdAt desc")
    Page<Message> search(@Param("connectionId") Long connectionId, @Param("q") String q, Pageable pageable);

    /**
     * The chat list's latest visible message for one connection.
     *
     * <p>Excludes protected bodies, and not only for tidiness. The controller
     * blanks a protected body when it renders the row, so a protected message
     * still took part in the "latest message" comparison and displaced the
     * previous real reply — the list showed a blank "Protected message" in place
     * of a message that was perfectly safe to display. Whether protected
     * messages surface in the list at all is the sender's choice, so they must
     * not shape it either.
     *
     * <p>Derived rather than @Query so the protected predicate is part of the
     * method name and cannot be lost in an edit to the JPQL elsewhere. The
     * unfiltered findTop1ByConnectionIdOrderByIdDesc this replaced was deleted
     * rather than left in place: an unused finder that returns protected
     * messages is exactly the thing the next caller reaches for by muscle
     * memory, and nothing at the call site would stop the leak.
     */
    Optional<Message> findTop1ByConnectionIdAndDeletedFalseAndProtectedMessageFalseOrderByIdDesc(Long connectionId);

    @Modifying
    @Query("update Message m set m.read = true, m.readAt = current_timestamp "
            + "where m.connectionId = :connectionId and m.receiverId = :receiverId and m.read = false")
    int markAllRead(@Param("connectionId") Long connectionId, @Param("receiverId") Long receiverId);
}