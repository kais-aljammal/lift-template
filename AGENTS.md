# LIFT Template — agent instructions

## Goal
Adapt a single-user personal tracker, not a public multi-tenant service. The user's personal repo and resources belong to them alone.

## Start
1. Confirm the user's GitHub destination and create a new **private** repository from this template. Never overwrite this public upstream or another project. Ask for their desired name, initials/logo, colors, workout rotation, notification personality/cadence, timezone, hosting provider, and whether optional cloud sync is needed. The defaults work without cloud access.
2. Read config/lift.config.json and docs/CUSTOMIZE.md. Modify the config and only the relevant modules. Keep routine/exercise IDs stable once data exists. Changes to defaults don't rewrite already-recorded data.
3. For a custom logo/icon/background, use assets supplied by the user or original assets licensed for this use. Prefer a transparent PNG logo and 512×512 PNG Home Screen icon; changing the manifest icon may require reinstalling the Home Screen web app. Do not put a person's health records, actual photos or licensed audio into a public repository.
4. Run npm ci, npm test and npm run build. Use tests/browser.py with Playwright and Chromium if available. Inspect rendered mobile 320/390/430px and desktop; no clipped text, targets at least 44px, accessible keyboard, reduced motion. Verify logging, exact rest deadline through refresh, offline, history and backups. Recheck custom branding/config changes across all screens.
5. Only deploy after explicit provider approval, with the user's own project and credentials. Use docs/DEPLOY.md. Cloud and background notifications are optional and off by default. Check actual provider plan/quotas; never spend or disable protection automatically. Confirm provider's normal user sign-in; pause for user interactions. Never pull/read/display secret values or paste them in chat/source/logs. Provision a fresh isolated private datastore. Use ignored .env.local or secure provider secret manager. Never use demo memory DB in cloud production.
6. Verify actual public/private URL, provider status, config, and end-to-end user-visible behavior. Pair the owner's phone privately; the user must enter their access code and grant iOS notification permission. Verify at least one actual automatic push; distinguish test gateway acceptance vs phone delivery. If service or permissions are unavailable, report blockers and do not promise exact background delivery.
7. Provide live URL, short instructions to add Home Screen PWA, and known limitations. Never publish an owner's personalized clone or private data without exact consent.

## Structure
- config/lift.config.json: only source of deploy-time defaults. build validates it, generates public/config.mjs, theme.css, manifest, index, dist and generic vercel.json.
- public/model.mjs: workout/state rules. sync.mjs: validated local persistence and revisioned remote sync.
- public/app.mjs/styles.css: UI and motion. music.mjs: optional owner audio; never fetched from online music sources.
- public/notification-rules.mjs, notify-client.mjs: decisions and permission.
- core/: bounded API, auth, push encryption, router.
- providers/: storage/hosting adapters. All share the same domain model.
- tests/: synthetic tests only. Do not seed real records into screenshots, source or tests.

## Safety and release
Never remove authentication, CSRF checks, revision/CAS, private blob access, pause/quiet rules or idempotency to resolve issues. Use fresh high-entropy separate session and pairing secrets. Do not put provider project IDs or deployment URLs into upstream. Check source includes no secrets, audio, private data, paths, screenshots of a real account, old Git history, or unneeded artifacts. Use a narrow Git allowlist; ignore generated dist, node_modules, .env, databases, custom assets and deployment state. No force push. If a feature is not tested, mark it as unverified. See SECURITY.md.
