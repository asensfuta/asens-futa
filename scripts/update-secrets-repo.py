#!/usr/bin/env python3
"""Update GEMINI_API_KEY in the private repo's .env.production, preserving
the already-generated AUTH_SECRET / CRON_SECRET (GET -> modify -> PUT)."""
import base64
import json
import subprocess
import urllib.request

REPO = "Resolutefemi/asens-deploy-secrets"
TOKEN = subprocess.run(
    ["sed", "-n", r"s|https://[^:]*:\([^@]*\)@github.com|\1|p", "/home/z/.git-credentials"],
    capture_output=True, text=True,
).stdout.strip()
assert TOKEN, "no github token found"

GEMINI_KEY = ""
for line in open("/home/z/my-project/.env"):
    if line.startswith("GEMINI_API_KEY"):
        GEMINI_KEY = line.split("=", 1)[1].strip()
assert GEMINI_KEY.startswith("AQ."), "unexpected key shape"

url = f"https://api.github.com/repos/{REPO}/contents/.env.production"
req = urllib.request.Request(url, headers={
    "Authorization": f"token {TOKEN}",
    "Accept": "application/vnd.github+json",
})
with urllib.request.urlopen(req) as res:
    doc = json.load(res)
sha = doc["sha"]
content = base64.b64decode(doc["content"]).decode()

lines = content.split("\n")
out, replaced = [], False
for line in lines:
    if line.startswith("GEMINI_API_KEY="):
        out.append(f"GEMINI_API_KEY={GEMINI_KEY}")
        replaced = True
    elif line.startswith("# FILL ME (optional)"):
        continue
    else:
        out.append(line)
if not replaced:
    raise SystemExit("GEMINI_API_KEY line not found — file layout changed")

new_content = "\n".join(out)
assert "AUTH_SECRET=" in new_content and "CRON_SECRET=" in new_content

data = json.dumps({
    "message": "chore: fill GEMINI_API_KEY (Gemini 3 Flash Preview)",
    "content": base64.b64encode(new_content.encode()).decode(),
    "sha": sha,
}).encode()
req = urllib.request.Request(url, data=data, method="PUT", headers={
    "Authorization": f"token {TOKEN}",
    "Accept": "application/vnd.github+json",
    "Content-Type": "application/json",
})
with urllib.request.urlopen(req) as res:
    body = json.load(res)
    print("updated .env.production, commit sha:", body["commit"]["sha"][:10])

# masked confirmation
for line in new_content.split("\n"):
    if line.startswith("GEMINI_API_KEY="):
        v = line.split("=", 1)[1]
        print("stored:", v[:6] + "..." + v[-4:], f"({len(v)} chars)")
