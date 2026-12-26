<p align="center">
  <img src="https://www.buildathon.studio1hq.com/brand-kit/readme-banner.jpg" alt="Studio1 Buildathon 2026" width="100%" />
</p>

<h1 align="center">SmritiX</h1>

<p align="center">
  AI tutor that remembers students' mistakes and helps them learn better through personalized lessons. Bilingual adaptive STEM practice (English &amp; বাংলা) built on isolated Geniffy memory spaces.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Buildathon-2026-0f766e" alt="Buildathon 2026" />
  <img src="https://img.shields.io/badge/Problem_Statement-PS--03-0284c7" alt="PS-03" />
  <img src="https://img.shields.io/badge/Track-Path_1_·_Geniffy_Inside_a_Product-047857" alt="Path 1: Geniffy Inside a Product" />
  <img src="https://img.shields.io/badge/Memory-Geniffy-115e59" alt="Geniffy" />
</p>

<p align="center">
  <a href="#demo">Demo</a> ·
  <a href="#the-problem">The problem</a> ·
  <a href="#what-we-built">What we built</a> ·
  <a href="#how-geniffy-is-used">How Geniffy is used</a> ·
  <a href="#impact">Impact</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#run-it-locally">Run it locally</a> ·
  <a href="#team">Team</a> ·
  <a href="#submission-checklist">Submission checklist</a>
</p>

---

## Demo

| Item | Link | Status |
| :--- | :--- | :--- |
| Video (3 minutes) | https://drive.google.com/file/d/1t4kHCuzAddLTXCKMd1WnFXNQGMynZB-1/view?usp=drive_link | Final 3-minute demo recording |
| Live app | https://smritix.ai.studio/ | Active deployment URL |
| Slides PDF | https://drive.google.com/file/d/13Tc6OkTFlzpHly1smSPykfxRVd11KkYO/view?usp=drive_link | Final slide deck PDF |
| Problem statement | PS-03 · Adaptive Tutoring from Past Mistakes | Studio1 Buildathon 2026 |
| Buildathon track | **Path 1 · Geniffy Inside a Product** | Isolated per-user memory spaces via Geniffy TypeScript SDK (`geniffy@0.8.0`) |

---

## The problem

Students preparing for Madhyamik, HS, WBJEE, JEE, and NEET repeat the same conceptual slips—such as adding denominators (`1/2 + 1/3 = 2/5`) or dropping `2ab` in `(a + b)²`—because practice platforms reset to a blank slate after every refresh. At the same time, a teacher handling a 60-student batch cannot quickly cluster which specific misconceptions are slowing down the class without grading scripts by hand.

---

## What we built

- **Bilingual Adaptive Practice (English & বাংলা)**: Students sign in with demo accounts (`STU-01`..`STU-10`), pick a topic (`Fractions`, `Algebra`, `Motion`, `Acids & Reactions` — 11 bilingual questions per topic, 3 distinct variants per misconception plus Gemini-generated validated variants), answer shuffled-option questions with zero repeats across refreshes, and explain *"Why I chose this"*.
- **Deterministic Diagnosis & Real `correct()` Mastery**: Wrong answers are classified against a closed per-topic misconception whitelist (falling back to `unclassified` instead of inventing labels). Answering 2 **different** question IDs correctly advances a misconception from `open` → `improving` → `mastered`, waits for ingestion via `sources.wait()`, locates the prior open memory by `{ misconception_id, kind: "misconception_attempt" }` labels, and marks it superseded with `memories.correct("Mastered on <date> after 2 correct answers on different questions: ...")`.
- **Transparent Memory & Erasure**: Includes a **Mastery Map**, **"Why am I seeing this?"**, **"What do you remember?"** (`context()` + paginated `memories.list()`), inline **"This is wrong"** memory correction, and confirmed **"Forget me"** erasure.
- **Teacher Batch Dashboard**: Because each student's mistakes are tracked in the shared batch space, the teacher can instantly see the most common misconceptions across the class, along with which students are struggling, improving, or have mastered them—without exposing their private reasoning. One click generates tomorrow's class plan using batch memory and the uploaded syllabus, supports syllabus upload (`memories.addFile()`), switches seamlessly between English and Bengali, and protects `/demo` seed/reset tools behind Teacher role + `DEMO_MODE` + confirmation dialog.
- **Built-in AI Insights Helper (Students & Teachers)**: Already integrated end-to-end as a read-only, full-screen-capable assistant powered by live app data. For **students**, it delivers personal insights, compact structured weak-spot breakdowns (subtopic, what went wrong, what to do, and topic-matched next step), academic/exam-prep Q&A, an academic-only guard, and strictly anonymized class weak-topic summaries with zero peer names. For **teachers**, it provides full assigned-department visibility across overall totals, ranked top performers, students needing help, inactive students, individual student stats, misconception clusters, question banks, and syllabus notes.

---

## How Geniffy is used

**Track chosen: Path 1 — Geniffy Inside a Product.** As outlined in the Studio1 Buildathon 2026 guide, SmritiX embeds Geniffy directly inside the product via the official TypeScript SDK (`geniffy@0.8.0`) so every student gets an isolated, persistent memory space (`user_<id>`) across sessions, while the teacher sees the most common class misconceptions and which students are struggling, improving, or mastered from a shared batch space (`batch_<code>`)—without exposing their private reasoning. Feedback renders immediately on submit (`deferSave: true`) and memory persistence runs in the background via `POST /api/practice/save` with live status and retry.

| Step | What happens | Where in code |
| :--- | :--- | :--- |
| **Save** | Saves each attempt's answer, student reasoning, outcome, `question_id`, and `misconception_attempt` labels into private `user_<id>`, and appends a consolidated `EVENT \| evt_<id> \| <iso> \| misconception_id \| topic \| status \| student_code` line into `/events/<student_code>.txt` inside `batch_<code>`. | [`src/memory/memory.ts`](./src/memory/memory.ts) (`remember`, `record_student_attempt`, `record_batch_event`), [`server.ts`](./server.ts) (`/api/practice/submit`, `/api/practice/save`) |
| **Return** | Signed `HttpOnly` cookie sessions (`SESSION_SECRET`) keep users signed in across reloads; server hydration reconstructs streaks and served question history via paginated `memories.list()` + `/attempts/` files. | [`src/server/roster.ts`](./src/server/roster.ts), [`src/memory/memory.ts`](./src/memory/memory.ts) (`hydrate_student_state`, `get_served_question_ids`) |
| **Retrieve** | Before serving questions, diagnosing reasoning, or generating class plans, the server runs `briefing({ cue })` on `user_<id>` and `search()` / `briefing()` on `batch_<code>` in parallel, placing recalled notes inside `<memory>` and `<batch_syllabus>` prompt tags. | [`src/memory/memory.ts`](./src/memory/memory.ts) (`recall`, `search_batch`, `context_for`), [`src/server/tutor.ts`](./src/server/tutor.ts) |
| **Continue** | Openers target unresolved misconceptions without repeating served questions, call `memories.correct()` deterministically on mastery, clean up consolidated `/events/<student_code>.txt` + labelled sources on `Forget me`, and surface live AI/offline fallback & memory sync status in UI. | [`src/memory/memory.ts`](./src/memory/memory.ts) (`mark_mastered`, `correct_memory`, `forget`, `remove_student_from_batch`), [`src/app/components/PracticeView.tsx`](./src/app/components/PracticeView.tsx) |

### Spaces and Data

- **One space per student**: `client.space("user_" + user_id)` where `user_id` comes strictly from the verified signed cookie (never request bodies).
- **Shared batch space**: `client.space("batch_" + batch_code)` scoped server-side to the teacher's verified batch, storing uploaded syllabus files (`memories.addFile()`) and consolidated batch event files (`/events/<student_code>.txt`).
- **Teacher View**: Because each student's mistakes are tracked in the shared batch space, the teacher can instantly see the most common misconceptions across the class, along with which students are struggling, improving, or have mastered them—without exposing their private reasoning. One click generates tomorrow's class plan using batch memory and the uploaded syllabus, and the entire app switches seamlessly between English and Bengali.
- **Test or consented data only**: Seeded accounts and responses are synthetic demo records (`student_aarav` stays clean during batch seeding for the live walkthrough).
- **Forget me supported**: Erases the student's `user_<id>` space (`client.forgetSpace()`) and removes `/events/<student_code>.txt` + labelled batch sources (`sources.deleteLabelled()`) from `batch_<code>`.

> **SDK Note (`geniffy@0.8.0`)**: Uses camelCase SDK methods `client.forgetSpace()`, `mem.memories.addFile()`, `mem.memories.correct()`, `mem.memories.list({ labels })`, `mem.sources.wait()`, and `mem.briefing({ cue })`.

---

## Impact

- **Zero repeated questions across topic sessions**: Verified across all 4 topics (44 seed questions, 11 per topic) in both English and Bengali (`tests/memory.test.ts`), persisting rotation state across server restarts.
- **Single-file consolidated batch events**: Switching batch events to 1 `/events/<student_code>.txt` file per student reduces Geniffy file reads from `O(total_events)` to `O(active_students)` alongside a 10-second TTL cluster cache and templated instant practice openers.
- **Measured prototype scope**: Teachers view ranked batch clusters and generate a targeted class plan directly from batch memory instead of manually tallying paper scripts across a 60-student batch.

---

## How it works

![SmritiX Architecture](./docs/architecture.png)

Source diagram: [`docs/architecture.svg`](./docs/architecture.svg).

---

## Project structure

```text
.
├── server.ts                  # Express API + Vite dev / prod static server + /api/selftest
├── data/
│   └── questionBank.ts        # 44 bilingual English & Bengali questions + syllabus seed text
├── src/
│   ├── memory/
│   │   └── memory.ts          # Sole Geniffy gateway module (spaces, briefing, correct, forget)
│   ├── server/
│   │   ├── assistant.ts       # Read-only AI insights helper (student & teacher roles, fast fallback)
│   │   ├── roster.ts          # Demo accounts, signed HttpOnly cookie sessions, env guards
│   │   └── tutor.ts           # Gemini Interactions API, shuffling, diagnosis, class planner
│   └── app/                   # Bilingual React + Tailwind UI
│       ├── i18n.ts            # English & Bengali strings
│       ├── api.ts             # Typed API client
│       └── components/        # SignIn, Home, Practice, Mastery, Remember, Teacher, AssistantPanel, Demo, Verify
├── scripts/
│   ├── start-prod.ts          # Cross-platform production runner
│   ├── seed.ts                # Demo batch seeder
│   ├── verify_geniffy.ts      # Live Geniffy integration verification
│   └── spike_events.ts        # Event consolidation spike script
├── tests/
│   └── memory.test.ts         # Offline unit + shuffle/validation/i18n/auth tests
└── docs/
    ├── architecture.png       # System architecture diagram
    ├── architecture.svg       # Source SVG diagram
    └── slides.pdf             # Placeholder PDF (replace with final deck)
```

---

## Run it locally

1. **Install dependencies**:
   ```bash
   npm ci
   ```
2. **Configure environment variables** (copy `.env.example` to `.env`; never commit `.env`):
   ```bash
   GENIFFY_API_KEY="your_geniffy_api_key"
   GEMINI_API_KEY="your_gemini_api_key"
   GEMINI_MODEL="gemini-flash-latest"
   SESSION_SECRET="replace_with_random_32_char_secret_in_production"
   DEMO_MODE="true"
   ALLOW_BEARER="false"
   ```
   > By default when `DEMO_MODE` or `ALLOW_BEARER` are unset, both are enabled in development preview (`NODE_ENV !== "production"`) and strictly disabled in `NODE_ENV=production` unless explicitly set to `"true"`.
3. **Start the app**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (and sign in as Teacher to access `/demo` seed/reset controls).
4. **Run automated checks**:
   ```bash
   npm run lint
   npm run test:memory
   npm run spike:geniffy
   npm run verify:geniffy
   ```

### Deploying to Render or Railway

- Deployment configs: [`render.yaml`](./render.yaml) (service `smritix`) and [`railway.toml`](./railway.toml).
- Build command: `npm ci && npm run build`
- Start command: `npm start` (cross-platform [`scripts/start-prod.ts`](./scripts/start-prod.ts) setting `NODE_ENV=production`)
- Required production env vars: `GENIFFY_API_KEY`, `GEMINI_API_KEY`, `SESSION_SECRET` (min 16 chars; server refuses to boot in production without it), and optional `GEMINI_MODEL` (`gemini-flash-latest`). Set `DEMO_MODE=true` only if demo seed/reset endpoints should be enabled in production.

---

## Tech stack

| Layer | Technology |
| :--- | :--- |
| Memory | Geniffy (`geniffy` TypeScript SDK v0.8.0) |
| AI | Google Gemini Interactions API (`@google/genai`, configurable `GEMINI_MODEL`, default `gemini-flash-latest`) with deterministic offline fallback |
| Backend | Node.js, Express 4, TypeScript (`tsx`) |
| Frontend | React 19, Vite 8, Tailwind CSS v4 (`Plus Jakarta Sans`, `DM Sans`, `Noto Sans Bengali`), Lucide icons |

---

## Team

| Name | Role | GitHub |
| :--- | :--- | :--- |
| **Snigdha Sarkar** | Team Lead | https://github.com/snix2007 |
| **Khurram Mahmood** | Member 2 | https://github.com/khurram6790 |

---

## Built with Geniffy (MCP)

While SmritiX itself follows **Path 1** (Geniffy embedded directly inside the product via `geniffy@0.8.0`), we also connected our coding workflow (OpenCode) to Geniffy's remote MCP server (`https://api.geniffy.com/mcp`) using the `GENIFFY_API_KEY` environment variable placeholder to preserve project context and buildathon handoff notes across sessions.

### 1. SmritiX Buildathon handoff (19 learned memories)

Geniffy learned and structured the SmritiX handoff note capturing Studio1 Buildathon 2026 details, PS-03 scope, tech stack, and the per-student plus shared batch space architecture.

![Geniffy Sources — SmritiX Buildathon handoff (19 learned memories)](./public/assets/aistudio/Screenshot_2026-12-19_100223_0bb36cef.png)

### 2. OpenCode remote MCP integration (26 learned memories)

Geniffy recorded the live OpenCode session configuring `https://api.geniffy.com/mcp` as a remote MCP server with `"Authorization": "Bearer {env:GENIFFY_API_KEY}"` (no hardcoded key).

![Geniffy Sources — OpenCode remote MCP configuration for SmritiX (26 learned memories)](./public/assets/aistudio/Screenshot__371__a050b5f6.png)

---

## Fresh work and pre-existing work

All application code was written during the online hack (12-19 Dec 2026) with Google AI Studio. Open-source libraries: `@google/genai`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `dotenv`, `express`, `geniffy`, `lucide-react`, `react`, `react-dom`, `vite` (dev: `@types/express`, `@types/node`, `@types/react`, `@types/react-dom`, `autoprefixer`, `tailwindcss`, `tsx`, `typescript`). No pre-existing project code was reused. [CONFIRM]

---

## Submission checklist

- [x] Track chosen: **Path 1 — Geniffy Inside a Product**
- [x] Working live demo URL (https://smritix.ai.studio/)
- [x] Source code in repository
- [x] Studio1 README with file links and architecture diagram
- [x] Geniffy integration & MCP screenshots attached above
- [x] 3-minute demo video: https://drive.google.com/file/d/1t4kHCuzAddLTXCKMd1WnFXNQGMynZB-1/view?usp=drive_link
- [x] Final Slides PDF: https://drive.google.com/file/d/13Tc6OkTFlzpHly1smSPykfxRVd11KkYO/view?usp=drive_link
- [x] Confirm fresh-work statement (`[CONFIRM]` above)
- [x] Developer feedback form submitted: https://forms.gle/mLqomeCAViCzQPEN7

---

Built for Studio1 Buildathon 2026 · PS-03 Adaptive Tutoring from Past Mistakes
