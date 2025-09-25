# Orion Studio — MVP (Option 2 Starter)

Minimal Next.js + TypeScript app with:
- Multi-step wizard on `/`
- Stubbed rendering seam (`/lib/replicate.ts`)
- `/api/render` + `/api/status` with fixed contracts
- No environment variables needed

## Run locally
```
npm i
npm run dev
# http://localhost:3000
```

## Deploy on Vercel
- Create a new project from this folder or connect a GitHub repo.
- No env vars required.
- Click through the wizard; use **Generate Copy** and **Generate Video**.
- The video preview uses a public CC0 clip to simulate success.

## Swap in real Replicate later
Only edit **/lib/replicate.ts**:
- `startReplicateJob({ prompt, aspect, tone })` should POST to Replicate and return `{ id }`.
- `getJobStatus(id)` should call Replicate for state → `{ status, url?, error? }`.
Keep the response shape identical to avoid UI changes.
