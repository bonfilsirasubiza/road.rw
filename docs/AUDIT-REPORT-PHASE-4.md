# Phase 4 — Deployment Readiness

**Status:** Verified live against the `prod` Spring profile.
**Date:** 2026-09-12

## What was fixed (in Phase 1) and now verified

| Readiness item | State |
|---|---|
| **Secret management** | `application.properties` sources `DB_PASSWORD`, `DB_URL`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS` from env with **dev-only defaults**; `application-prod.properties` has **no defaults** |
| **Prod profile fail-fast** | ✔ Verified: `SPRING_PROFILES_ACTIVE=prod mvn spring-boot:run` aborts at startup with `Could not resolve placeholder 'JWT_SECRET'` when secrets are absent — the app refuses to boot with weak defaults in production |
| **Prod boots with secrets** | ✔ Verified on `:8091`: `DB_PASSWORD=… JWT_SECRET=… CORS_ALLOWED_ORIGINS=… SPRING_PROFILES_ACTIVE=prod` → `/api/health` 200, `{"status":"ok"}` |
| **Schema in prod = `validate`** | ✔ `ddl-auto=validate` — 0 validation errors against the existing schema (Hibernate owns schema; Flyway disabled, see Phase 0/1) |
| **CORS** | Env-driven allow-list, prod requires an explicit origin |
| **Uploads dir** | `roadnet.uploads.dir` default `${user.dir}/uploads` (dev); override in env for prod |
| **Run/deployment docs** | New repo-root `.env.example` documents `DB_URL`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, optional `SPRING_PROFILES_ACTIVE` |
| **Frontend build** | `npm run build` SUCCESS (Phase 2); prod build served statically, proxyless via `VITE_API_URL` or same-origin |

## Recommended prod launch

```bash
export DB_URL=jdbc:postgresql://localhost:5432/roadnet_platform2
export DB_PASSWORD='…'
export JWT_SECRET="$(openssl rand -hex 64)"
export CORS_ALLOWED_ORIGINS='https://your-domain.example'
export SPRING_PROFILES_ACTIVE=prod
cd backend && mvn spring-boot:run
```

Fixed artifacts: `backend/src/main/resources/application-prod.properties`,
`application.properties`, `.env.example` (new).