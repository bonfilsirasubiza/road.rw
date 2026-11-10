package com.roadnet.controller;

import com.roadnet.model.Message;
import com.roadnet.repository.MessageRepository;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The repository contract behind protected messages.
 *
 * <p>These are assertion-free on purpose. What they pin is that the two queries
 * that surface message text to a reader carry a protectedMessage predicate at
 * all. That predicate is easy to delete and impossible to notice: the controller
 * blanks protected bodies before serialising, so dropping the filter does not
 * produce a visibly wrong response — it produces a blank "Protected message"
 * row in search results, and a blank row in the chat list where a readable
 * message used to be. Both are silent leaks of *whether* a protected message
 * matched a query, which is itself the content the sender chose to withhold.
 *
 * <p>Query text is read back off the annotations, so these fail if either query
 * stops excluding protected rows — and keep working if it is merely rewritten.
 */
class MessageRepositoryProtectedQueryTest {

    /** The @Query string on search(..), however it happens to be declared. */
    private String searchQueryText() {
        Method search = null;
        try {
            search = MessageRepository.class.getMethod("search", Long.class, String.class,
                    org.springframework.data.domain.Pageable.class);
        } catch (NoSuchMethodException e) {
            throw new AssertionError("MessageRepository.search(..) signature changed; "
                    + "update this test to match", e);
        }
        var query = search.getAnnotation(org.springframework.data.jpa.repository.Query.class);
        assertThat(query).as("search must stay a declared query").isNotNull();
        return String.join(" ", query.value());
    }

    /** The chat list's last-message finder, by name. */
    private Optional<String> chatListQueryMethod() {
        for (java.lang.reflect.Method m : MessageRepository.class.getMethods()) {
            if (m.getReturnType() == Optional.class
                    && m.getName().startsWith("findTop1ByConnectionId")) {
                return Optional.of(m.getName());
            }
        }
        return Optional.empty();
    }

    @Test
    void searchExcludesProtectedMessages() {
        String sql = searchQueryText().toLowerCase();

        assertThat(sql)
                .as("a protected body must never be matchable by keyword")
                .contains("m.protectedmessage = false");
    }

    @Test
    void searchStillExcludesDeletedMessages() {
        assertThat(searchQueryText().toLowerCase())
                .as("the pre-existing deleted filter must survive the protected filter being added")
                .contains("m.deleted = false");
    }

    @Test
    void chatListLastMessageExcludesProtectedMessages() {
        assertThat(chatListQueryMethod())
                .as("the chat list row must fall back to the previous readable message rather than "
                        + "showing a blank 'Protected message' in place of it")
                .isPresent()
                .get()
                .asString()
                .contains("ProtectedMessageFalse");
    }

    @Test
    void thereIsNoUnfilteredLastMessageFinderToReachFor() {
        assertThat(MessageRepository.class.getMethods())
                .as("an unused finder that returns protected messages is the thing the next caller "
                        + "reaches for by muscle memory, and nothing at the call site would stop the leak")
                .extracting(java.lang.reflect.Method::getName)
                .doesNotContain("findTop1ByConnectionIdOrderByIdDesc");
    }
}