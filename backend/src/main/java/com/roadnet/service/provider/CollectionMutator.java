package com.roadnet.service.provider;

import java.util.Collection;

/**
 * Helper for mutating JPA element collections in place. Replacing a managed
 * collection with a fresh/immutable list breaks Hibernate merge (which calls
 * {@code clear()} on the old collection), so always clear+addAll on the same
 * managed instance.
 */
public final class CollectionMutator {

    private CollectionMutator() {
    }

    public static <T> void setCollection(Collection<T> target, Collection<T> source) {
        if (source == null) {
            target.clear();
            return;
        }
        target.clear();
        target.addAll(source);
    }
}