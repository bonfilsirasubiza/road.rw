package com.roadnet.service;

import com.roadnet.dto.fantasy.FantasyCollectionRequest;
import com.roadnet.dto.fantasy.FantasyCollectionResponse;
import com.roadnet.dto.fantasy.FantasyExperienceResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.fantasy.FantasyCollection;
import com.roadnet.model.fantasy.FantasyCollectionItem;
import com.roadnet.repository.fantasy.FantasyCollectionItemRepository;
import com.roadnet.repository.fantasy.FantasyCollectionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Member-curated collections of fantasy ideas. Private by default. */
@Service
public class FantasyCollectionService {

    private final FantasyCollectionRepository collections;
    private final FantasyCollectionItemRepository items;
    private final FantasyService fantasy;

    public FantasyCollectionService(FantasyCollectionRepository collections,
                                    FantasyCollectionItemRepository items,
                                    FantasyService fantasy) {
        this.collections = collections;
        this.items = items;
        this.fantasy = fantasy;
    }

    @Transactional(readOnly = true)
    public List<FantasyCollectionResponse> list(User viewer) {
        fantasy.requireAdult(viewer);
        return collections.findByUserIdOrderByUpdatedAtDesc(viewer.getId()).stream()
                .map(c -> toResponse(viewer, c))
                .toList();
    }

    @Transactional(readOnly = true)
    public FantasyCollectionResponse get(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        return toResponse(viewer, requireOwned(viewer, id));
    }

    @Transactional
    public FantasyCollectionResponse create(User viewer, FantasyCollectionRequest req) {
        fantasy.requireAdult(viewer);
        FantasyCollection collection = new FantasyCollection();
        collection.setUserId(viewer.getId());
        apply(collection, req);
        return toResponse(viewer, collections.save(collection));
    }

    @Transactional
    public FantasyCollectionResponse update(User viewer, Long id, FantasyCollectionRequest req) {
        fantasy.requireAdult(viewer);
        FantasyCollection collection = requireOwned(viewer, id);
        apply(collection, req);
        return toResponse(viewer, collections.save(collection));
    }

    @Transactional
    public void delete(User viewer, Long id) {
        fantasy.requireAdult(viewer);
        FantasyCollection collection = requireOwned(viewer, id);
        items.deleteByCollectionId(collection.getId());
        collections.delete(collection);
    }

    @Transactional
    public FantasyCollectionResponse addItem(User viewer, Long collectionId, Long experienceId) {
        fantasy.requireAdult(viewer);
        FantasyCollection collection = requireOwned(viewer, collectionId);
        fantasy.getDetail(viewer, experienceId);
        if (items.findByCollectionIdAndExperienceId(collectionId, experienceId).isEmpty()) {
            FantasyCollectionItem item = new FantasyCollectionItem();
            item.setCollectionId(collectionId);
            item.setExperienceId(experienceId);
            items.save(item);
        }
        return toResponse(viewer, collection);
    }

    @Transactional
    public FantasyCollectionResponse removeItem(User viewer, Long collectionId, Long experienceId) {
        fantasy.requireAdult(viewer);
        FantasyCollection collection = requireOwned(viewer, collectionId);
        items.deleteByCollectionIdAndExperienceId(collectionId, experienceId);
        return toResponse(viewer, collection);
    }

    private FantasyCollection requireOwned(User viewer, Long id) {
        return collections.findByIdAndUserId(id, viewer.getId()).orElseThrow(() ->
                new ApiException("Collection not found", HttpStatus.NOT_FOUND, "COLLECTION_NOT_FOUND"));
    }

    private void apply(FantasyCollection collection, FantasyCollectionRequest req) {
        collection.setName(req.name().trim());
        collection.setDescription(blankToNull(req.description()));
        collection.setVisibility(parseVisibility(req.visibility()));
    }

    private FantasyCollectionResponse toResponse(User viewer, FantasyCollection collection) {
        List<FantasyCollectionItem> rows = items.findByCollectionIdOrderByCreatedAtDesc(collection.getId());
        List<FantasyExperienceResponse> mapped = new ArrayList<>();
        for (FantasyCollectionItem row : rows) {
            try {
                mapped.add(fantasy.getDetail(viewer, row.getExperienceId()));
            } catch (ApiException ignored) {
                // The idea is no longer visible to this member; omit it but keep the row.
            }
        }
        return new FantasyCollectionResponse(collection.getId(), collection.getName(),
                collection.getDescription(), collection.getVisibility().name(), rows.size(),
                mapped, collection.getCreatedAt(), collection.getUpdatedAt());
    }

    private static FantasyCollection.CollectionVisibility parseVisibility(String value) {
        if (value == null || value.isBlank()) return FantasyCollection.CollectionVisibility.PRIVATE;
        try {
            return FantasyCollection.CollectionVisibility.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            throw new ApiException("Unknown visibility", HttpStatus.BAD_REQUEST, "INVALID_VISIBILITY");
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
