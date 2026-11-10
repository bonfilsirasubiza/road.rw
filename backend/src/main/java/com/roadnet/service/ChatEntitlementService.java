package com.roadnet.service;

import com.roadnet.exception.ApiException;
import com.roadnet.exception.ErrorCodes;
import com.roadnet.model.Message;
import com.roadnet.model.User;
import com.roadnet.model.enums.ChatFeature;
import com.roadnet.model.enums.PlatformFeature;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * The chat-shaped view of {@link PlanAccessService}.
 *
 * <p>Business rule: on the FREE plan a member can send 10 text messages per 24h
 * window and nothing else in chat — no calls, no files, no images, no video, no
 * voice notes. Gold and above lifts all of it. The client hides those controls
 * and shows an upgrade prompt; this service is what actually refuses the
 * request, so a crafted API call cannot get around the UI.
 *
 * <p>It deliberately holds no rules of its own: every gate resolves through
 * {@link PlanAccessService#can} so chat cannot drift away from Road Manager,
 * Passport and the rest of the platform.
 */
@Service
public class ChatEntitlementService {

    /** Copy shown in the upgrade prompt. */
    public static final String UPGRADE_MESSAGE = PlanAccessService.UPGRADE_MESSAGE;

    private final MessageAllowanceService messageAllowanceService;
    private final PlanAccessService planAccessService;

    public ChatEntitlementService(MessageAllowanceService messageAllowanceService,
                                  PlanAccessService planAccessService) {
        this.messageAllowanceService = messageAllowanceService;
        this.planAccessService = planAccessService;
    }

    /** Any paid tier. */
    public boolean hasPaidAccess(User user) {
        return planAccessService.can(user, PlatformFeature.CHAT_UNLIMITED);
    }

    /** Voice and video calls — Gold and above. */
    public boolean canCall(User user) {
        return planAccessService.can(user, PlatformFeature.VOICE_VIDEO);
    }

    /** Attachments of any kind — Gold and above. */
    public boolean canShareFiles(User user) {
        return planAccessService.can(user, PlatformFeature.FILE_SHARE);
    }

    public boolean isAllowed(User user, ChatFeature feature) {
        PlatformFeature gated = platformGateFor(feature);
        if (gated != null) {
            return planAccessService.can(user, gated);
        }
        return hasPaidAccess(user) || feature.isFreeAllowed();
    }

    /**
     * Refuses the operation for a FREE member.
     *
     * @throws ApiException 403 {@code PLAN_REQUIRED} + {@code required: "gold"}
     *                      when gated — the client opens the upgrade modal
     */
    public void require(User user, ChatFeature feature) {
        if (isAllowed(user, feature)) {
            return;
        }
        String required = platformGateFor(feature) == null
                ? null
                : planAccessService.requiredPlan(user, platformGateFor(feature));
        if (required == null) {
            throw new ApiException(upgradeMessage(feature), HttpStatus.FORBIDDEN, ErrorCodes.PLAN_REQUIRED,
                    Map.of("required", "gold", "feature", feature.name().toLowerCase()));
        }
        throw new ApiException(upgradeMessage(feature), HttpStatus.FORBIDDEN, ErrorCodes.PLAN_REQUIRED,
                Map.of("required", required, "feature", feature.name().toLowerCase()));
    }

    /** The platform gate a chat feature maps to, or null when it is free. */
    private PlatformFeature platformGateFor(ChatFeature feature) {
        if (feature == null) {
            return null;
        }
        return switch (feature) {
            case VOICE_CALL, VIDEO_CALL -> PlatformFeature.VOICE_VIDEO;
            case IMAGE_ATTACHMENT, VIDEO_ATTACHMENT, AUDIO_ATTACHMENT,
                 DOCUMENT_ATTACHMENT -> PlatformFeature.FILE_SHARE;
            default -> null;
        };
    }

    private String upgradeMessage(ChatFeature feature) {
        return switch (feature) {
            case VOICE_CALL -> "Voice calls are a paid feature. " + UPGRADE_MESSAGE;
            case VIDEO_CALL -> "Video calls are a paid feature. " + UPGRADE_MESSAGE;
            case IMAGE_ATTACHMENT -> "Sending pictures in chat is a paid feature. " + UPGRADE_MESSAGE;
            case VIDEO_ATTACHMENT -> "Sending videos in chat is a paid feature. " + UPGRADE_MESSAGE;
            case AUDIO_ATTACHMENT -> "Sending voice notes is a paid feature. " + UPGRADE_MESSAGE;
            case DOCUMENT_ATTACHMENT -> "Sending files in chat is a paid feature. " + UPGRADE_MESSAGE;
            case EDIT_MESSAGE -> "Editing messages is a paid feature. " + UPGRADE_MESSAGE;
            case REACTIONS -> "Message reactions are a paid feature. " + UPGRADE_MESSAGE;
            case MESSAGE_FORWARD -> "Forwarding messages is not available. " + UPGRADE_MESSAGE;
            // No PROTECTED_MESSAGE case on purpose. It is declared free
            // (see ChatFeature) because a safety control must not be a premium
            // extra, so require() can never reach here for it — and shipping a
            // "this is a paid feature" string for a feature that is free is how
            // a copy string ends up shipped to users by accident if the matrix
            // is ever flipped. It falls through to UPGRADE_MESSAGE.
            default -> UPGRADE_MESSAGE;
        };
    }

    /**
     * Resolves the attachment category to a feature, so the caller can refuse
     * with copy specific to what was actually uploaded.
     */
    public ChatFeature attachmentFeatureFor(Message.MessageType type) {
        if (type == null) {
            return ChatFeature.DOCUMENT_ATTACHMENT;
        }
        return switch (type) {
            case AUDIO -> ChatFeature.AUDIO_ATTACHMENT;
            case IMAGE -> ChatFeature.IMAGE_ATTACHMENT;
            case VIDEO -> ChatFeature.VIDEO_ATTACHMENT;
            default -> ChatFeature.DOCUMENT_ATTACHMENT;
        };
    }

    /**
     * The capability map the client renders from. Every feature is listed
     * explicitly — including the gated ones — so the UI can show a disabled
     * control with an upgrade prompt rather than silently omitting it.
     */
    public Map<String, Object> entitlements(User user) {
        Map<String, Object> features = new LinkedHashMap<>();
        for (ChatFeature feature : ChatFeature.values()) {
            features.put(feature.name(), isAllowed(user, feature));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("plan", planAccessService.planOf(user));
        result.put("paid", hasPaidAccess(user));
        result.put("features", features);
        result.put("maxTextMessages", hasPaidAccess(user) ? -1 : MessageAllowanceService.MAX_FREE_MESSAGES);
        result.putAll(messageAllowanceService.quota(user));
        result.put("maxAttachmentBytes", AttachmentPolicy.MAX_ATTACHMENT_BYTES);
        result.put("upgradeMessage", UPGRADE_MESSAGE);
        return result;
    }
}