# Chat audit (concise)

- Route: /connection (Connection.jsx); Add friends: components/messages/AddFriendsModal.jsx.
- Shell: PortalShell (rail off by default), PortalTopbar+ticker; rails kept unused.
- Chat: WS /ws/chat (useChatSocket), messages via /api/chat/{id}/messages, attachments /chat/{id}/attachments, search /chat/{id}/search, read/typing/recording, reactions/edit/delete, reply, protected messages. 
- Safety/divorce: /safety/block|report, /connections/{id}/divorce (mutual), /connection/closure, /safety/unmatch (immediate). 
- Missing: translation, transcripts/export, archive, pin, forward, thread-level shared interests.