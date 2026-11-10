package com.roadnet.rewards.repository;

import com.roadnet.rewards.model.CardCategory;
import com.roadnet.rewards.model.RoadCard;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RoadCardRepository extends JpaRepository<RoadCard, Long> {

    List<RoadCard> findByActiveTrueOrderByCategoryAscDenominationAsc();

    List<RoadCard> findByCategoryOrderByDenominationAsc(CardCategory category);

    long countByActiveTrueAndCategory(CardCategory category);

    Optional<RoadCard> findByCardKey(String cardKey);
}