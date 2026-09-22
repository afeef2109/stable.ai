# Stable website — deploy

This folder is the complete Stable site (React + Vite). It builds on its own.

## Vercel (existing project `stable-ai-api-server`)
1. In your GitHub repo, replace the contents of `artifacts/stable` with this folder.
2. Commit and push to `main`. Vercel builds and deploys automatically.

Vercel settings (already in `vercel.json`):
- Root Directory: `artifacts/stable`
- Install: `npm install --legacy-peer-deps`
- Build: `npm run build`
- Output: `public`

## Contact form
Add these environment variables in Vercel → Settings → Environment Variables
(values come from emailjs.com), then redeploy:
- `VITE_EMAILJS_SERVICE_ID`
- `VITE_EMAILJS_TEMPLATE_ID`
- `VITE_EMAILJS_PUBLIC_KEY`

## Media
Section background videos are from Mixkit (free licence, no credit required),
recoloured to the brand. Hero video streams from the CloudFront URL in
`src/routes/index.tsx`.
