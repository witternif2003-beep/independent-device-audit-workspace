# Post-Doctoral Research Plan: Fully Unattended Keyless Deploy

Snapshot: 2026-12-20 UTC. This file is a plan and evidence record. It is not proof that the deployment has run.

## 1. Mission
After one authorized bootstrap, every accepted change to `main` deploys to Vercel unattended with no long-lived stored secret in the repository, workflow, chat, or host files. "Keyless" means no long-lived stored secret. It does not mean the first Git write needs no credential. GitHub OIDC does not authenticate a normal Git push.

## 2. Live baseline (Source Authority Evidence Oracle)
| Claim | Source or live output | Observed value | Verdict |
|---|---|---|---|
| Repository identity and visibility | GitHub API through connected app on 2026-12-20 | `private: false`, `visibility: public`, owner type `User`, default branch `main`, repo ID `1485658864` | Confirmed |
| Live `main` SHA | `git ls-remote` on 2026-12-20 | `7bda9c87c662ff5ff8cc26fbf6b2f65d524fbe30` | Confirmed |
| Remote tree | Unauthenticated GitHub Git Trees API for live `main` | 134 blobs; remote workflows list has only `.github/workflows/build.yml`; remote tree is not truncated | Confirmed |
| Staged tree | Local `all-files/` walk | 216 files, `9,173,243` bytes | Confirmed |
| Delta against live `main` | Git blob hash comparison | 93 same, 36 changed, 87 new, 5 remote-only; changed/new bytes `8,243,998` | Confirmed |
| Remote-only files | Tree comparison | `docs/authorized-queries.sql`, `docs/research-plan.md`, `docs/target-monorepo-architecture.md`, `test/test_transformer.py`, `transform_p1_audit.py` | Must be preserved by `base_tree` |
| Latest workflow run | GitHub workflow runs API for `build.yml` | Run `50564668802` (#140), event `push`, head `7bda9c8`, created `2026-12-20T01:23:59Z`, conclusion `failure` | Confirmed |
| Repository Variables | `GITHUB_LIST_REPOSITORY_VARIABLES` | `total_count: 2`: `VERCEL_ORG_ID=team_aRkuvDOUAnV59TTe1QMCjst4`, `VERCEL_PROJECT_ID=prj_EgTU6z7ds4CpoqCSW5w1O7Sg1qbA` | Provisioned and verified |
| Repository secret names | `GITHUB_LIST_REPOSITORY_SECRETS` | `ACCESS_TOKEN`, `REPO_NAME`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VERCEL_TOKEN`; values were not read | Present; cleanup waits for OIDC success |
| Vercel CLI admin path | `npx --yes vercel@69.6.0 whoami` | `witternif2003-2245`, exit 0 | Available |
| Vercel OIDC policy | `npx --yes vercel@69.6.0 oidc-policies inspect pol_abc8ec48-41c1-4d89-9f3f-0eea9bb796f5 --json` | Claims and permissions shown in `docs/oidc-setup-plan.md`; project scope `prj_EgTU6z7ds4CpoqCSW5w1O7Sg1qbA`; commands `deploy` and `env pull (production)` | Verified |
| Vercel production deployments | `npx --yes vercel@69.6.0 ls integrity-desk-readonly --prod --json` | Top 6 deployments have no `githubCommitSha`, `githubCommitRef`, or `githubDeployment` metadata; newest `createdAt` is `1797450363935`; all are `READY` production deployments | No deployment is proved for `7bda9c8` |
| Host write credential | Host environment check at 2026-12-20 06:04 UTC | GitHub/Vercel credential environment variables unset; `/etc/device-audit-push.env` missing; `gh` missing; Vercel CLI available through `npx` | **Blocked at bootstrap gate** |

## 3. Research findings and verdicts
1. **Host Git write with no stored secret is not available for this repository.**
   - Normal GitHub App authentication needs an App JWT signed with the App private key, then a one-hour installation access token from `POST /app/installations/{installation_id}/access_tokens`.
   - GitHub documents that private keys do not expire and can be held in a sign-only key vault, but GitHub still verifies the App key-backed JWT. There is no general external OIDC federation into GitHub.
   - GitHub App OIDC workload federation is in public preview. It supports only GitHub Actions as issuer and requires an organization-owned private App. This repository is owned by a `User`, so it is not eligible.
   - Verdict: fail closed. The host must receive an already-authorized GitHub App installation token (`ghs_`, one hour) or an approved KMS/workload identity that can sign the App JWT. Do not use a PAT, a static token, or a token file.

2. **The connected chat GitHub app cannot bootstrap the tree.**
   - It can manage repository Variables, which is how the two required Variables were provisioned.
   - It does not expose an installation token to this host, and its installation-listing call returned HTTP 403: "You must authenticate with an access token authorized to a GitHub App".
   - The 8.2 MB tree must not be sent through chat commit tools.
   - Verdict: no permitted transport path from this chat to the first Git commit.

3. **A GitHub Actions workflow cannot supply the first push.**
   - The runner has a fresh environment with repository content and run artifacts only. It cannot read this host's filesystem.
   - `GITHUB_TOKEN` is a short-lived installation token for its own repository. With `contents: write` it can push ordinary commits to that repository, but it has no `workflows` permission and cannot change `.github/workflows/*`.
   - Pushes made with `GITHUB_TOKEN` do not start new `push` workflows.
   - Git Data API, `workflow_dispatch`, `repository_dispatch`, artifacts, and caches all require authentication or a pre-existing workflow run. There is no anonymous ingress for the 8.2 MB tree.
   - Verdict: no official credential-free bootstrap route. Do not stage source through Vercel temporary deployments or other undocumented routes.

4. **Vercel Path B is ready and is the correct unattended deploy path.**
   - Authenticate with `vercel/authenticate-cli-action` using the team ID and exact policy ID. The Action exchanges the GitHub OIDC token for a short-lived Vercel CLI token and exports `VERCEL_TOKEN` and `VERCEL_ORG_ID` for later steps.
   - Use repository Variables for `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, not Secrets.
   - Policy commands are a scope union, not a per-command limit. The live policy grants `read-write:deployment`, `read:deployment-check`, `read:project`, `read:project-env-vars-non-production`, and `read:project-env-vars-production`.
   - `git.deploymentEnabled: false` in `vercel.json` stops Vercel native Git production deployments; `--prebuilt` alone does not stop them.

5. **CLI prebuilt deployments need explicit Git metadata.**
   - Vercel CLI prebuilt deployments do not automatically carry full Git metadata. Official docs show `vercel deploy --meta githubDeployment=1 --meta githubCommitRef=<branch>` for GitHub-linked projects.
   - `vercel list --meta githubCommitSha=<sha>` is the documented filter for finding deployments by commit SHA.
   - Verdict: the staged workflow must pass `githubDeployment=1`, `githubCommitRef`, and `githubCommitSha`.

6. **The attestation check must name one file.**
   - `actions/attest-build-provenance` v3 supports a single file path, a glob, or a list for `subject-path`.
   - `gh attestation verify` accepts one file path or an OCI URI. A bash glob that expands to multiple paths fails with "too many arguments".
   - Verdict: archive `.vercel/output` to `vercel-output.tar.gz`, attest that file, and verify that exact file.

## 4. Corrected architecture and workaround
- **Bootstrap (one-time, manual gate):** On the host, use an already-authorized GitHub App credential or approved KMS/workload identity to mint a one-hour installation token in process memory. `push_all_files.py` refuses any token without the `ghs_` prefix. It uses the Git Data API with `base_tree`, so the five remote-only files are preserved.
- **Repository write:** `python3 push_all_files.py` creates blobs, a tree, and a commit, then updates `main` without force. No token is written to disk or logged.
- **Verification and deploy:** The `main` push triggers `.github/workflows/deploy.yml`. The `verify` job runs `npm ci`, `npm test`, and `npm run build`. The `deploy` job has `needs: verify` and runs only after verification succeeds.
- **Vercel OIDC:** The deploy job has only `contents: read`, `id-token: write`, and `attestations: write`. It authenticates with the exact policy ID, installs Vercel CLI `69.6.0`, pulls production settings, builds, archives and verifies provenance, and deploys the prebuilt output with commit metadata.
- **Duplicate prevention:** `vercel.json` disables native Git production deployments.
- **Chosen path:** Path B (Vercel CLI OIDC from GitHub Actions). Path A is not used because it is unproven for a new commit and branch rulesets are not verified.
- **No static secret path:** No PAT, no old exposed token, no static Vercel token, no `EnvironmentFile` token, no unbounded timer retry.

## 5. Execution runbook (remaining)
### Step 0: Live refresh
Completed on 2026-12-20. Results are in section 2. Host write path is still missing, so no push was made.

### Step 1: Fix the staged tree
Completed locally:
- `package.json` and `package-lock.json` are in sync.
- `vercel.json` has `"git": { "deploymentEnabled": false }`.
- `deploy.yml` is test-gated with `needs: verify`, bounded timeouts, concurrency, pinned actions, pinned Vercel CLI, policy ID, commit metadata, and single-file attestation verification.
- `build.yml` has pinned actions, bounded timeouts, and concurrency.
- The five remote-only files are not in `all-files/` and remain protected by `base_tree`.
- Both docs and both copies of the systemd helper files are corrected.

### Step 2: Configure Vercel Path B
Completed on 2026-12-20:
- Repository Variables are set and verified.
- Policy `pol_abc8ec48-41c1-4d89-9f3f-0eea9bb796f5` exists and applies to project `prj_EgTU6z7ds4CpoqCSW5w1O7Sg1qbA`.
- Vercel CLI policy-admin access is verified.

### Step 3: Bootstrap push (blocked)
Required: an already-authorized GitHub App installation credential on this host with `Contents: Read and write` and `Workflows: Read and write`, or an approved KMS/workload identity. The credential must mint a `ghs_` token valid for one hour in process memory.

After the credential exists:
```bash
# Token stays in the process environment only; never write it to a file.
python3 push_all_files.py
git ls-remote https://github.com/witternif2003-beep/independent-device-audit-workspace.git refs/heads/main
```
Confirm the new `main` SHA, changed paths, and that the five remote-only files still exist. Do not force-push.

### Step 4: Marker test commit
1. Add a public marker file with a random nonce and the commit SHA.
2. Push it through the normal GitHub path.
3. Confirm `verify` passes before `deploy` starts; record the workflow run URL.
4. Confirm the Vercel OIDC exchange succeeds.
5. Confirm no native Git production deployment exists for the commit.
6. Confirm the deployment metadata points to the new commit SHA and is `READY` and promoted to production.
7. Fetch `https://integrity-desk-readonly.vercel.app/<marker-path>` and confirm the exact nonce.

### Step 5: Failure gating
Use a temporary branch or workflow dry-run to show a failed test leaves `deploy` skipped. Do not push broken code to `main`.

### Step 6: Cleanup after live success
1. Audit every workflow and host job for static Vercel token use.
2. Delete `VERCEL_TOKEN` only after OIDC success and audit.
3. Delete old static secrets such as `ACCESS_TOKEN`, `REPO_NAME`, and Vercel ID secret copies after the IDs are in Variables.
4. Remove fallback token paths. Record deleted secret names only, never values.

### Step 7: Proof report
Report: commit SHA, workflow run URL, Vercel deployment URL and ID, production marker result, files changed, failed-test skip proof, deployment SHA match proof, static Vercel secret removal proof, remaining human step, and exact live output or official source for each claim.

## 6. Acceptance gates
- [ ] Clean copy passes `npm ci`, `npm test`, and `npm run build`.
- [ ] Both workflows parse as YAML; every `uses:` is pinned to a full commit SHA; Vercel CLI is exactly `69.6.0`.
- [ ] No workflow references `secrets.VERCEL_TOKEN`; only the OIDC Action may export a runtime `VERCEL_TOKEN`.
- [ ] Root and `all-files/` copies match; `all-files/` has 216 files; the five remote-only paths are absent from it.
- [ ] OIDC policy inspect shows the expected claims, project scope, commands, and permissions.
- [ ] Bootstrap push succeeds with a `ghs_` installation token and preserves remote-only files.
- [ ] Verify job passes before deploy starts; OIDC exchange succeeds; no native Git production deployment is created for the commit.
- [ ] Deployment metadata `githubCommitSha` equals the new commit SHA; deployment is `READY` and promoted.
- [ ] Production marker URL returns the exact nonce.
- [ ] A failed verify test leaves deploy skipped.
- [ ] Static Vercel token secret is removed only after the audit.

## 7. Official sources
- GitHub App installation authentication and one-hour tokens: https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation
- GitHub App JWT and private keys: https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-json-web-token-jwt-for-a-github-app and https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/managing-private-keys-for-github-apps
- GitHub App OIDC workload federation (Actions-only, organization-owned private App): https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/workload-federation-in-github-apps
- GitHub token formats (`ghs_`): https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github#githubs-token-formats
- GitHub Actions `GITHUB_TOKEN` and permissions: https://docs.github.com/en/actions/concepts/security/github_token and https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions
- GitHub Git Data API blobs: https://docs.github.com/en/rest/git/blobs
- Vercel OIDC for CLI: https://vercel.com/docs/cli/oidc
- Vercel OIDC policy CLI commands and claims: https://vercel.com/docs/cli/oidc-policies and https://vercel.com/docs/oidc/policies
- Vercel CLI deploy metadata: https://vercel.com/docs/cli/deploy#associate-a-cli-deployment-with-a-git-branch
- Vercel list metadata filtering: https://vercel.com/docs/cli/list#meta
- Vercel Git configuration: https://vercel.com/docs/project-configuration/git-configuration#git.deploymentenabled and https://vercel.com/docs/git/external-pipelines#turn-off-automatic-git-deployments
- `actions/attest-build-provenance` v3: https://github.com/actions/attest-build-provenance/blob/v3.2.0/README.md
- GitHub CLI `gh attestation verify`: https://cli.github.com/manual/gh_attestation_verify

## 8. Rejected paths
- Personal access tokens, the old exposed token, and static Vercel tokens.
- Token files such as `/etc/device-audit-push.env`.
- GitHub App OIDC workload federation for a user-owned repository.
- Sending the 8.2 MB tree through chat commit tools.
- Anonymous or unsupported staging through Vercel temporary deployments, Drop, or repository import.
- A partial push without the host GitHub App credential.
- An automatic systemd timer that cannot supply a fresh short-lived token.
