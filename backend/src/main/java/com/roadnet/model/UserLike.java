package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_likes", uniqueConstraints = {
        @UniqueConstraint(name = "uk_user_likes_pair", columnNames = {"liker_id", "liked_id"})
})
public class UserLike {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "liker_id", nullable = false)
    private Long likerId;

    @Column(name = "liked_id", nullable = false)
    private Long likedId;

    /** True when this like was paid for (over the tier's monthly free quota). */
    @Column(nullable = false)
    private boolean paid = false;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    protected UserLike() {
    }

    public UserLike(Long likerId, Long likedId, boolean paid) {
        this.likerId = likerId;
        this.likedId = likedId;
        this.paid = paid;
    }

    public Long getId() {
        return id;
    }

    public Long getLikerId() {
        return likerId;
    }

    public Long getLikedId() {
        return likedId;
    }

    public boolean isPaid() {
        return paid;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}