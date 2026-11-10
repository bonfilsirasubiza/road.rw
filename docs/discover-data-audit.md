# Discover data audit (Step 0)

Scope: the real `/discover` payload (`DiscoverCandidate.java`), the client
normaliser (`frontend/src/services/discoverApi.js`), and the backend that fills
each field. Server was **not run** for a live capture (see blocker note at the
end); findings are from reading the producer and the client.

1. `/discover` candidate fields that **exist**: `id`, `displayName`,
   `profileImage`, `backgroundImage`, `city`, `country`,
   `compatibilityPercentage`, `compatibilityBreakdown{breakdown}`,
   `interactionStatus`, `connected`, `canIntroduce`, `passportActive/City/Country/Arrival`,
   `blueTick`, `badges[{type,level}]`, `roadManager`.
2. **Missing** on the candidate (so cards must hide them): `profession`,
   `heritage`, `languages[]`, `hasStory`, `isOnline`, `mutualCount`,
   `countriesCount`, `replyMinutes`, `intention` (only inside the breakdown),
   `sharedInterests[]` (derive from `breakdown.interests` only),
   `liked` (not returned on `/discover`; only via `/likes/status`).
3. **Unreliable**: `compatibilityPercentage` is a server int built by
   `CompatibilityService` (baseline 30 + 7 weighted categories, clamped 0..100).
   It is *not* clamped by "distinctness"; if the seeded accounts share identical
   preferences every pair scores the same (observed as a flat 100%). Fix is
   client-side: hide the score/ring when the loaded set's scores are missing,
   null, or identical.
4. **"100%" cause**: `backend .../CompatibilityService.java:96`
   `total = Math.min(BASELINE + categories, TOTAL_MAX)` with `BASELINE=30`
   (`:32`). Identical seeded preferences => identical totals. Not a CSS bug and
   not a client default (`MatchCard.jsx:645` reads the real value).
5. **Empty ring cause**: the page ring (`Discover.jsx:160`) draws its progress
   arc with `stroke={url(#GRADIENT_ID)}`, but the `<linearGradient>` is declared
   in a zero-size `<svg>` at the very bottom of the page (`Discover.jsx:~1900`).
   When that reference does not resolve (render order / clipped 0x0 svg) the
   progress arc is invisible and only the slate-200 track shows => "empty
   circle". Fix: give the ring its own inline `defs` per ring (or a solid
   token stroke) and drive it with `stroke-dasharray`.
6. **Cover/name collision**: `MatchCard.jsx` `CardMedia` (`Discover.jsx:555`)
   paints `backgroundImage` behind the card and the name sits over it. The
   redesign removes the cover from list cards entirely (Block 8.0.1).
7. **Stats strip sources**: only `/public/landing` exists
   (`LandingService.snapshot`): `members, verifiedMembers, countries, cities,
   connections, moments, events`. So "Countries" is real; "Conversations" ~
   `connections` (approximate, label carefully); **"People met" and "Hours
   listening" do not exist** => hide those tiles.
8. **Daily question**: no endpoint/model anywhere in `backend/**` => hide the
   rail card and report missing.
9. **Passport**: `/api/passport` exists (`PassportController`); stamp circles
   can be built from visited countries. Real.
10. **Rewards tier**: `/rewards` -> `roadStatus.level`, `nextThreshold`,
    `pointsBalance`, `walletBalance` (used by `discoverApi.getRewards`). Real.
11. **Saved/favourites**: none — no favourite/bookmark model or endpoint =>
    persist to `localStorage` and report local-only.
12. **Quick preview**: no dedicated preview endpoint; the card already carries
    everything except profession/languages, so reuse loaded data and fetch
    `/members/{id}` only if needed.
13. **Icebreakers / message templates**: none server-side, but the **hello send
    accepts a `message` field** (`IntroductionController.sendIntroduction`,
    `body.get("message")`). So free-text hello is real.
14. **Marks/badges**: `badges[{type,level}]` (GENTLEMAN, GENEROUS, WEALTH) are
    real and earned; never inferred. Labels still needed in copy.

Blocker note: the local shell tool is non-responsive this session (every
command, including `Write-Output`, `git status` and `taskkill`, times out with
no output). A live `curl` of `/discover` and `npm run build/test/lint` could not
be executed; the above is from source inspection only.
