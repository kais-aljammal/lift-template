# Customize your LIFT

The non-technical approach: tell your coding agent how you want your app to look and work. For technical users, edit config/lift.config.json (the example has neutral defaults), then run npm run build.

| Setting | Configuration |
|---|---|
| Brand name, optional initials | brand.name, brand.mark |
| Greeting / display name | brand.displayName, brand.tagline |
| Logo | brand.logo (local path under public; empty uses styled text) |
| Home Screen icon | brand.icon (512×512 PNG; replace the generic icon with your authorized artwork) |
| Background artwork | brand.background (local image) |
| Theme | brand.accent, brand.rest, brand.backgroundColor, brand.surface, brand.text |
| Font | brand.font: system, rounded, mono, humanist; for other fonts add properly licensed local fonts via CSS |
| Motion | brand.motion (OS reduced-motion preference is always respected) |
| Routines | training.routines; unique stable IDs; steps of lift, cycle, stretch |
| Rest and goal | training.restSeconds, training.weeklyGoal |
| Home timezone | training.timezone: auto or IANA time zone, kept with the workout snapshot |
| Reminders | notifications.frequency daily/hourly/off; intervalHours, startHour, endHour, dailyHour; tone and messages |
| Optional music | music.enabled, music.volume (0–0.7 relative gain), music.tracks (authorized local audio only) |
| Feature toggles | cloudSync, backgroundPush, streaks, celebrations, bodyWeight |
| Host | hosting.provider: static/vercel/cloudflare/railway |

Use {name} and {app} in notification templates; these resolve using build configuration, not local-only name overrides. Settings → Personalize updates the current device greeting and accent. Settings also changes existing routines, rest timing and goals without replacing history. Brand name, icon, logo and server notification identity require a rebuild/deploy. If you switch names, the app data key stays stable on the same origin.

Example: set brand.mark to "M", brand.name to "M Lift", brand.displayName to your preferred name, and replace icons and artwork; or set mark to empty and name to "Iron". Use a bright enough accent and dark surfaces with readable contrast. Custom logo and icon should be locally hosted. Do not use remote tracking assets or download protected music. Your own authorized tracks may be included in a private deployment; choose rights-cleared audio for any public sharing.

**Language:** current interface copy is English. The display name, routine labels and notifications support Unicode. Full translated UI/RTL is an extension task; don't mark it complete merely by translating config strings. Keep localization and layout testable.

**Units:** kilograms and reps are the current domain model. A pounds UI could convert display/input consistently, preserving internal weights and labels; don't change stored values without a migration.

**Extending:** prefer small, focused modules; add tests for features and backup migration, preserve data and update this document. No arbitrary third-party integration or paid service by default.
