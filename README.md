# prominence-systems-web

Public website for **Prominence Systems LLC** ([prominence-systems.com](https://prominence-systems.com)), built with [Astro](https://astro.build) and deployed to **Cloudflare Pages**.

## Local Development

```bash
npm install
npm run dev
```

To verify TypeScript, Astro templates, and the production static build:

```bash
npm run build
```

To regenerate optimized brand marks, favicons, and the `1200x630` OpenGraph card from the source logo:

```bash
npm run assets -- /path/to/thumbnail.jpeg
```

## Cloudflare Pages Deployment Settings

- **Production branch:** `main`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Node.js version:** `20` or `22` / `24` (set `NODE_VERSION` env var if Cloudflare defaults lower)
- **Custom domain:** `prominence-systems.com` (apex)
- **`www` redirect:** Add a Cloudflare Redirect Rule (301) redirecting `https://www.prominence-systems.com/*` -> `https://prominence-systems.com/${1}`

## Contact Form (`/api/contact`) Configuration

The `/contact` intake form submits to the Cloudflare Pages Function in `functions/api/contact.js`, which verifies Cloudflare Turnstile server-side and relays emails via the Brevo Transactional API using the verified `prominence-systems.com` sending domain.

### Build-time Environment Variables (Cloudflare Pages)
- `PUBLIC_TURNSTILE_SITE_KEY` — Public Turnstile site key for `prominence-systems.com`
- `PUBLIC_CF_WEB_ANALYTICS_TOKEN` *(optional)* — Only needed if not auto-injected by Cloudflare Web Analytics

### Runtime Secrets (Cloudflare Pages — encrypted secrets, never commit)
- `TURNSTILE_SECRET_KEY` — Cloudflare Turnstile secret key
- `BREVO_API_KEY` — Brevo API v3 transactional email key
- `CONTACT_TO_EMAIL` *(optional)* — Defaults to `contact@prominence-systems.com`
- `CONTACT_FROM_EMAIL` *(optional)* — Defaults to `contact@prominence-systems.com`

## Repository Boundaries

- This repository holds **public website code and assets only**.
- Private LLC operations, contracts, PII, and internal ops dashboard live in `Prominence-systems`.
- Reusable security tooling and Background IP live in `prominence-systems-IP`.
