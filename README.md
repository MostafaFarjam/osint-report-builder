# OSINT Report Builder

**Live site:** https://osint-report-builder.mostafa8farjam.workers.dev/

A small static web app for writing up open source intelligence findings. Pick a report type, fill in the form, attach a photo if needed, and export a formatted PDF. Everything runs in your browser: nothing you type or upload is sent to a server.

## How it works

1. **Choose a report type**
   - **Person**: 12 sections covering identity, contacts, social media, background, connections, digital footprint, locations, interests, notes, network, analysis and risk. Includes photo upload.
   - **Organization**: 11 sections covering profile, contacts, structure and people, partners and supply chain, projects, public records, technology stack, online presence, data exposure, analysis and risk.
   - **Technical & Network**: 11 sections covering target and scope, domains and DNS, IP and hosting, exposed services, software and versions, certificates, code and repositories, file metadata, data leaks, analysis and risk.
2. **Fill in the sections.** They are collapsible; use *Expand all* to open everything.
3. **Export PDF.** The report uses the same black-and-white neubrutalist style as the site. Long text flows onto extra pages automatically. *Hide empty fields* leaves out anything you did not fill in.

## Notes on use

- The interface and the PDF are in English only.
- Record only information you are legally allowed to collect and keep.
- The data-exposure and code sections are for noting *where* and *what kind* of data is exposed. Do not paste passwords, keys or other secrets into the form.
- The technical report has an *Authorization / Scope Reference* field. Fill it in.
- Exported PDFs can contain personal data. Store and share them accordingly.

## Run locally

No build step.

```
npx serve .
```

Then open the printed address.

## Deploy to Cloudflare

The project is a static site served by Cloudflare Workers static assets (`wrangler.jsonc`).

- **From Git:** Workers & Pages, Create, Connect to Git, choose this repository. Leave the build command empty. The deploy command is `npx wrangler deploy`.
- **From the terminal:**

```
npx wrangler login
npx wrangler deploy
```

`_headers` adds a strict Content Security Policy (scripts and styles from the same origin only, no network requests) and `noindex`.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page: type picker, form container, export card |
| `styles.css` | Black-and-white neubrutalist styles, light and dark |
| `schema.js` | All report types, sections and fields (one place to edit) |
| `app.js` | Form rendering, photo handling and the PDF engine |
| `vendor/jspdf.umd.min.js` | jsPDF (MIT), bundled so no CDN is needed |
| `wrangler.jsonc` | Cloudflare configuration |
| `_headers` | Security headers |

## Editing the fields

Add, remove or rename fields in `schema.js`. Each field is `[key, label, type, placeholder]` where type is `t` (single line), `a` (multi-line) or `d` (date). The form and the PDF both read from this file, so no other change is needed.

## Credits

PDF generation by [jsPDF](https://github.com/parallax/jsPDF).
