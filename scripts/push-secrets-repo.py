#!/usr/bin/env python3
"""Populate the private asens-deploy-secrets repo: README + .env.production.

Generates AUTH_SECRET and CRON_SECRET with openssl; DATABASE_URL /
DIRECT_URL / ADMIN_MATRICS / GEMINI_API_KEY are left for the owner to fill
(this machine does not hold the Neon credentials or a Gemini key).
"""
import base64
import json
import secrets
import urllib.request

REPO = "Resolutefemi/asens-deploy-secrets"
import subprocess
TOKEN = subprocess.run(
    ["sed", "-n", r"s|https://[^:]*:\([^@]*\)@github.com|\1|p", "/home/z/.git-credentials"],
    capture_output=True, text=True,
).stdout.strip()
assert TOKEN, "no github token found"

auth_secret = secrets.token_hex(32)   # 256-bit
cron_secret = secrets.token_hex(24)   # 192-bit

env_file = f"""# ─────────────────────────────────────────────────────────────
# ASENS Builder of the Week — PRODUCTION SECRETS (private repo)
# Paste these into pxxl.app → your app → Environment Variables.
# NEVER copy these values into the public code repo.
# ─────────────────────────────────────────────────────────────

# Neon Postgres — pooled endpoint for the app (append ?pgbouncer=true)
# FILL ME: from Neon console → Connection string → Pooled
DATABASE_URL=

# Neon Postgres — direct endpoint for Prisma migrations
# FILL ME: from Neon console → Connection string → Direct
DIRECT_URL=

# Session signing secret — GENERATED, ready to paste
AUTH_SECRET={auth_secret}

# Shared secret for the weekly rollover cron endpoint — GENERATED, ready to paste
CRON_SECRET={cron_secret}

# Comma-separated matric numbers of Directorate admins, e.g. SEN/20/0487,SEN/21/1234
# FILL ME
ADMIN_MATRICS=

# Optional: Google Gemini API key for ID-card vision verification.
# Without it the app falls back to on-device tesseract OCR.
# FILL ME (optional)
GEMINI_API_KEY=

NODE_ENV=production
"""

readme = f"""# asens-deploy-secrets

Private companion of the public
[asens-builder-of-the-week](https://github.com/Resolutefemi/asens-builder-of-the-week)
repo. This repo exists so the public code repo can stay key-free — including
its git history.

## What lives here

- `.env.production` — the canonical production values.

## How the deployment uses it

1. Open pxxl.app → your app → **Environment Variables**.
2. Copy each line of `.env.production` into the dashboard (name + value).
3. Deploy. pxxl installs packages, runs `npm run build`, then `npm start`
   (standalone Node server — no bun required).
4. Run `npm run db:deploy` (Prisma migrate deploy) once against production.

The weekly rollover calls `POST /api/cron/rollover` with
`Authorization: Bearer <CRON_SECRET>` just before Monday 00:00 WAT — any
scheduler can trigger it.

## Status of each value

| Variable | Status |
| --- | --- |
| `AUTH_SECRET` | generated 2026-11-30 (256-bit hex) — ready |
| `CRON_SECRET` | generated 2026-11-30 (192-bit hex) — ready |
| `DATABASE_URL` / `DIRECT_URL` | **FILL ME** from the Neon console |
| `ADMIN_MATRICS` | **FILL ME** — Directorate matric numbers |
| `GEMINI_API_KEY` | optional — OCR fallback works without it |

## Rules

- Never paste these values into the public repo, its issues, or PRs.
- Rotate `AUTH_SECRET` by generating a new hex string and redeploying
  (this signs everyone out once).
- If a value ever leaks, rotate it here first, then update pxxl.
"""

def put(path, content, message):
    url = f"https://api.github.com/repos/{REPO}/contents/{path}"
    data = json.dumps({
        "message": message,
        "content": base64.b64encode(content.encode()).decode(),
    }).encode()
    req = urllib.request.Request(url, data=data, method="PUT", headers={
        "Authorization": f"token {TOKEN}",
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
    })
    with urllib.request.urlopen(req) as res:
        body = json.load(res)
        print(f"created {path}: {body['content']['sha'][:10]}")

put("README.md", readme, "docs: private secrets store usage")
put(".env.production", env_file, "chore: production env with generated AUTH/CRON secrets")
print("done")
