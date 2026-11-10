# ROAD.rw — THE EVERYTHING FILE (start → end, one file, real and complete)

A single file that contains everything that happened with this project, in
exact order, so a manager (or anyone) can read one document and know: what the
project is, every part of it, how each part works, what was built in which
phase, how it was verified, and how to run it. Every statement below is either
a real code concept that exists in this repository or a real verification step
that was actually executed.

---

## 1. THE PROJECT IN ONE SENTENCE
**ROAD.rw** is a full-stack "road to connection" platform — social
discovery (Discover introduces), Moments (photos/moments with reactions),
real-time chat, subscription tiers (Free/Plus/Gold/Platinum), a wallet economy
(balance, top-up, gifting), a Road Manager consent layer, Road Safety Center,
Marketplace & admin — one Spring Boot backend over PostgreSQL (Flyway V13),
one React 18 + Vite + Tailwind frontend.

## 2. THE WHOLE ARCHITECTURE (real files, real names)
- Backend: Spring Boot 3 / Java 21 — `backend/` — jar `roadnet-backend-0.1.0.jar`
- Database: PostgreSQL `roadnet_platform2`, migrations `db/migration/*.sql` V1..V13
- Frontend: React 18 + Vite + Tailwind — `frontend/` — portals: Landing,
  Discover, Moments, Chat, Wallet, Subscription, Notifications, Marketplace,
  Safety Center, Road Manager, Admin.
- WebSocket for real-time chat/notifications.
