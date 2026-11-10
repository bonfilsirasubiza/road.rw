package com.roadnet.model;

import com.roadnet.model.enums.ModerationStatus;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "image_moderation", indexes = {
        @Index(name = "idx_image_moderation_user", columnList = "userId"),
        @Index(name = "idx_image_moderation_status", columnList = "status"),
        @Index(name = "idx_image_moderation_context", columnList = "context")
})
public class ImageModeration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public Long userId;

    @Column(length = 500, nullable = false)
    public String imageUrl;

    @Column(length = 50, nullable = false)
    public String context;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public ModerationStatus status = ModerationStatus.PENDING;

    public Double score;

    @Column(length = 200)
    public String reason;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    public LocalDateTime createdAt;

    public ImageModeration() {}

    public ImageModeration(Long userId, String imageUrl, String context,
                           ModerationStatus status, Double score, String reason) {
        this.userId = userId;
        this.imageUrl = imageUrl;
        this.context = context;
        this.status = status;
        this.score = score;
        this.reason = reason;
    }
}