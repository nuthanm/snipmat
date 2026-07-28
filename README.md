# KeepCut

Private, **on-device** background removal. Your photo is processed in the browser and never uploaded to KeepCut servers.

## Stack

- Next.js 15 (App Router)
- `@imgly/background-removal` + `onnxruntime-web` (client-side)
- GSAP process story + pixel scan mat

## Local

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

1. Accept consent  
2. Place a photo  
3. Snip background  
4. Download PNG  

First snip downloads the model into the browser cache (~tens of MB).

## Deploy (Vercel)

From this folder:

```bash
npx vercel --prod
```

Or connect the `keepcut` directory as the Vercel project root.
