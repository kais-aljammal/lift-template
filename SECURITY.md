# Security and privacy

This is a single-owner, local-first personal application, not a multi-tenant fitness service. The public repository contains no real accounts, credentials, private database or network integrations tied to the maintainer.

Please disclose security issues privately through the repository owner's GitHub private vulnerability reporting feature if enabled; do not post exploit details, keys, private snapshots, or health records in Issues. Include version, affected configuration and minimal non-sensitive reproduction information.

- Keep personalized repositories private and use high-entropy separate credentials; never commit .env, DB files or backups.
- Do not disable provider protection or server auth to fix connection problems.
- Feature and integration secrets must live in your own provider environment.
- Default static mode stores personal data only on the device; anyone with physical access or compromised browser access may access it. Export before clearing site data.
- Restore from a validated backup and review conflicting cloud data explicitly.
- Browser Push delivery and availability are not guaranteed; never use this app for safety-critical alerts.
