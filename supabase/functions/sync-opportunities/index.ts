import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const PUBLIC = Deno.env.get("SUPABASE_ANON_KEY") ?? SERVICE;
const LIMIT = 1000;
const TIMEOUT = 20000;
const MAX_BYTES = 2000000;
const STATES = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];
const CORS = {
  "Access-Control-Allow-Origin": "https://siwespath.vercel.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-ingest-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

type Source = {
  id: string;
  name: string;
  source_type: "greenhouse" | "lever" | "ashby" | "rss";
  source_key: string;
  state_scope: string;
  authorized_to_republish: boolean;
  auto_publish: boolean;
  active: boolean;
};

type Job = {
  external_id: string;
  organisation: string;
  role_title: string;
  field: string | null;
  state: string;
  description: string;
  source_url: string;
  application_url: string;
  source_published_at: string | null;
  deadline: string | null;
};

function response(status: number, data: unknown, origin = "") {
  const allowed = origin === "https://siwespath.vercel.app" ||
    origin === "http://localhost:3000" ||
    (origin.endsWith(".vercel.app") && origin.includes("siwespath"));
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      "Access-Control-Allow-Origin": allowed ? origin : "https://siwespath.vercel.app",
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

function headers(extra: Record<string, string> = {}) {
  return {
    apikey: SERVICE,
    Authorization: "Bearer " + SERVICE,
    "Content-Type": "application/json",
    ...extra
  };
}

async function db(path: string, init: RequestInit = {}) {
  const h = new Headers(init.headers || {});
  h.set("apikey", SERVICE);
  h.set("Authorization", "Bearer " + SERVICE);
  h.set("Content-Type", h.get("Content-Type") || "application/json");
  return await fetch(SUPABASE_URL + "/rest/v1/" + path, {
    ...init,
    headers: h,
    signal: init.signal || AbortSignal.timeout(TIMEOUT)
  });
}

async function rows<T>(path: string): Promise<T[]> {
  const r = await db(path);
  if (!r.ok) throw new Error("Database request failed (" + r.status + ").");
  const json = await r.json();
  return Array.isArray(json) ? json as T[] : [];
}

async function patch(path: string, data: unknown) {
  const r = await db(path, { method: "PATCH", body: JSON.stringify(data) });
  if (!r.ok) throw new Error("Could not update database record (" + r.status + ").");
  return r;
}

async function post(path: string, data: unknown, prefer = "return=minimal") {
  const r = await db(path, {
    method: "POST",
    headers: { Prefer: prefer },
    body: JSON.stringify(data)
  });
  if (!r.ok) throw new Error("Could not save database record (" + r.status + ").");
  return r;
}

function safeUrl(value: unknown): string | null {
  try {
    const u = new URL(String(value ?? ""));
    const host = u.hostname.toLowerCase();
    if (u.protocol !== "https:" || u.username || u.password) return null;
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
        host === "metadata.google.internal" || host === "169.254.169.254" ||
        /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return null;
    return u.href;
  } catch { return null; }
}

function clean(value: unknown, cap = 12000): string {
  return String(value ?? "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, cap);
}

function locationForNigeria(value: unknown, scopeValue: unknown): string | null {
  const location = clean(value, 300);
  const lower = location.toLowerCase();
  const scope = clean(scopeValue || "Nigeria", 100).toLowerCase();
  if (/\bnigeria\b/.test(lower)) return location;
  const state = STATES.find(s => new RegExp("\\b" + s.toLowerCase() + "\\b", "i").test(location));
  if (state) return location;
  if (/\bremote\b/.test(lower) && /\bnigeria\b/.test(lower)) return "Remote, Nigeria";
  if (scope !== "nigeria" && scope !== "nationwide / remote") {
    return lower.includes(scope) ? location : null;
  }
  if (scope === "nationwide / remote" && /\bnationwide\b/.test(lower)) return location;
  return null;
}

function studentRole(title: string, description: string) {
  return /\b(siwes|industrial training|intern(ship)?|student placement|student attachment|industrial attachment|graduate trainee|trainee|apprentice)\b/i.test(title + " " + description);
}

function dateIso(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  const d = typeof value === "number"
    ? new Date(value < 10000000000 ? value * 1000 : value)
    : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function hashId(sourceId: string, title: string, url: string, given: unknown) {
  if (given !== undefined && given !== null && String(given).trim()) return String(given).slice(0, 240);
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sourceId + "|" + title + "|" + url));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

async function normalise(source: Source, raw: Record<string, any>): Promise<Job | null> {
  const title = clean(raw.title, 300);
  const employer = clean(raw.organisation || source.name, 240);
  const description = clean(raw.description, 12000);
  const listingUrl = safeUrl(raw.url);
  const applyUrl = safeUrl(raw.applyUrl) || listingUrl;
  const location = locationForNigeria(raw.location, source.state_scope);
  if (!title || !employer || !listingUrl || !applyUrl || !location || !studentRole(title, description)) return null;
  const publishedAt = dateIso(raw.publishedAt);
  const deadline = dateIso(raw.deadline);
  return {
    external_id: await hashId(source.id, title, listingUrl, raw.id),
    organisation: employer,
    role_title: title,
    field: clean(raw.field, 240) || null,
    state: location,
    description: description || "The employer has not supplied a description in the public feed. Open the original listing for full details.",
    source_url: listingUrl,
    application_url: applyUrl,
    source_published_at: publishedAt,
    deadline: deadline ? deadline.slice(0, 10) : null
  };
}

// Bounded retry for idempotent external feed GETs only. Database writes
// through db()/post()/patch() are never retried blindly.
const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

async function fetchExternal(url: string, accept: string): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, {
        headers: { Accept: accept, "User-Agent": "SIWESPath-OpportunitySync/1.0" },
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT)
      });
      if (!RETRYABLE_STATUS.has(r.status) || attempt === 3) return r;
      const retryAfter = Number(r.headers.get("retry-after"));
      const backoff = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 2000)
        : 250 * 2 ** (attempt - 1) + Math.random() * 250;
      await r.text().catch(() => "");
      await new Promise((resolve) => setTimeout(resolve, backoff));
    } catch (error) {
      lastError = error;
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempt - 1) + Math.random() * 250));
    }
  }
  throw lastError;
}

async function fetchJson(url: string): Promise<any> {
  const safe = safeUrl(url);
  if (!safe) throw new Error("Source API URL is not safe HTTPS.");
  const r = await fetchExternal(safe, "application/json");
  if (!r.ok) throw new Error("Feed returned HTTP " + r.status + ".");
  const text = await r.text();
  if (text.length > MAX_BYTES) throw new Error("Feed exceeded the 2 MB safety limit.");
  return JSON.parse(text);
}

async function fetchRss(url: string) {
  const safe = safeUrl(url);
  if (!safe) throw new Error("RSS source must be HTTPS and publicly reachable.");
  const r = await fetchExternal(safe, "application/rss+xml, application/atom+xml, application/xml, text/xml");
  if (!r.ok) throw new Error("RSS feed returned HTTP " + r.status + ".");
  const xml = await r.text();
  if (xml.length > MAX_BYTES || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error("RSS feed is too large or contains unsupported XML declarations.");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("RSS feed could not be parsed.");
  const nodes = [...Array.from(doc.getElementsByTagName("item")), ...Array.from(doc.getElementsByTagName("entry"))];
  return nodes.slice(0, LIMIT).map((node, i) => {
    const get = (...keys: string[]) => {
      for (const key of keys) {
        const el = node.getElementsByTagName(key)[0];
        if (el?.textContent?.trim()) return el.textContent.trim();
      }
      return "";
    };
    const linkEl = node.getElementsByTagName("link")[0];
    const link = linkEl?.getAttribute("href") || linkEl?.textContent?.trim() || "";
    return {
      id: get("guid", "id") || link || i,
      title: get("title"),
      description: get("description", "summary", "content:encoded", "content"),
      url: link,
      applyUrl: link,
      location: get("location", "category"),
      field: get("category"),
      publishedAt: get("pubDate", "published", "updated", "dc:date"),
      deadline: get("deadline", "validThrough")
    };
  });
}

async function sourceJobs(source: Source): Promise<{ jobs: Job[]; complete: boolean }> {
  let raw: Record<string, any>[] = [];
  let complete = false;
  if (source.source_type === "greenhouse") {
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(source.source_key)) throw new Error("Invalid Greenhouse board token.");
    const data = await fetchJson("https://boards-api.greenhouse.io/v1/boards/" + encodeURIComponent(source.source_key) + "/jobs?content=true");
    raw = (data.jobs || []).slice(0, LIMIT).map((j: any) => ({
      id: j.id, title: j.title, organisation: source.name, location: j.location?.name,
      description: j.content, url: j.absolute_url, applyUrl: j.absolute_url,
      field: (j.departments || []).map((d: any) => d.name).filter(Boolean).join(", "),
      publishedAt: j.updated_at, deadline: j.valid_through
    }));
    complete = (data.jobs || []).length < LIMIT;
  } else if (source.source_type === "lever") {
    if (!/^[A-Za-z0-9._-]{1,120}$/.test(source.source_key)) throw new Error("Invalid Lever site name.");
    const data = await fetchJson("https://api.lever.co/v0/postings/" + encodeURIComponent(source.source_key) + "?mode=json&limit=1000");
    raw = (Array.isArray(data) ? data : []).slice(0, LIMIT).map((j: any) => ({
      id: j.id, title: j.text, organisation: source.name,
      location: j.categories?.location || j.workplaceType,
      description: j.descriptionPlain || j.description,
      url: j.hostedUrl, applyUrl: j.applyUrl || j.hostedUrl,
      field: [j.categories?.team, j.categories?.department, j.categories?.commitment].filter(Boolean).join(", "),
      publishedAt: j.createdAt, deadline: j.deadline
    }));
    complete = (Array.isArray(data) ? data.length : 0) < LIMIT;
  } else if (source.source_type === "ashby") {
    if (!/^[A-Za-z0-9._-]{1,120}$/.test(source.source_key)) throw new Error("Invalid Ashby board name.");
    const data = await fetchJson("https://api.ashbyhq.com/posting-api/job-board/" + encodeURIComponent(source.source_key));
    const jobs = (data.jobs || []).filter((j: any) => j.isListed !== false);
    raw = jobs.slice(0, LIMIT).map((j: any) => ({
      id: j.jobId || j.id, title: j.title, organisation: source.name,
      location: [j.location, ...(j.secondaryLocations || []).map((x: any) => x.location || x)].filter(Boolean).join(", "),
      description: j.descriptionPlain || j.descriptionHtml || j.description,
      url: j.jobUrl, applyUrl: j.applyUrl || j.jobUrl,
      field: [j.department, j.team, j.employmentType].filter(Boolean).join(", "),
      publishedAt: j.publishedAt || j.updatedAt, deadline: j.validThrough
    }));
    complete = jobs.length < LIMIT;
  } else if (source.source_type === "rss") {
    raw = await fetchRss(source.source_key);
    complete = false;
  } else {
    throw new Error("Unsupported source type.");
  }

  const result: Job[] = [];
  for (const item of raw) {
    const job = await normalise(source, item);
    if (job) result.push(job);
  }
  return { jobs: result, complete };
}

function savedSearchMatches(search: any, job: Job) {
  const q = String(search.query_text || "").trim().toLowerCase();
  const state = String(search.state || "").trim().toLowerCase();
  const course = String(search.course || "").trim().toLowerCase();
  const text = [job.organisation, job.role_title, job.field, job.description].join(" ").toLowerCase();
  if (q && !text.includes(q)) return false;
  if (state && !job.state.toLowerCase().includes(state)) return false;
  if (course && !text.includes(course)) return false;
  return true;
}

async function notifyMany(jobs: Array<{ job: Job; placementId: string }>, searches: any[]) {
  const notifications: any[] = [];
  for (const entry of jobs) {
    const matched = new Set<string>();
    for (const search of searches) {
      if (!matched.has(search.user_id) && savedSearchMatches(search, entry.job)) {
        matched.add(search.user_id);
        notifications.push({
          user_id: search.user_id,
          notification_type: "opportunity",
          title: "A new opportunity matches your saved search",
          message: entry.job.organisation + " · " + entry.job.role_title + " · " + entry.job.state,
          href: "/placements?search=" + encodeURIComponent(entry.job.organisation),
          placement_id: entry.placementId,
          saved_search_id: search.id
        });
      }
    }
  }
  for (let i = 0; i < notifications.length; i += 100) {
    await post(
      "notifications?on_conflict=user_id,placement_id",
      notifications.slice(i, i + 100),
      "resolution=ignore-duplicates,return=minimal"
    );
  }
  return notifications.length;
}

async function notifySavedSearches(job: Job, placementId: string) {
  const searches = await rows<any>(
    "saved_searches?select=id,user_id,name,query_text,state,course&alerts_enabled=eq.true&limit=1000"
  );
  return await notifyMany([{ job, placementId }], searches);
}

async function runSource(source: Source, trigger: string) {
  const runResponse = await post("opportunity_ingestion_runs", {
    source_id: source.id, source_name: source.name, status: "running"
  }, "return=representation");
  const runRows = await runResponse.json();
  const runId = runRows?.[0]?.id;
  let fetched = 0, inserted = 0, updated = 0, skipped = 0, expired = 0;
  try {
    if (!source.authorized_to_republish) throw new Error("This source is paused until SIWESPath has permission to republish its listings.");
    const result = await sourceJobs(source);
    const jobs = result.jobs;
    const complete = result.complete;
    fetched = jobs.length;
    const now = new Date().toISOString();
    const savedSearches = await rows<any>(
      "saved_searches?select=id,user_id,name,query_text,state,course&alerts_enabled=eq.true&limit=1000"
    );
    const oldRows = await rows<any>(
      "placements?select=id,external_id,listing_status,missing_runs&source_id=eq." +
      encodeURIComponent(source.id) + "&auto_imported=eq.true&limit=1000"
    );
    const oldByExternal = new Map<string, any>();
    for (const old of oldRows) if (old.external_id) oldByExternal.set(old.external_id, old);
    const newPublished: Array<{ job: Job; placementId: string }> = [];
    const seen = new Set<string>();

    for (let i = 0; i < jobs.length; i += 50) {
      const batch = jobs.slice(i, i + 50);
      const payload = batch.map(job => {
        seen.add(job.external_id);
        return {
          organisation: job.organisation,
          role_title: job.role_title,
          field: job.field,
          state: job.state,
          description: job.description,
          source_url: job.source_url,
          application_url: job.application_url,
          source_published_at: job.source_published_at,
          deadline: job.deadline,
          source_id: source.id,
          external_id: job.external_id,
          last_seen_at: now,
          missing_runs: 0,
          auto_imported: true,
          seeded: true,
          source_type: source.source_type + " public feed",
          last_checked_at: now,
          availability_status: "check_availability"
        };
      });
      const upsertResponse = await db(
        "placements?on_conflict=source_id,external_id",
        {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=representation" },
          body: JSON.stringify(payload)
        }
      );
      if (!upsertResponse.ok) {
        skipped += batch.length;
        continue;
      }
      const upserted = await upsertResponse.json().catch(() => []);
      const newItems = batch.filter(job => !oldByExternal.has(job.external_id));
      updated += batch.length - newItems.length;
      inserted += newItems.length;
      if (source.auto_publish && newItems.length) {
        const insertedIds = (upserted || [])
          .filter((row: any) => newItems.some(job => job.external_id === row.external_id))
          .map((row: any) => row.id)
          .filter(Boolean);
        for (let j = 0; j < insertedIds.length; j += 100) {
          const ids = insertedIds.slice(j, j + 100);
          await patch("placements?id=in.(" + ids.map(encodeURIComponent).join(",") + ")", {
            listing_status: "open",
            verified: true,
            availability_status: "check_availability",
            last_checked_at: now
          });
        }
        for (const row of upserted || []) {
          const job = newItems.find(x => x.external_id === row.external_id);
          if (job && row.id) newPublished.push({ job, placementId: row.id });
        }
      }
    }

    if (newPublished.length && savedSearches.length) {
      await notifyMany(newPublished, savedSearches);
    }

    if (complete) {
      const missingRows = oldRows.filter(old =>
        old.external_id &&
        !seen.has(old.external_id) &&
        ["open", "needs_review"].includes(old.listing_status)
      );
      const firstMiss: string[] = [], expiredIds: string[] = [];
      for (const old of missingRows) {
        const misses = Number(old.missing_runs || 0) + 1;
        if (misses >= 2) expiredIds.push(old.id);
        else firstMiss.push(old.id);
      }
      for (let i = 0; i < firstMiss.length; i += 100) {
        const ids = firstMiss.slice(i, i + 100);
        await patch("placements?id=in.(" + ids.map(encodeURIComponent).join(",") + ")", {
          missing_runs: 1, last_checked_at: now
        });
      }
      for (let i = 0; i < expiredIds.length; i += 100) {
        const ids = expiredIds.slice(i, i + 100);
        await patch("placements?id=in.(" + ids.map(encodeURIComponent).join(",") + ")", {
          missing_runs: 2, listing_status: "expired", availability_status: "closed", last_checked_at: now
        });
      }
      expired = expiredIds.length;
    }

    await patch("opportunity_sources?id=eq." + encodeURIComponent(source.id), {
      last_synced_at: now,
      last_sync_status: "success",
      last_sync_message: fetched + " matching roles; " + inserted + " new; " + updated + " refreshed; " + skipped + " skipped."
    });
    await patch("opportunity_ingestion_runs?id=eq." + encodeURIComponent(runId), {
      completed_at: now, status: skipped ? "partial" : "success",
      fetched_count: fetched, inserted_count: inserted, updated_count: updated,
      skipped_count: skipped, expired_count: expired,
      details: { trigger, complete_snapshot: complete, auto_published: source.auto_publish && inserted }
    });
    return { source: source.name, status: skipped ? "partial" : "success", fetched, inserted, updated, skipped, expired };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Source sync failed.";
    if (runId) {
      await patch("opportunity_sources?id=eq." + encodeURIComponent(source.id), {
        last_synced_at: new Date().toISOString(), last_sync_status: "error", last_sync_message: message.slice(0, 500)
      }).catch(() => {});
      await patch("opportunity_ingestion_runs?id=eq." + encodeURIComponent(runId), {
        completed_at: new Date().toISOString(), status: "error", fetched_count: fetched,
        inserted_count: inserted, updated_count: updated, skipped_count: skipped, expired_count: expired,
        error_message: message.slice(0, 1000), details: { trigger }
      }).catch(() => {});
    }
    return { source: source.name, status: "error", error: message };
  }
}

async function review(placementId: string, decision: string) {
  if (!/^[0-9a-f-]{36}$/i.test(placementId) || !["approve", "reject", "close"].includes(decision)) {
    throw new Error("Invalid review request.");
  }
  const item = (await rows<any>("placements?select=id,organisation,role_title,state,field,description,listing_status&id=eq." + placementId + "&limit=1"))[0];
  if (!item) throw new Error("Placement not found.");
  const now = new Date().toISOString();
  if (decision === "approve") {
    await patch("placements?id=eq." + placementId, {
      listing_status: "open", verified: true, availability_status: "check_availability", last_checked_at: now
    });
    const job: Job = {
      external_id: "", organisation: item.organisation, role_title: item.role_title || "SIWES opportunity",
      field: item.field || null, state: item.state || "", description: item.description || "", source_url: "", application_url: "",
      source_published_at: null, deadline: null
    };
    await notifySavedSearches(job, item.id);
  } else {
    await patch("placements?id=eq." + placementId, {
      listing_status: decision === "reject" ? "rejected" : "expired",
      verified: false, availability_status: "closed", last_checked_at: now
    });
  }
  return { id: placementId, decision };
}

async function verifyAdmin(req: Request) {
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  const userResponse = await fetch(SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: PUBLIC, Authorization: auth },
    signal: AbortSignal.timeout(8000)
  });
  if (!userResponse.ok) return false;
  const user = await userResponse.json().catch(() => null);
  if (!user?.id) return false;
  const r = await fetch(SUPABASE_URL + "/rest/v1/app_admins?select=user_id&user_id=eq." + encodeURIComponent(user.id) + "&limit=1", {
    headers: { apikey: PUBLIC, Authorization: auth },
    signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) return false;
  const list = await r.json().catch(() => []);
  return Array.isArray(list) && list.length > 0;
}

async function verifyCron(token: string) {
  if (!token) return false;
  const key = (await rows<any>("opportunity_ingestion_keys?select=token_hash&active=eq.true&limit=1"))[0];
  if (!key?.token_hash) return false;
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const hash = Array.from(new Uint8Array(raw), b => b.toString(16).padStart(2, "0")).join("");
  return hash === key.token_hash;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: CORS });
  if (req.method !== "POST") return response(405, { error: "Method not allowed." }, origin);
  if (!SUPABASE_URL || !SERVICE) return response(503, { error: "Opportunity sync is not configured." }, origin);

  let body: any;
  try { body = await req.json(); } catch { return response(400, { error: "Expected JSON." }, origin); }

  const cronToken = req.headers.get("x-ingest-token") || "";
  let cron = false;
  if (cronToken) {
    try { cron = await verifyCron(cronToken); } catch { return response(503, { error: "Could not validate scheduled sync credentials." }, origin); }
  }
  let admin = false;
  if (!cron) {
    try { admin = await verifyAdmin(req); } catch { return response(503, { error: "Could not verify administrator access." }, origin); }
  }
  if (!cron && !admin) return response(401, { error: "An authorised SIWESPath administrator session is required." }, origin);

  const action = body?.action || "sync";
  if (action === "review") {
    if (!admin) return response(403, { error: "Scheduled sync cannot review or publish listings." }, origin);
    try {
      return response(200, { ok: true, result: await review(String(body.placement_id || ""), String(body.decision || "")) }, origin);
    } catch (e) {
      return response(400, { error: e instanceof Error ? e.message : "Review failed." }, origin);
    }
  }
  if (action !== "sync") return response(400, { error: "Unsupported action." }, origin);

  const sources = await rows<Source>("opportunity_sources?select=*&active=eq.true&order=created_at.asc&limit=30");
  const results = [];
  for (const source of sources) results.push(await runSource(source, cron ? "schedule" : "admin"));

  const expire = await db("rpc/expire_stale_siwes_placements", { method: "POST", body: "{}" });
  const dateExpired = expire.ok ? await expire.json().catch(() => 0) : 0;
  return response(200, { ok: true, sources: sources.length, results, expired_by_deadline: dateExpired }, origin);
});
