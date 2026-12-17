![SmritiX Banner](./docs/banner.png)

# SmritiX

AI tutor that remembers students' mistakes and helps them learn better through personalized lessons. Bilingual adaptive tutoring (English & বাংলা) that tracks every misconception, avoids repeating solved questions, retires mastered slips, and clusters batch mistakes for teachers.

![Buildathon 2026](https://img.shields.io/badge/Buildathon-2026-0f766e)
![Problem Statement PS-03](https://img.shields.io/badge/Problem_Statement-PS--03-0284c7)
![Memory Geniffy](https://img.shields.io/badge/Memory-Geniffy-115e59)

[Demo](#demo) · [The problem](#the-problem) · [What we built](#what-we-built) · [How Geniffy is used](#how-geniffy-is-used) · [Impact](#impact) · [How it works](#how-it-works) · [Run it locally](#run-it-locally) · [Team](#team) · [Submission checklist](#submission-checklist)

---

## Demo

| Item | Link |
| :--- | :--- |
| Video (3 minutes) | `<link>` |
| Live app | https://smritix.ai.studio/ |
| Slides PDF | `<link>` |
| Problem statement | PS-03 · Adaptive Tutoring from Past Mistakes |

---

## The problem

Students preparing for Madhyamik, HS, WBJEE, JEE, NEET, and placements repeat the same conceptual slips—such as adding denominators (`1/2 + 1/3 = 2/5`) or dropping `2ab` in `(a + b)²`—because traditional practice resets every session to a blank slate. Meanwhile, a teacher handling a 60-student batch cannot quickly see which underlying misconceptions unite struggling learners without grading dozens of scripts by hand.

---

## What we built

- **Bilingual Student Tutor (English & বাংলা)**: Students sign in with 10 demo student accounts (`STU-01`..`STU-10`), choose a topic (Madhyamik Maths Fractions & Algebra, Physics Motion, Chemistry Acids & Reactions — 11 bilingual questions per topic, 3 distinct variants per misconception + Gemini-generated variants), answer a targeted question without repeats, and explain *"Why I chose this"*.
- **Misconception Diagnosis & Unique-Question Mastery**: Every attempt is diagnosed and labeled as a `"diagnosed misconception"` (`open` → `improving` after 1 correct check → `mastered` after 2 consecutive correct checks on **different** question IDs). Mastered notes are updated via `memories.correct()` so history stays intact while future session openers stop drilling solved mistakes.
- **Transparency & Control**: Includes a **Mastery Map**, a **"What do you remember?"** page powered by `context()`, a **"This is wrong"** correction button, and a confirmed **"Forget me"** erasure flow.
- **Teacher Batch Dashboard**: Groups students by shared mistake (not by score), displays exact ranked mistake counts from structured batch events, generates a **"Plan tomorrow's class"** agenda, and supports syllabus upload via `addFile()`.
- **Demo Helper (`/demo`)**: Provides one-click **Seed test data** (all 10 demo students + syllabus) and **Reset demo** controls using live Geniffy API calls.

---

## How Geniffy is used

| Step | What happens | Where in code |
| :--- | :--- | :--- |
| **Save** | Saves the student's answer, required reasoning, outcome, `question_id`, and `"diagnosed misconception"` label into their private `user_<id>` space, plus an anonymized structured `EVENT \| evt_<id> \| <iso> \| ...` record into `batch_<code>`. | [`src/memory/memory.ts`](./src/memory/memory.ts) (`remember`, `record_student_attempt`, `record_batch_event`), [`server.ts`](./server.ts) (`/api/practice/submit`) |
| **Return** | Closing the browser or restarting the server keeps user sessions active via signed `HttpOnly` cookies, and the server rebuilds active streaks and served-question rotation directly from Geniffy (`memories.list()`, `/attempts/`, `/served/`). | [`src/server/roster.ts`](./src/server/roster.ts), [`src/memory/memory.ts`](./src/memory/memory.ts) (`hydrate_student_state`, `get_served_question_ids`) |
| **Retrieve** | Before selecting a question, diagnosing an answer, or planning a class, the server calls `briefing({ cue })` on `user_<id>` and `search()` / `briefing()` on `batch_<code>`, placing recalled notes inside `<memory>` tags. | [`src/memory/memory.ts`](./src/memory/memory.ts) (`recall`, `search_batch`, `context_for`), [`src/server/tutor.ts`](./src/server/tutor.ts) |
| **Continue** | Practice openers target the student's top unresolved misconception without repeating served questions, retire it via `memories.correct()` on 2 distinct correct answers, and surface live `"Why am I seeing this?"` and `"What do you remember?"` views. | [`src/memory/memory.ts`](./src/memory/memory.ts) (`mark_mastered`, `correct_memory`, `forget`), [`src/app/components/PracticeView.tsx`](./src/app/components/PracticeView.tsx) |

### Spaces and Data

- **One space per student**: Each student's memory lives in `client.space("user_" + user_id)`, where `user_id` comes strictly from the verified server session cookie—never from request bodies.
- **Shared batch space**: Teachers and syllabus search share `client.space("batch_" + batch_code)`, holding uploaded syllabus files (`memories.addFile()`) and anonymized `EVENT | evt_<id> | <iso> | misconception_id | topic | status | student_code` records.
- **Privacy choice (Teacher View)**: Batch events use pseudonymous student codes (`STU-01`..`STU-10`) mapped to demo student names server-side so teachers can group students by shared mistake without ever seeing a student's private reasoning text—only the misconception label, topic, and status (`open` / `improving` / `mastered`).
- **Test or consented data only**: All seeded accounts and responses are synthetic demo data.
- **Forget me supported**: Clicking **Forget me** calls `client.forgetSpace(user_space_name)` AND removes all of that student's pseudonymous events from the shared batch space (`files.deletePrefix` + `sources.deleteLabelled`).

> **SDK Note**: TypeScript SDK `geniffy@0.8.0` uses camelCase methods `client.forgetSpace()` and `mem.memories.addFile()` (instead of Python's `forget_space` and `add_file`) and passes `{ cue }` to `mem.briefing({ cue })`.

---

## Impact

- **Demo estimate**: In a 60-student batch (`Madhyamik 2027 · Batch A`), a teacher spots the top 3 shared misconceptions and grouped student lists in **under 5 seconds** instead of manually grading and tallying 60 practice scripts (~2–3 hours per test).
- Students stop repeating diagnosed slips across weeks because every session starts where their memory left off and retires resolved habits automatically after 2 consecutive correct answers on different questions.

---

## How it works

![SmritiX Architecture](./docs/architecture.png)

---

## Project structure

- `src/memory/memory.ts` — Single Geniffy gateway module (only module importing `geniffy`)
- `src/server/roster.ts` — Demo student/teacher accounts, pseudonymous codes, signed cookie auth, `Origin`/`Host` validation
- `src/server/tutor.ts` — `@google/genai` Interactions API diagnosis, syllabus-aware opener, class planner, and deterministic fallback
- `src/app/` — Bilingual React + Tailwind UI (Student Home, Practice, Mastery Map, What do you remember?, Teacher Dashboard, `/demo`)
- `data/questionBank.ts` — Bilingual English & Bengali seed question bank and batch syllabus text
- `server.ts` — Express server with `trust proxy`, production `SESSION_SECRET` guard, and Vite / static serving
- `scripts/` — `spike_events.ts`, `seed.ts`, and `verify_geniffy.ts`
- `tests/memory.test.ts` — Automated round-trip memory test

---

## Run it locally

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables** (copy `.env.example` to `.env`, never commit `.env`):
   ```bash
   GENIFFY_API_KEY="your_geniffy_api_key"
   GEMINI_API_KEY="your_gemini_api_key"
   SESSION_SECRET="replace_with_random_32_char_secret_in_production"
   ```
3. **Start the app**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (and `http://localhost:3000/demo` for seed/reset controls).
4. **Seed demo data & run verification**:
   ```bash
   npm run seed:demo
   npm run verify:geniffy
   npm run test:memory
   ```

### Deploying to Render or Railway

- Included manifests: [`render.yaml`](./render.yaml) and [`railway.toml`](./railway.toml).
- Build command: `npm install && npm run build`
- Start command: `npm start` (runs `NODE_ENV=production tsx server.ts` with `app.set('trust proxy', 1)`).
- Set `GENIFFY_API_KEY`, `GEMINI_API_KEY`, `SESSION_SECRET` (required in production), and `NODE_ENV=production` in your host dashboard.
- **Note on free hosting**: Free-tier instances on Render or Railway sleep when idle. Open the live URL 30–60 seconds before recording or starting a live demo so the container is warm.

---

## Tech stack

- **Memory**: Geniffy (`geniffy` TypeScript SDK)
- **AI**: Google Gemini Interactions API (`@google/genai`, `gemini-4-hydrogen`) with deterministic fallback
- **Backend**: Node.js, Express, TypeScript (`tsx`)
- **Frontend**: React 19, Vite, Tailwind CSS v4 (`Plus Jakarta Sans`, `DM Sans`, `Noto Sans Bengali`)

---

## Team

| Role | Name | GitHub |
| :--- | :--- | :--- |
| Team Lead | **Snigdha Sarkar** | `<link>` |
| Member 2 | **Khurram Mahmood** | `<link>` |
| Member 3 | `<name>` | `<link>` |
| Member 4 | `<name>` | `<link>` |
| Member 5 | `<name>` | `<link>` |
| Member 6 | `<name>` | `<link>` |

---

## Submission checklist

- [x] Working live demo URL (https://smritix.ai.studio/)
- [x] Source code in repository
- [x] Studio1 README with file links and architecture diagram
- [ ] 3-minute demo video showing save, return, retrieve, and continue
- [ ] Slides PDF
- [ ] Developer feedback form submitted: https://forms.gle/mLqomeCAViCzQPEN7

---

Built for Studio1 Buildathon 2026 · PS-03 Adaptive Tutoring from Past Mistakes
