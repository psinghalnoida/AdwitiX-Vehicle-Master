# AdwitiX Vehicle Master — Automotive Technical & Salvage Intelligence Engine

> **Comprehensive Automotive Master Data Management (MDM), AI Brochure Extractor, Variant Comparator, and Salvage Intelligence Platform.**

Target GitHub Repository: `https://github.com/psinghalnoida/AdwitiX-Vehicle-Master`

---

## 🌟 Key Features

1. **Automated Brochure & Price List AI Extractor (`/api/extract-specs`)**
   - Ingests OEM brochure URLs, price sheet tables, or document text.
   - Powered by Gemini Flash AI model (`@google/genai`) to parse technical specifications, gearbox/engine types, payload capacity, scrap weights, and airbag counts into clean JSON structures.

2. **Master Table Viewer**
   - High-density tabular display across all automotive categories (Passenger Cars, Two-Wheelers, Commercial Vehicles, Electric Vehicles).
   - Real-time search, multi-column sorting, category filtering, column toggling, and CSV export.

3. **Variant Comparator**
   - Side-by-side technical comparison across selected trim variants.
   - Displays powertrain specifications, dimensions, seating, airbag safety, battery/motor positions, typical scrap weights, and salvage component valuation.

4. **3-Tier Relational Database Schema**
   - Hierarchical visualization linking **OEMs (Manufacturers) ➔ Models ➔ Variants ➔ Technical & Salvage Specifications**.
   - Displays normalized primary keys (`OEM_ID`, `Model_ID`, `Variant_ID`, `Spec_ID`).

5. **Daily Differential Web Monitoring Algorithm**
   - Efficient HTML content & ETag hashing algorithm that monitors OEM official portals daily.
   - Executes full data extraction and database rebuilds **only when structural changes occur**, avoiding unnecessary API bandwidth consumption.

6. **Commercial & Salvage Value Analytics**
   - Calculates estimated vehicle scrap weight (kg), high-value salvage components (catalytic converters, ECUs, alloy wheels), and market demand ratings.

7. **ADWITIX River & Concoction Architecture ("The River Workflow")**
   - **Module A (The Vehicle Master - 06:00 AM Sync)**: Monitors 23+ OEM websites for vehicle specifications, launches, and discontinued model freezes.
   - **Module B (The River - 10:30 AM Market Ingestion)**: Ingests raw market prices from Mandi scrap portals (MS Scrap, HMS, Cast Iron), MCX Metals (Aluminium, Copper), PGM fixing (Platinum, Palladium, Rhodium), and OEM spare assemblies index into `commodity_river`.
   - **Module C (The Concoction - Admin-Locked Calculator)**: Deterministic valuation engine applying Super-Admin locked coefficients (`valuation_recipe`) across Hatchback, Sedan, SUV, EV, Commercial, and 2W archetypes (`Valuation = Weight × Archetype_Multiplier × Daily_Rate`).
   - **Module D (The Archive - Permanent Log)**: Writes daily snapshots into `valuation_history` to produce unidirectional progressive time-series charts.
   - **System Alerts & Quarantines (`system_alerts`)**: Prevents "dirty water" from entering the river by flagging unverified data sources.

8. **REST API Data Collection & External Pipeline Integration (`/api/v1/*`)**
   - **GET `/api/v1/export/master-data`**: Collects complete vehicle specifications in JSON or downloadable CSV format (`format=json` or `format=csv`).
   - **GET `/api/v1/export/river-feed`**: Collects daily commodity scrap rates, mandi indexes, and PGM metal prices.
   - **GET `/api/v1/export/valuation-history`**: Collects progressive time-series salvage and scrap valuation logs.
   - **POST `/api/v1/concoction/calculate`**: Real-time deterministic calculation engine for downstream microservices (Claim Engine, RecoV Engine, Analytics Engine).
   - **GET `/api/v1/schema/mysql-ddl`**: Serves the standalone production MySQL 8.0+ / InnoDB database schema DDL script with seed data and analytics views (`schema_mysql.sql`).
   - **GET `/api/v1/schema/ddl`**: Downloads SQL database DDL initialization scripts (`?dialect=mysql` supported).
   - **GET `/api/v1/docs`**: OpenAPI 3.0 specification catalog documenting all data integration routes.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Motion Animation.
- **Backend**: Node.js, Express.js (custom full-stack server), `@google/genai` (Gemini API SDK), `tsx`, `esbuild`.
- **Database Architecture**: In-memory & JSON schema relational data model ready for PostgreSQL / Cloud SQL persistence.

---

## 🚀 Quick Start & Local Setup

### 1. Prerequisites
- Node.js 18+ or Bun
- Git

### 2. Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/psinghalnoida/AdwitiX-Vehicle-Master.git
cd AdwitiX-Vehicle-Master
npm install
```

### 3. Environment Configuration

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_google_gemini_api_key_here
PORT=3000
```

### 4. Running the Development Server

Start the full-stack dev server (Express + Vite middleware):

```bash
npm run dev
```

The application will be accessible at `http://localhost:3000`.

### 5. Production Build & Execution

Build the client assets with Vite and bundle `server.ts` using `esbuild`:

```bash
npm run build
npm start
```

---

## 🗄️ Real Data Pipeline Setup (MySQL + Daily AI Extraction)

By default (no `DB_HOST` set), the app runs entirely on the bundled in-memory
sample dataset in `src/data/` — fine for trying out the UI, but nothing
persists across restarts and nothing is real. To enable real, persistent,
automatically-refreshed data:

### 1. Provision a MySQL database
Any MySQL 8.0+/MariaDB-compatible host works (Aiven, PlanetScale, Cloud SQL,
RDS, or a self-hosted instance). Add its connection details to `.env`
(see `.env.example`): `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.

### 2. Initialize the schema
```bash
npm run db:init
```
This applies `schema_mysql.sql` (tables, seed rows, analytics views) to your
database. Safe to re-run — every statement is idempotent.

### 3. Enable AI-powered extraction
Set `GEMINI_API_KEY` in `.env` (see above for how to get one). With it set,
`/api/research` returns real Gemini output instead of a template fallback,
and the daily extraction script (below) can actually parse pages.

### 4. Run the daily extraction pipeline
```bash
npm run extract:daily
```
Fetches each source in `scripts/extractionTargets.ts`, skips ones unchanged
since the last run (content-hash comparison, stored in `extraction_sources`),
and parses changed ones with Gemini into the database. This is the real
implementation behind what used to be a hardcoded "Daily Scan" mock.

### 5. Automate it with GitHub Actions
Two workflows are included under `.github/workflows/`:
- **`db-init.yml`** — manual-only (`workflow_dispatch`), re-runs step 2 against your hosted DB.
- **`daily-extract.yml`** — runs step 4 automatically every day at 06:00 IST, and can also be triggered manually.

Add these as **repository secrets** (Settings → Secrets and variables →
Actions → New repository secret) so the workflows can reach your database and
Gemini: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`,
`GEMINI_API_KEY` (and `DB_SSL_CA` if your host requires certificate
verification). Never commit these values — secrets, not repo files, are the
only place they should live.

---

## 🐙 Pushing to GitHub (`psinghalnoida/AdwitiX-Vehicle-Master`)

To push your local code changes to the GitHub repository:

### Step 1: Configure Git Identity (if not already set)
```bash
git config user.name "Piyush Singhal"
git config user.email "psinghalnoida@gmail.com"
```

### Step 2: Add Remote and Push
```bash
# Add the remote GitHub repository URL
git remote add origin https://github.com/psinghalnoida/AdwitiX-Vehicle-Master.git

# Rename default branch to main
git branch -M main

# Push code to GitHub (you will be prompted for your GitHub Personal Access Token)
git push -u origin main
```

> **Note on Authentication**: GitHub requires a **Personal Access Token (PAT)** or SSH key when authenticating over HTTPS from the terminal. If prompted for a password, enter your GitHub Personal Access Token (generated from GitHub Settings ➔ Developer Settings ➔ Personal Access Tokens).

---

## 🐳 Docker / Cloud Run Deployment Instructions

### Dockerfile
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
ENV PORT=3000
ENV NODE_ENV=production
CMD ["npm", "start"]
```

### Deploying to Google Cloud Run
```bash
# Build & submit image to Artifact Registry
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/adwitix-vehicle-master

# Deploy to Cloud Run
gcloud run deploy adwitix-vehicle-master \
  --image gcr.io/YOUR_PROJECT_ID/adwitix-vehicle-master \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_gemini_api_key
```

---

## 📄 License

MIT License © 2026 AdwitiX Vehicle Master.
