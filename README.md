# Stable website and app

The home page, the live demo and the web app of [Stable](https://stable-ai-api-server.vercel.app), which checks an AI's answer before people see it. The checking itself happens in the [Stable engine](https://github.com/afeef2109/ai-reliability-engine).

| Page | Code |
| --- | --- |
| Home page | `index.html`, `src/landing.tsx`, `src/site` |
| App at `/app` | `app.html`, `src/main.tsx`, `src/app` |

The build writes the finished home page into the HTML (`scripts/prerender.mjs`), so it shows before any script loads. `vercel.json` holds the caching and security rules.

The app has a dashboard, checks, history, notifications, a live demo, documents, rules, AI services, keys and docs, a playground, webhooks, usage, team and settings. Going live is described in the [engine's setup guide](https://github.com/afeef2109/ai-reliability-engine/blob/main/docs/setup.md).

## Run it yourself

```bash
npm install --legacy-peer-deps
PORT=5173 npm run dev
```

`npm run typecheck` checks the types and `npm run build` builds the site.

| Setting | What it is for |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Sign-in |
| `VITE_STABLE_ENGINE_URL` | The engine the app uses |
| `VITE_STABLE_API_URL` | The engine the home page demo uses |
