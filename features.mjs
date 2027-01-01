const skeletonCards=(label)=>'<p class="loading-note" aria-live="polite">'+label+'</p><div aria-hidden="true">'+'<div class="skeleton-card"><div class="skeleton-line short"></div><div class="skeleton-line mid"></div><div class="skeleton-line"></div></div>'.repeat(3)+'</div>';
// SIWESPath discovery features: application seasons, company directory,
// curated programmes, aptitude practice, CV builder and mentors.
// Data files under /data are factual seed records; always confirm on the
// employer page before applying. No contact details are invented here.
const cache = {};
async function loadJson(path) {
  if (!cache[path]) {
    cache[path] = fetch(path).then(r => { if (!r.ok) throw new Error('Could not load ' + path); return r.json(); });
    cache[path].catch(() => { delete cache[path]; });
  }
  return cache[path];
}
export function daysUntil(dateStr, now = new Date()) {
  if (!dateStr) return null;
  const m = String(dateStr).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  // Compare calendar days, not instants: closing today is 0 all day,
  // tomorrow is 1, yesterday is -1, whatever the local timezone or hour.
  const endDay = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const check = new Date(endDay);
  if (check.getUTCFullYear() !== +m[1] || check.getUTCMonth() !== +m[2] - 1 || check.getUTCDate() !== +m[3]) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((endDay - today) / 86400000);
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

  // Saved list: stored on this device only. Old entries were plain strings,
  // new entries are objects, so readSaved normalises both shapes.
  const SAVED_KEY = 'siwespath-reminders';
  function readSaved() {
    let raw = [];
    try { raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); } catch { raw = []; }
    if (!Array.isArray(raw)) return [];
    return raw.map(x => typeof x === 'string'
      ? { id: x, label: x }
      : (x && typeof x === 'object' && !Array.isArray(x)
        ? { id: String(x.id || x.label || ''), label: String(x.label || x.id || ''), apply_url: String(x.apply_url || '') }
        : null))
      .filter(x => x && x.id && x.label);
  }
  function writeSaved(list) {
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); } catch {}
  }
  const isSaved = id => readSaved().some(x => x.id === id);
  function alertsSectionHtml() {
    const cats = [['siwes', 'SIWES'], ['graduate', 'Graduate internships'], ['trainee', 'Graduate trainee'], ['nysc', 'NYSC']];
    return '<section class="discovery-section" id="deadline-alerts"><h3>Email me before deadlines close</h3>' +
      '<p class="form-note">Free. We email you when a tracked programme is 7, 3, 1 or 0 days from its published closing date. ' +
      'First we send a confirmation link, and you are only subscribed after you tap it. Every alert has an unsubscribe link. ' +
      'Programmes with no published closing date cannot trigger an alert, so still check the employer page.</p>' +
      '<form id="alerts-form" class="app-form">' +
      '<label class="app-field"><span>Your email</span><input name="email" type="email" required autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" enterkeyhint="send" placeholder="you@example.com"></label>' +
      '<div class="chip-row" role="group" aria-label="Alert categories">' +
      cats.map(([k, label]) => '<label class="btn light chip-btn"><input type="checkbox" name="categories" value="' + k + '" checked> ' + label + '</label>').join('') + '</div>' +
      '<label class="form-note" style="display:block;margin:10px 0"><input type="checkbox" name="consent" required> Yes, email me SIWESPath deadline alerts. I can unsubscribe from any alert email.</label>' +
      '<input name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
      '<button class="btn coral" type="submit">Send my confirmation link</button>' +
      '<div id="alerts-feedback" aria-live="polite"></div></form></section>';
  }
  function wireAlerts(root = document) {
    const form = root.querySelector ? root.querySelector('#alerts-form') : null;
    if (!form || form.dataset.wired) return;
    form.dataset.wired = '1';
    form.onsubmit = async e => {
      e.preventDefault();
      const feedback = form.querySelector('#alerts-feedback');
      const fd = new FormData(form);
      const email = String(fd.get('email') || '').trim();
      const categories = fd.getAll('categories').map(String);
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      feedback.innerHTML = msg('Sending your confirmation link...');
      try {
        const response = await fetch('/api/alerts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'subscribe', email, categories, consent: fd.get('consent') === 'on', website: String(fd.get('website') || '') })
        });
        const data = await response.json().catch(() => ({}));
        if (response.status === 202) {
          feedback.innerHTML = msg('Check your email and tap the confirmation link. You are not subscribed until you confirm. Check spam too.');
          form.reset();
        } else if (response.status === 503) {
          const mailto = 'mailto:fawazsibrahim@gmail.com?subject=' + encodeURIComponent('SIWESPath deadline alerts') +
            '&body=' + encodeURIComponent('Please add me to SIWESPath deadline alerts when they switch on.\nEmail: ' + email + '\nCategories: ' + (categories.join(', ') || 'all'));
          feedback.innerHTML = msg('Deadline alerts are not switched on yet, so you are not subscribed. You can email us instead and we will add you when they start.', true) +
            '<p><a class="btn light" href="' + esc(mailto) + '">Email us to join the waiting list</a></p>';
        } else {
          feedback.innerHTML = msg(data.error || 'That did not go through. Check your email address and try again.', true);
        }
      } catch {
        feedback.innerHTML = msg('That did not go through. Check your internet and try again. You are not subscribed yet.', true);
      } finally {
        button.disabled = false;
      }
    };
  }
  function savedSectionHtml() {
    const saved = readSaved();
    const list = !saved.length
      ? '<p class="form-note">Nothing saved yet. Tap Save on any programme and it will stay here on this phone or computer.</p>'
      : '<div class="placement-list">' + saved.map(x => {
          const url = x.apply_url ? safeUrl(x.apply_url) : '';
          return '<article class="placement-row"><h3>' + esc(x.label) + '</h3><div class="placement-actions">' +
            (url ? '<a class="text-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Open saved link</a>' : '') +
            '<button class="btn light" type="button" data-remove-saved="' + esc(x.id) + '">Remove</button></div></article>';
        }).join('') + '</div>';
    return '<section class="discovery-section" id="saved-section"><h3>Saved on this device' + (saved.length ? ' (' + saved.length + ')' : '') + '</h3>' +
      '<p class="form-note">Saved here only. For email reminders, use the deadline alerts form below.</p>' + list + '</section>' + alertsSectionHtml();
  }
  function paintSaved(root = document) {
    const host = root.querySelector ? root.querySelector('#saved-programmes') : null;
    if (!host) return;
    host.innerHTML = savedSectionHtml();
    wireAlerts(host);
    host.querySelectorAll('[data-remove-saved]').forEach(b => b.onclick = () => {
      writeSaved(readSaved().filter(x => x.id !== b.dataset.removeSaved));
      syncSaveButtons(document);
      paintSaved(document);
    });
  }
  function syncSaveButtons(root = document) {
    root.querySelectorAll('[data-save-id]').forEach(b => {
      const on = isSaved(b.dataset.saveId);
      b.textContent = on ? 'Saved. Tap to remove' : 'Save to my list';
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('active', on);
    });
  }
  function bindReminders(root = document) {
    root.querySelectorAll('[data-save-id]').forEach(b => b.onclick = () => {
      const id = b.dataset.saveId;
      const saved = readSaved();
      if (saved.some(x => x.id === id)) writeSaved(saved.filter(x => x.id !== id));
      else writeSaved([...saved, { id, label: b.dataset.saveLabel || id, apply_url: b.dataset.saveUrl || '' }]);
      syncSaveButtons(document);
      paintSaved(document);
    });
    syncSaveButtons(root);
  }
  const saveButton = (id, label, url = '') =>
    '<button class="btn light remind-btn" type="button" aria-pressed="' + isSaved(id) + '" data-save-id="' + esc(id) + '" data-save-label="' + esc(label) + '" data-save-url="' + esc(url || '') + '">' + (isSaved(id) ? 'Saved. Tap to remove' : 'Save to my list') + '</button>';

  function programmeCard(p) {
    const apply = safeUrl(p.apply_url);
    const CAT = { siwes: 'SIWES / student', graduate: 'Graduate internship', trainee: 'Graduate trainee', nysc: 'NYSC' };
    const linkType = ['official', 'form', 'lead'].includes(p.link_type) ? p.link_type : (p.verified === false ? 'lead' : 'official');
    const isLead = linkType === 'lead' || p.verified === false;
    const employer = p.employer || p.company;
    const headline = isLead ? employer : p.company;
    const source = p.source || (isLead && p.company !== employer ? p.company : '');
    const days = daysUntil(p.closing_date);
    const isClosed = p.status !== 'open' || (days !== null && days < 0);
    const typeLabel = isLead
      ? 'Lead only, not verified. Check the employer page first'
      : linkType === 'form' ? 'Application form' : 'Official company page';
    const statusLabel = (days !== null && days < 0)
      ? 'Closed ' + fmt(p.closing_date)
      : (p.status_label || p.status || '');
    let applyLabel = p.link_label || '';
    if (!applyLabel) {
      if (apply && apply.startsWith('mailto:')) applyLabel = isLead ? 'Email this lead address (verify it first)' : 'Apply by email';
      else if (isLead) applyLabel = 'See the lead advert (verify first)';
      else if (linkType === 'form') applyLabel = 'Open the application form';
      else applyLabel = 'Apply on the official site';
    }
    const levels = (p.levels || []).filter(l => Number(l) > 0);
    const saveId = headline + ' | ' + p.role;
    return '<article class="placement-row"><div class="placement-meta"><span>' + esc(CAT[p.category] || 'SIWES / student') + '</span><span>' + esc(p.location || 'Nigeria') + '</span><span>' + esc(typeLabel) + '</span>' +
      (statusLabel ? '<span>' + esc(statusLabel) + '</span>' : '') + (p.paid ? '<span>Paid</span>' : '') + '</div>' +
      '<h3>' + esc(headline) + '</h3><p class="placement-role"><b>' + esc(p.role) + '</b></p>' +
      (isLead && source ? '<p class="form-note">From a job site: ' + esc(source) + '. We have not verified this on the ' + esc(employer) + ' site, so confirm it there before you share personal details. Never pay for a placement.</p>' : '') +
      (isLead && !source ? '<p class="form-note">We have not verified this link on the employer site, so confirm it there before you share personal details. Never pay for a placement.</p>' : '') +
      (p.eligibility ? '<p><b>Who can apply:</b> ' + esc(p.eligibility) + '</p>' : '') +
      '<div class="placement-details"><span><b>Stipend:</b> ' + esc(p.stipend || 'Not stated') + '</span>' +
      (levels.length ? '<span><b>Levels:</b> ' + levels.map(l => l + 'L').join(', ') + '</span>' : '') +
      (p.closing_date ? '<span><b>Deadline:</b> ' + fmt(p.closing_date) + '</span>' : '<span><b>Deadline:</b> Not published, check the employer page</span>') +
      (p.last_checked ? '<span><b>Last checked:</b> ' + fmt(p.last_checked) + '</span>' : '') + '</div>' +
      '<div class="placement-actions">' + countdownChip(esc, p.closing_date) +
      ((apply && !isClosed) ? '<a class="text-link" href="' + esc(apply) + '"' + (apply.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener noreferrer"') + '>' + esc(applyLabel) + '</a>' : '<a class="text-link" href="/seasons" data-link>See when it opens again</a>') +
      '<a class="text-link" href="/application-kit?organisation=' + encodeURIComponent(employer) + '&role=' + encodeURIComponent(p.role) + '" data-link>Prepare application</a>' +
      saveButton(saveId, headline + ': ' + p.role, isClosed ? '' : apply) + '</div></article>';
  }

  // Curated programmes section injected into the placements page.
  let curatedRun = 0;
  async function curatedSection() {
    const host = document.querySelector('#curated-programmes');
    if (!host) return;
    const run = ++curatedRun;
    const stale = () => run !== curatedRun || !document.contains(host);
    host.innerHTML = '<h2>SIWES and graduate programmes</h2><div id="saved-programmes"></div>'+skeletonCards('Loading programmes...');
    paintSaved(host);
    try {
      const [verifiedResult, leadsResult] = await Promise.allSettled([loadJson('/data/programmes.json'), loadJson('/data/graduate-leads.json')]);
      if (stale()) return; // user left, or a newer run replaced this one
      const verifiedProgrammes = verifiedResult.status === 'fulfilled' ? verifiedResult.value : [];
      const leads = leadsResult.status === 'fulfilled' ? leadsResult.value : [];
      if (!verifiedProgrammes.length && !leads.length) throw new Error('no programmes');
      const partialNote = (verifiedResult.status === 'rejected' || leadsResult.status === 'rejected')
        ? '<p class="form-note">Some programmes could not load, so this list may be incomplete. Refresh to try again.</p>' : '';
      const programmes = [...verifiedProgrammes, ...leads];
      const searchState = { q: '', state: '', course: '' };
      const initialParams = new URLSearchParams(location.search);
      searchState.q = initialParams.get('search') || '';
      searchState.state = initialParams.get('state') || '';
      searchState.course = initialParams.get('course') || '';
      const matchesSearch = p => {
        const text = norm([p.company, p.employer, p.role, p.location, p.eligibility, p.category, ...(p.tags || [])].filter(Boolean).join(' '));
        if (searchState.q && !searchState.q.toLowerCase().split(/\s+/).filter(Boolean).every(w => text.includes(norm(w)))) return false;
        if (searchState.state && !text.includes(norm(searchState.state))) return false;
        if (searchState.course && !searchState.course.toLowerCase().split(/\s+/).filter(Boolean).every(w => text.includes(norm(w)))) return false;
        return true;
      };
      let activeFilter = 'all';
      const paint = filter => {
        activeFilter = filter;
        let rows = programmes.filter(matchesSearch);
        if (['siwes','graduate','trainee','nysc'].includes(filter)) rows = rows.filter(p => (p.category || 'siwes') === filter);
        if (filter === 'graduates') rows = rows.filter(p => ['graduate','trainee','nysc'].includes(p.category));
        if (filter === 'open') rows = rows.filter(p => p.status === 'open' && p.verified !== false && p.link_type !== 'lead' && !(daysUntil(p.closing_date) < 0));
        if (filter === 'paid') rows = rows.filter(p => p.paid);
        if (filter === 'closing') rows = rows.filter(p => { const d = daysUntil(p.closing_date); return d !== null && d >= 0 && d <= 30; })
          .sort((a, b) => a.closing_date.localeCompare(b.closing_date));
        const list = host.querySelector('#curated-list');
        if (!list || stale()) return;
        const countEl = host.querySelector('#curated-count');
        if (countEl) countEl.textContent = rows.length + (rows.length === 1 ? ' big-company programme matches' : ' big-company programmes match') + ' the filters above. This list is separate from the directory search results below.';
        list.innerHTML = rows.length
          ? '<div class="placement-list">' + rows.map(programmeCard).join('') + '</div>'
          : '<div class="empty-state"><b>No big-company programmes match.</b><p>Try a broader search, clear the state or course filter, or see when applications usually open.</p><a class="btn coral" href="/seasons" data-link>When to apply</a></div>';
        bindReminders(host);
        paintSaved(host);
      };
      const requested = new URLSearchParams(location.search).get('cat');
      const initialFilter = ['siwes','graduates','graduate','trainee','nysc','open','paid','closing'].includes(requested) ? requested : 'all';
      host.innerHTML = '<h2>SIWES and graduate programmes</h2><p class="form-note">SIWESPath now covers SIWES placements, graduate internships, graduate trainee programmes and NYSC roles. Cards marked Official company page link to the company. Cards marked Application form open a form, so check who runs it before you submit personal details. Cards marked Lead only are from job sites and are not verified, so check the employer page before you apply. Never pay anyone for a placement. Read the guides: <a href="/guides/graduate-internships-nigeria">graduate internships in Nigeria</a> and <a href="/guides/graduate-trainee-programmes-nigeria">graduate trainee programmes in Nigeria</a>.</p>' + partialNote +
        '<div id="saved-programmes"></div><p id="curated-count" class="form-note" aria-live="polite"></p>' +
        '<div class="chip-row" role="group" aria-label="Programme filters">' +
        [['all', 'All'], ['siwes', 'SIWES'], ['graduates', 'Graduate programmes'], ['graduate', 'Graduate internships'], ['trainee', 'Graduate trainee'], ['nysc', 'NYSC'], ['open', 'Open (verified)'], ['paid', 'Paid'], ['closing', 'Closing in 30 days']].map(([k, label]) =>
          '<button type="button" aria-pressed="' + (k === initialFilter) + '" class="btn light chip-btn' + (k === initialFilter ? ' active' : '') + '" data-filter="' + k + '">' + label + '</button>').join('') + '</div><div id="curated-list"></div>';
      host.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => {
        host.querySelectorAll('[data-filter]').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', String(x === b)); });
        paint(b.dataset.filter);
      });
      paint(initialFilter);
      const onFilter = e => {
        if (stale()) { window.removeEventListener('siwespath:placement-filter', onFilter); return; }
        Object.assign(searchState, e.detail || {});
        paint(activeFilter);
      };
      window.addEventListener('siwespath:placement-filter', onFilter);
    } catch {
      if (stale()) return;
      host.innerHTML = '<h2>SIWES and graduate programmes</h2><div id="saved-programmes"></div>' + msg('Programmes could not load. Check your internet, then try again.', true) +
        '<button type="button" class="btn coral" id="curated-retry">Try again</button>';
      paintSaved(host);
      const retry = host.querySelector('#curated-retry');
      if (retry) retry.onclick = () => { delete cache['/data/programmes.json']; delete cache['/data/graduate-leads.json']; curatedSection(); };
    }
  }

  async function seasonsPage() {
    render(shell('When to apply', 'When applications usually open.', 'Loading closing dates and seasons...', '<div id="saved-programmes"></div>'+skeletonCards('Loading closing dates...')));
    paintSaved(document);
    const [seasonsResult, programmesResult, leadsResult] = await Promise.allSettled([
      loadJson('/data/seasons.json'), loadJson('/data/programmes.json'), loadJson('/data/graduate-leads.json')
    ]);
    if (location.pathname.replace(/\/$/, '') !== '/seasons') return; // user left while loading
    const seasons = seasonsResult.status === 'fulfilled' ? seasonsResult.value : [];
    const programmes = programmesResult.status === 'fulfilled' ? programmesResult.value : [];
    const leads = leadsResult.status === 'fulfilled' ? leadsResult.value : [];
    const failed = [seasonsResult, programmesResult, leadsResult].filter(r => r.status === 'rejected').length;
    if (failed === 3) {
      render(shell('When to apply', 'When applications usually open.', 'This page could not load its dates.',
        '<div id="saved-programmes"></div>' + msg('Closing dates and seasons could not load. Check your internet, then try again.', true) +
        '<button type="button" class="btn coral" id="seasons-retry">Try again</button>'));
      paintSaved(document);
      const retry = document.querySelector('#seasons-retry');
      if (retry) retry.onclick = () => { delete cache['/data/seasons.json']; delete cache['/data/programmes.json']; delete cache['/data/graduate-leads.json']; seasonsPage(); };
      return;
    }
    const partialNote = failed
      ? '<p class="form-note">Part of this page could not load, so some dates may be missing. Refresh to try again.</p>' : '';
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const thisMonth = new Date().getMonth();
    const closingByKey = new Map();
    for (const p of [...programmes, ...leads]) {
      const d = daysUntil(p.closing_date);
      if (p.status === 'closed' || d === null || d < 0) continue;
      const key = norm((p.employer || p.company) + '|' + p.role);
      if (!closingByKey.has(key)) closingByKey.set(key, p);
    }
    const closing = [...closingByKey.values()].sort((a, b) => a.closing_date.localeCompare(b.closing_date));
    const ordered = months.map((m,i)=>i).slice(thisMonth).concat(months.map((m,i)=>i).slice(0,thisMonth));
    const emptyMonths = [];
    const byMonth = ordered.map(i => {
      const m = months[i];
      const entries = seasons.filter(s => s.month_index === i);
      if (!entries.length) { emptyMonths.push(m); return ''; }
      return '<article class="season-card' + (i === thisMonth ? ' current' : '') + '"><h3>' + m + (i === thisMonth ? ' <span class="deadline-chip soon">This month</span>' : '') + '</h3>' +
        entries.map(s => '<div class="season-entry"><b>' + esc(s.programme) + '</b> <span class="deadline-chip">Usual season, not confirmed open</span><p>' + esc(s.note) + '</p>' + saveButton('season:' + i + ':' + s.programme, s.programme + ' (' + m + ')') + '</div>').join('') + '</article>';
    }).join('') + (emptyMonths.length && seasons.length ? '<p class="form-note">No tracked applications usually open in: ' + emptyMonths.join(', ') + '.</p>' : '');
    render(shell('When to apply', 'When applications usually open.', 'Big companies open SIWES and graduate applications only at certain times of year. Miss it and you may wait months. This page shows those times, from past rounds. Always check the company page for this year.',
      partialNote + '<div id="saved-programmes"></div>' +
      '<section class="discovery-section"><h2>Closing soon</h2><p class="form-note">Only programmes with a real closing date are here. We do not guess dates.</p>' +
      (closing.length ? '<div class="placement-list">' + closing.map(programmeCard).join('') + '</div>' : '<div class="empty-state"><b>No closing dates right now.</b><p>See all open programmes instead.</p><a class="btn coral" href="/placements" data-link>See placements</a></div>') + '</section>' +
      '<section class="discovery-section"><h2>When applications usually open</h2>' +
      (seasons.length ? '<div class="season-grid">' + byMonth + '</div>' : '<p class="form-note">Season dates could not load. The closing list above still works.</p>') +
      '<p class="form-note">Graduate trainee rounds (banks, Dangote, Nigerian Bottling Company and others) are listed on the placements page under Graduate trainee. We only add a month here when a past round gives us a real season to point to.</p><nav class="top-quick-links" aria-label="Guides and tools"><a href="/placements" data-link>Open programmes</a><a href="/directory" data-link>Company directory</a><a href="/guides/graduate-internships-nigeria">Graduate internships</a><a href="/guides/graduate-trainee-programmes-nigeria">Graduate trainee programmes</a><a href="/guides/when-to-start-applying-for-siwes">When to start applying</a><a href="/guides">All SIWES guides</a></nav><p class="form-note">Save to my list only saves on this phone or computer. It does not send a reminder yet, so check this page at the start of each month. Get your placement letter and CV ready before applications open.</p></section>'));
    bindReminders();
    paintSaved(document);
  }

  async function directoryPage() {
    render(shell('Companies', 'Companies that take SIWES students and graduates.', 'Search by company, city, state or course. It is free. A company here has taken students before. It does not mean a space is open today, so check before you travel.',
      '<div class="discovery-toolbar"><form id="dir-form" class="discovery-search-form">' +
      '<label class="app-field"><span>Search company, city or course</span><input id="dir-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="e.g. Julius Berger, Ikeja, civil"></label>' +
      '<label class="app-field"><span>State</span><select id="dir-state"><option value="">All states</option></select></label>' +
      '<label class="app-field"><span>Course area</span><select id="dir-course"><option value="">All courses</option></select></label>' +
      '<div class="discovery-search-actions"><button class="btn coral" type="submit">Search companies</button></div></form></div>' +
      '<nav class="top-quick-links" aria-label="Guides and tools"><a href="/placements" data-link>Open programmes</a><a href="/guides">SIWES guides by state and course</a><a href="/guides/companies-that-accept-siwes-students-lagos">SIWES companies in Lagos</a><a href="/seasons" data-link>When applications open</a></nav>' + '<p class="form-note">Before you visit a company: take your school placement letter, CV, student ID and passport photos. Ask for HR or the training unit. Most companies here are engineering companies so far.</p><div id="dir-status" class="form-note" aria-live="polite">Loading companies...</div><div id="dir-results"></div>'));

    // Attach handlers immediately, before any data arrives, so typing or
    // tapping Search during loading is never lost.
    let all = [], filtered = [], page = 0, loaded = false, loadError = '', capNote = '';
    const PAGE = 25;
    const statusEl = () => document.querySelector('#dir-status');
    const resultsEl = () => document.querySelector('#dir-results');
    const paint = () => {
      const status = statusEl(), results = resultsEl();
      if (!status || !results) return;
      if (!loaded) {
        status.textContent = 'Loading companies... Your search will apply as soon as they arrive.';
        if (!results.innerHTML) results.innerHTML = skeletonCards('Loading companies...');
        return;
      }
      if (!all.length) {
        status.innerHTML = '';
        results.innerHTML = '<div class="empty-state"><b>Companies could not load.</b><p>' + esc(loadError || 'Check your internet and try again.') + '</p><button type="button" class="btn coral" id="dir-retry">Try again</button></div>';
        const retry = document.querySelector('#dir-retry');
        if (retry) retry.onclick = () => { delete cache['/data/directory-seed.json']; directoryPage(); };
        return;
      }
      const rows = filtered.slice(page * PAGE, page * PAGE + PAGE);
      status.textContent = filtered.length + (filtered.length === 1 ? ' company matches' : ' companies match') + '. Showing ' + rows.length + ' on page ' + (page + 1) + '.' +
        (loadError ? ' ' + loadError : '') + (capNote ? ' ' + capNote : '');
      results.innerHTML = (rows.length ? '<div class="placement-list">' + rows.map(x =>
        '<article class="placement-row"><div class="placement-meta"><span>' + esc(x.course_area || 'Course not stated') + '</span><span>' + esc(x.state || '') + '</span></div><h3>' + esc(x.company) + '</h3>' +
        '<p>' + esc([x.address, x.city].filter(Boolean).join(', ') || 'Address not listed') + '</p>' +
        '<div class="placement-actions">' +
        (x.url && safeUrl(x.url) ? '<a class="text-link" href="' + esc(safeUrl(x.url)) + '" target="_blank" rel="noopener noreferrer">Application / website</a>' : '') +
        (x.email ? '<a class="text-link" href="mailto:' + esc(x.email) + '?subject=' + encodeURIComponent('SIWES placement enquiry') + '">Email organisation</a>' : '') +
        (x.phone ? '<a class="text-link" href="tel:' + esc(String(x.phone).replace(/[^+0-9]/g, '')) + '">Call organisation</a>' : '') +
        '<a class="text-link" href="/application-kit?organisation=' + encodeURIComponent(x.company) + '" data-link>Draft an enquiry</a></div>' +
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
      if (!loaded) { paint(); return; }
      const qEl = document.querySelector('#dir-q');
      if (!qEl) return;
      const q = norm(qEl.value);
      const st = document.querySelector('#dir-state').value, cr = document.querySelector('#dir-course').value;
      filtered = all.filter(x => (!q || norm(x.company + ' ' + (x.city || '') + ' ' + (x.address || '') + ' ' + (x.course_area || '') + ' ' + (x.state || '')).includes(q)) && (!st || x.state === st) && (!cr || (x._courseParts || []).some(c => norm(c) === norm(cr))));
      page = 0; paint();
    };
    const form = document.querySelector('#dir-form');
    if (form) form.onsubmit = e => { e.preventDefault(); apply(); };
    const qInput = document.querySelector('#dir-q');
    if (qInput) qInput.addEventListener('input', apply);
    const stateSel = document.querySelector('#dir-state');
    if (stateSel) stateSel.onchange = apply;
    const courseSel = document.querySelector('#dir-course');
    if (courseSel) courseSel.onchange = apply;
    paint();

    let seed = [], existing = [], seedFailed = false, dbFailed = false;
    // Ordered so any cap cuts a predictable tail, paged in 1000s (the usual
    // server row cap) up to 2000, plus one extra row to detect truncation.
    const fetchDirectory = async () => {
      const rows = [];
      for (let from = 0; from <= 2000; from += 1000) {
        const { data, error } = await supabase.from('itf_employer_directory')
          .select('organisation,address,state,contact_phone,contact_email,business_line,courses,official_url,application_url')
          .order('organisation', { ascending: true })
          .range(from, Math.min(from + 999, 2000));
        if (error) return { data: rows, error };
        rows.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      return { data: rows, error: null };
    };
    const [seedResult, dbResult] = await Promise.allSettled([
      loadJson('/data/directory-seed.json'),
      fetchDirectory()
    ]);
    if (!form || !document.contains(form)) return; // user already left this page
    if (seedResult.status === 'fulfilled' && Array.isArray(seedResult.value)) seed = seedResult.value;
    else seedFailed = true;
    if (dbResult.status === 'fulfilled' && (dbResult.value.data.length || !dbResult.value.error)) {
      const data = dbResult.value.data || [];
      if (dbResult.value.error) dbFailed = true; // a later page failed; keep what arrived
      if (data.length > 2000) capNote = 'Note: the live directory has more than 2000 records, so only the first 2000 (A to Z by company) are loaded here. Search may miss some companies.';
      existing = data.slice(0, 2000).map(x => ({ company: x.organisation, course_area: x.courses || x.business_line || '', city: '', state: x.state || '', address: x.address || '', email: x.contact_email, phone: x.contact_phone, url: x.application_url || x.official_url }));
    } else dbFailed = true;
    if (seedFailed && dbFailed) loadError = 'Both company lists failed to load.';
    else if (seedFailed) loadError = 'One company list could not load, so results may be incomplete.';
    else if (dbFailed) loadError = 'The live directory could not load, so results may be incomplete.';
    const byKey = new Map(); all = [];
    for (const row of [...existing, ...seed]) {
      if (!row.company) continue;
      const key = norm(row.company) + '|' + norm(row.state);
      const prev = byKey.get(key);
      if (!prev) { byKey.set(key, row); all.push(row); continue; }
      // Same company in both lists: fill gaps (seed city/course especially)
      // instead of discarding the duplicate outright.
      for (const k of ['city', 'address', 'state', 'email', 'phone', 'url']) if (!prev[k] && row[k]) prev[k] = row[k];
      if (row.course_area && !norm(prev.course_area).includes(norm(row.course_area))) {
        prev.course_area = prev.course_area ? prev.course_area + ', ' + row.course_area : row.course_area;
      }
    }
    all.sort((a, b) => a.company.localeCompare(b.company));
    // Normalise filter values: collapse whitespace, dedupe case-insensitively
    // (first spelling wins), and split comma/semicolon course lists so one
    // polluted long value does not become a giant filter option. Overly long
    // fragments are dropped as options; those rows stay findable by search.
    const stateByKey = new Map(), courseByKey = new Map();
    for (const x of all) {
      x.state = String(x.state || '').trim().replace(/\s+/g, ' ');
      if (x.state) {
        if (!stateByKey.has(norm(x.state))) stateByKey.set(norm(x.state), x.state);
        x.state = stateByKey.get(norm(x.state));
      }
      x.course_area = String(x.course_area || '').trim().replace(/\s+/g, ' ');
      x._courseParts = x.course_area.split(/[,;]/).map(c => c.trim()).filter(c =>
        c && c.length >= 3 && c.length <= 40 && c.split(/\s+/).length <= 4 &&
        /^[A-Za-z][A-Za-z &/'-]*$/.test(c) &&
        !/\b(eligib\w*|level|students?|must|degree|cgpa|years?|apply|applicants?|required|minimum|school|university|polytechnic|ond|hnd|bsc|nysc|siwes|industrial training)\b/i.test(c));
      for (const c of x._courseParts) if (!courseByKey.has(norm(c))) courseByKey.set(norm(c), c);
    }
    const states = [...stateByKey.values()].sort((a, b) => a.localeCompare(b));
    const courses = [...courseByKey.values()].sort((a, b) => a.localeCompare(b));
    const prevState = stateSel ? stateSel.value : '', prevCourse = courseSel ? courseSel.value : '';
    if (stateSel) { stateSel.innerHTML = '<option value="">All states</option>' + states.map(s => '<option>' + esc(s) + '</option>').join(''); stateSel.value = prevState; }
    if (courseSel) { courseSel.innerHTML = '<option value="">All courses</option>' + courses.map(s => '<option>' + esc(s) + '</option>').join(''); courseSel.value = prevCourse; }
    loaded = true;
    apply();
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
    let timer = null;
    const stopTimer = () => { if (timer !== null) { clearInterval(timer); timer = null; } };
    // Stop the timer if the user leaves this page (the host leaves the DOM).
    const leaveWatcher = setInterval(() => {
      if (!document.contains(host)) { stopTimer(); clearInterval(leaveWatcher); }
    }, 1000);
    const startMode = modeKey => {
      stopTimer();
      const mode = modes[modeKey];
      const questions = mode.questions();
      let i = 0, endAt = null;
      const answers = new Array(questions.length).fill(null);
      // Derive remaining time from the end timestamp, so background-tab
      // throttling of setInterval cannot stretch the 10 minutes.
      const secondsLeft = () => endAt === null ? mode.minutes * 60 : Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      const timerText = () => { const s = secondsLeft(); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' left'; };
      const finish = () => {
        stopTimer();
        const score = questions.filter((q, n) => answers[n] === q.answer).length;
        host.innerHTML = '<div class="workbench"><h3>You scored ' + score + ' / ' + questions.length + '</h3><p>' +
          (score >= 8 ? 'Strong. Keep the pace and try another section.' : score >= 5 ? 'Getting there. Read the explanations below, then retry.' : 'This is what practice is for. Read each explanation, then try again.') + '</p>' +
          '<div class="chip-row"><button type="button" class="btn coral" id="prep-retry">Try this section again</button>' +
          '<button type="button" class="btn light" id="prep-choose">Choose another section</button></div>' +
          questions.map((q, n) => '<div class="prep-review"><b>' + (n + 1) + '. ' + (answers[n] === q.answer ? 'Correct' : 'Not quite') + '</b><p>' + esc(q.q).replace(/\n/g, '<br>') + '</p><p>Answer: <b>' + esc(q.options[q.answer]) + '</b>' + (answers[n] !== null && answers[n] !== q.answer ? '. You chose: ' + esc(q.options[answers[n]]) : answers[n] === null ? '. You skipped this' : '') + '</p><p class="muted">' + esc(q.why) + '</p></div>').join('') + '</div>';
        host.querySelector('#prep-retry').onclick = () => startMode(modeKey);
        host.querySelector('#prep-choose').onclick = () => {
          stopTimer();
          host.innerHTML = '<p class="form-note">Pick a section above to start again.</p>';
          window.scrollTo(0, Math.max(0, host.offsetTop - 160));
        };
        window.scrollTo(0, host.offsetTop - 90);
      };
      const paint = () => {
        const q = questions[i];
        host.innerHTML = '<div class="workbench"><div class="prep-head"><b>' + esc(mode.label) + '</b><span>Question ' + (i + 1) + ' of ' + questions.length + '</span><span id="prep-timer" class="deadline-chip soon">' + timerText() + '</span></div>' +
          '<p class="prep-question">' + esc(q.q).replace(/\n/g, '<br>') + '</p><div class="prep-options">' +
          q.options.map((o, n) => '<button type="button" aria-pressed="' + (answers[i] === n) + '" class="btn light prep-option' + (answers[i] === n ? ' active' : '') + '" data-opt="' + n + '">' + esc(o) + '</button>').join('') + '</div>' +
          '<div class="prep-nav"><button type="button" class="btn light" id="prep-back" ' + (i === 0 ? 'disabled' : '') + '>Back</button>' +
          '<button type="button" class="btn light" id="prep-stop">Stop and leave this section</button>' +
          (i < questions.length - 1 ? '<button type="button" class="btn coral" id="prep-next">Next</button>' : '<button type="button" class="btn coral" id="prep-finish">Finish and score</button>') + '</div></div>';
        host.querySelectorAll('[data-opt]').forEach(o => o.onclick = () => { answers[i] = Number(o.dataset.opt); host.querySelectorAll('[data-opt]').forEach(x => { x.classList.toggle('active', x === o); x.setAttribute('aria-pressed', String(x === o)); }); });
        const back = host.querySelector('#prep-back'); if (back) back.onclick = () => { i--; paint(); };
        const next = host.querySelector('#prep-next'); if (next) next.onclick = () => { i++; paint(); };
        const fin = host.querySelector('#prep-finish'); if (fin) fin.onclick = finish;
        const stop = host.querySelector('#prep-stop');
        if (stop) stop.onclick = () => { stopTimer(); host.innerHTML = '<p class="form-note">Stopped. The timer is off. Pick a section above when you are ready.</p>'; };
      };
      host.innerHTML = '<div class="workbench"><h3>' + esc(mode.label) + '</h3><p>10 questions. 10 minutes. The timer starts when you tap Start.</p><button type="button" class="btn coral" id="prep-start">Start</button></div>';
      host.querySelector('#prep-start').onclick = () => {
        stopTimer();
        endAt = Date.now() + mode.minutes * 60 * 1000;
        timer = setInterval(() => {
          if (!document.contains(host)) { stopTimer(); return; }
          if (Date.now() >= endAt) { finish(); return; }
          const el = document.querySelector('#prep-timer');
          if (el) el.textContent = timerText();
        }, 250);
        paint();
      };
      window.scrollTo(0, host.offsetTop - 90);
    };
    document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => startMode(b.dataset.mode));
  }

  async function cvPage() {
    // Guest use must work even if auth or the profile lookup is blocked.
    let user = null, profile = {}, guestNote = '';
    try { user = await userNow(); } catch { user = null; }
    if (user) {
      try { profile = await getStudentProfile(user.id) || {}; } catch { profile = {}; }
    } else {
      guestNote = 'You are building as a guest. That is fine, no account is needed. Your draft is saved on this device only.';
    }
    if (location.pathname.replace(/\/$/, '') !== '/cv-builder') return; // user left while loading
    const DRAFT_KEY = 'siwespath-cv-draft';
    let draft = {};
    try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') || {}; } catch { draft = {}; }
    const hasDraft = Object.values(draft).some(x => String(x || '').trim());
    const val = (name, fallback = '') => esc(draft[name] !== undefined && draft[name] !== '' ? draft[name] : fallback);
    const v = k => profile[k] || '';
    // Profile CGPA is a bare number with a separate scale (4 or 5). Only
    // append the scale when the profile actually knows it; never invent one.
    const profileCgpa = (() => {
      const raw = String(v('cgpa')).trim();
      const scale = Number(profile.cgpa_scale);
      return raw && !raw.includes('/') && [4, 5].includes(scale) ? raw + '/' + scale.toFixed(1) : raw;
    })();
    render(shell('CV builder', 'Make a clean one-page CV.', 'Upload a CV you already have, or fill in what you have below. We check what is missing and build a tidy CV you can print or save as PDF. We never invent experience for you.',
      (guestNote ? '<p class="form-note">' + esc(guestNote) + '</p>' : '') +
      (hasDraft ? '<p class="form-note" id="cv-draft-note">Draft restored from this device. It saves automatically as you type.</p>' : '<p class="form-note" id="cv-draft-note">Your draft saves automatically on this device as you type.</p>') +
      '<section class="workbench cv-upload"><h3>Already have a CV? Upload it</h3>' +
      '<p>Choose a PDF, Word .docx or .txt file. We read it on this device and fill the boxes below so you can check and edit everything. Your file is not sent to SIWESPath or any server. Only the filled boxes save as your draft on this device, same as typing.</p>' +
      '<label class="cv-upload-label" for="cv-file">Choose CV file (PDF, .docx or .txt, up to 5 MB)</label>' +
      '<input id="cv-file" class="cv-file-input" type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain">' +
      '<div id="cv-upload-status" aria-live="polite"></div>' +
      '<details class="cv-paste"><summary>No file? Paste your CV text instead</summary>' +
      '<label class="app-field"><span>Paste CV text</span><textarea id="cv-paste-text" rows="6" placeholder="Paste the words from your CV here"></textarea></label>' +
      '<button class="btn light" type="button" id="cv-paste-use">Fill boxes from pasted text</button></details></section>' +
      '<div class="content-grid"><form id="cv-form" class="workbench app-form" novalidate><h3>Your details</h3>' +
      [['Full name', 'full_name', val('full_name', v('full_name'))], ['Email', 'email', val('email', user?.email || '')], ['Phone / WhatsApp', 'phone', val('phone', v('phone'))],
       ['Institution', 'institution', val('institution', v('institution'))], ['Course of study', 'course', val('course', v('course_of_study'))], ['Level (e.g. 300)', 'level', val('level', v('level'))],
       ['CGPA with scale (optional, e.g. 3.8/5.0)', 'cgpa', val('cgpa', profileCgpa)], ['State you live in (optional)', 'state', val('state', v('state'))]].map(([label, name, value]) =>
        '<label class="app-field"><span>' + label + '</span><input name="' + name + '" value="' + value + '"' + (name === 'email' ? ' type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false"' : name === 'phone' ? ' type="tel" autocomplete="tel" inputmode="tel" enterkeyhint="next"' : name === 'full_name' ? ' autocomplete="name"' : '') + '></label>').join('') +
      '<label class="app-field"><span>Skills (comma separated)</span><textarea name="skills" rows="2" placeholder="e.g. Excel, Python, AutoCAD, report writing">' + val('skills') + '</textarea></label>' +
      '<label class="app-field"><span>Experience or projects (one per line, only what is true)</span><textarea name="experience" rows="4" placeholder="e.g. Built a class attendance spreadsheet used by 40 students">' + val('experience') + '</textarea></label>' +
      '<label class="app-field"><span>What you want to learn (2 lines)</span><textarea name="objective" rows="2" placeholder="e.g. I want practical experience in network support and to learn how a real IT team works.">' + val('objective') + '</textarea></label>' +
      '<div class="prep-nav"><button class="btn coral" type="submit">Build my CV</button>' +
      '<button class="btn light" type="button" id="cv-print">Print / save PDF</button>' +
      '<button class="btn light" type="button" id="cv-copy">Copy CV text</button>' +
      '<button class="btn light" type="button" id="cv-download">Download .txt</button>' +
      '<button class="btn light" type="button" id="cv-clear-draft">Clear saved draft</button></div>' +
      '<div id="cv-feedback" aria-live="polite"></div></form>' +
      '<div><div id="cv-score"></div><div id="cv-preview" class="cv-preview"><p class="muted">Your CV preview will appear here after you tap Build my CV.</p></div></div></div>'));
    const form = document.querySelector('#cv-form');
    const feedback = document.querySelector('#cv-feedback');
    const readForm = () => {
      const fd = new FormData(form);
      const data = {};
      for (const k of ['full_name','email','phone','institution','course','level','cgpa','state','skills','experience','objective']) data[k] = String(fd.get(k) || '').trim();
      return data;
    };
    const saveDraft = () => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(readForm())); } catch {} };
    form.addEventListener('input', saveDraft);
    document.querySelector('#cv-clear-draft').onclick = () => {
      // Clear fields directly: form.reset() would restore the profile/draft
      // values baked into the HTML. Setting .value fires no input event, so
      // the auto-save listener does not immediately re-save an empty draft.
      form.querySelectorAll('input, textarea, select').forEach(el => { el.value = ''; el.defaultValue = ''; });
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      const note = document.querySelector('#cv-draft-note');
      if (note) note.textContent = 'Draft cleared. Your draft saves automatically on this device as you type.';
      document.querySelector('#cv-preview').innerHTML = '<p class="muted">Draft cleared. Your CV preview will appear here after you tap Build my CV.</p>';
      document.querySelector('#cv-score').innerHTML = '';
      const fileInput = document.querySelector('#cv-file'); if (fileInput) fileInput.value = '';
      const pasteText = document.querySelector('#cv-paste-text'); if (pasteText) pasteText.value = '';
      const uploadStatus = document.querySelector('#cv-upload-status'); if (uploadStatus) uploadStatus.innerHTML = '';
      feedback.innerHTML = msg('Saved draft cleared from this device.');
    };
    // Name, a contact route and education are required before build, print,
    // copy or download, so nobody sends out a blank or unreachable CV.
    const validate = data => {
      const missing = [];
      if (!data.full_name) missing.push(['full_name', 'your full name']);
      if (!data.email && !data.phone) missing.push(['email', 'an email address or phone number']);
      else if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) missing.push(['email', 'a valid email address']);
      if (!data.institution) missing.push(['institution', 'your institution']);
      if (!data.course) missing.push(['course', 'your course of study']);
      return missing;
    };
    const requireValid = () => {
      const data = readForm();
      const missing = validate(data);
      if (missing.length) {
        feedback.innerHTML = msg('Add ' + missing.map(m => m[1]).join(', ') + ' first, then try again.', true);
        const first = form.elements.namedItem(missing[0][0]);
        if (first) first.focus();
        return null;
      }
      return data;
    };
    const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
    // '300', '300L' and '300 level' all render as '300 level' (once);
    // anything else (e.g. 'ND 2') is shown as typed.
    const levelLabel = raw => {
      const s = String(raw || '').trim().replace(/\s+/g, ' ');
      if (!s || /level$/i.test(s)) return s;
      if (/^\d+\s*l$/i.test(s)) return s.replace(/\s*l$/i, '') + ' level';
      if (/^\d+$/.test(s)) return s + ' level';
      return s;
    };
    const buildPreview = data => {
      const checks = [['full_name', 'name'], ['email', 'email'], ['phone', 'phone'], ['institution', 'institution'], ['course', 'course'], ['level', 'level'], ['skills', 'skills'], ['experience', 'experience or projects'], ['objective', 'SIWES objective']];
      const missing = checks.filter(([k]) => !data[k]).map(([, label]) => label);
      const score = Math.round((checks.length - missing.length) / checks.length * 100);
      document.querySelector('#cv-score').innerHTML = '<div class="workbench"><h3>Completeness: ' + score + '%</h3><p>' +
        (missing.length ? 'Still missing: ' + esc(missing.join(', ')) + '. A CV with gaps is fine, a CV with invented experience is not.' : 'Complete. Review every line before you send it anywhere.') + '</p></div>';
      document.querySelector('#cv-preview').innerHTML =
        '<h2>' + esc(data.full_name) + '</h2><p class="cv-contact">' + esc([data.email, data.phone, data.state].filter(Boolean).join(', ')) + '</p>' +
        (data.objective ? '<h4>Objective</h4><p>' + esc(data.objective) + '</p>' : '') +
        '<h4>Education</h4><p>' + esc([data.course, data.institution].filter(Boolean).join(', ')) + (data.level ? '. ' + esc(levelLabel(data.level)) : '') + (data.cgpa ? '. CGPA ' + esc(data.cgpa) : '') + '</p>' +
        (data.skills ? '<h4>Skills</h4><p>' + esc(data.skills) + '</p>' : '') +
        (data.experience ? '<h4>Experience and projects</h4><ul>' + lines(data.experience).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
        '<p class="cv-foot">Available for SIWES industrial training. Placement letter available on request.</p>';
    };
    const cvText = data => [
      data.full_name,
      [data.email, data.phone, data.state].filter(Boolean).join(', '),
      '',
      ...(data.objective ? ['OBJECTIVE', data.objective, ''] : []),
      'EDUCATION',
      [data.course, data.institution].filter(Boolean).join(', ') + (data.level ? '. ' + levelLabel(data.level) : '') + (data.cgpa ? '. CGPA ' + data.cgpa : ''),
      ...(data.skills ? ['', 'SKILLS', data.skills] : []),
      ...(data.experience ? ['', 'EXPERIENCE AND PROJECTS', ...lines(data.experience).map(x => '- ' + x)] : []),
      '',
      'Available for SIWES industrial training. Placement letter available on request.'
    ].join('\n');
    form.onsubmit = e => {
      e.preventDefault();
      const data = requireValid();
      if (!data) return;
      saveDraft();
      buildPreview(data);
      feedback.innerHTML = msg('CV built. Check every line, then print, copy or download it.');
      document.querySelector('#cv-preview').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    document.querySelector('#cv-print').onclick = () => {
      const data = requireValid();
      if (!data) return;
      buildPreview(data);
      const w = window.open('', '_blank');
      if (!w) { feedback.innerHTML = msg('Your browser blocked the print window. Allow pop-ups for this site, or use Copy CV text or Download .txt below instead.', true); return; }
      w.document.write('<html><head><title>CV</title><style>body{font-family:Georgia,serif;max-width:700px;margin:40px auto;color:#17181c;line-height:1.6}h2{font-size:30px;margin:0}h4{text-transform:uppercase;letter-spacing:.12em;font-size:12px;border-bottom:1px solid #ccc;padding-bottom:4px;margin:24px 0 8px}.cv-contact{color:#555}.cv-foot{margin-top:28px;color:#555;font-size:13px}</style></head><body>' + document.querySelector('#cv-preview').innerHTML + '</body></html>');
      w.document.close(); w.focus(); w.print();
      feedback.innerHTML = msg('Print window opened. Choose Save as PDF there if you want a PDF file.');
    };
    const copyText = async text => {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    };
    document.querySelector('#cv-copy').onclick = async () => {
      const data = requireValid();
      if (!data) return;
      buildPreview(data);
      const ok = await copyText(cvText(data)).catch(() => false);
      feedback.innerHTML = ok
        ? msg('CV text copied. Paste it into an email, Word or Google Docs.')
        : msg('Copy did not work on this browser. Use Download .txt instead.', true);
    };
    document.querySelector('#cv-download').onclick = () => {
      const data = requireValid();
      if (!data) return;
      buildPreview(data);
      const blob = new Blob([cvText(data)], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (data.full_name || 'cv').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') + '-CV.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      feedback.innerHTML = msg('Text file downloaded. You can open it anywhere and paste it into a document.');
    };
    const uploadStatus = document.querySelector('#cv-upload-status');
    const applyExtracted = (result, sourceLabel) => {
      const entries = Object.entries(result.fields || {}).filter(([, value]) => String(value || '').trim());
      if (!entries.length) {
        uploadStatus.innerHTML = msg('We read ' + sourceLabel + ' but could not recognise a name, contact, school or skills in it. Nothing was filled in. Check the file is really your CV, or fill the boxes yourself below.', true);
        return;
      }
      for (const [key, value] of entries) {
        const el = form.elements.namedItem(key);
        if (el) el.value = value;
      }
      saveDraft();
      const data = readForm();
      const missing = validate(data);
      if (!missing.length) buildPreview(data);
      uploadStatus.innerHTML = msg('Filled in from ' + sourceLabel + ': ' + result.found.join(', ') + '. Check every box below and fix anything wrong before you print or download.' +
        (missing.length ? ' Still needed: ' + missing.map(m => m[1]).join(', ') + '.' : ' Your preview is ready below.'));
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    document.querySelector('#cv-file').addEventListener('change', async event => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      uploadStatus.innerHTML = msg('Reading ' + file.name + ' on this device…');
      try {
        const { extractCvText, extractCvFields } = await import('./cv-upload.mjs');
        const text = await extractCvText(file);
        applyExtracted(extractCvFields(text), 'your file');
      } catch (error) {
        uploadStatus.innerHTML = msg(error && error.message ? error.message : 'We could not read that file. Try PDF, .docx or .txt, or paste the text instead.', true);
      } finally {
        event.target.value = '';
      }
    });
    document.querySelector('#cv-paste-use').onclick = async () => {
      const text = document.querySelector('#cv-paste-text').value.trim();
      if (text.length < 20) {
        uploadStatus.innerHTML = msg('Paste more of your CV first, at least your name and contact details.', true);
        return;
      }
      try {
        const { extractCvFields } = await import('./cv-upload.mjs');
        applyExtracted(extractCvFields(text), 'the pasted text');
      } catch {
        uploadStatus.innerHTML = msg('We could not read that pasted text. Fill the boxes yourself below.', true);
      }
    };
  }

  function mentorsPage() {
    const EMAIL = 'fawazsibrahim@gmail.com';
    const bigBtn = 'display:block;width:100%;padding:16px 20px;font-size:1.05rem;text-align:center;margin:12px 0;box-sizing:border-box';
    const fieldHtml = ([label, name, type, required, placeholder]) =>
      '<label class="app-field"><span>' + label + (required ? ' *' : '') + '</span>' +
      (type === 'textarea'
        ? '<textarea name="' + name + '" rows="3" ' + (required ? 'required ' : '') + 'placeholder="' + esc(placeholder || '') + '"></textarea>'
        : '<input name="' + name + '" type="' + type + '" ' + (required ? 'required ' : '') + 'placeholder="' + esc(placeholder || '') + '">') + '</label>';
    render(shell('Mentors', 'Get help from someone who has done SIWES.', 'We are finding past SIWES students to help you: people who got placements, sat the tests and finished their logbooks. Checked 1 January 2027: we are still recruiting and nobody has been checked yet, so there are no mentor profiles on this page and we will not invent any. No fake profiles. Use a form below and it opens an email to us with your answers filled in. We reply when a suitable mentor is available.',
      '<div class="content-grid">' +
      '<form id="mentor-request-form" class="workbench app-form"><h3>Ask for a mentor</h3>' +
      '<p class="form-note">For students. Tell us what you are stuck on: finding a placement, aptitude tests, interviews or your logbook.</p>' +
      [['Your name', 'name', 'text', true, 'e.g. Adaeze Okafor'],
       ['Email or WhatsApp number', 'contact', 'text', true, 'So we can reply to you'],
       ['Course and level', 'course', 'text', true, 'e.g. Mechanical Engineering, 300 level'],
       ['Institution', 'institution', 'text', false, 'e.g. University of Lagos'],
       ['Where you want to train', 'where', 'text', false, 'Company, industry or city'],
       ['What you need help with', 'help', 'textarea', true, 'e.g. I have applied to 5 companies and heard nothing. I need help with my CV and where else to apply.']
      ].map(fieldHtml).join('') +
      '<button class="btn coral" type="submit" style="' + bigBtn + '">Open email app to send request</button>' +
      '<button class="btn light" type="button" data-copy-email style="' + bigBtn + '">Copy our email address</button>' +
      '<button class="btn light" type="button" data-copy-message="request" style="' + bigBtn + '">Copy my message instead</button>' +
      '<div id="mentor-request-feedback" aria-live="polite"></div></form>' +
      '<form id="mentor-volunteer-form" class="workbench app-form"><h3>Become a mentor</h3>' +
      '<p class="form-note">For past students. Finished SIWES in the last three years? Thirty minutes of your experience can save a student months of guessing.</p>' +
      [['Your name', 'name', 'text', true, 'e.g. Tunde Bello'],
       ['Email or WhatsApp number', 'contact', 'text', true, 'So we can reply to you'],
       ['Where you did SIWES', 'where', 'text', true, 'Company and city'],
       ['Course you studied', 'course', 'text', true, 'e.g. Electrical Engineering'],
       ['Year you finished SIWES', 'year', 'text', false, 'e.g. 2025'],
       ['What you can help with', 'help', 'textarea', true, 'e.g. Aptitude tests, interviews, logbook writing'],
       ['When you are available', 'availability', 'text', false, 'e.g. Weekends, 30 minutes']
      ].map(fieldHtml).join('') +
      '<button class="btn coral" type="submit" style="' + bigBtn + '">Open email app to volunteer</button>' +
      '<button class="btn light" type="button" data-copy-email style="' + bigBtn + '">Copy our email address</button>' +
      '<button class="btn light" type="button" data-copy-message="volunteer" style="' + bigBtn + '">Copy my message instead</button>' +
      '<div id="mentor-volunteer-feedback" aria-live="polite"></div></form></div>' +
      '<article class="step-card"><span>Stay safe</span><h3>How it will work</h3><p>Free 30-minute sessions, matched by course and industry. Mentors are checked past students, sessions are for guidance only, and nobody can sell you a placement. Anyone asking for money for a placement is not from SIWESPath. If the email button does not open anything on your phone, copy our email address, ' + EMAIL + ', and send your answers there yourself.</p></article>'));
    const buildMessage = kind => {
      const form = document.querySelector(kind === 'request' ? '#mentor-request-form' : '#mentor-volunteer-form');
      const fd = new FormData(form);
      const get = k => String(fd.get(k) || '').trim();
      const subject = kind === 'request' ? 'SIWESPath mentor request' : 'I want to mentor on SIWESPath';
      const rows = kind === 'request'
        ? [['Name', get('name')], ['Email or WhatsApp', get('contact')], ['Course and level', get('course')], ['Institution', get('institution')], ['Where I want to train', get('where')], ['What I need help with', get('help')]]
        : [['Name', get('name')], ['Email or WhatsApp', get('contact')], ['Where I did SIWES', get('where')], ['Course', get('course')], ['Year I finished SIWES', get('year')], ['What I can help with', get('help')], ['Availability', get('availability')]];
      const body = rows.filter(([, value]) => value).map(([label, value]) => label + ': ' + value).join('\n');
      const missing = rows.filter(([label, value]) => ['Name', 'Email or WhatsApp', 'Course and level', 'Course', 'Where I did SIWES', 'What I need help with', 'What I can help with'].includes(label) && !value).map(([label]) => label);
      const contact = get('contact');
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
      const isPhone = /^\+?\d{7,15}$/.test(contact.replace(/[\s\-()]/g, ''));
      if (contact && !isEmail && !isPhone) missing.push('a valid email address or WhatsApp number (digits only, with country code if you are outside Nigeria)');
      const year = get('year');
      if (year && !/^(19|20)\d{2}$/.test(year)) missing.push('the year you finished SIWES as four digits, e.g. 2025');
      return { form, subject, body, missing };
    };
    const copyText = async text => {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    };
    const wire = (kind, feedbackId, doneText) => {
      const form = document.querySelector(kind === 'request' ? '#mentor-request-form' : '#mentor-volunteer-form');
      const feedback = document.querySelector(feedbackId);
      form.onsubmit = e => {
        e.preventDefault();
        const { subject, body, missing } = buildMessage(kind);
        if (missing.length) {
          feedback.innerHTML = msg('Fill in ' + missing.join(', ') + ' first, then tap the big button again.', true);
          return;
        }
        feedback.innerHTML = msg(doneText);
        window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      };
      const copyBtn = form.querySelector('[data-copy-message]');
      if (copyBtn) copyBtn.onclick = async () => {
        const { subject, body, missing } = buildMessage(kind);
        if (missing.length) {
          feedback.innerHTML = msg('Fill in ' + missing.join(', ') + ' first, then copy your message.', true);
          return;
        }
        const ok = await copyText('To: ' + EMAIL + '\nSubject: ' + subject + '\n\n' + body).catch(() => false);
        feedback.innerHTML = ok
          ? msg('Message copied. Paste it into any email app and send it to ' + EMAIL + '.')
          : msg('Copy did not work on this browser. Write to ' + EMAIL + ' and include the answers above.', true);
      };
    };
    wire('request', '#mentor-request-feedback', 'Your email app should open now with your request filled in. Tap send in that app to finish. If nothing opened, use Copy my message below and send it to ' + EMAIL + ' yourself.');
    wire('volunteer', '#mentor-volunteer-feedback', 'Your email app should open now with your details filled in. Tap send in that app to finish. If nothing opened, use Copy my message below and send it to ' + EMAIL + ' yourself.');
    document.querySelectorAll('[data-copy-email]').forEach(b => b.onclick = async () => {
      const form = b.closest('form');
      const feedback = form ? form.querySelector('[aria-live]') : null;
      const ok = await copyText(EMAIL).catch(() => false);
      if (feedback) feedback.innerHTML = ok
        ? msg('Email address copied: ' + EMAIL)
        : msg('Copy did not work on this browser. Our email address is ' + EMAIL + '.', true);
    });
  }

  return { seasonsPage, directoryPage, prepPage, cvPage, mentorsPage, curatedSection, countdownChip: dateStr => countdownChip(esc, dateStr) };
}
