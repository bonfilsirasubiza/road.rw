package com.roadnet.repository.fantasy;

import com.roadnet.model.fantasy.FantasyCollectionItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FantasyCollectionItemRepository extends JpaRepository<FantasyCollectionItem, Long> {

    List<FantasyCollectionItem> findByCollectionIdOrderByCreatedAtDesc(Long collectionId);

    Optional<FantasyCollectionItem> findByCollectionIdAndExperienceId(Long collectionId, Long experienceId);

    Optional<FantasyCollectionItem> findByIdAndCollectionId(Long id, Long collectionId);

    void deleteByCollectionIdAndExperienceId(Long collectionId, Long experienceId);

    void deleteByCollectionId(Long collectionId);
}
