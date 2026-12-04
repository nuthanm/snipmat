<div align="center">

<img src="docs/hero.png" alt="Snipmat: remove image backgrounds in your browser, with nothing uploaded" width="100%" />

# Snipmat

**Private background removal that runs entirely in your browser.**
Your photo is cut on your own device. It is never uploaded, stored or seen by a server.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![ONNX Runtime Web](https://img.shields.io/badge/ONNX_Runtime-Web-5a5a5a?logo=onnx&logoColor=white)](https://onnxruntime.ai)
[![Privacy](https://img.shields.io/badge/uploads-0-1f6b52)](#privacy-by-design)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](LICENSE.md)

[Features](#features) ·
[Why Snipmat](#why-snipmat) ·
[Getting started](#getting-started) ·
[How it works](#how-it-works) ·
[Deployment](#deployment) ·
[License](#license)

</div>

---

## Why Snipmat

Most popular online background removers send your image to their servers to process it. Many also ask for an account, spend credits, or keep the full-resolution download behind a paywall. That is a problem for ID photos, client work, product shots under NDA, or anything personal.

Snipmat takes the opposite approach:

| | Typical online remover | **Snipmat** |
| --- | --- | --- |
| Where your photo is processed | Their servers | **Your browser, on your device** |
| Image leaves your computer | Yes | **Never** |
| Account / sign-up | Often required | **None** |
| Download size | Often reduced on free tiers | **Same size as your photo** (up to 4096 px) |
| Watermark / credits | Common on free tiers | **None** |
| See the result before saving | Usually a single preview | **Before/after slider + 4 test backdrops** |
| Can you check the privacy claim? | You have to trust a policy | **Yes. Watch the Network tab: your image is never sent** |

> On-device removal is not new as a technique. What Snipmat adds is a fast, free, no-account web app built around it: an explicit consent step, a live explanation of what the model is doing, and tools to check the edges before you download.

## Features

- **100% on-device AI.** The segmentation model runs in the browser through ONNX Runtime Web, on WebGPU where available and on WebAssembly otherwise.
- **Cutout at the photo's own size.** The mask is scaled back to the photo's dimensions (up to 4096 px on desktop, 2048 px on phones), so the subject is never stretched.
- **Clean edges.** A purify pass hardens the alpha channel and removes speckles and a milky halo.
- **Before/after compare.** Drag the handle to wipe between the original and the cutout.
- **Backdrop preview.** Check the edges on transparent, white, black or green before you download.
- **Explains itself.** An animated stage shows each step (scan → mask → peel → result) on a random sample: a portrait, a product, a pet, a hiker or a plant. During a real cut it runs over your own photo with live progress.
- **Consent first.** Upload stays locked until the user agrees to on-device processing. *Clear* removes the photo and withdraws consent.
- **Accessible.** Keyboard operable, visible focus, screen-reader progress, respects `prefers-reduced-motion`, pinch-zoom allowed, WCAG AA text contrast.
- **Works on phones.** Lower memory caps, CPU inference and a single-column layout keep mobile tabs from crashing.

## Screenshots

<table>
  <tr>
    <td width="72%"><img src="docs/screenshot-desktop.png" alt="Snipmat desktop: the how-it-works stage beside the upload panel" /></td>
    <td width="28%"><img src="docs/screenshot-mobile.png" alt="Snipmat on a phone" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Desktop: the live explainer and a 4-step upload flow</sub></td>
    <td align="center"><sub>Mobile</sub></td>
  </tr>
</table>

## Getting started

### Prerequisites

- **Node.js 20+** (Node 18.18+ also meets Next.js 15's minimum)
- npm 10+
- A modern browser: Chrome, Edge, Firefox or Safari 16.4+

### Install and run

```bash
git clone https://github.com/nuthanm/snipmat.git
cd snipmat
npm install
npm run dev
```

Open <http://localhost:3000>, then:

1. **Agree** to on-device processing
2. **Place** a photo (drop it or tap the photo slot)
3. **Snip** the background
4. **Save** the transparent PNG

> The first cut downloads the AI model (tens of MB) into the browser cache. Later cuts start immediately.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with Turbopack |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |

## How it works

```
your photo ──► normalise (decode, validate, cap size) ──► ISNet segmentation (ONNX, in-browser)
                                                                        │
     transparent PNG ◄── purify alpha + scale mask to photo size ◄──────┘
```

1. **Normalise.** The file is checked (type, size, dimensions), decoded and re-encoded as PNG at most 4096 px on its longest edge, so unusual mobile files decode reliably.
2. **Segment.** [`@imgly/background-removal`](https://github.com/imgly/background-removal-js) runs the `isnet_fp16` model through ONNX Runtime Web. Desktop tries WebGPU first and falls back to CPU (WebAssembly); phones use CPU.
3. **Purify.** The mask is scaled back to the photo's size, low-alpha noise and dark fringes are removed, and near-opaque pixels are hardened.
4. **Preview and save.** The result loads into the compare view and downloads as `<name>-<w>x<h>-cutout.png`.

### Limits

Configured in [`src/lib/remove-bg.ts`](src/lib/remove-bg.ts) (`PROCESS_LIMITS`):

| | Desktop | Mobile |
| --- | --- | --- |
| Max file size | 12 MB | 8 MB |
| Max longest edge | 4096 px | 2048 px |
| Min edge | 64 px | 64 px |
| Formats | PNG, JPG, WEBP | PNG, JPG, WEBP |

### Known limitations

- The model is trained on **photographs**. Flat illustrations, cartoons and line art often come back with weak or empty masks.
- Fine hair and semi-transparent objects (glass, smoke) can lose detail.
- Images larger than the limits above are scaled down before processing.

## Project structure

```
src/
├── app/
│   ├── layout.tsx            # fonts, metadata, viewport
│   ├── page.tsx              # renders the studio
│   ├── globals.css           # design tokens + all styles (keep BOM-free)
│   ├── privacy/ terms/ consent/   # legal pages
│   └── icon.svg, icon.png, apple-icon.png
├── components/
│   ├── SnipmatStudio.tsx     # app state, upload flow, consent, download
│   ├── ProcessStage.tsx      # GSAP explainer, progress, before/after compare
│   ├── sampleScenes.tsx      # illustrated demo scenes (background + subject layers)
│   └── ScanField.tsx         # animated pixel-scan backdrop (canvas)
└── lib/
    └── remove-bg.ts          # validation, normalisation, inference, alpha purify
docs/                         # README images
```

## Privacy by design

- No upload endpoint exists. The app is statically rendered, and processing happens in a client component.
- The only network requests during a cut are for the **model and WebAssembly files**, fetched from IMG.LY's CDN and then cached. Your image is never in a request body. You can confirm this in DevTools → Network.
- No analytics, ads or tracking cookies. Consent lives in page state only.
- See the in-app [Privacy Policy](src/app/privacy/page.tsx), [Terms](src/app/terms/page.tsx) and [Upload consent](src/app/consent/page.tsx).

## Deployment

Snipmat is a static Next.js app and deploys to any Node or static-friendly host.

**Vercel**

```bash
npx vercel --prod
```

Or import the repository in the Vercel dashboard. No environment variables are required.

> COOP/COEP headers are intentionally **not** set: cross-origin isolation is flaky on mobile Safari and Chrome. ONNX Runtime runs single-threaded without `SharedArrayBuffer`.

## Contributing

1. Fork and create a branch: `git checkout -b feat/your-change`
2. `npm run lint` and `npm run build` must pass
3. Open a pull request describing the change. For UI changes, include before/after screenshots.

By contributing, you agree that your contributions are licensed under AGPL-3.0, the same license as the project.

## License

Snipmat is **free and open source** under the [GNU Affero General Public License v3.0](LICENSE.md) (AGPL-3.0).

You are free to **use** the hosted app, **read** the code, **fork** it, **modify** it and **self-host** it. If you run a modified version as a public service, the AGPL asks you to share your changes under the same license and to keep a link to the source visible to users. The hosted app does this through the *Source code* link in the footer.

### Third-party software

| Package | License | Note |
| --- | --- | --- |
| [`@imgly/background-removal`](https://github.com/imgly/background-removal-js) | AGPL-3.0 | The reason Snipmat uses AGPL-3.0 too |
| [`onnxruntime-web`](https://github.com/microsoft/onnxruntime) | MIT | |
| [Next.js](https://github.com/vercel/next.js), [React](https://github.com/facebook/react) | MIT | |
| [GSAP](https://gsap.com) | [Standard "no charge" license](https://gsap.com/standard-license) | Free to use, including commercially |
| Fonts: Anton, IBM Plex Mono, Caveat | SIL Open Font License | via `next/font/google` |

The illustrated sample scenes in `src/components/sampleScenes.tsx` are original artwork made for this project and ship under the same license.

<div align="center">
<sub>Built with care. Cut on your table, nothing mailed.</sub>
</div>
