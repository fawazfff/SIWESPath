const SUPABASE_URL = 'https://ujeyybdabqudzgvjbpiv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_v84EX2-GWRA35mL367rY_A_LHFGJ59M';
const MODEL = 'gemini-3.5-flash-lite';

const json = (statusCode, payload) => new Response(JSON.stringify(payload), {
  status: statusCode,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

async function verifyUser(auth) {
  if (!auth.startsWith('Bearer ')) return null;
  const response = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: { Authorization: auth, apikey: SUPABASE_KEY }
  });
  if (!response.ok) return null;
  return response.json();
}

async function enforceUsageLimit(auth, userId, action) {
  const headers = { Authorization: auth, apikey: SUPABASE_KEY };
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const query = SUPABASE_URL + '/rest/v1/ai_request_log?select=id&user_id=eq.' +
    encodeURIComponent(userId) + '&created_at=gte.' + encodeURIComponent(since);
  const check = await fetch(query, {
    headers: { ...headers, Prefer: 'count=exact', Range: '0-10' }
  });
  if (!check.ok) throw new Error('USAGE_CHECK_FAILED');
  const range = check.headers.get('content-range') || '';
  const count = Number(range.split('/')[1] || '0');
  if (count >= 10) throw new Error('RATE_LIMIT');

  const insert = await fetch(SUPABASE_URL + '/rest/v1/ai_request_log', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ user_id: userId, action })
  });
  if (!insert.ok) throw new Error('USAGE_LOG_FAILED');
}

async function callGemini(prompt, jsonMode = false) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('AI_NOT_CONFIGURED');

  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
          temperature: 0.2,
          maxOutputTokens: 8192
        }
      })
    }
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const status = data.error?.status || 'PROVIDER_ERROR';
    if (response.status === 400) throw new Error('Gemini rejected the request. Check the prompt or model settings (' + status + ').');
    if (response.status === 401 || response.status === 403) throw new Error('Gemini API key was rejected or does not have access. Check the GEMINI_API_KEY value in Netlify.');
    if (response.status === 404) throw new Error('The configured Gemini model is unavailable to this API key. Check model access in Google AI Studio.');
    if (response.status === 429) throw new Error('Gemini rate limit or quota reached. Try again later or check Google AI Studio usage.');
    throw new Error('Gemini could not complete the request (HTTP ' + response.status + ', ' + status + ').');
  }

  const candidate = data.candidates?.[0];
  const output = candidate?.content?.parts?.map(part => part.text || '').join('') || '';
  if (!output) throw new Error('Gemini returned no text. Try again with shorter notes.');
  return output;
}

export default async function handler(request) {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const auth = request.headers.get('authorization') || '';
  try {
    const user = await verifyUser(auth);
    if (!user?.id) return json(401, { error: 'Sign in to use SIWESPath AI assistance.' });

    const body = await request.json().catch(() => ({}));
    const action = body.action || 'logbook';
    if (!['logbook', 'report'].includes(action)) {
      return json(400, { error: 'Unsupported AI action.' });
    }

    let prompt;
    if (action === 'logbook') {
      const rawInput = typeof body.rawInput === 'string' ? body.rawInput.trim() : '';
      if (!rawInput || rawInput.length > 5000) {
        return json(400, { error: 'Enter a note between 1 and 5,000 characters.' });
      }
      prompt = 'You help Nigerian SIWES students turn their own notes into clear logbook language. Do not add tasks, tools, skills, results, dates or facts not present in the note. If vague, return a short clarification_question and leave formal_entry empty. Return JSON only with keys formal_entry, clarification_question, tools, skills. Tools and skills must contain only items explicitly named in the note, otherwise empty arrays. Use clear professional English without exaggeration.\\nStudent note:\\n' + rawInput;
    } else {
      const headers = { Authorization: auth, apikey: SUPABASE_KEY };
      const base = SUPABASE_URL + '/rest/v1/';
      const [profileRes, entriesRes, summariesRes] = await Promise.all([
        fetch(base + 'profiles?select=full_name,institution,department,organisation,supervisor_name,start_date&user_id=eq.' + encodeURIComponent(user.id) + '&limit=1', { headers }),
        fetch(base + 'entries?select=entry_date,raw_input,formal_entry,tools,skills&user_id=eq.' + encodeURIComponent(user.id) + '&order=entry_date.asc&limit=80', { headers }),
        fetch(base + 'weekly_summaries?select=week_start,summary&user_id=eq.' + encodeURIComponent(user.id) + '&order=week_start.asc&limit=30', { headers })
      ]);
      if (!profileRes.ok || !entriesRes.ok || !summariesRes.ok) {
        throw new Error('Could not securely load your saved SIWES records. Check your session and try again.');
      }
      const [profiles, entries, summaries] = await Promise.all([
        profileRes.json(), entriesRes.json(), summariesRes.json()
      ]);
      const profile = profiles[0] || {};
      if (!entries.length) return json(400, { error: 'Add real logbook entries before generating a report.' });
      const source = JSON.stringify({ profile, entries, summaries });
      if (source.length > 30000) {
        return json(413, { error: 'Your report source is too large. Generate it from fewer entries or create weekly summaries first.' });
      }
      prompt = 'Write an editable Nigerian Student Industrial Work Experience Scheme (SIWES) report using only the source data below. Do not invent the organisation history, tasks, outcomes, tools, skills, supervisor details, dates, challenges or recommendations. Where facts are missing, insert a clearly labelled [STUDENT TO COMPLETE: ...] note. Keep claims grounded in saved entries. Organise with title, student/institution details, introduction, organisation background (only if evidence exists), training objectives, activities and experience by date/week, skills and tools actually recorded, challenges (placeholder if absent), conclusion and recommendations (placeholders if absent). Use professional, readable English and clear headings. Return plain text only. The result is a draft that the student must review.\\nSAVED SOURCE DATA:\\n' + source;
    }

    await enforceUsageLimit(auth, user.id, action);
    const output = await callGemini(prompt, action === 'logbook');
    if (action === 'logbook') {
      let parsed;
      try {
        parsed = JSON.parse(output);
      } catch {
        return json(502, { error: 'Gemini returned an unreadable logbook suggestion. Your original note is unchanged.' });
      }
      return json(200, {
        formal_entry: typeof parsed.formal_entry === 'string' ? parsed.formal_entry : '',
        clarification_question: typeof parsed.clarification_question === 'string' ? parsed.clarification_question : '',
        tools: Array.isArray(parsed.tools) ? parsed.tools.filter(x => typeof x === 'string') : [],
        skills: Array.isArray(parsed.skills) ? parsed.skills.filter(x => typeof x === 'string') : []
      });
    }
    return json(200, { report: output });
  } catch (error) {
    if (error.message === 'RATE_LIMIT') return json(429, { error: 'You have reached the limit of 10 AI requests per hour. Your saved records are unchanged.' });
    if (error.message === 'USAGE_CHECK_FAILED' || error.message === 'USAGE_LOG_FAILED') {
      return json(503, { error: 'AI safety checks are temporarily unavailable. Please try again shortly.' });
    }
    if (error.message === 'AI_NOT_CONFIGURED') {
      return json(503, { error: 'AI assistance is not configured. Add GEMINI_API_KEY to Netlify Production and redeploy.' });
    }
    return json(502, { error: error.message || 'AI assistance failed. Your original records are unchanged.' });
  }
}
