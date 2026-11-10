package com.roadnet.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * Catalogue entry for one file in the shared media library.
 *
 * <p>The bytes live under the configured upload root; this row records what they
 * are and who put them there, so an admin can curate the library without listing
 * directories and can tell which posts would break if an asset were removed.
 */
@Entity
@Table(name = "media_assets")
public class MediaAsset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Path relative to the upload root. Never a client-supplied path. */
    @Column(name = "storage_key", nullable = false, length = 400)
    private String storageKey;

    @Column(name = "original_name", nullable = false, length = 300)
    private String originalName;

    @Column(name = "content_type", length = 160)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes = 0L;

    /**
     * Alt text is not decoration: the landing page ships images that carry meaning,
     * and a screen reader has nothing else to go on.
     */
    @Column(name = "alt_text", length = 300)
    private String altText;

    @Column(name = "uploaded_by_admin_id")
    private Long uploadedByAdminId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public MediaAsset() {}

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getStorageKey() { return storageKey; }
    public void setStorageKey(String storageKey) { this.storageKey = storageKey; }
    public String getOriginalName() { return originalName; }
    public void setOriginalName(String originalName) { this.originalName = originalName; }
    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }
    public long getSizeBytes() { return sizeBytes; }
    public void setSizeBytes(long sizeBytes) { this.sizeBytes = sizeBytes; }
    public String getAltText() { return altText; }
    public void setAltText(String altText) { this.altText = altText; }
    public Long getUploadedByAdminId() { return uploadedByAdminId; }
    public void setUploadedByAdminId(Long uploadedByAdminId) { this.uploadedByAdminId = uploadedByAdminId; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}