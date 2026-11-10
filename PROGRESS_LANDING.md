# Landing Page Progress (PROGRESS_LANDING.md)

Branch: feature/fantasy-centre (landing/auth phase)
Status: All prompt-1 landing tasks implemented, tested, built.

## Backend — Done & tested
- `LandingPublicController.java` (already existed): `POST /api/public/support-messages` (validate, sanitize, rate-limit via RateLimiterService, save SupportMessage) and `POST /api/public/chatbot/answer` (CMS chatbot + FAQ token matching, fallback to real SiteSettings contact). Tests: LandingPublicServiceTest 6/6 pass.
- `CmsPublicController.java` (already existed): `GET /api/public/cms` projection — heroImages, slides, faqs, chatbotQuestions, activities, settings.
- V46__landing_public_content.sql (already existed): idempotent seeds — 20 FAQs, 6 chatbot questions, 3 community activities, 3 landing slides, 3 hero images.
- New: models HeroImage, LandingSlide, Faq, ChatbotQuestion, CommunityActivity, SupportMessage (+ repositories).
- New: AdminContentService (public CMS projection DTOs).
- Existing SiteSettingsService defaults: support_email=support@roadnet.app, support_phone="" (no fake number), whatsapp="", head_office_address="Huye, Ngoma, Rwanda", working_hours="Monday – Friday, 08:00 – 17:00".

## Frontend — Done & tested
- Navbar.jsx: mobile menu closes on scroll while open; outside tap/Escape close; link tap closes + scrolls; translateY(-100%) hide on scroll-down, reveal on scroll-up/top; passive listener + raf; cleanup on unmount; desktop unchanged.
- LandingChatbot.jsx (new): mounted in Landing.jsx above/next to scroll-to-top; auto-greet; CMS quick replies; typed Q -> /api/public/chatbot/answer; typing indicator; error/rate-limit feedback; sessionStorage history + Restart; fallback shows configured mailto/tel; Leave a message form -> /api/public/support-messages; mobile bottom-sheet / desktop floating panel; dark+light.
- FAQSection (InfoSections.jsx): CMS FAQs, first 6 shown, Show more/less, category chips, accessible accordion, keyboard via native buttons, both themes.
- ExperiencesSection (InfoSections.jsx): centered heading "Real experiences, open to everyone" + full description; CMS text slideshow (auto-rotate, fade, dots, pause on hover/touch, prefers-reduced-motion); debounced search with result count, clear (X), No results; prices via formatMoney() in FRW; no $/€/USD labels.
- HowItWorksSection: provider/org application status gates — pending/rejected blocks dashboard link; shows status; real contact settings from useLandingData (mailto/tel, Huye Ngoma Rwanda head office).
- CommunitySection: CMS upcoming events, Sample badge when samples used, formatMoney for prices, circle join routes to /hubs via requireAuth with sanitizeReturnTo internal-only validation.
- Footer/contact card: real settings (support_email, head_office_address, working_hours); no fake phone/email.
- New test: src/utils/authRedirect.test.js (sanitizeReturnTo internal-only, rejects http/https/protocol-relative/javascript/data/backslash, rejects auth pages, getPostAuthRedirect login redirect).

## Tests actually run
- Backend: LandingPublicServiceTest 6/6 PASS, LandingServiceTest 11/11 PASS.
- Frontend: vitest run 354/354 PASS (52 files).
- Frontend lint: eslint on changed files — clean (0 errors).
- Frontend build: npm run build — PASS.

## Migrations created
- None new for landing (V46 already covered seeds). Added model/repository classes only; tables assumed present from V46-era schema. If tables missing on a fresh DB, add an additive migration creating hero_images, landing_slides, faqs, chatbot_questions, community_activities, support_messages with deleted_at soft-delete columns.

## Candidates for removal (needs approval)
- None.

## Remaining / limitations
- Landing page build verified; runtime visual QA at 360/390/768 desktop + dark+light still recommended manually.
- Auth phase not started (see PROGRESS_AUTH.md).
- OCR: not touched in landing phase.
EOF
echo done
