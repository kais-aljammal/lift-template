# Architecture and operational boundaries

Config → validated build → PWA shell + manifest + theme + service-worker cache ID.
The same model and notification configuration are used by the client and provider adapters.

```text
Browser / installed PWA
  ├─ Local state envelope (validated, single device)
  ├─ Routine/session model + UI
  ├─ Optional owner audio (local assets)
  └─ Optional same-origin authenticated API
        ├─ owner pairing → signed Secure HttpOnly cookie
        ├─ snapshot → revision CAS → owner's private store
        └─ notification prefs / subscription → owner's private store
             provider scheduler → eligibility → durable claim → Web Push
```

Static hosting does not call cloud APIs. Local data is not uploaded until cloud mode is configured on a personal clone. Cloud server routes require separated high-entropy pairing and signing secrets; all writes validate bounds, origin and domain data. One owner/one active background push device; this is not a shared multi-user backend. Prefer provider-level private access in addition to app auth.

Vercel uses private Blob ETag; Cloudflare D1 and Railway SQLite use revision CAS. Stores are deliberately isolated per deployment. If conflict is reported, preserve both versions and let the owner choose. Duplicate/lost-response mutations are rejected or idempotently recognized. The scheduled handler checks state before claiming; ambiguous push outcomes are never blindly retried. Pairing expiry requires reconnection. All schema migrations must preserve previous backups. Never log snapshots, push endpoints, private keys or pairing codes.

UI: no permanent animated hover loops; responsive screen composition, clear state, accessible native controls, reduced motion, safe-area handling, scrollable settings when content exceeds screen. Main layout is optimized for phone first. Restoration can require a deliberate data recovery action; do not clear local storage as an automatic fix.

Tests cover synthetic source data, local browser flows, revisioned sync, secure cookies, storage adapters and standard encrypted push request construction. Provider-specific auth / actual push / real iOS remain deployment acceptance gates. No analytics or central admin, no cloud AI required. The repository contains reusable source, not any owner's configuration/history.
