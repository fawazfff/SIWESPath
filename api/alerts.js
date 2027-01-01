// SIWESPath deadline alerts via Brevo (free tier).
//
// Honest opt-in flow:
//   1. Visitor submits email + categories + explicit consent.
//   2. We email a signed confirmation link. Nobody is added yet.
//   3. Only after they confirm are they added as a Brevo contact.
//   4. Every alert email carries a signed unsubscribe link that
//      blacklists the contact in Brevo.
// A daily Vercel Cron sends one digest per subscriber when a tracked
// programme is 7, 3, 1 or 0 days from its published closing date.
//
// Required Vercel Production env vars (never commit values):
//   BREVO_API_KEY       Brevo API key (Settings, SMTP & API, API keys)
//   BREVO_SENDER_EMAIL  a sender verified in Brevo (Senders & IP)
// Optional:
//   BREVO_SENDER_NAME   defaults to SIWESPath
//   BREVO_LIST_ID       numeric Brevo list id for subscribers
//   ALERTS_SECRET       signing secret; falls back to BREVO_API_KEY
//   CRON_SECRET         required for the cron digest to run
// If the required vars are missing the endpoint returns 503 and the
// page shows a mailto fallback. It never claims anyone subscribed.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const SITE = 'https://siwespath.vercel.app';
const BREVO = 'https://api.brevo.com/v3';
const CATEGORIES = ['siwes', 'graduate', 'trainee', 'nysc'];
const THRESHOLDS = [7, 3, 1, 0];
const MAX_SENDS_PER_RUN = 250; // stay under Brevo free 300 emails/day
const CONFIRM_TTL_MS = 48 * 60 * 60 * 1000;

export function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function daysUntilDate(dateStr, now = new Date()) {
  if (!dateStr) return null;
  const m = String(dateStr).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const end = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const check = new Date(end);
  if (check.getUTCFullYear() !== +m[1] || check.getUTCMonth() !== +m[2] - 1 || check.getUTCDate() !== +m[3]) return null;
  // Africa/Lagos is UTC+1 all year; compare Lagos calendar days.
  const lagos = new Date(now.getTime() + 60 * 60 * 1000);
  const today = Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth(), lagos.getUTCDate());
  return Math.round((end - today) / 86400000);
}

export function dueProgrammes(programmes, now = new Date()) {
  return (programmes || [])
    .filter(p => p && p.status === 'open' && THRESHOLDS.includes(daysUntilDate(p.closing_date, now)))
    .map(p => ({ ...p, days_left: daysUntilDate(p.closing_date, now) }))
    .sort((a, b) => a.days_left - b.days_left || String(a.company).localeCompare(String(b.company)));
}

function sign(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  return body + '.' + sig;
}

export function makeToken(email, purpose, secret, extra = {}) {
  return sign({ e: String(email).trim().toLowerCase(), p: purpose, ...extra }, secret);
}

export function readToken(token, purpose, secret, now = Date.now()) {
  if (!token || !secret || typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let payload;
  try { payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); } catch { return null; }
  if (!payload || payload.p !== purpose || !isValidEmail(payload.e || '')) return null;
  if (payload.exp && payload.exp < now) return null;
  return payload;
}

export function alertConfig(env = process.env) {
  const apiKey = env.BREVO_API_KEY || '';
  const senderEmail = env.BREVO_SENDER_EMAIL || '';
  const missing = [];
  if (!apiKey) missing.push('BREVO_API_KEY');
  if (!senderEmail || !isValidEmail(senderEmail)) missing.push('BREVO_SENDER_EMAIL');
  const listId = Number(env.BREVO_LIST_ID);
  return {
    configured: missing.length === 0,
    missing,
    apiKey,
    senderEmail,
    senderName: env.BREVO_SENDER_NAME || 'SIWESPath',
    listId: Number.isInteger(listId) && listId > 0 ? listId : null,
    secret: env.ALERTS_SECRET || apiKey,
    cronSecret: env.CRON_SECRET || env.ALERTS_CRON_SECRET || ''
  };
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function brevo(cfg, pathname, options = {}) {
  const response = await fetch(BREVO + pathname, {
    ...options,
    headers: { 'api-key': cfg.apiKey, 'Content-Type': 'application/json', Accept: 'application/json', ...(options.headers || {}) },
    signal: AbortSignal.timeout(15000)
  });
  const text = await response.text().catch(() => '');
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
  return { ok: response.ok, status: response.status, data };
}

async function sendEmail(cfg, { to, subject, html, text }) {
  const result = await brevo(cfg, '/smtp/email', {
    method: 'POST',
    body: JSON.stringify({
      sender: { name: cfg.senderName, email: cfg.senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text
    })
  });
  if (!result.ok) throw new Error('BREVO_SEND_FAILED_' + result.status);
  return result.data;
}

function confirmEmail(cfg, email, categories) {
  const token = makeToken(email, 'confirm', cfg.secret, { c: categories, exp: Date.now() + CONFIRM_TTL_MS });
  const link = SITE + '/api/alerts?action=confirm&token=' + encodeURIComponent(token);
  return {
    subject: 'Confirm your SIWESPath deadline alerts',
    text: 'You asked for SIWESPath deadline alerts.\n\nConfirm here (link works for 48 hours):\n' + link +
      '\n\nWe email you when a tracked programme is 7, 3, 1 or 0 days from closing. ' +
      'If this was not you, ignore this email and nothing happens. You are not subscribed yet.',
    html: '<p>You asked for SIWESPath deadline alerts.</p><p><a href="' + esc(link) + '">Confirm my alerts</a> (link works for 48 hours).</p>' +
      '<p>We email you when a tracked programme is 7, 3, 1 or 0 days from closing. If this was not you, ignore this email and nothing happens. You are not subscribed yet.</p>'
  };
}

async function addContact(cfg, email, categories) {
  const body = { email, updateEnabled: true, emailBlacklisted: false };
  if (cfg.listId) body.listIds = [cfg.listId];
  if (categories.length) body.attributes = { CATEGORIES: categories.join(',') };
  let result = await brevo(cfg, '/contacts', { method: 'POST', body: JSON.stringify(body) });
  if (!result.ok && body.attributes && result.status === 400) {
    // CATEGORIES attribute may not exist in this Brevo account yet.
    // Retry without it so the subscription still works for all alerts.
    delete body.attributes;
    result = await brevo(cfg, '/contacts', { method: 'POST', body: JSON.stringify(body) });
  }
  if (!result.ok && result.status !== 204) throw new Error('BREVO_CONTACT_FAILED_' + result.status);
}

async function listContacts(cfg) {
  const contacts = [];
  for (let offset = 0; offset < 2000; offset += 500) {
    const pathname = cfg.listId
      ? '/contacts/lists/' + cfg.listId + '/contacts?limit=500&offset=' + offset
      : '/contacts?limit=500&offset=' + offset;
    const result = await brevo(cfg, pathname);
    if (!result.ok) throw new Error('BREVO_LIST_FAILED_' + result.status);
    const batch = result.data.contacts || [];
    contacts.push(...batch);
    if (batch.length < 500) break;
  }
  return contacts.filter(c => c && isValidEmail(c.email || '') && !c.emailBlacklisted);
}

async function loadProgrammes() {
  const files = ['data/programmes.json', 'data/graduate-leads.json'];
  const all = [];
  for (const file of files) {
    try {
      all.push(...JSON.parse(await readFile(path.join(process.cwd(), file), 'utf8')));
    } catch {
      const response = await fetch(SITE + '/' + file, { signal: AbortSignal.timeout(10000) });
      if (response.ok) all.push(...await response.json());
    }
  }
  return all;
}

function digestEmail(cfg, email, due) {
  const token = makeToken(email, 'unsubscribe', cfg.secret);
  const unsub = SITE + '/api/alerts?action=unsubscribe&token=' + encodeURIComponent(token);
  const when = d => d === 0 ? 'closes today' : d === 1 ? 'closes tomorrow' : 'closes in ' + d + ' days';
  const lines = due.map(p => {
    const name = (p.employer || p.company) + ': ' + p.role;
    const lead = p.verified === false ? ' Lead only, verify on the employer page first.' : '';
    return { name, detail: when(p.days_left) + ' (' + p.closing_date + ').' + lead, url: /^https?:\/\//.test(p.apply_url || '') ? p.apply_url : SITE + '/placements' };
  });
  return {
    subject: 'Closing soon: ' + due.length + (due.length === 1 ? ' programme' : ' programmes') + ' on SIWESPath',
    text: 'Deadline reminder from SIWESPath.\n\n' +
      lines.map(l => '- ' + l.name + ' ' + l.detail + '\n  ' + l.url).join('\n') +
      '\n\nCheck the employer page before you apply. Never pay anyone for a placement.' +
      '\n\nUnsubscribe: ' + unsub,
    html: '<p>Deadline reminder from SIWESPath.</p><ul>' +
      lines.map(l => '<li><b>' + esc(l.name) + '</b> ' + esc(l.detail) + ' <a href="' + esc(l.url) + '">Open the listing</a></li>').join('') +
      '</ul><p>Check the employer page before you apply. Never pay anyone for a placement.</p>' +
      '<p><a href="' + esc(unsub) + '">Unsubscribe from deadline alerts</a></p>'
  };
}

async function runCron(cfg, res) {
  if (!cfg.cronSecret) return res.status(503).json({ error: 'Cron is not configured. Set CRON_SECRET in Vercel.', code: 'CRON_NOT_CONFIGURED' });
  const due = dueProgrammes(await loadProgrammes());
  if (!due.length) return res.status(200).json({ due: 0, sent: 0, skipped: 0 });
  const contacts = await listContacts(cfg);
  let sent = 0, skipped = 0, failed = 0;
  for (const contact of contacts) {
    const wanted = String(contact.attributes?.CATEGORIES || '').split(',').map(s => s.trim()).filter(Boolean);
    const mine = wanted.length ? due.filter(p => wanted.includes(p.category || 'siwes')) : due;
    if (!mine.length) { skipped++; continue; }
    if (sent >= MAX_SENDS_PER_RUN) { skipped++; continue; }
    try {
      await sendEmail(cfg, { to: contact.email, ...digestEmail(cfg, contact.email, mine) });
      sent++;
    } catch { failed++; }
  }
  return res.status(200).json({ due: due.length, subscribers: contacts.length, sent, skipped, failed });
}

function htmlPage(res, title, body) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(title) + ' | SIWESPath</title></head>' +
    '<body style="font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;line-height:1.6">' +
    '<h1 style="font-size:1.4rem">' + esc(title) + '</h1>' + body +
    '<p><a href="/placements">Back to placements</a></p></body></html>');
}

export default async function handler(req, res) {
  const cfg = alertConfig();
  const url = new URL(req.url || '/', SITE);
  const action = url.searchParams.get('action') || req.body?.action || '';

  if (req.method === 'GET' && url.searchParams.get('status') === '1') {
    return res.status(200).json({
      configured: cfg.configured,
      missing: cfg.missing,
      list_configured: Boolean(cfg.listId),
      cron_configured: Boolean(cfg.cronSecret)
    });
  }

  const isCron = url.searchParams.get('cron') === '1';
  if (isCron) {
    const auth = String(req.headers?.authorization || '');
    const given = auth.startsWith('Bearer ') ? auth.slice(7) : (url.searchParams.get('secret') || '');
    if (!cfg.cronSecret || given !== cfg.cronSecret) return res.status(401).json({ error: 'Not authorised.' });
    if (!cfg.configured) return res.status(503).json({ error: 'Deadline alerts are not switched on yet.', missing: cfg.missing, code: 'ALERTS_NOT_CONFIGURED' });
    try { return await runCron(cfg, res); }
    catch { return res.status(502).json({ error: 'Deadline alert run failed. No digest was confirmed sent.' }); }
  }

  // Confirm / unsubscribe links open a page with a button, so email
  // scanners prefetching links cannot subscribe or unsubscribe anyone.
  if (req.method === 'GET' && (action === 'confirm' || action === 'unsubscribe')) {
    const token = url.searchParams.get('token') || '';
    const payload = cfg.configured ? readToken(token, action, cfg.secret) : null;
    if (!payload) return htmlPage(res, 'This link does not work', '<p>It may have expired or already been used. Ask for alerts again on the placements page if you still want them.</p>');
    const label = action === 'confirm' ? 'Yes, email me deadline alerts' : 'Yes, unsubscribe me';
    return htmlPage(res, action === 'confirm' ? 'Confirm deadline alerts' : 'Unsubscribe',
      '<p>' + (action === 'confirm'
        ? 'Tap the button and we will email ' + esc(payload.e) + ' when a tracked programme is 7, 3, 1 or 0 days from closing.'
        : 'Tap the button and we will stop deadline alerts to ' + esc(payload.e) + '.') + '</p>' +
      '<form method="POST" action="/api/alerts"><input type="hidden" name="action" value="' + action + '">' +
      '<input type="hidden" name="token" value="' + esc(token) + '">' +
      '<button type="submit" style="padding:14px 22px;font-size:1rem;cursor:pointer">' + label + '</button></form>');
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const body = typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : (req.body || {});
  const postAction = body.action || action;

  if (!cfg.configured) {
    return res.status(503).json({
      error: 'Deadline alerts are not switched on yet, so you are not subscribed.',
      missing: cfg.missing,
      code: 'ALERTS_NOT_CONFIGURED'
    });
  }

  try {
    if (postAction === 'subscribe') {
      if (body.website) return res.status(200).json({ ok: true }); // honeypot
      const email = String(body.email || '').trim().toLowerCase();
      if (!isValidEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
      if (body.consent !== true && body.consent !== 'true' && body.consent !== 'on') {
        return res.status(400).json({ error: 'Tick the consent box first, so we know you asked for these emails.' });
      }
      const categories = (Array.isArray(body.categories) ? body.categories : [body.categories])
        .filter(c => CATEGORIES.includes(c));
      await sendEmail(cfg, { to: email, ...confirmEmail(cfg, email, categories) });
      return res.status(202).json({ ok: true, pending_confirmation: true, message: 'Check your email and tap the confirmation link. You are not subscribed until you confirm.' });
    }
    if (postAction === 'confirm' || postAction === 'unsubscribe') {
      const payload = readToken(body.token || '', postAction, cfg.secret);
      if (!payload) return htmlPage(res, 'This link does not work', '<p>It may have expired. Ask for alerts again on the placements page if you still want them.</p>');
      if (postAction === 'confirm') {
        const categories = (Array.isArray(payload.c) ? payload.c : []).filter(c => CATEGORIES.includes(c));
        await addContact(cfg, payload.e, categories);
        return htmlPage(res, 'You are subscribed', '<p>Deadline alerts are on for ' + esc(payload.e) + '. Every alert email has an unsubscribe link.</p>');
      }
      const result = await brevo(cfg, '/contacts/' + encodeURIComponent(payload.e), {
        method: 'PUT',
        body: JSON.stringify({ emailBlacklisted: true })
      });
      if (!result.ok && result.status !== 404) throw new Error('BREVO_UNSUB_FAILED_' + result.status);
      return htmlPage(res, 'You are unsubscribed', '<p>Deadline alerts to ' + esc(payload.e) + ' are off.</p>');
    }
    return res.status(400).json({ error: 'Unknown action.' });
  } catch {
    return res.status(502).json({ error: 'That did not go through, so nothing was changed. Try again in a few minutes.' });
  }
}
