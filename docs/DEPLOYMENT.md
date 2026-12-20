# CI/CD & Live Cloud Deployment Guide
## Nile University Lost & Found System (CSCI313 — Phase 2)

This document explains how our **GitHub Actions CI/CD pipeline** (`.github/workflows/tests.yml`) and live cloud deployment operate.

---

## 1. Automated CI/CD Pipeline Architecture

Every push and Pull Request runs through `.github/workflows/tests.yml`:

1. **Job 1 — `Build and test` (Continuous Integration):**
   - Triggered on every `push`, `pull_request`, and manual `workflow_dispatch`.
   - Checks out the repository on `ubuntu-latest` and provisions **Node.js 22 LTS** with npm dependency caching.
   - Runs `npm ci` for deterministic dependency installation.
   - Runs `node --check` on every `.js` file across `server.js`, `validators.js`, `public/js/*.js`, and `tests/*.js`.
   - Runs `npm test`, executing all **42 automated tests** (`unit.test.js`, `api.test.js`, `auth-and-claims.test.js`, `security-and-edge.test.js`) against isolated temporary SQLite databases.
   - Required by our GitHub `main` branch protection ruleset before any Pull Request can be merged.

2. **Job 2 — `Deploy live application` (Continuous Deployment):**
   - Runs **only** when code is merged/pushed to `main` **and** `Build and test` has succeeded (`needs: build-and-test`).
   - Triggers a fresh production deployment via the `DEPLOY_HOOK_URL` GitHub Actions secret (`curl -fsSL -X POST "$DEPLOY_HOOK_URL"`).
   - Probes `$LIVE_APP_URL/api/health` to confirm the live server responds with `{"status":"ok","service":"nu-lost-found"}`.

---

## 2. Cloud Hosting Options Supported by This Repository

### Option A: Render Web Service (`render.yaml` Blueprint)
- Uses [`render.yaml`](../render.yaml) at the repository root:
  - **Build Command:** `npm ci`
  - **Start Command:** `npm start`
  - **Health Check Path:** `/api/health`
  - **Runtime:** Node.js >= 20 LTS (`package.json` `engines` field)
- Connects directly to GitHub and exposes a **Deploy Hook URL** stored in GitHub Repository Secrets as `DEPLOY_HOOK_URL` (plus `LIVE_APP_URL` for post-deploy health checks).

### Option B: GitHub Student Developer Pack Cloud Hosts (`Dockerfile`)
- Uses [`Dockerfile`](../Dockerfile) (`node:22-bookworm-slim`) for 1-click container deployment on platforms included in the **GitHub Student Developer Pack**:
  - **DigitalOcean App Platform** (\$200 Student Pack credit): *Create App → GitHub → `Lost-and-found-system-CSCI313` → Auto-detects `Dockerfile` on port `3000` with `/api/health`*.
  - **Microsoft Azure App Service** (\$100 Azure for Students credit): *Web App → Linux / Node 22 LTS or Docker Container → Deployment Center connected to GitHub*.
  - **Heroku / Railway**: Connects directly to the GitHub `main` branch using `npm start` and `process.env.PORT`.

---

## 3. Database Seeding & Demo Reset in Production

- On startup, `server.js` automatically creates all 5 SQLite tables (`items`, `users`, `sessions`, `claims`, `emails`) if missing and seeds **9 Nile University sample items** plus **4 role accounts** (`admin`, `student`, `doctor`, `staff`).
- Because cloud containers may restart with a fresh filesystem after inactivity, automatic seeding guarantees the live URL always boots with ready-to-demo items and accounts.
- During a live demonstration, opening the browser console (`F12`) and running `resetData()` (or `POST /api/reset`) restores the clean initial sample dataset in one second.
