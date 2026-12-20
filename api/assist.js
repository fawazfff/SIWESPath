export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Sign in to use logbook assistance.' });
  const identity = await fetch('https://ujeyybdabqudzgvjbpiv.supabase.co/auth/v1/user', {
    headers: { Authorization: auth, apikey: 'sb_publishable_v84EX2-GWRA35mL367rY_A_LHFGJ59M' }
  });
  if (!identity.ok) return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'AI assistance is not configured yet. You can still write and save entries manually.' });
  const rawInput = typeof req.body?.rawInput === 'string' ? req.body.rawInput.trim() : '';
  if (!rawInput || rawInput.length > 5000) return res.status(400).json({ error: 'Enter a note between 1 and 5,000 characters.' });
  const prompt = `You help Nigerian SIWES students turn their own notes into clear logbook language. Do not add tasks, tools, skills, results, dates, or facts not present in the note. If the note is too vague to formalise truthfully, return a short clarification_question and leave formal_entry empty. Return JSON only with keys formal_entry, clarification_question, tools, skills. tools and skills must contain only items explicitly named in the note, otherwise empty arrays. Use clear professional English without exaggeration.\nStudent note:\n${rawInput}`;
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } })
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ error: 'The AI service could not process this note. Please try again or write it manually.' });
    const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    let parsed;
    try { parsed = JSON.parse(text); } catch { return res.status(502).json({ error: 'The AI returned an unreadable response. Please try again.' }); }
    return res.status(200).json({
      formal_entry: typeof parsed.formal_entry === 'string' ? parsed.formal_entry : '',
      clarification_question: typeof parsed.clarification_question === 'string' ? parsed.clarification_question : '',
      tools: Array.isArray(parsed.tools) ? parsed.tools.filter(x => typeof x === 'string') : [],
      skills: Array.isArray(parsed.skills) ? parsed.skills.filter(x => typeof x === 'string') : []
    });
  } catch {
    return res.status(500).json({ error: 'Could not reach the AI service. Your original note is unchanged.' });
  }
}