# Messages audit (Block 0)

Route/page: `/connection` → `frontend/src/pages/Connection.jsx` (+ unused `pages/Messages.jsx`). Add friends: `components/messages/AddFriendsModal.jsx` (old `components/AddFriendsModal.jsx` still on disk). Shell: `components/PortalShell.jsx` + `PortalTopbar.jsx` + `AnnouncementMarquee.jsx` (ticker); right rail = `PortalRightRail.jsx` (live on all Group-B routes), `discover/rail/DiscoverRightRail.jsx` (unmounted). Socket: `hooks/useChatSocket.js` → WS `/ws/chat`. Chat data via inline `api/client` calls.

Exists: conversation list (`GET /chat/summary`), presence (socket `presence` + `GET /chat/{id}/presence`), typing (`POST /chat/{id}/typing` + socket `typing`), delivery/read (`POST /chat/{id}/read`, socket `read`, `message_ack`), reply-to (`replyToMessageId`), reactions (`POST /chat/{id}/messages/{id}/reactions`), edit/delete (`PATCH`/`DELETE .../messages/{id}`), in-chat search (`GET /chat/{id}/search`), voice notes+waveform (`POST /chat/{id}/recording`), files (`POST /chat/{id}/attachments`, 20MB soft/100MB hard, `/uploads/**`), voice/video calls (WebRTC over socket `call_*`), block/report (`POST /safety/block|report/message`), mute (local/UI), friend search+request send/cancel (`/friends/directory`, `POST /friends/requests`, `.../{id}/cancel`).

Partial/missing (hide controls): transcripts, translation, pin message, archive conversation, forward, shared-interest/compat data inside a thread (only in Discover), message requests tab (friend requests exist, message-request tab does not).

Shield button: toggles `protectedMessage` (capture-guarded body via `ProtectedContent`/`ProtectedOverlay`); backend enforces boolean (`requireProtectedFlag`). "Divorce" button = `DivorcePanel` + `api/divorce.js`; connection-ending action is "divorce" (mutual, 7-day auto-accept); alternatives: `api/connectionClosure.js` (mutual close) and `POST /safety/unmatch` (immediate, no consent).

Dead/duplicate to clean later: local `Avatar`/`AttachmentView`/`MessageMenu`/`MessageBubble`/`VoiceRecorder` in `Connection.jsx`; two `AddFriendsModal` files.
