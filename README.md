# Cluon (Clue + Neuron) — Autonomous Campus AI Lost & Found

**PromptWars × BESTIU** · Production-grade, privacy-first campus recovery platform powered by a 3-agent Gemini multimodal swarm, spatial-temporal contextual matching, Supabase Auth & Storage, and tiered zero-knowledge ownership verification.

---

## 1. Chosen Vertical & Problem Statement Alignment

**Chosen Vertical:** Campus Operations & Autonomous Trust-Preserving Recovery (`Cluon — The Autonomous Campus Detective` for BESTIU).

### The Problem
Campus lost-and-found boards suffer from three critical operational and trust failures:
1. **Privacy Leakage:** Posting finder phone numbers publicly invites spam, social engineering, and false claims.
2. **Low-Signal Descriptions:** Vague reports (e.g., *"lost black earbuds"*) fail to distinguish similar items across large campus buildings.
3. **High-Value Fraud Risk:** Without concealed visual checks and physical verification, anyone can falsely claim high-value electronics (laptops, phones, smartwatches).

### Cluon Alignment
Cluon aligns directly with autonomous campus recovery through a **3-Agent Autonomous Swarm**:
- **Agent-01 (`VISION`):** Scans item photos to extract structured titles, normalized categories, searchable tags, and **2–3 concealed `secret_clues`** (stickers, scratches, keychains, wear patterns) hidden from public listings.
- **Agent-02 (`MATCHER`):** Executes **bidirectional instant matching** (`Lost → Found Vault`, `Found → Lost Signals`, and **Visual Photo Search**) enhanced with deterministic spatial-temporal context scoring.
- **Agent-03 (`GUARD`):** Enforces **Tiered Ownership Verification** (Tier A Everyday Items vs. Tier B High-Value Assets) and **Zero-Knowledge Contact Release** (`finder_phone`, `finder_contact`, `claimant_phone`) only after ownership is proven.

---

## 2. Approach & Logical Decision-Making

Cluon combines Gemini multimodal reasoning with deterministic backend guardrails so every recommendation and verification decision is explainable, resilient, and context-aware:

### A. Hybrid Contextual Matching (`server/utils/contextualMatcher.js`)
AI semantic scores are blended (`75% AI + 25% contextual signal`) with deterministic campus context — and if the AI service is unavailable or returns empty matches, Cluon falls back cleanly to deterministic scoring (`match_score >= 45`):
- **Category Alignment (`+25` pts):** Exact normalized category match (`Electronics`, `ID/Cards`, `Bags`, `Books/Notes`, `Accessories`, `Keys/Bottle`).
- **Campus Zone Proximity (`+20` / `+10` pts):** Distinguishes `exact-zone` (`+20`), `adjacent-zone` via campus adjacency graph (e.g., `Block-A ↔ Central Library / Tech Labs / Main Gate`, `+10`), and `cross-campus` (`0`).
- **Temporal Correlation (`+15` / `+10` / `+5` pts):** Boosts items reported `within-6h` (`+15`), `within-24h` (`+10`), or `within-72h` (`+5`).
- **Attribute & Tag Overlap (up to `+40` pts):** Token overlap across titles, descriptions, and `ai_tags`.

### B. Tiered Verification & Role-Aware Assistant Guidance
- **Tier A (Everyday Items — Bottles, Books, Bags, Keys):** Flexible `>= 80%` semantic Q&A matching or photo/selfie proof immediately approves ownership and issues a pickup receipt (`RCP-XXXXXX`) + QR pass (`CLN-XXXXXX`).
- **Tier B (High-Value Assets — Laptop, Mobile, Tablet, Smartwatch, Camera):** Supports Q&A, Photo Proof, **Document/Bill/Warranty Proof**, or **Spot Verification**, and mandates a **30-second Live Spot Check** (`DIGITAL PROOF VERIFIED — FINAL SPOT CHECK REQUIRED`) at handover.
- **Role-Aware Guidance (`buildRoleAwareGuidance`):** Tailors pickup instructions to the user's campus role (`Student`, `Faculty / Staff`, `Campus Security`, `Lab Assistant`, `Visitor`) and asset tier.

---

## 3. How the Solution Works

### System Architecture
```text
┌──────────────────────────────┐        HTTPS / JSON        ┌────────────────────────────────┐
│  client/ (React + Vite)      │ ◄────────────────────────► │  server/ (Node.js + Express)   │
│  - Tailwind CSS + Framer     │                            │  - Helmet + Rate Limit + CORS  │
│  - Supabase Auth & Storage   │                            │  - Validation & Context Engine │
│  - Multimodal Search & UI    │                            │  - Zero-Knowledge Error Guard  │
└──────────────┬───────────────┘                            └───────────┬──────────┬─────────┘
               │                                                        │          │
               ▼                                                        ▼          ▼
     Supabase Storage (`cluon-images`)                         Supabase DB      Gemini API
     & Auth (`user_metadata`)                               (Postgres + JSON   (Multimodal
                                                              Fallback Store)    JSON Mode)
```

### End-to-End Flow
1. **Access & Registration (`AuthGate.jsx`):** Users register with Name, Email, Phone, and Campus Role (preset pills or custom input) stored in `user_metadata`, or enter via Judge Demo Access.
2. **Drop & Scan + Bidirectional Auto-Match (`ReportModal.jsx`):** Uploading an item photo triggers Agent-01 Vision scan and pre-fills contact details from the user profile (with manual override). Saving a Lost item immediately scans active Found Vault items; saving a Found item immediately scans active Lost Signals and displays ranked contextual matches (`ReportResultPanel.jsx`).
3. **Multimodal Home Search (`TopTelemetryBar.jsx`):** Supports live text autocomplete across both vaults plus camera **Visual Photo Search** (`POST /api/visual-search`).
4. **Verification, Passes & Two-Way Alerts (`InterrogationModal.jsx`, `Recoveries.jsx`, `FinderAlertBanner.jsx`):** Verified claims issue printable receipts (`RCP-XXXXXX`), SVG QR passes (`CLN-XXXXXX`), role-aware handover guidance, direct `tel:` call buttons for both owner and finder, and live `"Owner Verified Alert!"` notifications.

### Complete Folder & File Map
```text
cluon/
├── .gitignore                            # Excludes node_modules, .env, dist, build, coverage
├── package.json                          # Root scripts (test, test:ci, build)
├── README.md                             # Problem alignment, logic, architecture & runbook
├── client/
│   ├── .env.example                      # Client env template (placeholder values only)
│   ├── index.html                        # App shell & custom /logo.png favicon
│   ├── package.json                      # Vite, React, Vitest, Testing Library scripts
│   ├── vite.config.js                    # Vite + Vitest jsdom configuration
│   ├── tailwind.config.js                # Cyber-detective design tokens
│   ├── public/logo.png                   # Custom ClueOn brand logo
│   └── src/
│       ├── App.jsx                       # Main layout shell, skip link, semantic <main>
│       ├── index.css                     # Glassmorphism, cyber-grid, global :focus-visible
│       ├── testSetup.js                  # Vitest + jest-dom setup
│       ├── hooks/useCluonStore.js        # Centralized auth, items, verifications & alerts hook
│       ├── lib/
│       │   ├── api.js                    # Typed REST API client + compressed image upload
│       │   ├── constants.js              # Campus zones, roles, tier detection, profile mirror
│       │   ├── receipt.js                # Printable/downloadable HTML Recovery Receipt generator
│       │   └── supabase.js               # Supabase browser client (safe offline test fallback)
│       ├── components/
│       │   ├── AuthGate.jsx              # Biometric scanner, Sign In/Up with roles, Judge Demo
│       │   ├── CluonLogo.jsx             # Memoized /logo.png brand header component
│       │   ├── Dashboard.jsx             # Command Radar, zone filters, KPIs, live feeds
│       │   ├── FinderAlertBanner.jsx     # Live Owner Verified Alert + direct Call Owner CTA
│       │   ├── FoundVault.jsx            # Searchable/filterable Found Vault grid
│       │   ├── InterrogationModal.jsx    # 4-path Tiered Verification container
│       │   ├── ItemCardImage.jsx         # Memoized photo preview with category fallback
│       │   ├── LostSignals.jsx           # Active Lost Signals + Neural Auto-Match drawer
│       │   ├── NeuralBackground.jsx      # Ambient cyber-grid & glow orbs (aria-hidden)
│       │   ├── Profile.jsx               # Detective rank, Trust Score, Finder alerts & Logout
│       │   ├── QrCodeSvg.jsx             # Deterministic SVG QR code matrix
│       │   ├── Recoveries.jsx            # Unlocked passes, receipts & Call Finder actions
│       │   ├── ReportModal.jsx           # Drop & Scan + Bidirectional Match-on-Report modal
│       │   ├── SettingsAbout.jsx         # Preferences, 3-Agent docs & Dev Card
│       │   ├── SidebarNav.jsx            # Desktop rail & mobile bottom navigation
│       │   ├── ToastContainer.jsx        # Accessible aria-live="polite" toast notifications
│       │   ├── TopTelemetryBar.jsx       # Neural ticker, live autocomplete & Visual Search
│       │   └── modals/
│       │       ├── ReportResultPanel.jsx # Instant match results UI for Lost & Found reports
│       │       └── VerificationPassView.jsx # Receipt, QR Pass, guidance & Call Finder view
│       └── __tests__/
│           ├── components.test.jsx       # Component, accessibility & interaction tests
│           └── constants.test.js         # Utility & tier classification unit tests
└── server/
    ├── .env.example                      # Server env template (placeholder values only)
    ├── package.json                      # Express, Helmet, Rate-Limit, Gemini, Supertest
    ├── index.js                          # Server entry point
    ├── app.js                            # Express app factory (dependency-injected for tests)
    ├── middleware/
    │   ├── errorHandler.js               # 404 & centralized error handler (no stack leaks)
    │   ├── security.js                   # Helmet, strict CORS allowlist, API rate limiter
    │   └── validate.js                   # Input sanitization & URL/payload validators
    ├── utils/
    │   ├── contextualMatcher.js          # Spatial-temporal matching, blending & role guidance
    │   └── itemHelpers.js                # Category normalization, tier checks, clue stripping
    ├── services/
    │   ├── geminiService.js              # Gemini multimodal vision, matching & adjudication
    │   └── store.js                      # Supabase Postgres persistence + local JSON fallback
    ├── controllers/
    │   ├── itemsController.js            # Item CRUD, seed, vision scan, matching & visual search
    │   └── verificationController.js     # Q&A, photo/doc proof, spot verification & handovers
    ├── routes/
    │   ├── itemsRoutes.js                # /api/items, /api/analyze-item, /api/match-*, /api/visual-search
    │   └── verificationRoutes.js         # /api/verifications, /api/generate-questions, /api/verify-*
    ├── public/demo-images/               # Crisp vector demo item renders
    └── tests/
        ├── api.test.js                   # Offline-safe Supertest API & security suite
        ├── contextualMatcher.test.js     # Spatial-temporal matching & guidance unit tests
        └── helpers.test.js               # Pure unit tests for validation & helpers
```

---

## 4. Assumptions Made, Environment Setup, Security, Accessibility & Verification

### Assumptions Made
- Campus deployment uses 6 canonical Safe-Zones (`Block-A`, `Central Library`, `Cafeteria`, `Tech Labs`, `Sports Arena`, `Main Gate`) defined in both `client/` and `server/` for consistent spatial adjacency scoring.
- High-value asset classification relies on category (`Electronics`) or asset keywords (`laptop`, `macbook`, `phone`, `mobile`, `iphone`, `watch`, `smartwatch`, `tablet`, `ipad`, `camera`, `airpods`, `headphone`) so costly electronics automatically require a final physical spot check.
- When running offline or in environments where Supabase RLS blocks direct table writes, `server/services/store.js` falls back cleanly to a local JSON store without interrupting workflows.

### Environment Setup
Copy the example templates before running locally (never commit `.env` files):
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
- **Server (`server/.env.example`):** `PORT`, `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_ORIGINS`, `NODE_ENV`.
- **Client (`client/.env.example`):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`, `VITE_DEMO_JUDGE_EMAIL`, `VITE_DEMO_JUDGE_PASSWORD`.

### Security & Accessibility Controls
- **Security:** `helmet` HTTP headers (`x-powered-by` disabled, `nosniff`), `express-rate-limit` (`120` requests / 15 min on `/api/*`), strict `ALLOWED_ORIGINS` CORS allowlist (no wildcard `*`), `1mb` JSON payload cap, URL/input sanitization, zero-knowledge stripping of `finder_contact` / `secret_clues` before verification, and non-leaking `errorHandler`.
- **Accessibility (WCAG 2.1 AA):** Skip-to-content link, semantic `<header>`, `<nav aria-label>`, `<main id="main-content">`, `<section>` landmarks, ordered headings, `<label htmlFor>` / `aria-label` controls, `role="dialog" aria-modal="true"`, `role="switch" aria-checked`, `aria-live="polite"` toast region, and `:focus-visible` outlines.

### Test, Build & Run Commands
```bash
# Install dependencies
npm --prefix server install
npm --prefix client install

# Run all offline-safe tests (server + client)
npm test

# Production build & syntax checks
npm --prefix server run build
npm --prefix client run build

# Start development servers
npm --prefix server start
npm --prefix client run dev
```
