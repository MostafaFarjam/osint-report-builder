# OSINT Report Builder

A static, English-only web app. Fill in a subject profile form, attach a photo, and export a formatted PDF.
Everything runs in the browser (jsPDF is bundled in `vendor/`). No data is sent to any server.

Use it only for information you are legally allowed to collect and store, and handle exported PDFs accordingly.

## Run locally
    npx serve .

## Deploy to Cloudflare
Option A, Cloudflare Pages (connect this GitHub repo):
- Framework preset: None
- Build command: (empty)
- Build output directory: `/`

Option B, Wrangler:
    npx wrangler deploy

## Files
- `index.html`, `styles.css`, `schema.js` (the 12 sections), `app.js` (form + PDF engine)
- `vendor/jspdf.umd.min.js`: PDF engine (MIT)
- `_headers`: security headers (Pages)
- `wrangler.jsonc`: Workers static assets config

The visual style (Material 3 tonal surfaces, glass top bar, sapphire primary) is inspired by
langcore-live2d-studio (AGPL-3.0). No code from that project is copied.
