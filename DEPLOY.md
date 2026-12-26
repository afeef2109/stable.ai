# Putting the website live

Vercel builds this repository from its top folder, with the settings in `vercel.json`: install with `npm install --legacy-peer-deps`, build with `npm run build`, serve `public`.

1. Deploy the [engine](https://github.com/afeef2109/ai-reliability-engine/blob/main/docs/setup.md) first. The website asks it for addresses that an older engine does not have.
2. In Vercel, under Settings, Environment Variables, set what `.env.example` lists. These values are public: they end up in the browser. Never put a secret key here.
3. Push to `main`. Vercel builds and deploys it.

The engine's address must also be allowed in `vercel.json` (`connect-src`), and the website's address in the engine's `lib/cors.js`.

To go back, open the previous deployment in Vercel and choose Instant Rollback. Nothing the website does changes the engine or the database.
