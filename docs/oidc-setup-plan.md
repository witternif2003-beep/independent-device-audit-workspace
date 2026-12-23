# Vercel OIDC Setup Plan

## Goal
Replace long-lived Vercel tokens with short-lived OIDC credentials for GitHub Actions. After one authorized bootstrap Git write, every accepted change to `main` deploys unattended with no stored static secret.

## Verified IDs and live state (2026-12-20 UTC)
- Vercel team ID: `team_aRkuvDOUAnV59TTe1QMCjst4`
- Vercel project: `integrity-desk-readonly`
- Vercel project ID: `prj_EgTU6z7ds4CpoqCSW5w1O7Sg1qbA`
- GitHub repository: `witternif2003-beep/independent-device-audit-workspace`
- GitHub repository ID: `1485658864`
- Repository owner type: `User`; visibility: `public`; default branch: `main`
- Workflow: `.github/workflows/deploy.yml` on `refs/heads/main`
- Live `main` SHA at check: `7bda9c87c662ff5ff8cc26fbf6b2f65d524fbe30`

## Bootstrap gate
Vercel OIDC authenticates the workflow. It does not authenticate a normal Git push from this host.

Allowed host write path:
- Use an already-authorized GitHub App installation token with `Contents: Read and write` and `Workflows: Read and write`. The token starts with `ghs_` and expires in one hour. Mint it in process memory. Do not write it to a file or log it.
- Or use an approved cloud KMS/workload identity to sign the GitHub App JWT without storing a private key on the host.

Do not use a PAT, the old exposed token, a static Vercel token, or a token file such as `/etc/device-audit-push.env`.

Live host check at 2026-12-20 06:04 UTC: no GitHub or Vercel credential environment variable was set, `/etc/device-audit-push.env` was missing, and `gh` was missing. The push was blocked at this gate.

GitHub App OIDC workload federation is Actions-only and requires an organization-owned private App. This repository is user-owned. The feature is not available here.

## Policy
Policy ID: `pol_abc8ec48-41c1-4d89-9f3f-0eea9bb796f5`  
Policy name: `deploy-device-audit`

Create command:
```bash
npx --yes vercel@69.6.0 oidc-policies create \
  --app vercel-cli \
  --name deploy-device-audit \
  --issuer https://token.actions.githubusercontent.com \
  --claim aud=https://github.com/witternif2003-beep \
  --claim repository=witternif2003-beep/independent-device-audit-workspace \
  --claim repository_id=1485658864 \
  --claim ref=refs/heads/main \
  --claim workflow_ref=witternif2003-beep/independent-device-audit-workspace/.github/workflows/deploy.yml@refs/heads/main \
  --command deploy \
  --command "env pull (production)" \
  --project integrity-desk-readonly \
  --scope team_aRkuvDOUAnV59TTe1QMCjst4
```

Inspect the policy:
```bash
npx --yes vercel@69.6.0 oidc-policies inspect pol_abc8ec48-41c1-4d89-9f3f-0eea9bb796f5 \
  --json --non-interactive --scope team_aRkuvDOUAnV59TTe1QMCjst4
```

Live inspect output on 2026-12-20:
- Claims: `aud=https://github.com/witternif2003-beep`, `repository=witternif2003-beep/independent-device-audit-workspace`, `repository_id=1485658864`, `ref=refs/heads/main`, `workflow_ref=witternif2003-beep/independent-device-audit-workspace/.github/workflows/deploy.yml@refs/heads/main`
- Commands: `deploy`, `env pull (production)`
- Project scope: `prj_EgTU6z7ds4CpoqCSW5w1O7Sg1qbA`
- Granted permissions: `read-write:deployment`, `read:deployment-check`, `read:project`, `read:project-env-vars-non-production`, `read:project-env-vars-production`

The policy is a scope union. Review the permissions through `inspect`; do not assume the token is limited to the listed commands.

## Repository variables
Verified with `GITHUB_LIST_REPOSITORY_VARIABLES` on 2026-12-20T05:54:32Z (`total_count: 2`):
- `VERCEL_ORG_ID=team_aRkuvDOUAnV59TTe1QMCjst4`
- `VERCEL_PROJECT_ID=prj_EgTU6z7ds4CpoqCSW5w1O7Sg1qbA`

Use repository Variables, not Secrets. Secret names still present at check: `ACCESS_TOKEN`, `REPO_NAME`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VERCEL_TOKEN`. Values were not read.

## Workflow
- `.github/workflows/deploy.yml` runs `verify` first (`npm ci`, `npm test`, `npm run build`).
- The `deploy` job has `needs: verify`, so a failed check skips deploy.
- The deploy job uses only: `contents: read`, `id-token: write`, `attestations: write`.
- Both jobs have bounded timeouts and the workflow has a concurrency group.
- It authenticates with `vercel/authenticate-cli-action` and the exact policy ID.
- It installs Vercel CLI `69.6.0` and runs `vercel pull`, `vercel build --prod`, and `vercel deploy --prebuilt --prod --yes`.
- It archives `.vercel/output` to `vercel-output.tar.gz`, attests that single file, and verifies it with `gh attestation verify vercel-output.tar.gz --repo ...`. `gh attestation verify` accepts one file path; a glob can expand to multiple arguments and fail.
- The deploy step adds `--meta githubDeployment=1 --meta githubCommitRef=${{ github.ref_name }} --meta githubCommitSha=${{ github.sha }}` so the deployment records the commit SHA.
- `vercel.json` sets `git.deploymentEnabled` to `false`, so Vercel native Git auto-deploy does not create a duplicate production deployment.
- `.github/workflows/build.yml` uses pinned actions, job timeouts, and a concurrency group. Image signing stays off unless `vars.ENABLE_IMAGE_SIGNING == 'true'`.

## Post-push verification
1. Push the prepared tree with a `ghs_` installation token from process memory; confirm the new `main` commit SHA.
2. Wait for `verify` to pass, then confirm `deploy` starts and OIDC exchange succeeds. Record the workflow run URL.
3. Confirm no native Git production deployment exists for the new commit.
4. Find the deployment by commit SHA:
   ```bash
   npx --yes vercel@69.6.0 ls integrity-desk-readonly --environment production \
     --meta githubCommitSha=<new-sha> --json \
     --scope team_aRkuvDOUAnV59TTe1QMCjst4
   ```
5. Inspect the deployment and confirm `READY`, production promotion, and metadata values:
   ```bash
   npx --yes vercel@69.6.0 inspect <deployment-id> --json \
     --scope team_aRkuvDOUAnV59TTe1QMCjst4
   ```
6. Fetch `https://integrity-desk-readonly.vercel.app/<marker-path>` and confirm the exact marker nonce.
7. Prove failure gating on a temporary branch or workflow dry-run; a failed verify job must leave deploy skipped. Do not push broken code to `main`.
8. After OIDC succeeds, audit every workflow and host job for static Vercel token use.
9. Delete `VERCEL_TOKEN` only after that audit.
10. Remove obsolete static secrets (`ACCESS_TOKEN`, `REPO_NAME`, and the Vercel ID secret copies) after moving the IDs to Variables. Record names only.
