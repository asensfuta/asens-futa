# ASENS FUTA · Builder of the Week

The official **launchpad and showcase** of ASENS, FUTA Chapter (Software Engineering). Students verify their FUTA student ID card, ship what they built this week, and the department votes. Every Monday at 00:00 WAT the race locks, the #1 build is crowned **Builder of the Week**, and the week moves to the archive — forever.

Design language: strict black-and-white monochrome over a true `#000000` background, set in **Funnel Display** (headings) and **Hanken Grotesk** (body) with **Phosphor** icons, and an **iOS Liquid Glass** material system — layered backdrop blur + saturation, a pointer-tracked specular that glides toward the cursor, asymmetric edge light, and real rim refraction (SVG displacement lens) on floating chrome — inspired by [opencircle.cc](https://opencircle.cc) and the ranked weekly loop of [awesomeindie.com](https://awesomeindie.com).

| Launchpad | Archive |
| --- | --- |
| ![Launchpad](.github/assets/launchpad.jpg) | ![Archive](.github/assets/archive.jpg) |

| ID Verification | Mobile |
| --- | --- |
| ![Verify](.github/assets/verify.jpg) | ![Mobile](.github/assets/mobile.jpg) |

---

## Features

- **One-step ID verification** — snap or upload a FUTA student ID card; the server reads name + matric (`SEN/XX/XXXX`) via Google Gemini vision with an on-device Tesseract OCR fallback chain (confidence scoring, OCR confusion correction, strict card-content validation). No passwords, ever. Card photos are processed and immediately discarded.
- **Weekly launchpad** — one active cycle at a time; verified students submit a project (title, tagline, description, tech stack, screenshots via `/api/media`, demo + repo links). One submission per student per week.
- **Ranking + podium** — live ranked feed with optimistic upvotes, self-vote blocking, vote locking on archived weeks, and a top-3 podium with gold/silver/bronze metallic accents.
- **Feedback threads** — verified-only comments per project.
- **Automatic cycles** — a nightly Vercel cron closes each week at 23:00 UTC (00:00 WAT), crowns the winner, archives the cycle, opens the next week. Idempotent and safe to re-run.
- **AI explainers** — when an admin approves a launch, Gemini generates a short summary shown on the project page (builder edits clear and regenerate it). Fail-soft: no API key or a provider error simply leaves the section absent.
- **AI Featured Pick** — at the Monday 00:00 WAT rollover, the closed week's approved launches are scored blinded (no builder identity, votes, or links) against a published rubric; the top pick auto-releases as its own spotlight if it clears the score threshold, and admins can retract it. Community votes still crown Builder of the Week.
- **Winner card** — a shareable PNG winner card is generated server-side (Satori/`@vercel/og`) with the winner's photo, project and vote count.
- **Archive & hall of fame** — winners-only filter, month/year/week/tech-stack facets, monthly top builders.
- **Directorate admin** — create cycles, feature winners, moderate projects and comments.
- **Liquid Glass UI** — dark/light themes (persisted, no flash), fully responsive, reduced-motion aware.

## Design system

| Token | Dark | Light |
| --- | --- | --- |
| Background | `#000000` | `#ffffff` |
| Foreground | `#f4f4f5` | `#0a0a0a` |
| Gold / Silver / Bronze | `#f0d57a` / `#d4d4d8` / `#c08552` | darkened for contrast |

Glass materials (see `src/app/globals.css`):

- `.glass` — base lens: translucent gradient fill, `backdrop-filter: blur(28px) saturate(190%)`, inset crown highlight, dark under-belly shadow, and a **pointer-tracked specular** (`--gx`/`--gy` registered custom properties) that glides toward the cursor.
- `.glass-strong` — floating chrome (header pill, modals, dropdowns): `blur(46px) saturate(220%)`, brighter edge, plus a **rim-refraction overlay** driven by an SVG `feTurbulence` + `feDisplacementMap` filter (`#liquid-lens`), masked to the element rim so content stays crisp; regular glass uses a gentler `#liquid-lens-soft`.
- `.dock` — the floating bottom dock, heaviest material.
- `.glass-btn` / `.chip` / `.frost-pill` — buttons, tech pills and pill inputs (hover physics stay calm: no drop-shadow growth).
- `.glass-lift` — subtle lift + edge response. Disabled under `prefers-reduced-motion`.

Ambient radial gradients are painted behind the page (`body::before`) so the glass has light to refract.

## Tech stack

- **Next.js 16** (App Router, Turbopack dev, Server Components) + **TypeScript**
- **Tailwind CSS 4** + `tw-animate-css`
- **Prisma ORM** → **Neon Postgres** (pooled + direct endpoints)
- **Auth**: custom signed session cookies (HMAC, `AUTH_SECRET`) issued only after ID verification
- **Vision/OCR**: Google Gemini (`gemini-3-flash-preview`) → Tesseract.js fallback
- **Images**: `@vercel/og` (Satori) for winner cards; local media storage via `/api/media`
- **Cron**: Vercel Cron via `vercel.json`

## Database model (summary)

`Student` (matric, name, level, bio, github, avatar, isAdmin) · `Cycle` (weekly, ACTIVE/ARCHIVED/UPCOMING, label, dates, winner) · `Project` (slug, title, tagline, description, techStack, links, cycle, builder) · `Vote` (unique per student+project) · `Comment` · `Media` (screenshots/avatars) · `VerificationGrant` (short-lived signed grant after OCR).

## Getting started

```bash
cat > .env <<'EOF'          # create .env directly (never committed) — DATABASE_URL, DIRECT_URL, AUTH_SECRET, CRON_SECRET, ADMIN_MATRICS, GEMINI_API_KEY
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler/neondb?sslmode=require&pgbouncer=true"
DIRECT_URL="postgresql://USER:PASSWORD@HOST/neondb?sslmode=require"
AUTH_SECRET="$(openssl rand -hex 32)"
CRON_SECRET="$(openssl rand -hex 24)"
ADMIN_MATRICS=""
GEMINI_API_KEY=""
EOF
npm install
npm run db:push             # prisma schema push (scripts/db-push.ts)
npm run dev
```

**Real-data mode (production posture):** the database starts completely empty — no students, no projects. The first page load lazily creates the current week's ACTIVE cycle (Monday 00:00 WAT → Monday 00:00 WAT), and accounts exist only after a real FUTA student ID card is verified. Directorate admins self-register by verifying with a matric listed in `ADMIN_MATRICS`.

To reset a database back to this clean state at any time:

```bash
npm run db:wipe             # removes all students/projects/votes/comments/media, recreates the active week
```

To test ID verification locally, generate a synthetic student card:

```bash
python3 scripts/make_test_id.py   # writes /tmp/test_id_card.png — matric SEN/21/4102
```

Then open `/verify`, upload the card, and you are signed in as its owner.

**Optional demo dataset (local exploration only):** `npm run db:seed` loads 28 verified students, realistic FUTA-flavoured projects, votes, comments and two archived weeks — useful to see the podium filled. Never seed a production database; `npm run db:wipe` clears it.

### End-to-end smoke test

```bash
bun scripts/e2e-test.ts      # 34 checks: pages, verification, votes, comments, cron, winner card, submissions
```

Skips the card-OCR checks if `/tmp/test_id_card.png` is absent. Requires the env from `.env` (loaded via `src/lib/env`).

## API

| Route | Description |
| --- | --- |
| `POST /api/verify-id` | Upload ID card image → Gemini/OCR extraction → `VerificationGrant` |
| `POST /api/auth/complete` | Exchange grant for signed session cookie |
| `POST /api/auth/logout` | Clear session |
| `GET /api/me` · `PATCH /api/me` | Current student / update profile (level, bio, github) |
| `GET /api/projects?cycle=active` | Ranked projects for the active (or any) cycle — public JSON |
| `POST /api/projects` | Submit this week's project (one per week) |
| `POST /api/projects/:id/vote` | Toggle upvote (auth, not own, cycle active) |
| `GET/POST /api/projects/:id/comments` | Feedback thread |
| `POST /api/media` | Upload screenshot/avatar (validated, size-capped) |
| `GET /api/winner-card/:cycleId` | Render winner PNG |
| `POST /api/cron/rollover` | Weekly rollover (`Authorization: Bearer CRON_SECRET`) |
| `GET /api/admin/…` | Directorate-only cycle/moderation endpoints |

## Deployment (pxxl.app + Neon)

1. Create a Neon project; copy the pooled URL (with `pgbouncer=true`) into `DATABASE_URL` and the direct URL into `DIRECT_URL`.
2. On pxxl.app, import this GitHub repo. Build command `npm run build`, start command `npm start` (standalone server, plain Node).
3. Add `AUTH_SECRET`, `CRON_SECRET`, `ADMIN_MATRICS`, optional `GEMINI_API_KEY` in the pxxl Environment Variables section.
4. Run `npm run db:deploy` (Prisma migrate deploy) against the production database once.
5. Schedule the weekly rollover: `POST /api/cron/rollover` with `Authorization: Bearer <CRON_SECRET>` just before Monday 00:00 WAT — any scheduler works (pxxl cron, GitHub Actions, cron-job.org). On Vercel, `vercel.json` registers it automatically.

## Secrets policy

This repo is **public** and must stay key-free — including git history. Canonical secret values live in the private companion repo [`asens-deploy-secrets`](https://github.com/Resolutefemi/asens-deploy-secrets) and are pasted into the hosting provider's environment settings from there. Never commit `.env`, and never paste real keys into issues or pull requests.

## Privacy

Card photos live in memory only for the duration of verification and are never written to disk or the database. Only the extracted name and matric number are stored. Votes are tied to verified students; feedback is department-visible. AI explainer/judging calls send only project text (title, tagline, description, tech stack) to Google Gemini — never ID-card images, builder identity, vote counts, or links.

## License

[MIT](LICENSE)
