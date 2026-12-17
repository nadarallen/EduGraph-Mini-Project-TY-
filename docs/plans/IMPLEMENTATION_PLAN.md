# EduGraph (fork of RoughBolt/EduGraph-Mini-Project-TY-) — update plan (2026-12-17)

Remotes: `origin` = nadarallen fork, `upstream` = RoughBolt. Rules as in Mobsec: one milestone per run,
**STOP after it, do not push**, branch `t3/edugraph-<milestone>`, 7-field report, AG reads the ponytail skill first.

## Recurring — upstream sync (CP, weekly)
`git fetch upstream && git merge --ff-only upstream/main` on a branch `t3/edugraph-sync-<date>`; if it can't
fast-forward, report the conflicting files and stop. Never rebase or force-push.

## E1 — Secret and junk cleanup (CP)
Owned: ml_backend/.env, ml_backend/.env.example, .gitignore, backend/.gitignore, backend/check_*.js, backend/check_*.txt, backend/debug_*.js, .DS_Store, README.md
- [x] `git rm --cached ml_backend/.env`, add ml_backend/.env.example with an empty GROQ_API_KEY, ignore `.env` everywhere. (The key stays in git history; the owner must rotate it.)
- [x] Remove the check_*/debug_* scripts and their output, plus .DS_Store.
- [x] README: env vars needed for backend (Firebase, Neo4j) and ml_backend (Groq).

## E2 — Dependencies and tests (AG, high) — after E1 merged
Owned: backend/**, ml_backend/** (code and manifests), frontend package manifests
- [ ] npm audit / pip-audit: fix high and critical issues with minimal version bumps.
- [ ] Add a smoke test suite per service (backend: controller unit tests with mocked Neo4j/Firebase; ml_backend: pytest for request validation).
- [ ] Validate request bodies in the backend controllers; no raw error messages returned to clients.
