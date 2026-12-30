# First setup (with an AI assistant)

**Choose your own brand:** app name, optional short letter/initial, logo, 512 × 512 icon, background, accent/rest color. Share only artwork you have the right to use. Choose a training routine and reminder tone. The AI can generate original artwork if you want.

**Choose a hosting route:** static mode first (no account or database), or use your own managed Vercel / Cloudflare / Railway project for optional cloud sync. Tell your agent you want a private app; keep the personalized GitHub repo private and use provider deployment protection when available. The public template has no connection to your provider accounts.

**Choose what to store:** no-account local logging is free of cloud dependencies. Backups are local files that you control. If you need sync or notifications while the app is closed, enable cloud mode; your agent provisions a fresh datastore and secret keys in your own account. The app requires one pairing action to authorize a device. Keep the pairing code private and use a password manager.

**Install:** open the deployment link on your device, then add it to the Home Screen. When enabling alerts, first install the PWA, connect your private sync if appropriate, enable OS and in-app notifications, then send a test. Check the next scheduled reminder. A test is not proof of background scheduling.

**Maintain:** edit your name/accent and workouts in Settings. Save an export periodically. Updating default routines in the repo does not replace an existing device's saved routines; use the in-app editor for existing data. When switching hosting origins, export/import your data, reconnect sync and re-install. Keep your old deployment until the new one passes your checks.
