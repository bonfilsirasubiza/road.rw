package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

import java.time.LocalDateTime;

/**
 * Artwork shown beside the login / register forms.
 *
 * <p>The auth screens own a single curated slideshow (image URL, alt text,
 * badge, pull quote), so the canonical columns are {@code image_url} and
 * {@code sort_order}. The optional {@code page} column lets an admin later
 * target a slide at only login or only register; when it is null the slide is
 * shared, which is the behaviour of the seeded slideshow.
 */
@Entity
@Table(name = "auth_images")
public class AuthImage {

    public static final String PAGE_LOGIN = "login";
    public static final String PAGE_REGISTER = "register";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 20)
    private String page;

    @Column(name = "image_url", nullable = false, length = 512)
    private String imageUrl;

    @Column(name = "image_alt", nullable = false, length = 255)
    private String imageAlt = "";

    @Column(length = 120)
    private String badge;

    @Column(columnDefinition = "TEXT")
    private String quote;

    @Column(name = "quote_author", length = 255)
    private String quoteAuthor;

    @Column(length = 255)
    private String caption;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "updated_by")
    private Long updatedBy;

    public AuthImage() {
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
        if (imageAlt == null) {
            imageAlt = "";
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
        if (imageAlt == null) {
            imageAlt = "";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPage() { return page; }
    public void setPage(String page) { this.page = page; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getImageAlt() { return imageAlt; }
    public void setImageAlt(String imageAlt) { this.imageAlt = imageAlt; }
    public String getBadge() { return badge; }
    public void setBadge(String badge) { this.badge = badge; }
    public String getQuote() { return quote; }
    public void setQuote(String quote) { this.quote = quote; }
    public String getQuoteAuthor() { return quoteAuthor; }
    public void setQuoteAuthor(String quoteAuthor) { this.quoteAuthor = quoteAuthor; }
    public String getCaption() { return caption; }
    public void setCaption(String caption) { this.caption = caption; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(LocalDateTime deletedAt) { this.deletedAt = deletedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public Long getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(Long updatedBy) { this.updatedBy = updatedBy; }

    // Aliases used by the CMS editor, which speaks in "path / alt / order".

    @Transient
    public String getImagePath() { return imageUrl; }
    @Transient
    public void setImagePath(String imagePath) { this.imageUrl = imagePath; }
    @Transient
    public String getAlt() { return imageAlt; }
    @Transient
    public void setAlt(String alt) { this.imageAlt = alt; }
    @Transient
    public int getDisplayOrder() { return sortOrder; }
    @Transient
    public void setDisplayOrder(int displayOrder) { this.sortOrder = displayOrder; }
}
