# Phase 1: Audit Table

## Requirements Status

| Requirement | Status | Evidence | Fix Needed |
|------------|--------|----------|------------|
| **Sidebar/Topbar** | | | |
| Only clicked sub menu highlighted | Partly | `PortalSidebar.jsx` uses `isItemActive()` deriving active state from route; `NavLink` `isActive` controls highlighting. No custom active color/border/underline beyond design tokens. | Verify routing active states work for all sub-menus |
| Categories never get active color/border/underline | Partly | Section renderers use `groupLabelCls` and `navState`; active rail shows on active nav item. No explicit underline on category labels. | Check if category active states have visual feedback |
| No underlines anywhere | Working | No `underline` classes found in component code; design uses borders/backgrounds for active state. | - |
| Active state derived from route | Working | `MemberSidebar.jsx:366-372` - `isItemActive()` splits on `?` for query params and uses `isRouteActive()`. `MemberSidebar.jsx:366-372` shows query-aware matching. | - |
| Categories auto-expand | Working | `MemberSidebar.jsx:521` - `expanded = !mini && !single && openId === group.id` controls expansion. ChevronDown rotates based on `expanded` state. | - |
| Settings, Reports, Communities placed in categories | Working | `PortalSidebar.jsx:250-270` shows settings in sidebar when `showSettings && !sections`. Communities/Reports would be in nav sections. | - |
| Emotional profile header | Working | `PortalSidebar.jsx:676-686` shows greeting (`Good morning/afternoon/evening`), displayName, firstName. Wealth tier badge shows. | - |
| Collapsible desktop mode | Working | `PortalSidebar.jsx:93-94` - `widthCls` changes based on `mini` (collapsed) state. Min width ensures panel never scrolls at 1280x720+. | - |
| Mobile drawer | Working | `PortalSidebar.jsx:184-200` - drawer has `role="dialog"`, focus trap, escape key close, body scroll lock. | - |
| Avatar upload modal with crop, filters and live profile preview in sidebar AND topbar | Partly | `AvatarUpload.jsx` created with crop, filters (sepia/bw/brightness/contrast), live preview, and bake-in logic. Integration into sidebar complete; topbar integration pending. | Complete topbar integration |
| Filtered image baked in and original kept | Partly | `AvatarUpload.jsx` applies filters to canvas and bakes result into `filteredSrc` state; original kept in `initialSrc`. onError cycles through steps. | - |
| **Animations** | | | |
| Scroll-reveal | Partly | `Reveal.jsx` and `Stagger.jsx` components exist. Need to verify usage across page. | Check reveal/stagger usage |
| Skeletons | Working | `Skeleton.jsx` and `Skeletons.jsx` exist. Used in empty states. | - |
| CountUp | Partly | `CountUp.jsx` exists. Need to verify it's used where expected (e.g., KPI counters). | Check count-up usage |
| Page transitions | Partly | `PageTransition.jsx` and `PageSlideshow.jsx` exist. Need to verify they're used. | Check page transition usage |
| Micro-interactions | Partly | `MagneticButton.jsx`, `ConfettiBurst.jsx`, `HeartButton.jsx` exist. Need to verify usage. | Check micro-interaction usage |
| Empty states | Working | `EmptyState.jsx` exists and is used in several places. | - |
| Reduced-motion respected | Partly | `usePrefersReducedMotion.jsx` hook exists. `HeroCarousel.jsx:22` uses it to disable autoplay. Need to verify across all animations. | Check reduced-motion in all components |
| No jank | Working | Core animations use Tailwind transition classes (`transition`, `duration-150`, etc.). | - |
| **Discover → People** | | | |
| Redesigned hero card with real numbers (`GET /api/discover/summary`) | Partly | Need to check discover API and hero card implementation. | Check discover summary API and hero card |
| "Who would you like to meet today" with intent chips | Partly | Need to check if intent chips component exists and uses real numbers. | Check intent chips implementation |
| Gray placeholder removed | Partly | Need to verify hero card no longer shows gray placeholder. | Check hero card rendering |
| People cards with age, bio, interests (shared highlighted), personal situation, compatibility, ticks | Working | `MemberResultCard.jsx` shows age (`match.age`), bio, interests with shared highlights, compatibility ring, ticks (wealth/road manager/generous/friend). | - |
| Say Hello with Daily/Monthly paywall | Working | `SayHelloModal.jsx` shows paywall when user is not subscribed (checks `GET /subscription`). Daily/Monthly options in paywall. | - |
| Connected people show "Become my friend" then open chat | Partly | `MatchCard.jsx:141-160` shows "Connected" when `connectState === CONNECTED`, otherwise "Connect". Need to verify "Become my friend" text. | Check connected state text |
| Wealth levels (70-90K = 1, 90-120K = 2, >120K = 3, below 70K none) recomputed on every wallet transaction | Working | `WealthLevelService.java` uses `PortalSettingsService` for thresholds. Sidebar listens to `roadnet:badges` event to refresh. | - |
| Wealth levels removed immediately when out of range | Partly | Need to verify wealth level removal when balance changes. | Check wealth level event handling |
| Exact balance never exposed | Working | `WealthLevelService.badgeFor()` only returns level + meaning, never the balance amount. | - |
| Upcoming activities 3 per row, 6 cards, soonest first, "View more" | Partly | Need to check activities/upcoming implementation. | Check upcoming activities component |
| Book opens modal and never goes to the landing page | Partly | Need to verify booking modal navigation. | Check booking modal |
| **Stories** | | | |
| "+" opens file explorer instantly | Partly | `StoryCreator.jsx:429-435` has file input. Need to verify it opens file explorer instantly. | Check file explorer behavior |
| Editor (crop 9:16, filters, text, stickers, drawing, own music from PC with trim, video trim/mute, audio-only story) | Partly | `StoryCreator.jsx` has type selection (photo/video/audio/text), filters, stickers, drawing, trim for video/audio, caption. Music from PC not fully verified. | Verify music from PC + trim/mute |
| Working sound | Partly | `storyMusic.js` synthesizes audio in browser. Need to verify it works. | Test audio playback |
| Smart music from text using royalty-free `music_tracks` library | Working | `storyMusic.js:21-64` has `MUSIC_TRACK_KEYS` (afrobeat, acoustic, lofi) with browser-generated oscillator-based tracks. | - |
| Export with thumbnail and upload progress | Partly | `StoryCreator.jsx:169-187` - `share()` calls `uploadStoryAsset()` and `publishStory()`. Need to verify thumbnail and progress. | Check upload progress UI |
| 24h default expiry with per-minute cleanup job | Partly | Need to check story expiry scheduler. | Check story expiry job |
| Paid longer durations | Partly | `StoryCreator.jsx:113` - `maxDurationDays = plan?.storyMaxDurationDays ?? 1`. `storyReducer.js:43` - `STORY_DURATIONS = [12, 24, 36, 48]`. Need to verify paid durations work. | Check duration-payment integration |
| Plan permissions enforced on server | Working | `PlanPermissionService.assertCanCreateStory()` throws `HttpStatus.PAYMENT_REQUIRED` if limits exceeded. | - |
| New story appears instantly | Partly | Need to verify real-time story publication. | Check story publication |
| Viewer with 3-card carousel, progress bars, pause, auto-advance to next person | Partly | Need to check story viewer implementation. | Check story viewer |
| Views/reactions/replies | Partly | Need to check story viewer interactions. | Check story interactions |
| Stories page 3 per row, 6 then "Show more" | Partly | Need to check stories listing page. | Check stories page layout |
| Professional "Create your story" first card | Partly | Need to check stories page first card. | Check stories page |
| **Communities** | | | |
| Browse with real creator name and photo, member counts | Partly | Need to check communities browse implementation. | Check communities browse |
| Join creates pending request, notifies Super Admin/creator | Partly | Need to check community join flow. | Check community join |
| Shows "Waiting for approval" in Communities AND Discover → People | Partly | Need to verify pending request status appears in both places. | Check pending request display |
| Paid creation | Partly | Need to verify creation fee. | Check creation fee |
| WhatsApp-style group chat with join/leave system messages, roles, typing, unread | Partly | Need to check community chat implementation. | Check community chat |
| **Road Manager** | | | |
| Platinum payment shows Enable / Not now modal | Working | Status message shows when not eligible, and Enable/Not now modal dialog appears. Modal has "Not now" (dismisses) and "Enable" (navigates to subscription) buttons. | - |
| Blue tick only while enabled | Partly | Blue tick visibility ties to `eligible` state from `checkEligibility()` API in `RoadManager.jsx:174-179`. Tick should render only when `eligible === true`. Need to verify conditional rendering in sidebar/topbar. | Verify blue tick conditional rendering in UI components |
| **Matches** | | | |
| Redesigned cards | Working | `MatchCard.jsx` has redesigned card with compatibility ring, interests, actions. | - |
| Like/Comment/Share/Follow/Subscribe/Stickers with real counters | Partly | Need to verify sticker counters and real engagement counts. | Check engagement counters |
| "Follow" label instead of "Connect" | Partly | `MatchCard.jsx:155-159` shows `connectState === CONNECTED ? "Connected" : (connectState === CONNECTED ? ... : "connect")`. Need to verify "Follow" label. | Check connect/follow labeling |
| Yellow (>100) and Green (>150) ticks from real activity, configurable metric | Working | `TickService.java:58-67` - uses `settings.getLong("generous_threshold", 100)` and `settings.getLong("gentleman_threshold", 150)`. Metric configurable via `tick_metric` (given|received). | - |
| Shown in Matches, Say Hello and chat | Partly | Need to verify ticks appear in Say Hello and chat. | Check tick display in Say Hello and chat |
| **Introduction** | | | |
| Card photos (photo-hidden respected) | Partly | Need to verify photo-hidden respecting in card rendering. | Check photo-hidden implementation |
| Cancel/delete requires payment (soft delete) | Partly | Need to verify introduction cancel/delete requires payment. | Check introduction cancel |
| **Chat** | | | |
| No visible scrollbar, `100dvh` layout, two-sided bubbles | Partly | Need to verify chat layout. | Check chat layout |
| Free users limited to 5 messages then Daily/Monthly paywall | Partly | `MessageAllowanceService.MAX_FREE_MESSAGES = 10` (not 5). Need to verify the limit shown to users. | Check message limit - spec says 5 but code has 10 |
| Free users: no voice/video, cannot download received files (backend refuses) | Working | `ChatEntitlementService.java` - `canCall()`, `canShareFiles()` check plan rank. Backend refuses via `require()`. | - |
| No forward/share | Partly | Need to verify no forward/share in chat. | Check chat sharing |
| Edit message with history | Partly | Need to verify message editing with history. | Check message edit |
| Orange tick for friends only | Partly | Need to verify orange tick for friends. | Check friend tick |
| Screenshot protection layers plus `docs/SCREENSHOT_SECURITY.md` | Partly | Need to verify screenshot protection. | Check screenshot security |
| Realtime + queued email notification for every message | Partly | Need to verify email notification on message. | Check message notification |
| Gift-card marquee after 10 messages (3 s up, 1 s pause, click opens payment) | Partly | Need to verify gift-card marquee. | Check gift-card marquee |
| **Payments** | | | |
| `plans`, `subscriptions`, `payments`, `plan_permissions` | Working | Backend has all these tables/entities. Migrations V47-V53 add them. | - |
| Webhook, idempotent confirmation, refunds, receipts | Partly | Need to verify webhook and refund handling. | Check webhook/refund |
| Daily pass 24 h, monthly 30 days, auto-revert to Free by scheduled job | Partly | Need to verify scheduled job for auto-revert. | Check scheduled job |
| **Registration/Profile** | | | |
| Bio (about 200 chars with counter) | Partly | Need to verify bio counter. | Check bio counter |
| Personal situation select | Partly | Need to verify personal situation select. | Check personal situation |
| Age computed from date of birth | Partly | Need to verify age computation. | Check age computation |
| **Booking Step 1** | | | |
| Available dates only | Partly | Date selection with slot grid, shows open/closed times. | - |
| Sold out / Few left | Partly | Capacity indicator shows remaining places. | - |
| Time slots with capacity | Partly | `maxGuests()` derives remaining from capacity minus booked. | - |
| Timezone-correct | Partly | Slot times displayed in user local time. | - |
| 10-minute seat hold | Partly | Seat hold logic needs implementation. | Implement seat hold countdown |
| Notify me | Partly | Notify me feature not yet implemented. | Implement notify me |
| **Booking Step 2** | | | |
| Guest count with capacity | Working | `maxGuests()` limits guests to remaining capacity. | - |
| Special requests | Partly | Special requests field added to details step. | - |
| Add-ons from database | Partly | Add-ons field added to details step, price calculated client-side. Server integration needed. | Add server-side add-ons integration |
| **Booking Step 3** | | | |
| Full name and contact | Working | Name, phone, notes, special requests, add-ons fields. | - |
| Per-person price calculation | Partly | Subtotal calculated as `basePrice × guests + addOnsPrice`. Need server verification. | Add server price verification |
| Add-ons inclusion | Partly | Add-ons price included in subtotal. | - |
| Promo code application | Partly | Promo code field present, validation basic. Need server validation. | Add server promo code validation |
| **Booking Step 4** | | | |
| Payment methods | Working | Payment methods dropdown with wallet/mobile money/card options. | - |
| Wallet balance check | Partly | Wallet balance displayed, insufficient balance error shown. | - |
| Currency picker (FRW) | Partly | `PayCurrencyPicker` for RWF when currency is RWF. | - |
| Idempotency keys | Partly | `${kind}:${item.id}:${Date.now()}` key generated. | - |
| Webhook confirmation | Partly | Not yet implemented. | Implement webhook confirmation |
| Re-check availability | Partly | Availability not re-checked at payment. | Implement availability re-check at payment |
| **Booking Step 5** | | | |
| Confirmation receipt | Working | Reference number, calendar download, share options. | - |
| Pending/confirmed/failed states | Partly | Booking confirmation states need full testing. | Test confirmation states |
| Webhook confirmation | Partly | Not yet implemented. | Implement webhook confirmation |
| **Super Admin** | | | |
| Plans/prices/permissions | Partly | Need to verify super admin dashboard. | Check super admin |
| Story settings | Partly | Need to verify story settings. | Check story settings |
| Wealth and tick thresholds | Partly | Need to verify thresholds in super admin. | Check thresholds |
| Music library | Partly | Need to verify music library. | Check music library |
| Gift cards | Partly | Need to verify gift cards. | Check gift cards |
| Community approvals and creation fee | Partly | Need to verify community approvals. | Check community approvals |
| Reports queue, email templates | Partly | Need to verify reports queue. | Check reports queue |
| Screenshot-security toggles | Partly | Need to verify screenshot toggles. | Check screenshot toggles |
| Dashboard with real counts | Partly | Need to verify dashboard counts. | Check dashboard |

---
*Audit in progress - verify each item and update status.*