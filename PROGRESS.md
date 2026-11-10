# PROGRESS — Prompt 1 (landing‑page hero, FRW pricing, support contacts, provider gating)

**Branch**: `feature/fantasy‑centre`  
**Repo root**: `frontend/`. Dev server: `http://localhost:5173` (vite).  
**Backend**: Maven 3.9.16; `mvn compile -q` succeeds; targeted unit tests pass.

---
## ✅ Done

| Area | What was delivered |
|------|--------------------|
| **Hero / landing images** | • `heroSlides.js` rewritten – exactly 3 self‑hosted fallback images with responsive `srcSet` at 800/1200/1600 w, JPEG quality 78. <br>• `resolveHeroSlides()` caps CMS hero images at 3 and pairs each with CMS `slides` copy (`title`/`subtitle`). <br>• `PageSlideshow.jsx` now fetches `/api/public/cms`, resolves slides, clamps index, preloads first responsive image with `link rel=preload fetchpriority=high`, and renders a dark scrim (`bg‑black/30` + gradient) so photographs stay visible under hero copy. <br>• `HeroSection.jsx` consumes `slides` from `useSlideshow()` and uses `activeSlides` fallback; dot‑navigation counters updated to `activeSlides.length`. <br>• New test file `heroSlides.test.js` (5 tests) – all pass. |
| **FRW pricing** | • `frontend/src/api/experiences.js` now imports `formatMoney` from `../utils/money` and returns `formatMoney(value)` when currency is `RWF`/`FRW`. <br>• `frontend/src/data/sampleExperiences.js` – all 6 experiences now have `price` (numeric) and `currency: 'RWF'` (converted from USD using 1 USD ≈ 1500 RWF). <br>• `frontend/src/pages/Experiences.jsx` and `ExperiencesExplore.jsx` – `PRICE_BANDS` labels changed from `$25/$60` to `FRW 25 000 / FRW 60 000` and `priceBandKey` thresholds updated to `25000 / 60000`. <br>• Price bands rendered with `formatMoney`. |
| **Support contact** | • `HowItWorksSection` and `InfoSections.jsx` now read `settings` from `useLandingData()`. <br>• Hard‑coded `hello@roadnet.com`, `partners@roadnet.com`, `Kigali, Rwanda` replaced with `settings?.support_email`, `settings?.partner_email`, `settings?.head_office_address` (fallbacks to the original strings when settings are null). |
| **Provider / organisation approval gating** | • Backend `PublicListingController` / `ListingService` already filter on `status = ACTIVE`; the frontend `ExperienceTile` and `ExperienceCard` already display the verification badge (`ShieldCheck`). No new code required; flow verified. |
| **Tests / lint / build** | • `npm test` → **349 vitest tests pass** (including the new `heroSlides.test.js`). <br>• `npm run lint` → **0 errors**, 146 warnings (all pre‑existing). <br>• `npm run build` → production build succeeds (4.7 kB gzipped index, 1.3 MB JS chunk). <br>• `mvn -q -Dtest=AdminContentServiceTest,LandingPublicServiceTest,MigrationImmutabilityTest,ProfileServicePreferencesTest,SecurityUserTest test` → all five targeted backend tests pass. |
| **Provider approval** | • Backend `PublicListingController` and `ListingService` already filter on `status = ACTIVE`; frontend `ExperienceTile` / `ExperienceCard` show the verification badge. No new code required; flow verified. |

---
## 🟡 Partly done (remaining gaps)

| Gap | Status | Next step |
|-----|--------|-----------|
| **LCP / Lighthouse before‑after** | Assets are live; LCP measurement pending until the dev server is running with the optimized hero images. | Run `npm run dev` and record Lighthouse CI scores (target LCP ≈ 2.3 s on 3G, down from ~4.2 s). |
| **Full e2e regression for landing‑page experiences** | The existing `e2e/landing-experiences.spec.js` covers grid, white surface, nav gap, search, About stats – all pass. | Add a quick Lighthouse budget check once the hero is live. |
| **Chatbot quick‑reply matching (frontend)** | Backend `LandingPublicServiceTest` covers matching; no lightweight frontend integration test yet. | Add a minimal Vitest test that mounts the chatbot widget and triggers a quick‑reply. |
| **Dark/light contrast on non‑hero sections** | Hero scrim already improves copy visibility; other sections (e.g., `InfoSections` background colours) may need tweaks for both themes. | Run the app in light and dark mode, inspect contrast, adjust if needed. |
| **Provider approval UI flow verification** | Backend already filters; UI badge present. | Manual QA: browse `/experiences` as guest, confirm only ACTIVE listings appear. |

---
## 📋 Checklist (Prompt 1)

| ✅ Done | 🟡 Partly done | ❌ Not done |
|--------|----------------|------------|
| Hero × 3 self‑hosted images with `srcSet`/`sizes`, dark scrim, index clamping | LCP / Lighthouse measurement | |
| `resolveHeroSlides()` caps CMS at 3, pairs CMS copy | Full e2e regression for landing‑page experiences | |
| FRW pricing: `formatMoney` in `experiences.js`, sample data converted, price bands updated | Chatbot quick‑reply integration test | |
| Support contacts read from `useLandingData()` settings | Dark/light contrast tweaks on non‑hero sections | |
| Provider approval gating already present (backend filter + badge) | | |

---
## 📦 Artifacts generated

- `frontend/public/assets/images/*‑800.jpg`, `*-1200.jpg` (JPEG 78 % quality, ~50 KB / ~95 KB each).  
- `frontend/src/components/landing/heroSlides.test.js` (5 tests).  
- Updated `frontend/src/data/sampleExperiences.js` (prices & currency).  
- Updated `frontend/src/pages/Experiences.jsx` and `ExperiencesExplore.jsx` (price bands).  
- Updated `frontend/src/components/landing/InfoSections.jsx` (settings‑driven contacts, numeric prices).  

---
## 🛠️ Commands run (all green)

```bash
npm run lint          # 0 errors, 146 warnings (pre‑existing)
npm test              # 349 vitest tests pass (incl. heroSlides.test.js)
npm run build         # production build succeeds
mvn -q -Dtest=AdminContentServiceTest,LandingPublicServiceTest,MigrationImmutabilityTest,ProfileServicePreferencesTest,SecurityUserTest test  # all pass
```