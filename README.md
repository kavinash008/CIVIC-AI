<div align="center">

<img src="public/civic_ai_poster.jpg" alt="CIVIC AI — Citizen Voice, Smart Governance, Better Tamil Nadu" width="320" />

# CIVIC AI
### Citizen Voice • Smart Governance • Better Tamil Nadu

[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-8.0_Android-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![SQLite](https://img.shields.io/badge/Storage-Native_SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://github.com/capacitor-community/sqlite)
[![Express](https://img.shields.io/badge/Backend-Express_v1_API-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)

An **offline-first Android & Web civic grievance platform** built for Tamil Nadu citizens and municipal administrators using **React, TypeScript, Vite, Capacitor 8, Native SQLite, and Express**.

</div>

---

## Key Highlights

- **Offline-First Persistence (`SQLite` + `Filesystem`)**
  - Complaints, status history, citizen preferences, and sync queue entries are persisted locally in **SQLite** via `@capacitor-community/sqlite` with versioned schema migrations (`v1 → v2`).
  - Evidence photos are saved as real files in app-managed storage via `@capacitor/filesystem` (never bloated base64 inside SQLite), with MIME/size validation and orphan cleanup.
  - Built-in **30-second duplicate submission guard**, transaction rollback safety, and database backup/recovery support.

- **Truthful Status & Zero-Mock Policy**
  - Strictly distinguishes **local device saves** (`Saved locally`, `Waiting for synchronization`) from **server-confirmed submissions** and **verified authority actions**.
  - Never fabricates OTPs, officer identities, analytics, SLA breaches, or government acknowledgements; displays honest unavailable states when external integrations are not connected.

- **Native Android Experience (`com.civicai.tamilnadu`)**
  - Native **Camera & Photo Picker** (`@capacitor/camera`), **GPS Coordinates** (`@capacitor/geolocation`), **Network Monitoring** (`@capacitor/network`), **Keyboard & Safe-Area Handling** (`@capacitor/keyboard`), **Status Bar Styling** (`@capacitor/status-bar`), and **Hardware Back Navigation** (`@capacitor/app`).
  - Hardened with `android:allowBackup="false"`, React `ErrorBoundary` recovery screens, and lazy-loaded secondary routes (`React.lazy` + `Suspense`).

- **Backend Preparation & Security (`/api/v1/*`)**
  - Versioned Express REST router with **Bearer token authentication**, **Role-Based Access Control (RBAC)**, **idempotency keys** for retry-safe offline sync, **input validation**, and **PostgreSQL schema migrations** (`server/db/migrations/001_initial_postgres.sql`).
  - Client-side UI guards (`src/utils/adminAuthGuard.ts`) restrict Command Center visibility to authenticated `official` and `admin` roles while relying on backend RBAC as the source of truth.
  - All API secrets stay strictly server-side — never bundled into the Android APK.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript 5.8, Tailwind CSS 4, Vite 6.2, Lucide Icons |
| **Maps & Charts** | `@vis.gl/react-google-maps`, `react-simple-maps`, `recharts` |
| **Mobile Runtime** | Capacitor 8.0 (`@capacitor/android`), Android Gradle |
| **Local Persistence** | `@capacitor-community/sqlite` 8.1, `@capacitor/filesystem` 8.0 |
| **Native Capabilities** | Camera, Geolocation, Network, Keyboard, Status Bar, App Lifecycle |
| **Backend & Auth** | Express 4.21, Node SQLite / PostgreSQL Migration Blueprint, `tsx`, `esbuild` |

---

## Project Structure

```text
civic-ai/
├── android/                  # Capacitor Android Studio project (com.civicai.tamilnadu)
├── docs/                     # Architecture & backend API documentation
│   └── PHASE4_BACKEND_ARCHITECTURE.md
├── public/                   # Public static assets & official CIVIC AI poster
├── server/                   # Versioned /api/v1 backend routes, security & DB store
│   ├── db/migrations/        # PostgreSQL schema migrations
│   ├── routes/               # Express v1Router
│   └── security/             # Auth tokens, password hashing & RBAC middleware
├── src/
│   ├── components/           # Screens, modals, ErrorBoundary & ConnectionStatusBanner
│   ├── db/                   # SQLite adapters, migrations & repository layer
│   ├── services/             # Offline sync service, network monitor & native bridge
│   ├── storage/              # App-managed filesystem attachment storage
│   └── utils/                # Auth guards, SLA engine & helpers
├── tests/                    # Automated tests (Phase 1 DB, Phase 3 Offline, Phase 4 API, Phase 8 QA)
├── capacitor.config.ts       # Capacitor 8 configuration
├── server.ts                 # Express server entrypoint
└── package.json
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and fill in your server-side variables as needed (never commit `.env`):
```bash
cp .env.example .env
```

### 3. Run Development Server
```bash
npm run dev
```

### 4. Type Check & Production Build
```bash
npm run lint
npm run build
```

### 5. Run Automated Test Suite
```bash
npx tsx --test tests/db.phase1.test.ts tests/offline.phase3.test.ts tests/backend.phase4.test.ts tests/phase8.qa.test.ts
```

### 6. Build Android APK (Capacitor + Gradle)
```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```
The generated debug APK will be located at:
```text
android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Architecture & Documentation

- [Backend & PostgreSQL Architecture Specification](docs/PHASE4_BACKEND_ARCHITECTURE.md)

---

<div align="center">
  <sub>Built with a zero-budget open-source architecture for transparent civic grievance redressal in Tamil Nadu.</sub>
</div>
