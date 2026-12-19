# prominence-systems-web

Public website for **Prominence Systems LLC** ([`https://prominence-systems.com`](https://prominence-systems.com)), built with **Astro 5** (static output) and deployed to **Cloudflare Pages** with a serverless intake endpoint.

> **Repository Boundary:** Public website code, assets, and published research only. Private LLC operations, contracts, client PII, and strategy specs live separately; reusable security tooling and Background IP live in a separate private repository.

---

## 1. Architecture & Request Flow

```text
Browser
  │
  ├── https://www.prominence-systems.com/*
  │     └── Cloudflare Single Redirect (301, preserve query string)
  │           └── https://prominence-systems.com/${1}
  │
  └── https://prominence-systems.com/*
        ├── Static HTML / CSS / Fonts / SVG / Images (Astro 5 build -> dist/)
        │     ├── public/_headers (strict CSP, HSTS, COOP, CORP, Permissions-Policy)
        │     ├── public/js/*.js (external scripts — zero inline <script> tags)
        │     └── /_astro/* (bundled CSS + self-hosted WOFF2 variable fonts)
        │
        └── POST /api/contact (functions/api/contact.js — Cloudflare Pages Function)
              ├── 1. Validates Origin, Content-Type, honeypot, and required fields
              ├── 2. Verifies Cloudflare Turnstile token server-side
              └── 3. Dispatches email via Brevo Transactional API -> contact@prominence-systems.com
```

### Design System & Interactive Features

* **Aesthetic:** *Obsidian Liquid Glass* (`src/styles/global.css`) — deep obsidian canvas (`#04070c`), micro-grid + volumetric aurora backdrop, frosted-glass slabs (`backdrop-filter`), specular top rims, pointer-tracking sheen (`public/js/glass.js`), `prefers-reduced-motion` and `forced-colors` support, and clean light print styles.
* **Typography (Self-Hosted, Zero External Font CDNs):** `@fontsource-variable/space-grotesk` (display), `@fontsource-variable/inter` (body), and `@fontsource-variable/jetbrains-mono` (telemetry/code), bundled into `/_astro/` as local `.woff2` files.
* **Hero Centerpiece:** Interactive **4-Boundary Containment Simulator** (`src/components/ContainmentSimulator.astro` + `public/js/simulator.js`) with accessible WAI-ARIA tabs (`Prompt Injection`, `IMDS / Lateral Exfil`, `Verifier Tampering`), `hidden="until-found"` find-in-page sync, and sequential trace replay.
* **Architecture Diagrams:** Pure inline SVG (`src/components/BoundaryDiagram.astro`) — zero client-side Mermaid JS overhead, crisp at all zoom levels, CSP-safe.
* **Strict CSP Pattern:** Client scripts live in `public/js/` and load via `<script src="/js/..." defer>` so Astro never inlines them; `script-src` carries **no `'unsafe-inline'` or `'unsafe-eval'`**.

### Module Layout

```text
prominence-systems-web/
├── astro.config.mjs                 # Static output, @astrojs/sitemap, canonical site URL
├── functions/
│   └── api/
│       └── contact.js               # POST /api/contact (Turnstile + Brevo; fail-closed)
├── public/
│   ├── _headers                     # Edge security headers (CSP, HSTS, COOP/CORP) + cache rules
│   ├── robots.txt                   # Allows public routes; points to sitemap-index.xml
│   ├── .well-known/security.txt     # RFC 9116 disclosure file (annual Expires renewal)
│   ├── favicon.{svg,ico}, *.png     # Generated icons & apple-touch-icon
│   ├── images/                      # logo-mark.{webp,png}, og-default.png (1200x630)
│   └── js/                          # External CSP-safe scripts (nav, glass, simulator, contact)
├── scripts/
│   └── generate-assets.mjs          # sharp pipeline for marks, favicons, and OG card
└── src/
    ├── content.config.ts            # Astro 5 Content Collections schema
    ├── content/research/*.md        # Published essays & reference briefs (/research/<slug>)
    ├── components/                  # ContainmentSimulator.astro, BoundaryDiagram.astro
    ├── layouts/BaseLayout.astro     # Canonical tags, OG/Twitter, fonts, floating nav, footer
    ├── pages/                       # /, /services, /architecture, /research, /about, /contact, /privacy, /terms, /404
    └── styles/global.css            # Complete Obsidian Liquid Glass CSS system
```

---

## 2. Live Production Configuration

| Component | Setting |
| :--- | :--- |
| **Canonical URL** | `https://prominence-systems.com` (apex, `CNAME @ -> prominence-systems-web.pages.dev` flattened) |
| **Pages Backup URL** | `https://prominence-systems-web.pages.dev` |
| **Pages Project** | `prominence-systems-web` (Git integration, production branch `main`) |
| **Build Settings** | Command: `npm run build` (`astro check && astro build`) \| Output: `dist` \| Env: `NODE_VERSION=22` |
| **`www` Redirect** | Cloudflare Single Redirect rule `Redirect WWW to apex`: `https://www.prominence-systems.com/*` → `https://prominence-systems.com/${1}` (`301`, preserve query string) |
| **Analytics** | Optional cookie-less Cloudflare Web Analytics (edge auto-inject or `PUBLIC_CF_WEB_ANALYTICS_TOKEN`) |
| **Security Headers** | Enforced via `public/_headers`: strict `Content-Security-Policy` (scoped to `'self'`, Turnstile, Cloudflare Web Analytics), `Strict-Transport-Security` (`max-age=31536000; includeSubDomains`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `COOP`, `CORP` |

### Environment Variables & Secrets (`Pages -> Settings -> Variables and secrets`)

| Variable | Kind | Purpose |
| :--- | :--- | :--- |
| `NODE_VERSION` | Build text (`22`) | Ensures Astro 5 builds cleanly on Cloudflare Pages |
| `PUBLIC_TURNSTILE_SITE_KEY` | Build text *(pending activation)* | Public Turnstile site key rendered on `/contact` (triggers rebuild) |
| `PUBLIC_CF_WEB_ANALYTICS_TOKEN` | Build text *(optional)* | Only needed if Cloudflare Web Analytics is not auto-injected at the edge |
| `TURNSTILE_SECRET_KEY` | **Runtime Secret** *(pending activation)* | Server-side Turnstile verification in `functions/api/contact.js` |
| `BREVO_API_KEY` | **Runtime Secret** *(pending activation)* | Brevo v3 API key used to send `/contact` submissions |
| `CONTACT_TO_EMAIL` | Runtime text *(optional)* | Defaults to `contact@prominence-systems.com` |
| `CONTACT_FROM_EMAIL` | Runtime text *(optional)* | Defaults to `contact@prominence-systems.com` |

*Until `TURNSTILE_SECRET_KEY` and `BREVO_API_KEY` are configured, `POST /api/contact` fails closed (`503`) and directs visitors to `contact@prominence-systems.com`.*

---

## 3. Local Development & Validation

```bash
npm install
npm run dev                  # Local dev server at http://localhost:4321
npm run build                # Type-check (astro check) + production static build to dist/
npm run preview              # Preview built dist/ locally
node --check functions/api/contact.js public/js/*.js
```

To regenerate brand marks, favicons, and the `1200×630` OpenGraph card from a square source emblem:

```bash
npm run assets -- /path/to/thumbnail.jpeg
```

---

## 4. Routine Maintenance Playbooks

* **Publish a New `/research` Article:** Add a Markdown file under `src/content/research/` matching the schema in `src/content.config.ts` (`title`, `subtitle`, `description`, `publishedAt`, `category`, `readingTime`, `artifactLabel`, `order`, `featured`), run `npm run build`, and push to `main`. It appears automatically on `/research`, `/`, and `sitemap-index.xml`.
* **Activate `/contact` Form Relay:** Create a Turnstile widget for `prominence-systems.com`, add `PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, and `BREVO_API_KEY` in Cloudflare Pages settings, and trigger a fresh deployment (required for `PUBLIC_*` build-time vars and Pages Functions secrets).
* **Renew `security.txt` (Annual):** Update `Expires:` in `public/.well-known/security.txt` before `2027-12-18` and push to `main`.
* **Add Client JS Safely:** Place new scripts under `public/js/` and load them with `<script src="/js/..." defer>` — do not use inline `<script>` blocks, which violate `public/_headers` CSP.
* **Commit Privacy Hygiene:** Keep repo-local `git config user.email` set to your GitHub noreply address so pushes do not fail GitHub email privacy checks.
* **Rollback a Bad Deploy:** Cloudflare Dashboard → **Workers & Pages** → **`prominence-systems-web`** → **Deployments** → `...` on a prior healthy deploy → **Rollback to this deployment**.
