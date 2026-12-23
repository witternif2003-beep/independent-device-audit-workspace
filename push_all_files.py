#!/usr/bin/env python3
import base64, hashlib, json, os, random, sys, time
import urllib.error, urllib.request

OWNER = "witternif2003-beep"
REPO = "independent-device-audit-workspace"
BRANCH = "main"
LOCAL_DIR = "all-files"
API = "https://api.github.com"

TOKEN = os.environ.get("GITHUB_TOKEN")
if not TOKEN:
    sys.exit("GITHUB_TOKEN not set")

HEADERS = {
    "Authorization": f"Bearer {TOKEN}",
    "Accept": "application/vnd.github+json",
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "device-audit-push",
}

def git_blob_sha(data: bytes) -> str:
    h = hashlib.sha1()
    h.update(f"blob {len(data)}\0".encode())
    h.update(data)
    return h.hexdigest()

def req(method, path, data=None, retries=6):
    url = API + path
    body = json.dumps(data).encode() if data is not None else None
    for attempt in range(retries):
        r = urllib.request.Request(url, data=body, method=method, headers=HEADERS)
        try:
            with urllib.request.urlopen(r, timeout=60) as resp:
                raw = resp.read()
                return json.loads(raw.decode()) if raw else None
        except urllib.error.HTTPError as e:
            code = e.code
            retry_after = e.headers.get("Retry-After")
            err_body = e.read().decode(errors="replace")
            if code in (403, 429, 500, 502, 503, 504) or (
                code == 422 and "fast forward" in err_body.lower()
            ) or (code == 409):
                wait = float(retry_after) if retry_after and retry_after.isdigit() else min(60, (2 ** attempt) + random.random())
                print(f"HTTP {code}; retry in {wait:.1f}s: {err_body[:200]}", file=sys.stderr)
                time.sleep(wait)
                continue
            raise RuntimeError(f"HTTP {code}: {err_body}") from e
        except urllib.error.URLError as e:
            wait = min(30, (2 ** attempt) + random.random())
            print(f"Network error {e}; retry in {wait:.1f}s", file=sys.stderr)
            time.sleep(wait)
    raise RuntimeError(f"Failed after {retries} retries: {method} {path}")

def collect_local():
    files = {}
    for root, _, names in os.walk(LOCAL_DIR):
        for name in names:
            full = os.path.join(root, name)
            rel = os.path.relpath(full, LOCAL_DIR).replace(os.sep, "/")
            with open(full, "rb") as f:
                data = f.read()
            if len(data) > 100 * 1024 * 1024:
                raise SystemExit(f"File too large for Git Data API: {rel}")
            files[rel] = (git_blob_sha(data), data)
    return files

def main():
    local = collect_local()
    print(f"Local files under {LOCAL_DIR}/: {len(local)}")

    for outer in range(3):  # retry whole commit on ref race
        ref = req("GET", f"/repos/{OWNER}/{REPO}/git/ref/heads/{BRANCH}")
        base_commit_sha = ref["object"]["sha"]
        base_commit = req("GET", f"/repos/{OWNER}/{REPO}/git/commits/{base_commit_sha}")
        base_tree_sha = base_commit["tree"]["sha"]

        remote_tree = req("GET", f"/repos/{OWNER}/{REPO}/git/trees/{base_tree_sha}?recursive=1")
        remote_blobs = {
            item["path"]: item["sha"]
            for item in remote_tree.get("tree", [])
            if item.get("type") == "blob"
        }

        tree_items = []
        to_upload = [(p, d) for p, (sha, d) in local.items() if remote_blobs.get(p) != sha]
        print(f"Changed/new files to upload: {len(to_upload)}")
        if not to_upload:
            print("No changes; exiting 0 (idempotent).")
            return

        for idx, (path, data) in enumerate(to_upload):
            blob = req("POST", f"/repos/{OWNER}/{REPO}/git/blobs", {
                "content": base64.b64encode(data).decode(),
                "encoding": "base64",
            })
            tree_items.append({
                "path": path,
                "mode": "100644",
                "type": "blob",
                "sha": blob["sha"],
            })
            # Stay under ~80 content req/min
            time.sleep(1)
            if idx and idx % 50 == 0:
                print(f"Uploaded {idx}/{len(to_upload)} blobs")

        new_tree = req("POST", f"/repos/{OWNER}/{REPO}/git/trees", {
            "base_tree": base_tree_sha,
            "tree": tree_items,
        })
        new_commit = req("POST", f"/repos/{OWNER}/{REPO}/git/commits", {
            "message": f"Sync {len(to_upload)} files from all-files/",
            "tree": new_tree["sha"],
            "parents": [base_commit_sha],
        })
        try:
            req("PATCH", f"/repos/{OWNER}/{REPO}/git/refs/heads/{BRANCH}", {
                "sha": new_commit["sha"],
                "force": False,
            })
            print(f"Pushed commit {new_commit['sha']} to {BRANCH}. Actions should trigger.")
            return
        except RuntimeError as e:
            print(f"Ref update race ({e}); retrying whole sync...", file=sys.stderr)
            time.sleep(2 + outer * 3)
    sys.exit("Failed to update branch after retries")

if __name__ == "__main__":
    main()
