// SIWESPath discovery features: application seasons, company directory,
// curated programmes, aptitude practice, CV builder and mentors.
// Data files under /data are factual seed records; always confirm on the
// employer page before applying. No contact details are invented here.
const cache = {};
async function loadJson(path) {
  if (!cache[path]) cache[path] = fetch(path).then(r => { if (!r.ok) throw new Error('Could not load ' + path); return r.json(); });
  return cache[path];
}
export function daysUntil(dateStr, now = new Date()) {
  if (!dateStr) return null;
  const end = new Date(String(dateStr).slice(0, 10) + 'T23:59:59');
  if (Number.isNaN(end.getTime())) return null;
  return Math.ceil((end - now) / 86400000);
}
export function countdownChip(esc, dateStr) {
  const d = daysUntil(dateStr);
  if (d === null) return '';
  if (d < 0) return '<span class="deadline-chip closed">Closed ' + esc(String(dateStr).slice(0, 10)) + '</span>';
  const label = d === 0 ? 'Closes today' : d === 1 ? 'Closes tomorrow' : 'Closes in ' + d + ' days';
  return '<span class="deadline-chip' + (d <= 3 ? ' urgent' : d <= 14 ? ' soon' : '') + '">' + label + '</span>';
}
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function makeFeatures(H) {
  const { esc, shell, render, supabase, userNow, getStudentProfile, fmt, safeUrl, msg } = H;

  function programmeCard(p) {
    const apply = safeUrl(p.apply_url);
    const CAT = { siwes: 'SIWES / student', graduate: 'Graduate internship', trainee: 'Graduate trainee', nysc: 'NYSC' };
    return '<article class="placement-row"><div class="placement-meta"><span>' + esc(CAT[p.category] || 'SIWES / student') + '</span><span>' + esc(p.location || 'Nigeria') + '</span>' + (p.verified === false ? '<span>From a job site. Check the company page first</span>' : '<span>Company page</span>') + '<span>' + esc(p.status_label || p.status) + '</span>' + (p.paid ? '<span>Paid</span>' : '') + '</div>' +
      '<h3>' + esc(p.company) + '</h3><p class="placement-role"><b>' + esc(p.role) + '</b></p>' +
      (p.eligibility ? '<p><b>Who can apply:</b> ' + esc(p.eligibility) + '</p>' : '') +
      '<div class="placement-details"><span><b>Stipend:</b> ' + esc(p.stipend || 'Not stated') + '</span>' +
      (p.levels?.length ? '<span><b>Levels:</b> ' + p.levels.map(l => l + 'L').join(', ') + '</span>' : '') +
      (p.closing_date ? '<span><b>Deadline:</b> ' + fmt(p.closing_date) + '</span>' : '<span><b>Deadline:</b> Not published, check employer page</span>') + (p.last_checked ? '<span><b>Last checked:</b> ' + fmt(p.last_checked) + '</span>' : '') + '</div>' +
      '<div class="placement-actions">' + countdownChip(esc, p.closing_date) +
      ((apply && p.status === 'open') ? '<a class="text-link" href="' + esc(apply) + '" target="_blank" rel="noopener noreferrer">See how to apply ↗</a>' : (p.status !== 'open' ? '<a class="text-link" href="/seasons" data-link>See when it opens again ↗</a>' : '')) +
      '<a class="text-link" href="/application-kit?organisation=' + encodeURIComponent(p.company) + '&role=' + encodeURIComponent(p.role) + '" data-link>Prepare application ↗</a>' +
      '<button class="btn light remind-btn" type="button" data-remind="' + esc(p.company) + '">Save to my list</button></div></article>';
  }
  function bindReminders(root = document) {
    root.querySelectorAll('[data-remind]').forEach(b => b.onclick = () => {
      let saved = []; try { saved = JSON.parse(localStorage.getItem('siwespath-reminders') || '[]'); } catch {}
      if (!saved.includes(b.dataset.remind)) saved.push(b.dataset.remind);
      try { localStorage.setItem('siwespath-reminders', JSON.stringify(saved)); } catch {}
      b.textContent = 'Saved on this phone ✓'; b.disabled = true;
    });
  }

  // Curated programmes section injected into the placements page.
  async function curatedSection() {
    const host = document.querySelector('#curated-programmes');
    if (!host) return;
    try {
      const [verifiedProgrammes, leads] = await Promise.all([loadJson('/data/programmes.json'), loadJson('/data/graduate-leads.json').catch(() => [])]);
      const programmes = [...verifiedProgrammes, ...leads];
      const paint = filter => {
        let rows = programmes.slice();
        if (['siwes','graduate','trainee','nysc'].includes(filter)) rows = rows.filter(p => (p.category || 'siwes') === filter);
        if (filter === 'graduates') rows = rows.filter(p => ['graduate','trainee','nysc'].includes(p.category));
        if (filter === 'open') rows = rows.filter(p => p.status === 'open' && p.verified !== false);
        if (filter === 'paid') rows = rows.filter(p => p.paid);
        if (filter === 'closing') rows = rows.filter(p => { const d = daysUntil(p.closing_date); return d !== null && d >= 0 && d <= 30; })
          .sort((a, b) => a.closing_date.localeCompare(b.closing_date));
        host.querySelector('#curated-list').innerHTML = rows.length
          ? '<div class="placement-list">' + rows.map(programmeCard).join('') + '</div>'
          : '<div class="empty-state"><b>Nothing here right now.</b><p>Try another filter above, or see when applications usually open.</p><a class="btn coral" href="/seasons" data-link>When to apply</a></div>';
        bindReminders(host);
      };
      const requested = new URLSearchParams(location.search).get('cat');
      const initialFilter = ['siwes','graduates','graduate','trainee','nysc','open','paid','closing'].includes(requested) ? requested : 'all';
      host.innerHTML = '<h2>SIWES and graduate programmes</h2><p class="form-note">SIWESPath now covers SIWES placements, graduate internships, graduate trainee programmes and NYSC roles. Programmes marked Company page link straight to the company. Ones marked From a job site need a check on the company page before you apply. Never pay anyone for a placement. Read the guides: <a href="/guides/graduate-internships-nigeria">graduate internships in Nigeria</a> and <a href="/guides/graduate-trainee-programmes-nigeria">graduate trainee programmes in Nigeria</a>.</p>' +
        '<div class="chip-row" role="group" aria-label="Programme filters">' +
        [['all', 'All'], ['siwes', 'SIWES'], ['graduates', 'Graduate programmes'], ['graduate', 'Graduate internships'], ['trainee', 'Graduate trainee'], ['nysc', 'NYSC'], ['open', 'Open now'], ['paid', 'Paid'], ['closing', 'Closing in 30 days']].map(([k, label], i) =>
          '<button type="button" aria-pressed="' + (k === initialFilter) + '" class="btn light chip-btn' + (k === initialFilter ? ' active' : '') + '" data-filter="' + k + '">' + label + '</button>').join('') + '</div><div id="curated-list"></div>';
      host.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => {
        host.querySelectorAll('[data-filter]').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', String(x === b)); });
        paint(b.dataset.filter);
      });
      paint(initialFilter);
    } catch { host.innerHTML = '<h2>SIWES and graduate programmes</h2>' + msg('Programmes could not load. Please refresh.', true); }
  }

  async function seasonsPage() {
    const [seasons, programmes, leads] = await Promise.all([loadJson('/data/seasons.json'), loadJson('/data/programmes.json'), loadJson('/data/graduate-leads.json').catch(() => [])]);
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const thisMonth = new Date().getMonth();
    const closing = [...programmes, ...leads].filter(p => { const d = daysUntil(p.closing_date); return d !== null && d >= 0; })
      .sort((a, b) => a.closing_date.localeCompare(b.closing_date));
    const ordered = months.map((m,i)=>i).slice(thisMonth).concat(months.map((m,i)=>i).slice(0,thisMonth));
    const emptyMonths = [];
    const byMonth = ordered.map(i => {
      const m = months[i];
      const entries = seasons.filter(s => s.month_index === i);
      if (!entries.length) { emptyMonths.push(m); return ''; }
      return '<article class="season-card' + (i === thisMonth ? ' current' : '') + '"><h3>' + m + (i === thisMonth ? ' <span class="deadline-chip soon">This month</span>' : '') + '</h3>' +
        entries.map(s => '<div class="season-entry"><b>' + esc(s.programme) + '</b><p>' + esc(s.note) + '</p><button class="btn light remind-btn" type="button" data-remind="' + esc(s.programme) + '">Save to my list</button></div>').join('') + '</article>';
    }).join('') + (emptyMonths.length ? '<p class="form-note">No tracked applications usually open in: ' + emptyMonths.join(', ') + '.</p>' : '');
    render(shell('When to apply', 'When applications usually open.', 'Big companies open SIWES and graduate applications only at certain times of year. Miss it and you may wait months. This page shows those times, from past rounds. Always check the company page for this year.',
      '<section class="discovery-section"><h2>Closing soon</h2><p class="form-note">Only programmes with a real closing date are here. We do not guess dates.</p>' +
      (closing.length ? '<div class="placement-list">' + closing.map(programmeCard).join('') + '</div>' : '<div class="empty-state"><b>No closing dates right now.</b><p>See all open programmes instead.</p><a class="btn coral" href="/placements" data-link>See placements</a></div>') + '</section>' +
      '<section class="discovery-section"><h2>When applications usually open</h2><div class="season-grid">' + byMonth + '</div>' +
      '<p class="form-note">Graduate trainee rounds (banks, Dangote, Nigerian Bottling Company and others) are listed on the placements page under Graduate trainee. We only add a month here when a past round gives us a real season to point to.</p><nav class="top-quick-links" aria-label="Guides and tools"><a href="/placements" data-link>Open programmes</a><a href="/directory" data-link>Company directory</a><a href="/guides/graduate-internships-nigeria">Graduate internships</a><a href="/guides/graduate-trainee-programmes-nigeria">Graduate trainee programmes</a><a href="/guides/when-to-start-applying-for-siwes">When to start applying</a><a href="/guides">All SIWES guides</a></nav><p class="form-note">Save to my list only saves on this phone. It does not send a reminder yet, so check this page at the start of each month. Get your placement letter and CV ready before applications open.</p></section>'));
    bindReminders();
  }

  async function directoryPage() {
    render(shell('Companies', 'Companies that take SIWES students and graduates.', 'Search by company, city, state or course. It is free. A company here has taken students before. It does not mean a space is open today, so check before you travel.',
      '<div class="discovery-toolbar"><form id="dir-form" class="discovery-search-form">' +
      '<label class="app-field"><span>Search company, city or course</span><input id="dir-q" type="search" placeholder="e.g. Julius Berger, Ikeja, civil"></label>' +
      '<label class="app-field"><span>State</span><select id="dir-state"><option value="">All states</option></select></label>' +
      '<label class="app-field"><span>Course area</span><select id="dir-course"><option value="">All courses</option></select></label>' +
      '<div class="discovery-search-actions"><button class="btn coral" type="submit">Search companies</button></div></form></div>' +
      '<nav class="top-quick-links" aria-label="Guides and tools"><a href="/placements" data-link>Open programmes</a><a href="/guides">SIWES guides by state and course</a><a href="/guides/companies-that-accept-siwes-students-lagos">SIWES companies in Lagos</a><a href="/seasons" data-link>When applications open</a></nav>' + '<p class="form-note">Before you visit a company: take your school placement letter, CV, student ID and passport photos. Ask for HR or the training unit. Most companies here are engineering companies so far.</p><div id="dir-status" class="form-note" aria-live="polite">Loading companies…</div><div id="dir-results"></div>'));
    let seed = [], existing = [];
    try { seed = await loadJson('/data/directory-seed.json'); } catch {}
    try {
      const { data } = await supabase.from('itf_employer_directory')
        .select('organisation,address,state,contact_phone,contact_email,business_line,courses,official_url,application_url').limit(500);
      existing = (data || []).map(x => ({ company: x.organisation, course_area: x.courses || x.business_line || '', city: '', state: x.state || '', address: x.address || '', email: x.contact_email, phone: x.contact_phone, url: x.application_url || x.official_url }));
    } catch {}
    const seen = new Set(); const all = [];
    for (const row of [...existing, ...seed]) {
      const key = norm(row.company) + '|' + norm(row.state);
      if (!row.company || seen.has(key)) continue;
      seen.add(key); all.push(row);
    }
    all.sort((a, b) => a.company.localeCompare(b.company));
    const states = [...new Set(all.map(x => x.state).filter(Boolean))].sort();
    const courses = [...new Set(all.map(x => x.course_area).filter(Boolean))].sort();
    document.querySelector('#dir-state').innerHTML = '<option value="">All states</option>' + states.map(s => '<option>' + esc(s) + '</option>').join('');
    document.querySelector('#dir-course').innerHTML = '<option value="">All courses</option>' + courses.map(s => '<option>' + esc(s) + '</option>').join('');
    const PAGE = 25; let page = 0, filtered = all;
    const paint = () => {
      const rows = filtered.slice(page * PAGE, page * PAGE + PAGE);
      document.querySelector('#dir-status').textContent = all.length === 0 ? 'Companies could not load. Check your internet and refresh.' : filtered.length + ' companies match. Showing ' + rows.length + ' on page ' + (page + 1) + '.';
      document.querySelector('#dir-results').innerHTML = (rows.length ? '<div class="placement-list">' + rows.map(x =>
        '<article class="placement-row"><div class="placement-meta"><span>' + esc(x.course_area || 'Course not stated') + '</span><span>' + esc(x.state || '') + '</span></div><h3>' + esc(x.company) + '</h3>' +
        '<p>' + esc([x.address, x.city].filter(Boolean).join(', ') || 'Address not listed') + '</p>' +
        '<div class="placement-actions">' +
        (x.url && safeUrl(x.url) ? '<a class="text-link" href="' + esc(safeUrl(x.url)) + '" target="_blank" rel="noopener noreferrer">Application / website ↗</a>' : '') +
        (x.email ? '<a class="text-link" href="mailto:' + esc(x.email) + '?subject=' + encodeURIComponent('SIWES placement enquiry') + '">Email organisation ↗</a>' : '') +
        (x.phone ? '<a class="text-link" href="tel:' + esc(String(x.phone).replace(/[^+0-9]/g, '')) + '">Call organisation ↗</a>' : '') +
        '<a class="text-link" href="/application-kit?organisation=' + encodeURIComponent(x.company) + '" data-link>Draft an enquiry ↗</a></div>' +
        '</article>').join('') + '</div>'
        : '<div class="empty-state"><b>No companies match your search.</b><p>Try a shorter name, another state, or clear the course filter.</p></div>') +
        '<div class="directory-pagination"><span class="form-note">Page ' + (page + 1) + ' of ' + Math.max(1, Math.ceil(filtered.length / PAGE)) + '</span><div>' +
        '<button id="dir-prev" class="btn light" type="button" ' + (page === 0 ? 'disabled' : '') + '>Previous</button> ' +
        '<button id="dir-next" class="btn light" type="button" ' + ((page + 1) * PAGE >= filtered.length ? 'disabled' : '') + '>Next</button></div></div>';
      const prev = document.querySelector('#dir-prev'), next = document.querySelector('#dir-next');
      if (prev) prev.onclick = () => { page--; paint(); window.scrollTo(0, 0); };
      if (next) next.onclick = () => { page++; paint(); window.scrollTo(0, 0); };
    };
    const apply = () => {
      const q = norm(document.querySelector('#dir-q').value);
      const st = document.querySelector('#dir-state').value, cr = document.querySelector('#dir-course').value;
      filtered = all.filter(x => (!q || norm(x.company + ' ' + x.city + ' ' + x.address + ' ' + x.course_area + ' ' + x.state).includes(q)) && (!st || x.state === st) && (!cr || x.course_area === cr));
      page = 0; paint();
    };
    document.querySelector('#dir-form').onsubmit = e => { e.preventDefault(); apply(); };
    document.querySelector('#dir-q').addEventListener('input', apply);
    document.querySelector('#dir-state').onchange = apply;
    document.querySelector('#dir-course').onchange = apply;
    paint();
  }

  // ---- Aptitude practice: original questions, generated numerical variants ----
  function numericalQuestions() {
    const qs = [];
    const table = [['Lagos', 420, 510], ['Abuja', 260, 286], ['Port Harcourt', 180, 171], ['Kano', 140, 154]];
    qs.push({ q: 'A training centre recorded applicants: ' + table.map(r => r[0] + ' ' + r[1] + ' in 2025 and ' + r[2] + ' in 2026').join('; ') + '. Which city had the largest percentage increase?', options: ['Lagos', 'Abuja', 'Port Harcourt', 'Kano'], answer: 0, why: 'Lagos rose 90/420 = 21.4%. Abuja 10%, Kano 10%, Port Harcourt fell.' });
    qs.push({ q: 'Total applicants across the four cities in 2026?', options: ['1,021', '1,121', '1,211', '1,000'], answer: 1, why: '510 + 286 + 171 + 154 = 1,121.' });
    for (const [price, pct] of [[80000, 15], [45000, 20], [120000, 12.5], [60000, 7.5]]) {
      const off = price * pct / 100;
      qs.push({ q: 'A laptop costs ₦' + price.toLocaleString() + '. A student discount of ' + pct + '% applies. What do you pay?', options: ['₦' + (price - off).toLocaleString(), '₦' + (price - off / 2).toLocaleString(), '₦' + off.toLocaleString(), '₦' + (price + off).toLocaleString()], answer: 0, why: pct + '% of ₦' + price.toLocaleString() + ' is ₦' + off.toLocaleString() + ', so you pay ₦' + (price - off).toLocaleString() + '.' });
    }
    qs.push({ q: 'A pump fills a 900-litre tank in 45 minutes. At the same rate, how long for 1,400 litres?', options: ['60 minutes', '70 minutes', '75 minutes', '90 minutes'], answer: 1, why: 'Rate is 20 litres per minute. 1,400 / 20 = 70 minutes.' });
    qs.push({ q: 'In a class of 240 students, 3 in 8 got SIWES placements in Lagos. How many is that?', options: ['80', '90', '100', '120'], answer: 1, why: '240 × 3/8 = 90.' });
    qs.push({ q: 'A stipend rises from ₦50,000 to ₦62,500. Percentage increase?', options: ['20%', '25%', '12.5%', '30%'], answer: 1, why: 'Increase 12,500 on 50,000 = 25%.' });
    qs.push({ q: 'Average of 14, 18, 22 and 26?', options: ['19', '20', '21', '22'], answer: 1, why: 'Sum 80, divided by 4 = 20.' });
    return qs;
  }
  const verbalQuestions = [
    ['A refinery takes 40 SIWES students each year. Half study chemical engineering. The rest are split equally between mechanical and electrical engineering. No other courses are accepted.', 'Ten mechanical engineering students are taken each year.', 'True', 'Half of 40 is 20 chemical. The remaining 20 split equally gives 10 mechanical.'],
    ['A refinery takes 40 SIWES students each year. Half study chemical engineering. The rest are split equally between mechanical and electrical engineering. No other courses are accepted.', 'Computer science students can apply if their CGPA is high.', 'False', 'The passage says no other courses are accepted.'],
    ['A refinery takes 40 SIWES students each year. Half study chemical engineering. The rest are split equally between mechanical and electrical engineering. No other courses are accepted.', 'The refinery pays a monthly stipend.', 'Cannot say', 'The passage says nothing about pay.'],
    ['Applications for the March batch close on 31 January. Late applications are not read. Shortlisted students are emailed within three weeks of the closing date.', 'A student who applies on 2 February can still be shortlisted.', 'False', 'Late applications are not read, and 2 February is after 31 January.'],
    ['Applications for the March batch close on 31 January. Late applications are not read. Shortlisted students are emailed within three weeks of the closing date.', 'Every shortlisted student hears back before the end of February.', 'True', 'Three weeks after 31 January is 21 February, before month end.'],
    ['Applications for the March batch close on 31 January. Late applications are not read. Shortlisted students are emailed within three weeks of the closing date.', 'Most applicants are shortlisted.', 'Cannot say', 'No numbers are given.'],
    ['A factory runs three shifts. Night shift workers receive a transport allowance. Day shift workers do not. SIWES students only work day shifts.', 'SIWES students at this factory receive a transport allowance.', 'False', 'Only night shift gets it, and students work days only.'],
    ['A factory runs three shifts. Night shift workers receive a transport allowance. Day shift workers do not. SIWES students only work day shifts.', 'Some factory workers receive a transport allowance.', 'True', 'Night shift workers do.'],
    ['A factory runs three shifts. Night shift workers receive a transport allowance. Day shift workers do not. SIWES students only work day shifts.', 'The factory prefers students from nearby schools.', 'Cannot say', 'Not mentioned.'],
    ['To apply, students need a placement letter from their school and a CGPA of at least 3.0. A cover letter is optional.', 'A student with a CGPA of 2.8 and a placement letter meets the requirements.', 'False', 'CGPA must be at least 3.0.']
  ].map(([passage, statement, answer, why]) => ({ q: passage + '\n\nStatement: ' + statement, options: ['True', 'False', 'Cannot say'], answer: ['True', 'False', 'Cannot say'].indexOf(answer), why }));
  const abstractQuestions = [
    ['2, 6, 12, 20, 30, ?', ['36', '40', '42', '44'], 2, 'Differences rise by 2 each time: +4, +6, +8, +10, so next +12 = 42.'],
    ['81, 27, 9, 3, ?', ['1', '2', '0', '6'], 0, 'Each term divides by 3.'],
    ['A, C, F, J, O, ?', ['S', 'T', 'U', 'R'], 2, 'Gaps grow: +2, +3, +4, +5, so next +6 from O is U.'],
    ['5, 10, 20, 40, ?', ['60', '70', '80', '100'], 2, 'Doubling each time.'],
    ['1, 4, 9, 16, 25, ?', ['30', '36', '49', '32'], 1, 'Square numbers: 6 squared is 36.'],
    ['100, 95, 85, 70, 50, ?', ['25', '30', '35', '40'], 0, 'Subtract 5, 10, 15, 20, then 25.'],
    ['3, 3, 6, 18, 72, ?', ['144', '216', '288', '360'], 3, 'Multiply by 1, 2, 3, 4, then 5: 72 × 5 = 360.'],
    ['Z, X, V, T, ?', ['S', 'R', 'Q', 'P'], 1, 'Back two letters each time.'],
    ['7, 14, 28, 56, ?', ['84', '98', '112', '120'], 2, 'Doubling each time.'],
    ['4, 9, 19, 39, 79, ?', ['119', '139', '159', '160'], 2, 'Double then add 1 each time: 79 × 2 + 1 = 159.']
  ].map(([q, options, answer, why]) => ({ q: 'What comes next in the sequence?\n\n' + q, options, answer, why }));

  function prepPage() {
    const modes = {
      numerical: { label: 'Numerical reasoning', minutes: 10, questions: numericalQuestions },
      verbal: { label: 'Verbal reasoning (True / False / Cannot say)', minutes: 10, questions: () => verbalQuestions },
      abstract: { label: 'Abstract reasoning (sequences)', minutes: 10, questions: () => abstractQuestions }
    };
    render(shell('Test prep', 'Practise before the real test.', 'Big companies often test you before they pick SIWES students. Practise here first. Pick a section below. Each set is 10 questions in 10 minutes, with answers explained after.',
      '<section class="discovery-section"><h2>Start now</h2><p class="form-note">Pick a section. You get a ready screen first, so the timer does not start by surprise. You can skip a question and go back.</p><div class="chip-row">' + Object.entries(modes).map(([k, m]) => '<button type="button" class="btn coral" data-mode="' + k + '">' + esc(m.label) + '</button>').join('') + '</div><div id="prep-host"></div></section>' + '<section class="discovery-section"><h2>What the real tests look like</h2>' +
      '<div class="step-list">' +
      '<article class="step-card"><span>Chevron</span><h3>Dragnet format</h3><p>Chevron uses Dragnet, a test company. You take the test at home on your laptop, with your camera on. Three sections, about one minute per question: numbers (20 questions), words (20) and patterns (16).</p></article>' +
      '<article class="step-card"><span>Shell</span><h3>Online assessment</h3><p>Shell does not publish its test. Past applicants say it starts online, with problem solving and thinking questions. Engineering students may also get machine and movement questions. Interview comes after.</p></article>' +
      '<article class="step-card"><span>Strategy</span><h3>How to prepare</h3><p>Do one question per minute. For word questions, use only what the passage says. For number questions, read the table first. Skip a hard one and come back if time is left.</p></article></div></section>' +
      '<p class="form-note">Your answers are scored on this phone only. Nothing is sent anywhere.</p>'));
    const host = document.querySelector('#prep-host');
    document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
      const mode = modes[b.dataset.mode];
      const questions = mode.questions();
      let i = 0, seconds = mode.minutes * 60, timer = null;
      const answers = new Array(questions.length).fill(null);
      const finish = () => {
        clearInterval(timer);
        const score = questions.filter((q, n) => answers[n] === q.answer).length;
        host.innerHTML = '<div class="workbench"><h3>You scored ' + score + ' / ' + questions.length + '</h3><p>' +
          (score >= 8 ? 'Strong. Keep the pace and try another section.' : score >= 5 ? 'Getting there. Read the explanations below, then retry.' : 'This is what practice is for. Read each explanation, then try again.') + '</p>' +
          '<div class="chip-row"><button type="button" class="btn coral" onclick="location.reload()">Try another section</button></div>' + questions.map((q, n) => '<div class="prep-review"><b>' + (n + 1) + '. ' + (answers[n] === q.answer ? 'Correct' : 'Not quite') + '</b><p>' + esc(q.q).replace(/\n/g, '<br>') + '</p><p>Answer: <b>' + esc(q.options[q.answer]) + '</b>' + (answers[n] !== null && answers[n] !== q.answer ? ' · You chose: ' + esc(q.options[answers[n]]) : answers[n] === null ? ' · You skipped this' : '') + '</p><p class="muted">' + esc(q.why) + '</p></div>').join('') + '</div>';
        window.scrollTo(0, host.offsetTop - 90);
      };
      const paint = () => {
        const q = questions[i];
        host.innerHTML = '<div class="workbench"><div class="prep-head"><b>' + esc(mode.label) + '</b><span>Question ' + (i + 1) + ' of ' + questions.length + '</span><span id="prep-timer" class="deadline-chip soon"></span></div>' +
          '<p class="prep-question">' + esc(q.q).replace(/\n/g, '<br>') + '</p><div class="prep-options">' +
          q.options.map((o, n) => '<button type="button" aria-pressed="' + (answers[i] === n) + '" class="btn light prep-option' + (answers[i] === n ? ' active' : '') + '" data-opt="' + n + '">' + esc(o) + '</button>').join('') + '</div>' +
          '<div class="prep-nav"><button type="button" class="btn light" id="prep-back" ' + (i === 0 ? 'disabled' : '') + '>Back</button>' +
          (i < questions.length - 1 ? '<button type="button" class="btn coral" id="prep-next">Next ↗</button>' : '<button type="button" class="btn coral" id="prep-finish">Finish and score ↗</button>') + '</div></div>';
        const tick = () => { const el = document.querySelector('#prep-timer'); if (el) el.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + ' left'; };
        tick();
        host.querySelectorAll('[data-opt]').forEach(o => o.onclick = () => { answers[i] = Number(o.dataset.opt); host.querySelectorAll('[data-opt]').forEach(x=>{x.classList.toggle('active',x===o);x.setAttribute('aria-pressed',String(x===o));}); });
        const back = host.querySelector('#prep-back'); if (back) back.onclick = () => { i--; paint(); };
        const next = host.querySelector('#prep-next'); if (next) next.onclick = () => { i++; paint(); };
        const fin = host.querySelector('#prep-finish'); if (fin) fin.onclick = finish;
      };
      host.innerHTML = '<div class="workbench"><h3>' + esc(mode.label) + '</h3><p>10 questions. 10 minutes. The timer starts when you tap Start.</p><button type="button" class="btn coral" id="prep-start">Start</button></div>';
      host.querySelector('#prep-start').onclick = () => {
      timer = setInterval(() => { seconds--; if (seconds <= 0) { finish(); return; } const el = document.querySelector('#prep-timer'); if (el) el.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + ' left'; }, 1000);
      paint();
      };
      window.scrollTo(0, host.offsetTop - 90);
    });
  }

  async function cvPage() {
    const user = await userNow();
    const profile = user ? await getStudentProfile(user.id).catch(() => ({})) : {};
    const v = k => esc(profile[k] || '');
    render(shell('CV builder', 'Make a clean one-page CV.', 'Fill in what you have. We check what is missing and build a tidy CV you can print or save as PDF. We never invent experience for you.',
      '<div class="content-grid"><form id="cv-form" class="workbench app-form"><h3>Your details</h3>' +
      [['Full name', 'full_name', v('full_name')], ['Email', 'email', esc(user?.email || '')], ['Phone / WhatsApp', 'phone', v('phone')],
       ['Institution', 'institution', v('institution')], ['Course of study', 'course', v('course_of_study')], ['Level (e.g. 300)', 'level', v('level')],
       ['CGPA with scale (optional, e.g. 3.8/5.0)', 'cgpa', v('cgpa')], ['State you live in (optional)', 'state', v('state')]].map(([label, name, value]) =>
        '<label class="app-field"><span>' + label + '</span><input name="' + name + '" value="' + value + '"' + (name==='email'?' type="email" autocomplete="email"':name==='phone'?' type="tel" autocomplete="tel"':name==='full_name'?' autocomplete="name"':'') + '></label>').join('') +
      '<label class="app-field"><span>Skills (comma separated)</span><textarea name="skills" rows="2" placeholder="e.g. Excel, Python, AutoCAD, report writing"></textarea></label>' +
      '<label class="app-field"><span>Experience or projects (one per line, only what is true)</span><textarea name="experience" rows="4" placeholder="e.g. Built a class attendance spreadsheet used by 40 students"></textarea></label>' +
      '<label class="app-field"><span>What you want to learn (2 lines)</span><textarea name="objective" rows="2" placeholder="e.g. I want practical experience in network support and to learn how a real IT team works."></textarea></label>' +
      '<div class="prep-nav"><button class="btn coral" type="submit">Build my CV ↗</button><button class="btn light" type="button" id="cv-print" disabled>Build first, then print</button></div><div id="cv-feedback"></div></form>' +
      '<div><div id="cv-score"></div><div id="cv-preview" class="cv-preview"><p class="muted">Your CV preview will appear here.</p></div></div></div>'));
    document.querySelector('#cv-form').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const get = k => String(fd.get(k) || '').trim();
      const checks = [['full_name', 'name'], ['email', 'email'], ['phone', 'phone'], ['institution', 'institution'], ['course', 'course'], ['level', 'level'], ['skills', 'skills'], ['experience', 'experience or projects'], ['objective', 'SIWES objective']];
      const missing = checks.filter(([k]) => !get(k)).map(([, label]) => label);
      const score = Math.round((checks.length - missing.length) / checks.length * 100);
      document.querySelector('#cv-score').innerHTML = '<div class="workbench"><h3>Completeness: ' + score + '%</h3><p>' +
        (missing.length ? 'Still missing: ' + esc(missing.join(', ')) + '. A CV with gaps is fine, a CV with invented experience is not.' : 'Complete. Review every line before you send it anywhere.') + '</p></div>';
      const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
      document.querySelector('#cv-preview').innerHTML =
        '<h2>' + esc(get('full_name') || 'Your name') + '</h2><p class="cv-contact">' + esc([get('email'), get('phone'), get('state')].filter(Boolean).join(' · ')) + '</p>' +
        (get('objective') ? '<h4>Objective</h4><p>' + esc(get('objective')) + '</p>' : '') +
        '<h4>Education</h4><p>' + esc([get('course'), get('institution')].filter(Boolean).join(', ')) + (get('level') ? ' · ' + esc(String(get('level')).replace(/l$/i,'')) + ' level' : '') + (get('cgpa') ? ' · CGPA ' + esc(get('cgpa')) : '') + '</p>' +
        (get('skills') ? '<h4>Skills</h4><p>' + esc(get('skills')) + '</p>' : '') +
        (get('experience') ? '<h4>Experience and projects</h4><ul>' + lines(get('experience')).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
        '<p class="cv-foot">Available for SIWES industrial training. Placement letter available on request.</p>';
      const printBtn=document.querySelector('#cv-print'); printBtn.disabled=false; printBtn.textContent='Print / save PDF'; document.querySelector('#cv-preview').scrollIntoView({behavior:'smooth',block:'start'});
    };
    document.querySelector('#cv-print').onclick = () => {
      const w = window.open('', '_blank');
      if (!w) { document.querySelector('#cv-feedback').innerHTML = msg('Your browser blocked the print window. Allow pop-ups for this site, then try again.', true); return; }
      w.document.write('<html><head><title>CV</title><style>body{font-family:Georgia,serif;max-width:700px;margin:40px auto;color:#17181c;line-height:1.6}h2{font-size:30px;margin:0}h4{text-transform:uppercase;letter-spacing:.12em;font-size:12px;border-bottom:1px solid #ccc;padding-bottom:4px;margin:24px 0 8px}.cv-contact{color:#555}.cv-foot{margin-top:28px;color:#555;font-size:13px}</style></head><body>' + document.querySelector('#cv-preview').innerHTML + '</body></html>');
      w.document.close(); w.focus(); w.print();
    };
  }

  function mentorsPage() {
    render(shell('Mentors', 'Mentors are coming soon.', 'We are finding past SIWES students to help you: people who got placements, sat the tests and finished their logbooks. No fake profiles. When mentors are checked, they will show on this page. Join the list now.',
      '<div class="step-list">' +
      '<article class="step-card"><span>For students</span><h3>Ask for a mentor</h3><p>Tell us your course, where you want to train and what you are stuck on: finding a placement, aptitude tests, interviews or your logbook. We match you when a suitable mentor is available.</p><a class="text-link" href="mailto:fawazsibrahim@gmail.com?subject=' + encodeURIComponent('SIWESPath mentor request') + '&body=' + encodeURIComponent('Name:\nCourse and level:\nInstitution:\nWhere I want to train:\nWhat I need help with:') + '">Request a mentor by email ↗</a><p class="form-note">No email app? Write to fawazsibrahim@gmail.com. We read every message and reply when a mentor matches.</p></article>' +
      '<article class="step-card"><span>For past students</span><h3>Become a mentor</h3><p>Finished SIWES in the last three years? Thirty minutes of your experience can save a student months of guessing. Tell us where you trained and what you can help with.</p><a class="text-link" href="mailto:fawazsibrahim@gmail.com?subject=' + encodeURIComponent('I want to mentor on SIWESPath') + '&body=' + encodeURIComponent('Name:\nWhere I did SIWES:\nCourse:\nWhat I can help with:\nAvailability:') + '">Volunteer as a mentor ↗</a><p class="form-note">Or write to fawazsibrahim@gmail.com.</p></article>' +
      '<article class="step-card"><span>Stay safe</span><h3>How it will work</h3><p>Free 30-minute sessions, matched by course and industry. Mentors are verified past students, sessions are for guidance only, and nobody can sell you a placement. Anyone asking for money for a placement is not from SIWESPath.</p></article></div>'));
  }

  return { seasonsPage, directoryPage, prepPage, cvPage, mentorsPage, curatedSection, countdownChip: dateStr => countdownChip(esc, dateStr) };
}
