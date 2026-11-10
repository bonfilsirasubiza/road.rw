package com.roadnet.model;

import com.roadnet.model.enums.ContentPostStatus;
import com.roadnet.model.enums.ContentPostType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "content_posts")
public class ContentPost {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ContentPostType type;

    @Column(nullable = false, length = 300)
    private String title;

    @Column(nullable = false, length = 10000)
    private String body;

    @Column(name = "author_admin_id", nullable = false)
    private Long authorAdminId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ContentPostStatus status = ContentPostStatus.DRAFT;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * Manual ordering within a type. Public reads sort ascending so an editor can
     * curate the landing page without rewriting timestamps.
     */
    @Column(name = "display_order", nullable = false)
    private int displayOrder = 0;

    /**
     * Hidden is distinct from DRAFT/unpublished: a post can be live and still
     * pulled from the public feed, which is what "hide" means to an editor.
     */
    @Column(nullable = false)
    private boolean hidden = false;

    @Column(length = 180)
    private String slug;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "updated_by_admin_id")
    private Long updatedByAdminId;

    public ContentPost() {}

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public ContentPostType getType() { return type; }
    public void setType(ContentPostType type) { this.type = type; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    public Long getAuthorAdminId() { return authorAdminId; }
    public void setAuthorAdminId(Long authorAdminId) { this.authorAdminId = authorAdminId; }
    public ContentPostStatus getStatus() { return status; }
    public void setStatus(ContentPostStatus status) { this.status = status; }
    public LocalDateTime getPublishedAt() { return publishedAt; }
    public void setPublishedAt(LocalDateTime publishedAt) { this.publishedAt = publishedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public int getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(int displayOrder) { this.displayOrder = displayOrder; }
    public boolean isHidden() { return hidden; }
    public void setHidden(boolean hidden) { this.hidden = hidden; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public Long getUpdatedByAdminId() { return updatedByAdminId; }
    public void setUpdatedByAdminId(Long updatedByAdminId) { this.updatedByAdminId = updatedByAdminId; }
}
