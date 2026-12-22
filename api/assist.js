const SUPABASE_URL = 'https://ujeyybdabqudzgvjbpiv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_v84EX2-GWRA35mL367rY_A_LHFGJ59M';
const MODEL = 'gemini-3.5-flash-lite';
const AUTH_TIMEOUT_MS = 8000;
const DATABASE_TIMEOUT_MS = 8000;
const GEMINI_TIMEOUT_MS = 30000;
const MAX_REQUEST_BYTES = 16000;

async function verifyUser(auth) {
  if (!auth.startsWith('Bearer ')) return null;
  const response = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: { Authorization: auth, apikey: SUPABASE_KEY },
    signal: AbortSignal.timeout(AUTH_TIMEOUT_MS)
  });
  if (!response.ok) return null;
  return response.json();
}

async function enforceUsageLimit(auth, action) {
  const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/consume_ai_request', {
    method: 'POST',
    headers: {
      Authorization: auth,
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ p_action: action }),
    signal: AbortSignal.timeout(DATABASE_TIMEOUT_MS)
  });

  if (!response.ok) throw new Error('USAGE_CHECK_FAILED');

  const allowed = await response.json().catch(() => null);
  if (allowed !== true) throw new Error('RATE_LIMIT');
}

async function callGemini(prompt, jsonMode = false) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('AI_NOT_CONFIGURED');

  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { ...(jsonMode ? { responseMimeType: 'application/json' } : {}), temperature: 0.2, maxOutputTokens: 8192 }
    }),
    signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const status = data.error?.status || 'PROVIDER_ERROR';
    if (response.status === 400) throw new Error('Gemini rejected the request. Check the prompt or model settings (' + status + ').');
    if (response.status === 401 || response.status === 403) throw new Error('Gemini API key was rejected or does not have access. Check that it is a Gemini API key in Vercel.');
    if (response.status === 404) throw new Error('The configured Gemini model is unavailable to this API key. Check model access in Google AI Studio.');
    if (response.status === 429) throw new Error('Gemini rate limit or quota reached. Try again later or check Google AI Studio usage.');
    throw new Error('Gemini could not complete the request (HTTP ' + response.status + ', ' + status + ').');
  }

  const candidate = data.candidates?.[0];
  const output = candidate?.content?.parts?.map(part => part.text || '').join('') || '';
  if (!output) throw new Error('Gemini returned no text. Try again with shorter notes.');
  return output;
}

async function loadReportSource(auth, userId) {
  const headers = { Authorization: auth, apikey: SUPABASE_KEY };
  const base = SUPABASE_URL + '/rest/v1/';
  const requestOptions = { headers, signal: AbortSignal.timeout(DATABASE_TIMEOUT_MS) };

  const [profileRes, entriesRes, summariesRes] = await Promise.all([
    fetch(base + 'profiles?select=full_name,institution,department,course_of_study,level,organisation,supervisor_name,start_date&user_id=eq.' + encodeURIComponent(userId) + '&limit=1', requestOptions),
    fetch(base + 'entries?select=entry_date,raw_input,formal_entry,tools,skills&user_id=eq.' + encodeURIComponent(userId) + '&order=entry_date.asc&limit=80', requestOptions),
    fetch(base + 'weekly_summaries?select=week_start,summary&user_id=eq.' + encodeURIComponent(userId) + '&order=week_start.asc&limit=30', requestOptions)
  ]);

  if (!profileRes.ok || !entriesRes.ok || !summariesRes.ok) {
    throw new Error('Could not securely load your saved SIWES records. Check your session and try again.');
  }

  const [profiles, entries, summaries] = await Promise.all([
    profileRes.json(),
    entriesRes.json(),
    summariesRes.json()
  ]);

  if (!entries.length) throw new Error('Add real logbook entries before generating a report.');

  const source = JSON.stringify({
    profile: profiles[0] || {},
    entries,
    summaries
  });

  if (source.length > 30000) {
    const error = new Error('Your report source is too large. Generate it from fewer entries or create weekly summaries first.');
    error.statusCode = 413;
    throw error;
  }

  return source;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const contentLength = Number(req.headers['content-length'] || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return res.status(413).json({ error: 'Request is too large. Keep your note under 5,000 characters.' });
  }

  const auth = req.headers.authorization || '';
  let user;
  try {
    user = await verifyUser(auth);
  } catch (error) {
    console.error('SIWESPath auth verification unavailable:', error?.name || 'unknown error');
    return res.status(503).json({ error: 'Sign-in verification is temporarily unavailable. Please try again.' });
  }

  if (!user?.id) {
    return res.status(401).json({ error: 'Sign in to use SIWESPath AI assistance.' });
  }

  const action = req.body?.action || 'logbook';
  if (!['logbook', 'report'].includes(action)) {
    return res.status(400).json({ error: 'Unsupported AI action.' });
  }

  let rawInput = '';
  if (action === 'logbook') {
    rawInput = typeof req.body?.rawInput === 'string' ? req.body.rawInput.trim() : '';
    if (!rawInput || rawInput.length > 5000) {
      return res.status(400).json({ error: 'Enter a note between 1 and 5,000 characters.' });
    }
  }

  try {
    // Consume the quota before loading report rows or calling the model.
    // The database RPC serializes simultaneous requests for this student.
    await enforceUsageLimit(auth, action);

    let prompt;
    if (action === 'logbook') {
      prompt = 'You help Nigerian SIWES students turn their own notes into clear logbook language. Do not add tasks, tools, skills, results, dates or facts not present in the note. If vague, return a short clarification_question and leave formal_entry empty. Return JSON only with keys formal_entry, clarification_question, tools, skills. Tools and skills must contain only items explicitly named in the note, otherwise empty arrays. Use clear professional English without exaggeration.\\nStudent note:\\n' + rawInput;
    } else {
      const source = await loadReportSource(auth, user.id);
      prompt = 'Write an editable Nigerian Student Industrial Work Experience Scheme (SIWES) report using only the source data below. Do not invent the organisation history, tasks, outcomes, tools, skills, supervisor details, dates, challenges or recommendations. Where facts are missing, insert a clearly labelled [STUDENT TO COMPLETE: ...] note. Keep claims grounded in saved entries. Organise with title, student/institution details, introduction, organisation background (only if evidence exists), training objectives, activities and experience by date/week, skills and tools actually recorded, challenges (placeholder if absent), conclusion and recommendations (placeholders if absent). Use professional, readable English and clear headings. Return plain text only. The result is a draft that the student must review.\\nSAVED SOURCE DATA:\\n' + source;
    }

    const output = await callGemini(prompt, action === 'logbook');
    if (action === 'logbook') {
      let parsed;
      try {
        parsed = JSON.parse(output);
      } catch {
        return res.status(502).json({ error: 'Gemini returned an unreadable logbook suggestion. Your original note is unchanged.' });
      }

      return res.status(200).json({
        formal_entry: typeof parsed.formal_entry === 'string' ? parsed.formal_entry : '',
        clarification_question: typeof parsed.clarification_question === 'string' ? parsed.clarification_question : '',
        tools: Array.isArray(parsed.tools) ? parsed.tools.filter(item => typeof item === 'string') : [],
        skills: Array.isArray(parsed.skills) ? parsed.skills.filter(item => typeof item === 'string') : []
      });
    }

    return res.status(200).json({ report: output });
  } catch (error) {
    if (error.message === 'RATE_LIMIT') {
      return res.status(429).json({ error: 'You have reached the limit of 10 AI requests per hour. Your saved records are unchanged.' });
    }
    if (error.message === 'USAGE_CHECK_FAILED') {
      return res.status(503).json({ error: 'AI safety checks are temporarily unavailable. Please try again shortly.' });
    }
    if (error.message === 'AI_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'AI assistance is not configured. Add GEMINI_API_KEY to Vercel Production and redeploy.' });
    }
    if (error.statusCode === 413) {
      return res.status(413).json({ error: error.message });
    }
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      return res.status(504).json({ error: 'The request took too long to complete. Please try again.' });
    }

    console.error('SIWESPath AI request failed:', error?.message || 'unknown error');
    return res.status(502).json({ error: error.message || 'AI assistance failed. Your original records are unchanged.' });
  }
}
