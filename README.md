# LIFT Template

**Build your own workout tracker. No coding experience required.**

LIFT is an open-source, mobile-first web app for tracking workouts, rest days and progress. Make a private copy, personalize it with an AI coding assistant, and install it on your phone. It is a starter project, not a hosted fitness service or subscription.

[Preview](#preview) · [Get started](#start-here--no-coding-required) · [Customize](docs/CUSTOMIZE.md) · [Deploy](docs/DEPLOY.md) · [Privacy](#privacy)

> Each person creates their **own** copy and deployment. The public template does not store anyone's workout data, share an account or include music. Example exercises are illustrative, not an individualized exercise prescription.

## Preview

The screenshots below show a clean example installation with synthetic workout data. They are browser-rendered mobile views, not App Store screenshots or a native iOS app.

| Welcome | Today | Workout |
|---|---|---|
| <img src="docs/screenshots/01-cover.png" width="220" alt="Welcome screen"> | <img src="docs/screenshots/02-today.png" width="220" alt="Today's workout and attendance"> | <img src="docs/screenshots/03-workout.png" width="220" alt="Workout logging"> |

| Finished workout | Progress | History |
|---|---|---|
| <img src="docs/screenshots/04-celebration.png" width="220" alt="Workout completion"> | <img src="docs/screenshots/05-progress.png" width="220" alt="Strength progress"> | <img src="docs/screenshots/06-history.png" width="220" alt="Workout history"> |

## What you get

- Choose routines in a flexible rotation, or log rest.
- Track weights, reps, sets and rest/cycling timers; resume after closing the app.
- View strength, attendance, optional body-weight trends and workout history.
- Customize routines, display name and accent directly in the app.
- Change app name, initials, logo, icon, background, colors, typography and optional features through the shared configuration.
- Optional private cloud sync and Web Push reminders with your own backend.
- Export and restore local backups. Offline logging works after a first successful online load.

## Start here — no coding required

**You need:** a GitHub account, a coding-capable AI assistant and (to use the app on your phone) a hosting account of your choice.

1. **Create your copy.** On this repository’s main page, click **Use this template → Create a new repository**. Choose your own repository name and **Private** visibility.
2. **Personalize.** Give your AI assistant the link to your new repository and the prompt below. It will need permission to edit your copy.
3. **Review and deploy.** Choose your colors, routine and hosting provider. Ask the assistant to show a preview, test the app and deploy using your own account, with your approval.
4. **Install.** Open the HTTPS URL on your phone and add it to your Home Screen.

Start with local-only mode if you just want a simple gym tracker. You can add cloud sync or scheduled reminders later; neither is required for logging workouts.

### Copy this into your AI assistant

```text
Create my own private personal workout app using the LIFT Template repository link I provided.
Inspect AGENTS.md and docs/SETUP.md first. Ask for my app name, initials/logo,
theme, routine, weights/reps, timezone, reminder tone/cadence, and preferred host.
Keep my personal repository private; never use the template creator's accounts or data.
Configure it, show a preview, test real workout, offline and recovery flows, and
deploy to my OWN Vercel, Cloudflare or Railway project if I approve. Do not request
or paste secret values in chat; use my provider's private secret settings.
No paid upgrades without my explicit approval. No third-party music bundled.
Give me the live URL and Home Screen instructions. If background push or sync
cannot be verified, tell me plainly rather than claiming it works.
```

This works with coding-capable agents that can edit files and deploy, such as ChatGPT/Codex/Dots, Claude Code, Gemini CLI or equivalent tools. A chat-only model can provide instructions but cannot deploy without the required permissions and tools.

## Make it yours

| Change | Examples |
|---|---|
| Identity | App name, monogram, logo, icon, greeting |
| Appearance | Brand colors, background, type and motion |
| Training | Upper/lower, full body, custom split, sets, reps and timers |
| Accountability | Streaks, optional reminders, message tone and schedules |
| Optional extras | Private sync, body-weight tracking, celebrations, own authorized local audio |

Ask your assistant to change the configuration rather than hard-code your personal details. See the [customization guide](docs/CUSTOMIZE.md).

## Choose a hosting route

| Route | What runs | Best for |
|---|---|---|
| Static hosting | Local-first tracker, backups and foreground timers; no server/account | Simplest start |
| Vercel | Optional private Blob-backed sync and provider schedules | Managed deployment |
| Cloudflare Workers | Optional D1-backed sync and Cron Triggers | Managed alternative |
| Railway | Optional SQLite on persistent volume plus scheduled service | Managed app runtime |

The provider adapters are deliberately separate. You supply your own access, resources and secrets. Provider limits and prices change; review current plans before enabling paid services. A static installation does **not** have automatic background Web Push. Exact locked-screen timer delivery is not guaranteed by browsers. [Setup and deployment →](docs/SETUP.md)

## Add to Home Screen

**iPhone/iPad:** open your deployed HTTPS URL in Safari → Share (or Page menu) → **Add to Home Screen** → enable **Open as Web App** if offered → Add. Open it from the Home Screen. Notifications require supported OS versions, permission, and a configured background push backend. [Apple instructions](https://support.apple.com/guide/iphone/iphea86e5236/ios).

**Android:** open in Chrome or another compatible browser → Install app/Add to Home screen when available.

## For developers and agents

Node 24+:

```sh
npm ci
npm run dev
npm test
```

Open the local URL printed by the server. The default is local-only. Edit `config/lift.config.json`, then run `npm run build`. See [customization](docs/CUSTOMIZE.md), [hosting](docs/DEPLOY.md), [notifications](docs/NOTIFICATIONS.md), [implementation notes](docs/ARCHITECTURE.md) and [AGENTS.md](AGENTS.md).

## Privacy

This repository ships with blank storage, neutral demo content and empty example secret variables. It contains no creator-owned database, private hosting project, real training logs or audio. Hosted resources are created separately in each user’s own account. Do not add personal backups or secrets to any public repository.

Training records are stored on the device by default. Clearing the browser's site data can remove them, so export backups. When you enable cloud sync, the records and push subscription live only in your own provisioned resources. Pairing is protected by a separate high-entropy code and signed cookie. No analytics, ad tracking, application-wide account system, public health-data endpoint or shared database is included. A deployed static page may be publicly reachable; use a private hosting protection feature if you need to hide its UI. No third-party music is included.

## Project documentation

- [First-time setup](docs/SETUP.md) and [deployment guide](docs/DEPLOY.md)
- [Customization](docs/CUSTOMIZE.md) and [notifications](docs/NOTIFICATIONS.md)
- [AI agent instructions](AGENTS.md), [architecture](docs/ARCHITECTURE.md), and [security](SECURITY.md)

## License

MIT for code and the template's original visual materials to the extent of the licensor's rights. See [LICENSE](LICENSE) and [asset notes](docs/ASSETS.md). Dependency licenses remain separate. Users are responsible for rights to any assets they add. This project is independent of Apple and hosting providers.
