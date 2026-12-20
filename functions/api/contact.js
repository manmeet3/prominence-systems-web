// Cloudflare Pages Function: POST /api/contact
// Verifies Cloudflare Turnstile server-side and dispatches structured intake emails
// via the Brevo Transactional API using the verified prominence-systems.com domain.
//
// Required Cloudflare Pages Secrets (Dashboard -> Settings -> Environment Variables):
//   - TURNSTILE_SECRET_KEY
//   - BREVO_API_KEY
// Optional overrides:
//   - CONTACT_TO_EMAIL   (default: contact@prominence-systems.com)
//   - CONTACT_FROM_EMAIL (default: contact@prominence-systems.com)

const ALLOWED_ORIGINS = new Set([
  'https://prominence-systems.com',
  'http://localhost:4321',
  'http://127.0.0.1:4321',
]);

const ALLOWED_TRIGGERS = new Set([
  'Enterprise InfoSec review',
  'Write-permission or code-execution launch',
  'Regulated / Confidential AI workload',
  'Security hiring gap',
  'Other',
]);

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });

const clean = (value, maxLen) =>
  String(value ?? '')
    .replace(/\r/g, '')
    .trim()
    .slice(0, maxLen);

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 180;

const escapeHtml = (str) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export async function onRequestPost(context) {
  const { request, env } = context;
  const acceptsJson = (request.headers.get('Accept') || '').includes('application/json');

  const respond = (payload, status, redirectOnHtmlSuccess = false) => {
    if (acceptsJson) return jsonResponse(payload, status);
    if (redirectOnHtmlSuccess && status >= 200 && status < 300) {
      return Response.redirect(new URL('/contact?sent=1', request.url).toString(), 303);
    }
    return jsonResponse(payload, status);
  };

  // Validate Origin when present to prevent cross-site form abuse
  const origin = request.headers.get('Origin');
  if (origin && !ALLOWED_ORIGINS.has(origin) && !origin.endsWith('.prominence-systems-web.pages.dev')) {
    return respond({ error: 'Invalid request origin.' }, 403);
  }

  let formData;
  const contentType = request.headers.get('Content-Type') || '';
  try {
    if (contentType.includes('application/json')) {
      const obj = await request.json();
      formData = new Map(Object.entries(obj || {}));
    } else {
      const fd = await request.formData();
      formData = new Map(fd.entries());
    }
  } catch {
    return respond({ error: 'Unable to parse form submission.' }, 400);
  }

  // Silent discard for honeypot hits
  const honeypot = clean(formData.get('company_fax'), 100);
  if (honeypot) {
    return respond(
      { ok: true, message: 'Request received. Expect a reply within 1 business day.' },
      200,
      true
    );
  }

  const name = clean(formData.get('name'), 120);
  const email = clean(formData.get('email'), 180);
  const company = clean(formData.get('company'), 200);
  const trigger = clean(formData.get('trigger'), 100);
  const timeline = clean(formData.get('timeline'), 80);
  const notes = clean(formData.get('notes'), 2000);
  const turnstileToken = clean(formData.get('cf-turnstile-response'), 4096);

  if (!name || !email || !company || !trigger || !timeline) {
    return respond({ error: 'Please complete all required fields.' }, 400);
  }
  if (!isValidEmail(email)) {
    return respond({ error: 'Please enter a valid work email address.' }, 400);
  }
  if (!ALLOWED_TRIGGERS.has(trigger)) {
    return respond({ error: 'Invalid primary trigger selection.' }, 400);
  }

  // Fail closed when server secrets are not configured
  if (!env.TURNSTILE_SECRET_KEY || !env.BREVO_API_KEY) {
    return respond(
      {
        error:
          'Online intake is not yet activated. Please email contact@prominence-systems.com directly.',
      },
      503
    );
  }

  if (!turnstileToken) {
    return respond({ error: 'Please complete the verification check and try again.' }, 400);
  }

  // Verify Turnstile token server-side
  const verifyBody = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: turnstileToken,
  });
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) verifyBody.set('remoteip', clientIp);

  let verifyResult;
  try {
    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: verifyBody.toString(),
    });
    verifyResult = await verifyRes.json();
  } catch (err) {
    console.error('Turnstile verify fetch error:', err?.message || err);
    return respond(
      { error: 'Verification service unreachable. Please try again.', code: 'turnstile_unreachable' },
      503
    );
  }

  if (!verifyResult?.success) {
    return respond({ error: 'Verification check failed. Please retry.' }, 403);
  }

  const toEmail = env.CONTACT_TO_EMAIL || 'contact@prominence-systems.com';
  const fromEmail = env.CONTACT_FROM_EMAIL || 'contact@prominence-systems.com';
  const submittedAt = new Date().toISOString();

  const subject = `[Tier 0 Intake] ${company} — ${trigger}`;
  const textContent = [
    `New intake request submitted via prominence-systems.com/contact`,
    `Timestamp: ${submittedAt}`,
    ``,
    `Name: ${name}`,
    `Email: ${email}`,
    `Company / URL: ${company}`,
    `Primary Trigger: ${trigger}`,
    `Target Timeline: ${timeline}`,
    ``,
    `Stack Notes:`,
    notes || '(none provided)',
  ].join('\n');

  const htmlContent = `
    <div style="font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; color: #111827;">
      <h2 style="margin: 0 0 12px;">New Tier 0 Intake Request</h2>
      <table style="border-collapse: collapse; width: 100%; max-width: 640px;">
        <tr><td style="padding: 6px 10px; font-weight: 600; border: 1px solid #e5e7eb;">Name</td><td style="padding: 6px 10px; border: 1px solid #e5e7eb;">${escapeHtml(name)}</td></tr>
        <tr><td style="padding: 6px 10px; font-weight: 600; border: 1px solid #e5e7eb;">Email</td><td style="padding: 6px 10px; border: 1px solid #e5e7eb;">${escapeHtml(email)}</td></tr>
        <tr><td style="padding: 6px 10px; font-weight: 600; border: 1px solid #e5e7eb;">Company / URL</td><td style="padding: 6px 10px; border: 1px solid #e5e7eb;">${escapeHtml(company)}</td></tr>
        <tr><td style="padding: 6px 10px; font-weight: 600; border: 1px solid #e5e7eb;">Primary Trigger</td><td style="padding: 6px 10px; border: 1px solid #e5e7eb;">${escapeHtml(trigger)}</td></tr>
        <tr><td style="padding: 6px 10px; font-weight: 600; border: 1px solid #e5e7eb;">Target Timeline</td><td style="padding: 6px 10px; border: 1px solid #e5e7eb;">${escapeHtml(timeline)}</td></tr>
        <tr><td style="padding: 6px 10px; font-weight: 600; border: 1px solid #e5e7eb;">Submitted At</td><td style="padding: 6px 10px; border: 1px solid #e5e7eb;">${escapeHtml(submittedAt)}</td></tr>
      </table>
      <h3 style="margin: 16px 0 6px;">Stack Notes</h3>
      <pre style="background: #f3f4f6; padding: 12px; border-radius: 6px; white-space: pre-wrap;">${escapeHtml(notes || '(none provided)')}</pre>
    </div>
  `.trim();

  let brevoRes;
  try {
    brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { name: 'Prominence Systems Intake', email: fromEmail },
        to: [{ email: toEmail, name: 'Prominence Systems' }],
        replyTo: { email, name },
        subject,
        textContent,
        htmlContent,
      }),
    });
  } catch (err) {
    console.error('Brevo fetch error:', err?.message || err);
    return respond(
      {
        error: 'Mail dispatch failed. Please email contact@prominence-systems.com directly.',
        code: 'brevo_unreachable',
      },
      503
    );
  }

  if (!brevoRes.ok) {
    const errText = await brevoRes.text().catch(() => '');
    console.error('Brevo API rejected request:', brevoRes.status, errText.slice(0, 500));
    return respond(
      {
        error: `Mail dispatch failed (upstream ${brevoRes.status}). Please email contact@prominence-systems.com directly.`,
        code: 'brevo_rejected',
        upstreamStatus: brevoRes.status,
      },
      503
    );
  }

  return respond(
    {
      ok: true,
      message:
        'Request received. Expect a direct reply from contact@prominence-systems.com within 1 business day.',
    },
    200,
    true
  );
}

export async function onRequestGet() {
  return jsonResponse({ error: 'Method not allowed.' }, 405);
}
