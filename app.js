import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { NIGERIAN_STATES, normalizePlacementState, getPlacementLocationState, getPublicPlacementStatus, getMinimumDurationMonths } from './placement-utils.mjs';
import { localDateKey, getWeekStartDateKey } from './date-utils.mjs';
import { buildApplicationDrafts } from './application-writing.mjs';
import { rankOpportunities, getOpportunityMatchReasons } from './opportunity-utils.mjs';
import { makeFeatures } from './features.mjs';
import { PLACEMENTS_FAQ } from './seo-faq.mjs';

const supabase = createClient('https://ujeyybdabqudzgvjbpiv.supabase.co', 'sb_publishable_v84EX2-GWRA35mL367rY_A_LHFGJ59M');
const app = document.querySelector('#app');
const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pgFilterValue = value => '"' + String(value).replace(/\\/g,'\\\\').replace(/"/g,'\\"') + '"';
const safeUrl = value => { try { const u = new URL(value, location.origin); return ['https:','http:','mailto:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };
const fmt = d => d ? new Date(d+'T00:00:00').toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'}) : 'Not stated';
const withTimeout = (promise, ms=4000) => Promise.race([Promise.resolve(promise), new Promise(resolve => setTimeout(() => resolve(null), ms))]);
let userNowCache=null,userNowCacheAt=0,userNowInFlight=null;
const clearUserNowCache = () => { userNowCache=null;userNowCacheAt=0; };
const userNow = async () => {
 if(userNowCacheAt&&Date.now()-userNowCacheAt<3000)return userNowCache;
 if(userNowInFlight)return userNowInFlight;
 userNowInFlight=(async()=>{try{const result=await withTimeout(supabase.auth.getUser(),4000);return result?.data?.user||null;}catch{return null;}})();
 try{const user=await userNowInFlight;userNowCache=user;userNowCacheAt=Date.now();return user;}
 finally{userNowInFlight=null;}
};
const safeNextPath = value => {
 try {
  const raw = String(value || '').trim();
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return '';
  const url = new URL(raw, location.origin);
  if (url.origin !== location.origin) return '';
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (['/sign-in', '/sign-up', '/auth/callback', '/reset-password'].includes(path)) return '';
  return path + url.search + url.hash;
 } catch { return ''; }
};
const nextPathFromUrl = () => safeNextPath(new URLSearchParams(location.search).get('next'));
const rememberNextPath = path => { const next = safeNextPath(path); try { if (next) sessionStorage.setItem('siwespath-next', next); } catch {} return next; };
const takeRememberedNextPath = () => { try { const next = safeNextPath(sessionStorage.getItem('siwespath-next')); sessionStorage.removeItem('siwespath-next'); return next; } catch { return ''; } };
const pendingNextPath = () => nextPathFromUrl() || (() => { try { return safeNextPath(sessionStorage.getItem('siwespath-next')); } catch { return ''; } })();
const currentPath = () => location.pathname.replace(/\/+$/, '') || '/';
const signInNextUrl = next => '/sign-in' + (safeNextPath(next) ? '?next=' + encodeURIComponent(safeNextPath(next)) : '');
const assistFetch = async (options) => { try { return await fetch('/api/assist', { ...options, signal: AbortSignal.timeout(45000) }); } catch (err) { if (err?.name === 'TimeoutError' || err?.name === 'AbortError') throw new Error('AI assistance took too long. Check your connection and try again. Your saved records are unchanged.'); throw err; } };
const validateAuthInput = (email, password, mode) => { const cleanEmail = String(email || '').trim().toLowerCase(); if (!cleanEmail || cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return 'Enter a valid email address.'; if (!password) return 'Enter your password.'; if (mode === 'signup' && password.length < 8) return 'Use a password with at least 8 characters.'; if (password.length > 128) return 'Use a password with at most 128 characters.'; return ''; };
function profileCompletion(p){const required=['full_name','institution','department','course_of_study','level','state','service_status','siwes_duration_months'];const missing=required.filter(k=>!String(p?.[k]??'').trim());return {complete:missing.length===0,missing};}
function bindCgpaScaleValidation(form){
 const cgpa=form?.elements?.namedItem('cgpa'),scale=form?.elements?.namedItem('cgpa_scale');
 if(!cgpa||!scale)return;
 const sync=()=>{const max=Number(scale.value||5),value=String(cgpa.value||'').trim();cgpa.max=String(max);cgpa.setCustomValidity(value&&Number(value)>max?'Your CGPA cannot exceed '+max.toFixed(2)+' on the selected scale.':'');};
 scale.addEventListener('change',sync);cgpa.addEventListener('input',sync);sync();
}
async function getStudentProfile(userId){const {data,error}=await supabase.from('profiles').select('*').eq('user_id',userId).maybeSingle();if(error)throw error;return data||{};}
async function goToProfileSetup(nextPath=''){clearUserNowCache();if(nextPath)rememberNextPath(nextPath);history.replaceState({},'','/profile');await profilePage();}
async function goAfterAuth(user){
 clearUserNowCache();
 const next=pendingNextPath();
 let profile={};
 try{profile=await getStudentProfile(user.id);}catch{profile={};}
 if(!profileCompletion(profile).complete){await goToProfileSetup(next);return;}
 takeRememberedNextPath();
 if(next&&next!=='/'){history.replaceState({},'',next);await runRoute(new URL(next,location.origin).pathname);window.scrollTo({top:0,behavior:'instant'});return;}
 history.replaceState({},'','/');await dashboardPage();
}

const shell = (k,t,d,body) => `<section class="page-hero"><div class="shell"><h1 class="serif">${t}</h1><p>${d}</p></div></section><section class="page-body"><div class="shell">${body}</div></section>`;
const msg = (s, bad=false) => `<p class="app-message ${bad?'error':''}" role="status">${esc(s)}</p>`;
const field = (label,name,type='text',required=true,placeholder='') => `<label class="app-field"><span>${label}</span><input name="${name}" type="${type}" ${required?'required':''} placeholder="${placeholder}"></label>`;
const select = (label,name,opts,required=true) => `<label class="app-field"><span>${label}</span><select name="${name}" ${required?'required':''}><option value="">Choose one</option>${opts.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></label>`;
const btn = (s) => `<button class="btn coral" type="submit">${s}</button>`;
const features = makeFeatures({ esc, shell, render, supabase, userNow, getStudentProfile, fmt, safeUrl, msg });
function setPage(path,html){history.pushState({},'',path);if(html)render(html);window.scrollTo({top:0,behavior:'instant'});}
const PAGE_META={
 '/':['SIWESPath | SIWES & Graduate Programmes in Nigeria','Find SIWES placements, graduate internships, graduate trainee programmes and NYSC roles in Nigeria. Track applications, logbook and final report.'],
 '/placements':['SIWES Placements and Graduate Programmes in Nigeria | SIWESPath','Search SIWES placements, graduate internships, graduate trainee programmes and NYSC roles across Nigeria by state and course, with AI matching against your profile.'],
 '/eligibility':['SIWES Eligibility Checker | SIWESPath','Check whether your course, level and SIWES duration fit published placement requirements before you apply.'],
 '/how-it-works':['How SIWESPath Works | Placements, Logbook and Report','From finding a SIWES placement to applications, daily logbook entries and your final report, in one workspace for Nigerian students.'],
 '/resources':['SIWES Resources for Nigerian Students | SIWESPath','Guides and resources for SIWES placement search, applications, logbook writing and final report preparation.'],
 '/about':['About SIWESPath | Built by Fawaz Ibrahim in Lagos','SIWESPath was built in December 2026 by Fawaz Ibrahim, 19, in Lagos. No ITF affiliation, just a free tool to organise placement search, logbook and report.'],
 '/contact':['Contact SIWESPath | Email Fawaz Ibrahim','Email Fawaz Ibrahim, the builder of SIWESPath, with placement corrections, dead links or employer listings. Free tool, no payment ever asked for.'],
 '/sign-up':['Create a Free SIWESPath Account','Sign up free to get AI placement matches, track applications, keep your digital logbook and generate your SIWES report.'],
 '/sign-in':['Sign In | SIWESPath','Sign in to your SIWESPath student workspace.'],
 '/privacy':['Privacy Policy | SIWESPath','How SIWESPath handles student data, including what AI placement matching and logbook drafting send to Gemini.'],
 '/seasons':['SIWES Application Seasons and Deadlines | SIWESPath','When big-company SIWES applications usually open in Nigeria, with closing-date countdowns for programmes with published deadlines.'],
 '/directory':['Companies That Take SIWES Students | SIWESPath Directory','Free directory of Nigerian companies that take SIWES students, searchable by state and course, with addresses and how to apply.'],
 '/prep':['SIWES Aptitude Test Practice | SIWESPath','Timed numerical, verbal and abstract practice for Chevron, Shell and other big-company SIWES aptitude tests, with explanations.'],
 '/cv-builder':['SIWES CV Builder | SIWESPath','Build a clean one-page CV for your SIWES application from your profile, with a completeness score and PDF export.'],
 '/mentors':['SIWES Mentors | SIWESPath','Request guidance from past SIWES students, or volunteer as a mentor for students finding placements.'],
 '/terms':['Terms of Use | SIWESPath','Terms for using SIWESPath placement search, logbook and report tools.'],
 '/demo':['SIWESPath Demo | See How It Works','Open the SIWESPath demo to see placement search, applications, logbook and report tools before you create an account.'],
 '/profile':['My Account | SIWESPath','Your SIWESPath student profile and workspace details.'],
 '/applications':['Application Tracker | SIWESPath','Track your SIWES and graduate programme applications.'],
 '/logbook':['Digital Logbook | SIWESPath','Keep your daily SIWES logbook records in one private workspace.'],
 '/reports':['Final Report | SIWESPath','Draft your SIWES final report from your saved logbook entries.'],
 '/application-kit':['Application Kit | SIWESPath','Prepare a clear SIWES application message.']
};
function applyPageMeta(path){
 const meta=PAGE_META[path]||PAGE_META['/'];
 document.title=meta[0];
 const set=(selector,attr,value)=>{const el=document.querySelector(selector);if(el)el.setAttribute(attr,value);};
 set('meta[name="description"]','content',meta[1]);
 set('link[rel="canonical"]','href','https://siwespath.vercel.app'+(path==='/'?'/':path));
 set('meta[property="og:title"]','content',meta[0]);
 set('meta[property="og:description"]','content',meta[1]);
 set('meta[property="og:url"]','content','https://siwespath.vercel.app'+(path==='/'?'/':path));
 const privatePage=['/profile','/applications','/application-kit','/logbook','/reports','/reset-password','/employers','/sign-in','/sign-up'].includes(path)||path.startsWith('/admin');
 set('meta[name="robots"]','content',privatePage?'noindex,nofollow':'index,follow,max-image-preview:large');
}
function render(html){
 app.innerHTML=html;
 const authForm=app.querySelector('#account-form');if(authForm)authForm.addEventListener('submit',handleAuth);const resetForm=app.querySelector('#reset-password-form');if(resetForm)resetForm.addEventListener('submit',handlePasswordReset);app.querySelectorAll('.password-toggle').forEach(button=>button.addEventListener('click',()=>{const input=button.parentElement.querySelector('input');const reveal=input.type==='password';input.type=reveal?'text':'password';button.textContent=reveal?'Hide':'Show';button.setAttribute('aria-label',reveal?'Hide password':'Show password');button.setAttribute('aria-pressed',String(reveal));}));
 const path=location.pathname.replace(/\/$/,'')||'/';
 applyPageMeta(path);
 const cat=new URLSearchParams(location.search).get('cat');
 const isGraduateCat=cat==='graduates'||cat==='graduate';
 document.querySelectorAll('.nav-links a,.mobile-nav a,.bottom-tabbar a').forEach(a=>{const href=a.getAttribute('href');const active=href==='/placements?cat=graduates'?(path==='/placements'&&isGraduateCat):href==='/placements'?(path==='/placements'&&!isGraduateCat):href===path;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 const more=document.querySelector('.tab-more');if(more)more.classList.toggle('active',['/prep','/cv-builder','/mentors','/logbook','/applications','/how-it-works','/sign-in','/sign-up','/profile'].includes(path));
 const menu=document.querySelector('.mobile-nav');if(menu)menu.classList.remove('open');
 document.querySelectorAll('.menu-toggle,.tab-more').forEach(t=>t.setAttribute('aria-expanded','false'));
 window.SIWESPathLegacyAfterRender?.();
}
async function placements(){
 const PAGE_SIZE=25;
 const user=await userNow();
 let profile={};
 if(user){try{profile=await withTimeout(getStudentProfile(user.id),4000)||{};}catch{profile={};}}
 if(currentPath()!=='/placements')return;
 const params=new URLSearchParams(location.search);
 const rawCat=params.get('cat');
 const cat=['siwes','graduate','graduates','trainee','nysc','open','paid','closing'].includes(rawCat)?rawCat:'';
 let search=params.get('search')||'',state=params.get('state')||'',course=params.get('course')||profile.course_of_study||'';
 let page=0,placementCount=0,employerCount=0,loading=false,requestVersion=0;
 let placementsData=[],employersData=[];
 const stateOptions=NIGERIAN_STATES.map(x=>'<option value="'+esc(x)+'" '+(state===x?'selected':'')+'>'+esc(x)+'</option>').join('');
 const body='<div class="discovery-toolbar"><form id="discovery-search" class="discovery-search-form"><label class="app-field"><span>Search roles, employers or skills</span><input id="discovery-query" type="search" placeholder="e.g. software engineering, Lagos, networking" value="'+esc(search)+'"></label><label class="app-field"><span>Location</span><select id="discovery-state"><option value="">All locations</option>'+stateOptions+'</select></label><label class="app-field"><span>Course or discipline</span><input id="discovery-course" value="'+esc(course)+'" placeholder="e.g. Computer Science"></label><div class="discovery-search-actions"><button class="btn coral" type="submit">Search placements</button><button class="btn light" id="save-search" type="button">Save search</button></div></form></div><div class="discovery-quick-searches" aria-label="Popular placement searches"><span>Quick searches</span><button type="button" class="text-link" data-quick-course="Business Administration" data-quick-state="Lagos">Business Administration in Lagos</button><button type="button" class="text-link" data-quick-course="Human Resources" data-quick-state="Lagos">Human Resources in Lagos</button><button type="button" class="text-link" data-quick-course="Accounting" data-quick-state="Lagos">Accounting in Lagos</button><button type="button" class="text-link" data-quick-course="Marketing" data-quick-state="Lagos">Marketing in Lagos</button></div>'+(user?'<section class="ai-match-panel" aria-labelledby="ai-match-title"><div class="ai-match-head"><div><h2 id="ai-match-title">Which placements actually fit you?</h2><p>Tell SIWESPath your skills, interests and what you want to learn. Gemini ranks current published placements against your saved profile, course, preferred state and goals, and shows why each one fits and what to confirm first.</p></div></div><label class="app-field"><span>Your skills, interests and SIWES goals</span><textarea id="ai-match-note" rows="3" maxlength="1500" placeholder="e.g. I know HTML, CSS and basic JavaScript. I want a Lagos placement where I can learn real web development and IT support."></textarea></label><div class="ai-match-actions"><button class="btn coral" id="ai-match-button" type="button">Match me with AI</button><small>Uses your saved profile and the search filters above. Scores are fit scores, not acceptance chances. Confirm availability with the employer.</small></div><div id="ai-match-results" aria-live="polite"></div></section>':'<section class="ai-match-panel"><h2>Which placements actually fit you?</h2><p>Sign in and complete your profile, then Gemini can rank current placements against your course, preferred state, skills and goals.</p><a class="btn coral" href="/sign-in?next='+encodeURIComponent('/placements'+location.search)+'" data-link>Sign in to get matched</a></section>')+'<section class="discovery-section" id="curated-programmes"><h2>Big-company programmes</h2><p>Loading programmes…</p></section><div id="discovery-status" class="form-note" aria-live="polite">Big-company programmes are above. Search results are below.</div><div id="placement-results"><p>Searching opportunities…</p></div><div class="placement-contribute"><button id="show-placement-form" class="text-link" type="button">Know a SIWES opening? Tell us (free account)</button><div id="placement-form-host"></div></div>'+'<section class="discovery-section faq-section"><h2>Frequently asked questions</h2><div class="info-list">'+PLACEMENTS_FAQ.map(([q,a])=>'<div class="info-row" style="display:block"><h3 style="margin:0 0 6px">'+esc(q)+'</h3><p class="muted" style="margin:0;max-width:760px;line-height:1.8">'+esc(a)+'</p></div>').join('')+'</div><nav class="top-quick-links" aria-label="Guides and tools"><a href="/directory" data-link>Company directory</a><a href="/seasons" data-link>When applications open</a><a href="/guides">All SIWES guides</a><a href="/guides/companies-that-accept-siwes-students-lagos">SIWES companies in Lagos</a><a href="/guides/graduate-internships-nigeria">Graduate internships</a><a href="/guides/graduate-trainee-programmes-nigeria">Graduate trainee programmes</a><a href="/prep" data-link>Aptitude test prep</a><a href="/cv-builder" data-link>CV builder</a></nav></section>';
 render(shell('Placements','SIWES placements and graduate programmes.','Search SIWES placements, graduate internships, graduate trainee programmes and NYSC roles across Nigeria. Filter by location and course, save searches and prepare applications.',body));
 try{
  const curatedResult=features.curatedSection();
  if(curatedResult?.catch)curatedResult.catch(()=>{const curatedHost=document.querySelector('#curated-programmes');if(curatedHost)curatedHost.innerHTML='<h2>Big-company programmes</h2>'+msg('Programmes could not load. Please refresh, or browse the search results below.',true);});
 }catch{const curatedHost=document.querySelector('#curated-programmes');if(curatedHost)curatedHost.innerHTML='<h2>Big-company programmes</h2>'+msg('Programmes could not load. Please refresh, or browse the search results below.',true);}
 const host=document.querySelector('#placement-results');
 const value=id=>String(document.getElementById(id)?.value||'').trim();
 const hasContact=p=>Boolean((p.application_url&&safeUrl(p.application_url))||(p.company_url&&safeUrl(p.company_url))||(p.employer_email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.employer_email.trim()))||(p.itf_contact_email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.itf_contact_email.trim()))||(p.employer_phone&&p.employer_phone.replace(/[^+0-9]/g,'').length>=7));
 const catQuery={siwes:'SIWES',graduate:'graduate',graduates:'graduate',trainee:'trainee',nysc:'NYSC'}[cat]||'';
 const matchesCat=p=>{
  if(!cat)return true;
  const text=[p.organisation,p.role_title,p.field,p.description,p.eligibility_criteria,p.programme_type,p.category,p.opportunity_type,p.type].filter(Boolean).join(' ').toLowerCase();
  if(cat==='siwes')return /\b(siwes|industrial training|student intern|intern(ship)?\b)/.test(text);
  if(cat==='graduate'||cat==='graduates')return /\bgraduate/.test(text);
  if(cat==='trainee')return /\btrainee/.test(text);
  if(cat==='nysc')return /\b(nysc|national youth service)/.test(text);
  if(cat==='open')return String(p.availability_status||'').toLowerCase()==='open';
  if(cat==='paid')return p.is_paid===true||Boolean(p.stipend||p.allowance)||/\b(paid|stipend|allowance|salary)/.test(text);
  if(cat==='closing'){if(!p.deadline)return false;const days=Math.ceil((new Date(String(p.deadline).slice(0,10)+'T23:59:59')-Date.now())/86400000);return days>=0&&days<=30;}
  return true;
 };
 const renderable=p=>hasContact(p)&&Boolean(getPublicPlacementStatus(p))&&matchesCat(p);
 const renderOpportunity=p=>{
  const status=getPublicPlacementStatus(p);
  if(!status)return '';
  const reasons=getOpportunityMatchReasons(profile,p);
  let actions=status.key==='confirmed'?'<span class="placement-verification verified">'+esc(status.label)+'</span>':'<span class="placement-verification unverified">'+esc(status.label)+'</span>';
  actions+=(p.application_url&&safeUrl(p.application_url)?'<a class="text-link" href="'+esc(safeUrl(p.application_url))+'" target="_blank" rel="noopener noreferrer">'+(p.application_url.startsWith('mailto:')?'Email / apply':'Apply / programme details')+'</a>':'');
  actions+=(p.source_url&&safeUrl(p.source_url)?'<a class="text-link" href="'+esc(safeUrl(p.source_url))+'" target="_blank" rel="noopener noreferrer">Original listing</a>':'');
  actions+=(p.company_url&&safeUrl(p.company_url)?'<a class="text-link" href="'+esc(safeUrl(p.company_url))+'" target="_blank" rel="noopener noreferrer">Official website</a>':'');
  actions+=(p.employer_email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.employer_email.trim())?'<a class="text-link" href="mailto:'+esc(p.employer_email.trim())+'?subject='+encodeURIComponent('SIWES / Industrial Training enquiry')+'">Employer email</a>':'');
  actions+=(p.employer_phone&&p.employer_phone.replace(/[^+0-9]/g,'').length>=7?'<a class="text-link" href="tel:'+esc(p.employer_phone.replace(/[^+0-9]/g,''))+'">Call employer</a>':'');
  actions+=features.countdownChip(p.deadline);
  actions+='<a class="text-link" href="/application-kit?organisation='+encodeURIComponent(p.organisation)+'&role='+encodeURIComponent(p.role_title||'SIWES placement')+'" data-link>Prepare application</a>';
  actions+='<button class="btn light save-placement" data-id="'+esc(p.id)+'" type="button">Save to applications</button>';
  return '<article class="placement-row"><div class="placement-meta"><span>'+esc(p.field||'Field not stated')+'</span><span>'+'Opportunity listing'+'</span></div><h2>'+esc(p.organisation)+'</h2><h3>'+esc(p.role_title||'SIWES opportunity')+'</h3><p>'+esc(p.description||'No description supplied.')+'</p>'+(p.eligibility_criteria?'<p class="placement-criteria"><b>Requirements:</b> '+esc(p.eligibility_criteria)+'</p>':'')+(reasons.length?'<p class="placement-match-reasons"><b>Why it may fit:</b> '+esc(reasons.join(', '))+'</p>':'')+'<div class="placement-details"><span><b>State:</b> '+esc(p.state||'Not stated')+'</span><span><b>Deadline:</b> '+fmt(p.deadline)+'</span><span><b>Listed:</b> '+fmt((p.created_at||'').slice(0,10))+'</span></div><div class="placement-actions">'+(p.verified?'<span class="placement-verification verified">Source reviewed</span>':'<span class="placement-verification unverified">Source not reviewed</span>')+actions+'</div>'+(p.last_checked_at?'<small>Last checked '+fmt(String(p.last_checked_at).slice(0,10))+'</small>':'')+'</article>';
 };
 const renderEmployer=x=>{
  return '<article class="placement-row"><div class="placement-meta"><span>'+esc(x.business_line||'Employer directory')+'</span><span>'+esc(x.source_type||'Employer directory')+'</span></div><h2>'+esc(x.organisation)+'</h2><p>'+esc(x.address||'Address not listed by source')+'</p><div class="placement-details"><span><b>State:</b> '+esc(x.state||getPlacementLocationState(x))+'</span><span><b>ITF area office:</b> '+esc(x.area_office||'Not stated')+'</span></div>'+(x.courses?'<p class="placement-criteria"><b>Courses:</b> '+esc(x.courses)+'</p>':'')+(x.students_requested?'<p>Students requested: '+esc(x.students_requested)+'</p>':'')+'<div class="placement-actions">'+(x.application_url&&safeUrl(x.application_url)?'<a class="text-link" href="'+esc(safeUrl(x.application_url))+'" target="_blank" rel="noopener noreferrer">Application / programme details</a>':'')+(x.official_url&&safeUrl(x.official_url)&&x.official_url!==x.application_url?'<a class="text-link" href="'+esc(safeUrl(x.official_url))+'" target="_blank" rel="noopener noreferrer">Official website</a>':'')+(x.contact_email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.contact_email)?'<a class="text-link" href="mailto:'+esc(x.contact_email)+'?subject='+encodeURIComponent('SIWES placement enquiry')+'">Email organisation</a>':'')+(x.contact_phone&&/^[+0-9()\\-\s]{7,24}$/.test(x.contact_phone)?'<a class="text-link" href="tel:'+esc(x.contact_phone.replace(/[^+0-9]/g,''))+'">Call organisation</a>':'')+'<a class="text-link" href="/application-kit?organisation='+encodeURIComponent(x.organisation)+'" data-link>Draft an enquiry</a>'+'</div></article>';
 };
 const paint=()=>{
  if(!host.isConnected||currentPath()!=='/placements')return;
  const rows=placementsData.filter(renderable);
  const ranked=rankOpportunities(profile,rows);
  const sorted=ranked.map(x=>x.opportunity);
  if(cat==='closing')sorted.sort((a,b)=>String(a.deadline||'').localeCompare(String(b.deadline||'')));
  const opportunityHtml=sorted.length?'<div class="placement-list">'+sorted.map(renderOpportunity).join('')+'</div>':'<div class="empty-state"><b>No directory placements match your search.</b><p>Big-company programmes above use the same filters and are counted separately. Try a broader search or select another state or course. Companies you can contact are below.</p></div>';
  const directoryHtml=employersData.length?'<div class="placement-list">'+employersData.map(renderEmployer).join('')+'</div>':'<div class="empty-state"><b>No matching organisation records found.</b><p>Try another search term or location.</p></div>';
  const totalCount=Math.max(placementCount,employerCount);
  const pages=Math.max(1,Math.ceil(totalCount/PAGE_SIZE));
  if(page>=pages)page=pages-1;
  const pagination='<div class="directory-pagination"><span class="form-note">Directory results page '+(page+1)+' of '+pages+'. '+placementCount+(placementCount===1?' opportunity':' opportunities')+'. '+employerCount+(employerCount===1?' company':' companies')+' to contact</span><div><button id="discovery-prev" class="btn light" type="button" '+(page===0?'disabled':'')+'>Previous</button> <button id="discovery-next" class="btn light" type="button" '+((page+1)*PAGE_SIZE>=totalCount?'disabled':'')+'>Next</button></div></div>';
  host.innerHTML='<section class="discovery-section"><h2>Published opportunities</h2><p class="form-note">Specific roles and programmes with an application route. Availability labels show whether the employer has confirmed an opening.</p>'+opportunityHtml+'</section><section class="discovery-section"><h2>Organisations to contact</h2><p class="form-note">Employers and ITF directory leads. A directory entry is not a confirmed vacancy.</p>'+directoryHtml+'</section>'+pagination;
 };
 async function runSearch(reset=true){
  if(!host.isConnected||currentPath()!=='/placements')return;
  if(reset){page=0;placementCount=0;employerCount=0;}
  loading=true;
  const current=++requestVersion;
  const q=value('discovery-query'),st=value('discovery-state'),cr=value('discovery-course');
  window.dispatchEvent(new CustomEvent('siwespath:placement-filter',{detail:{q,state:st,course:cr}}));
  const statusEl=document.getElementById('discovery-status');if(statusEl)statusEl.textContent='Searching the full opportunity and employer directories…';
  host.innerHTML='<p>Loading search results…</p>';
  try{
   const settled=await Promise.allSettled([
    supabase.rpc('search_siwes_placements',{p_query:q||catQuery||null,p_state:st||null,p_course:cr||null,p_limit:PAGE_SIZE,p_offset:page*PAGE_SIZE}),
    supabase.rpc('search_siwes_employers',{p_query:q||null,p_state:st||null,p_course:cr||null,p_limit:PAGE_SIZE,p_offset:page*PAGE_SIZE})
   ]);
   if(current!==requestVersion||!host.isConnected||currentPath()!=='/placements')return;
   const opps=settled[0].status==='fulfilled'?settled[0].value:{data:null,error:settled[0].reason};
   const employers=settled[1].status==='fulfilled'?settled[1].value:{data:null,error:settled[1].reason};
   if(opps.error&&employers.error)throw opps.error;
   placementsData=opps.error?[]:(opps.data||[]);
   employersData=employers.error?[]:(employers.data||[]);
   const recompute=(rows,previous)=>rows.length?Number(rows[0]?.total_count||(page*PAGE_SIZE+rows.length)):(page===0?0:previous);
   placementCount=opps.error?(page===0?0:placementCount):recompute(placementsData,placementCount);
   employerCount=employers.error?(page===0?0:employerCount):recompute(employersData,employerCount);
   // When every matching placement is on this page, count only rows that
   // actually render (contact route, public status and category filter),
   // so the count and pagination match what the student can see.
   if(!opps.error&&page===0&&placementsData.length>=placementCount)placementCount=placementsData.filter(renderable).length;
   const partialNote=opps.error||employers.error?' Some results could not load. The big-company programmes above are still available.':'';
   const countText='Directory search below: '+placementCount+(placementCount===1?' published opportunity':' published opportunities')+' and '+employerCount+(employerCount===1?' organisation lead':' organisation leads')+' match. Big-company programmes above are counted separately.'+partialNote;
   const statusNow=document.getElementById('discovery-status');if(statusNow)statusNow.textContent=countText;
   const next=new URL(location.href);
   ['search','state','course'].forEach(key=>next.searchParams.delete(key));
   if(cat)next.searchParams.set('cat',cat);else next.searchParams.delete('cat');
   if(q)next.searchParams.set('search',q);
   if(st)next.searchParams.set('state',st);
   if(cr)next.searchParams.set('course',cr);
   history.replaceState({},'',next.pathname+next.search);
   paint();
  }catch(error){
   if(current!==requestVersion||!host.isConnected||currentPath()!=='/placements')return;
   placementsData=[];employersData=[];if(page===0){placementCount=0;employerCount=0;}
   host.innerHTML=msg('Search could not be completed. '+(error?.message||'Please try again.')+' The big-company programmes above are still available.',true);
   const statusNow=document.getElementById('discovery-status');if(statusNow)statusNow.textContent='Search is temporarily unavailable. Big-company programmes are above.';
  }finally{
   if(current===requestVersion)loading=false;
  }
 }
 document.getElementById('discovery-search').addEventListener('submit',e=>{e.preventDefault();runSearch(true);});
 document.querySelector('.discovery-quick-searches')?.addEventListener('click',e=>{const b=e.target.closest('[data-quick-course]');if(!b)return;document.getElementById('discovery-course').value=b.dataset.quickCourse;document.getElementById('discovery-state').value=b.dataset.quickState;document.getElementById('discovery-query').value='';runSearch(true);});
 let debounce;
 const scheduleSearch=()=>{clearTimeout(debounce);debounce=setTimeout(()=>runSearch(true),400);};
 document.getElementById('discovery-query').addEventListener('input',scheduleSearch);
 document.getElementById('discovery-course').addEventListener('input',scheduleSearch);
 document.getElementById('discovery-state').addEventListener('change',()=>runSearch(true));
 document.getElementById('discovery-course').addEventListener('change',()=>{clearTimeout(debounce);runSearch(true);});
 host.addEventListener('click',async e=>{
  if(e.target.closest('#discovery-prev')){if(!loading&&page>0){page--;await runSearch(false);}return;}
  if(e.target.closest('#discovery-next')){if(!loading&&(page+1)*PAGE_SIZE<Math.max(placementCount,employerCount)){page++;await runSearch(false);}return;}
  const b=e.target.closest('.save-placement');if(!b||b.disabled)return;
  b.disabled=true;b.textContent='Checking…';
  try{
   const currentUser=await userNow();
   if(!currentUser){rememberNextPath('/placements'+location.search);setPage(signInNextUrl('/placements'+location.search),authPage('signin'));return;}
   const studentProfile=await getStudentProfile(currentUser.id);
   if(!profileCompletion(studentProfile).complete){await goToProfileSetup('/placements'+location.search);return;}
   const p=placementsData.find(x=>x.id===b.dataset.id);
   if(!p)throw new Error('This placement is no longer in the current results. Refresh and try again.');
   const {data:result,error}=await supabase.rpc('save_placement_once',{p_placement_id:p.id});
   if(error)throw error;
   b.textContent=result?.saved?'Saved':'Already saved';b.disabled=true;
  }catch(error){
   console.error('SIWESPath placement save failed:',error);
   b.disabled=false;b.textContent='Try again';
   alert(error?.message||'Could not save this placement. Please try again.');
  }
 });
 const aiMatchButton=document.querySelector('#ai-match-button');
 if(aiMatchButton)aiMatchButton.onclick=async()=>{
  if(aiMatchButton.disabled)return;
  const note=document.querySelector('#ai-match-note').value.trim(),results=document.querySelector('#ai-match-results');
  aiMatchButton.disabled=true;aiMatchButton.textContent='Matching you…';
  results.innerHTML='<p class="form-note">Reading your profile and ranking current placements. This can take a few seconds.</p>';
  try{
   const {data:sessionData}=await supabase.auth.getSession();
   const accessToken=sessionData.session?.access_token;
   if(!accessToken)throw new Error('Sign in again to use AI placement matching.');
   const response=await assistFetch({method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+accessToken},body:JSON.stringify({action:'placement_match',studentNote:note,filters:{query:value('discovery-query')||catQuery,state:value('discovery-state'),course:value('discovery-course')}})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result.error||'AI placement matching is unavailable right now.');
   if(!result.matches?.length){results.innerHTML='<div class="empty-state"><b>No matches yet.</b><p>'+esc(result.summary||'Try a broader search and run matching again.')+'</p></div>';return;}
   results.innerHTML='<p class="ai-match-summary">'+esc(result.summary||'Your best current matches, ranked by fit.')+'</p><p class="form-note">Ranked from '+esc(result.candidates_considered||result.matches.length)+' current published placements.</p><div class="ai-match-list">'+result.matches.map((m,i)=>{
    const apply=m.application_url&&safeUrl(m.application_url)?'<a class="text-link" href="'+esc(safeUrl(m.application_url))+'" target="_blank" rel="noopener noreferrer">Apply / programme details</a>':'';
    const source=m.source_url&&safeUrl(m.source_url)?'<a class="text-link" href="'+esc(safeUrl(m.source_url))+'" target="_blank" rel="noopener noreferrer">Original listing</a>':'';
    const availability=m.availability_status==='open'&&m.source_reviewed?'Availability confirmed':'Confirm availability with employer';
    return '<article class="ai-match-card"><div class="ai-match-score"><b>'+esc(m.score)+'</b><span>fit score</span></div><div class="ai-match-main"><p class="placement-meta"><span>#'+(i+1)+' match</span><span>'+esc(m.field||'Field not stated')+'</span><span>'+esc(availability)+'</span></p><h3>'+esc(m.organisation)+'</h3><p class="ai-match-role">'+esc(m.role_title||'SIWES opportunity')+'. '+esc(m.state||'Location not stated')+'. Deadline: '+fmt(m.deadline)+'</p>'+(m.why_fit?.length?'<div class="ai-match-block"><b>Why it fits you</b><ul>'+m.why_fit.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'')+(m.watch_outs?.length?'<div class="ai-match-block watch"><b>Confirm before you apply</b><ul>'+m.watch_outs.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'')+(m.next_step?'<p class="ai-match-next"><b>Next step:</b> '+esc(m.next_step)+'</p>':'')+'<div class="placement-actions">'+apply+source+'<a class="text-link" href="/application-kit?organisation='+encodeURIComponent(m.organisation)+'&role='+encodeURIComponent(m.role_title||'SIWES placement')+'" data-link>Prepare application</a></div></div></article>';
   }).join('')+'</div>';
  }catch(error){
   results.innerHTML=msg(error?.message||'AI placement matching failed. The placements below are unchanged.',true);
  }finally{
   aiMatchButton.disabled=false;aiMatchButton.textContent='Match me with AI';
  }
 };
 document.querySelector('#save-search').onclick=async()=>{
  const saveButton=document.querySelector('#save-search');if(saveButton?.disabled)return;
  if(!user){rememberNextPath('/placements'+location.search);setPage(signInNextUrl('/placements'+location.search),authPage('signin'));return;}
  const q=value('discovery-query'),st=value('discovery-state'),cr=value('discovery-course');
  const name=window.prompt('Name this saved search:',[cr,st,q].filter(Boolean).join(', ')||'My SIWES search');
  if(!name||!name.trim())return;
  if(saveButton){saveButton.disabled=true;saveButton.textContent='Saving…';}
  try{
   const {error}=await supabase.from('saved_searches').insert({user_id:user.id,name:name.trim(),query_text:q||catQuery||null,state:st||null,course:cr||null,alerts_enabled:true});
   if(error)alert('Could not save this search. Check your internet and try again.');
   else{const statusEl=document.getElementById('discovery-status');if(statusEl)statusEl.textContent='Saved. New matching opportunities will appear in your in-app notifications.';}
  }finally{if(saveButton?.isConnected){saveButton.disabled=false;saveButton.textContent='Save search';}}
 };
 document.querySelector('#show-placement-form').onclick=async()=>{
  const existing=document.querySelector('#suggest-placement');
  if(existing){existing.querySelector('[name="organisation"]')?.focus();existing.scrollIntoView({behavior:'smooth',block:'nearest'});return;}
  const u=await userNow();if(!u){rememberNextPath('/placements'+location.search);setPage(signInNextUrl('/placements'+location.search),authPage('signin'));return;}
  if(currentPath()!=='/placements')return;
  const box=document.querySelector('#placement-form-host');if(!box)return;
  box.innerHTML='<form id="suggest-placement" class="workbench app-form">'+field('Organisation','organisation')+field('Role / department','role_title','text',false)+field('Field / discipline','field','text',false)+field('State','state','text',false)+field('Official source URL','source_url','url',false)+field('Application URL','application_url','url',false)+field('Deadline','deadline','date',false)+'<label class="app-field"><span>What should students know?</span><textarea name="description" rows="3" placeholder="Include only information shown by the organisation or source."></textarea></label>'+btn('Submit for review')+'<div id="suggest-feedback"></div></form>';
 };
 document.querySelector('#placement-form-host').addEventListener('submit',async e=>{
  if(e.target.id!=='suggest-placement')return;e.preventDefault();
  const form=e.target,button=form.querySelector('button[type="submit"]'),feedback=form.querySelector('#suggest-feedback');
  if(button?.disabled)return;
  const fd=new FormData(form),source=fd.get('source_url'),apply=fd.get('application_url');
  if(source&&!safeUrl(source)||apply&&!safeUrl(apply)){if(feedback)feedback.innerHTML=msg('Use valid http or https links.',true);return;}
  if(button){button.disabled=true;button.textContent='Submitting…';}
  try{
   const u=await userNow();
   if(!u){rememberNextPath('/placements'+location.search);if(feedback)feedback.innerHTML=msg('Your session has expired. Sign in again, then submit this listing. Your entries are still in the form.',true)+'<a class="text-link" href="'+signInNextUrl('/placements'+location.search)+'" data-link>Sign in again</a>';return;}
   const {error}=await supabase.from('placements').insert({submitted_by:u.id,organisation:fd.get('organisation'),role_title:fd.get('role_title')||null,field:fd.get('field')||null,state:fd.get('state')||null,source_url:source||null,application_url:apply||null,deadline:fd.get('deadline')||null,description:fd.get('description')||null,verified:false,seeded:false,listing_status:'needs_review',availability_status:'check_availability'});
   if(error&&/jwt|auth|session|row-level security/i.test(error.message||'')){rememberNextPath('/placements'+location.search);if(feedback)feedback.innerHTML=msg('Your session has expired. Sign in again, then submit this listing. Your entries are still in the form.',true)+'<a class="text-link" href="'+signInNextUrl('/placements'+location.search)+'" data-link>Sign in again</a>';return;}
   if(feedback)feedback.innerHTML=error?msg('Could not send this listing. Check your internet and try again.',true):msg('Thanks. Your listing is submitted for review and will not be shown as verified.');
   if(!error)form.reset();
  }finally{if(button?.isConnected){button.disabled=false;button.textContent='Submit for review';}}
 });
 await runSearch(true);
}

function authPage(mode){
 const signup=mode==='signup';
 const next=pendingNextPath();
 const nextQuery=next?'?next='+encodeURIComponent(next):'';
 const emailField='<label class="app-field" for="account-email"><span>Email address</span><input id="account-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com" required></label>';
 const passwordField='<div class="app-field"><label for="account-password">Password</label><div class="password-input-wrap"><input id="account-password" name="password" type="password" autocomplete="'+(signup?'new-password':'current-password')+'" minlength="'+(signup?'8':'1')+'" '+(signup?'maxlength="128" ':'')+'enterkeyhint="done" placeholder="'+(signup?'8 to 128 characters':'Your password')+'" required><button class="password-toggle" type="button" aria-label="Show password" aria-pressed="false">Show</button></div>'+(signup?'<small class="field-hint">Use 8 to 128 characters. You can use your password manager.</small>':'')+'</div>';
 const nameField='<label class="app-field" for="account-name"><span>Full name</span><input id="account-name" name="full_name" type="text" autocomplete="name" autocapitalize="words" placeholder="Your name" required></label>';
 const signupNote='<p class="form-note">Just the basics for now. You can add your school, department and course after confirming your email.</p><p class="form-note">Want to look around first? <a class="text-link" href="/placements" data-link>Browse placements without an account</a></p>';
 const forgot=!signup?'<button class="text-link forgot-password" id="forgot-password" type="button">Forgot password?</button>':'';
 return shell(signup?'Student registration':'Welcome back',signup?'Create your account in a moment.':'Sign in to continue.',signup?'Find SIWES placements, track applications and organise your SIWES work.':'Your applications and logbook are private to your account.',`<div class="auth-wrap"><form id="account-form" data-auth-mode="${signup?'signup':'signin'}" class="workbench app-form">${signup?'<div class="auth-progress"><span>ACCOUNT DETAILS</span><span>STEP 1 OF 2</span></div>':''}${signup?nameField+emailField+passwordField:emailField+passwordField}${forgot}${signup?signupNote:''}<button class="btn coral" type="submit">${signup?'Create account':'Sign in'}</button><div class="auth-divider"><span>or</span></div><button class="btn light google-auth" type="button" id="google-signin">Continue with Google</button><div id="account-feedback" aria-live="polite"></div><p class="form-note">${signup?'Already registered?':'New to SIWESPath?'} <a class="text-link" href="${(signup?'/sign-in':'/sign-up')+nextQuery}" data-link>${signup?'Sign in':'Create an account'}</a></p></form></div>`);
}
async function authRoute(mode){
 render(authPage(mode));
 const user=await userNow();
 if(!user)return;
 const path=location.pathname.replace(/\/+$/,'')||'/';
 if(path!=='/sign-in'&&path!=='/sign-up')return;
 await goAfterAuth(user);
}
function showConfirmationResend(email,message){
 const feedback=document.querySelector('#account-feedback');if(!feedback)return;feedback.innerHTML=msg(message);
 const button=document.createElement('button');button.type='button';button.className='text-link';button.textContent='Resend confirmation email';
 button.addEventListener('click',()=>resendConfirmationEmail(email,button));feedback.append(button);
}
async function resendConfirmationEmail(email,button){
 if(button.disabled)return;
 const feedback=document.querySelector('#account-feedback'),address=String(email||'').trim().toLowerCase();
 if(!address){if(feedback)feedback.innerHTML=msg('Enter your email address first, then try again.',true);return;}
 const next=pendingNextPath();if(next)rememberNextPath(next);
 button.disabled=true;button.textContent='Sending…';
 try{const {error}=await supabase.auth.resend({type:'signup',email:address,options:{emailRedirectTo:location.origin+'/auth/callback'+(next?'?next='+encodeURIComponent(next):'')}});if(error)throw error;if(feedback)feedback.innerHTML=msg('A new confirmation email has been requested. Check your inbox and spam folder.');}
 catch(error){if(feedback)feedback.innerHTML=msg(error.message||'Could not resend the confirmation email. Please try again.',true);}
 finally{if(button.isConnected){button.disabled=false;button.textContent='Resend confirmation email';}}
}
async function requestPasswordReset(){
 const email=String(document.querySelector('#account-email')?.value||'').trim().toLowerCase();
 const feedback=document.querySelector('#account-feedback');
 if(!email){if(feedback)feedback.innerHTML=msg('Enter your email address first, then choose Forgot password.',true);document.querySelector('#account-email')?.focus();return;}
 const button=document.querySelector('#forgot-password');if(button?.disabled)return;
 const next=pendingNextPath();if(next)rememberNextPath(next);
 if(button){button.disabled=true;button.textContent='Sending…';}
 try{const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/reset-password'+(next?'?next='+encodeURIComponent(next):'')});if(error)throw error;if(feedback)feedback.innerHTML=msg('If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.');}
 catch(error){if(feedback)feedback.innerHTML=msg(error.message||'Could not send a reset link. Please try again.',true);}
 finally{if(button?.isConnected){button.disabled=false;button.textContent='Forgot password?';}}
}
function resetPasswordPage(){
 return shell('Account recovery','Choose a new password.','Use the link we emailed you to return here and finish resetting your account.',`<div class="auth-wrap"><form id="reset-password-form" class="workbench app-form"><div class="app-field"><label for="new-password">New password</label><div class="password-input-wrap"><input id="new-password" name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required placeholder="8 to 128 characters"><button class="password-toggle" type="button" aria-label="Show password" aria-pressed="false">Show</button></div><small class="field-hint">Use 8 to 128 characters.</small></div><button class="btn coral" type="submit">Save new password</button><div id="reset-feedback" aria-live="polite"></div></form></div>`);
}
async function handlePasswordReset(e){
 e.preventDefault();const form=e.currentTarget,feedback=document.querySelector('#reset-feedback'),button=form.querySelector('button[type="submit"]'),password=String(new FormData(form).get('password')||'');
 if(button.disabled)return;
 if(password.length<8){if(feedback)feedback.innerHTML=msg('Use a password with at least 8 characters.',true);return;}
 if(password.length>128){if(feedback)feedback.innerHTML=msg('Use a password with at most 128 characters.',true);return;}
 const next=pendingNextPath();if(next)rememberNextPath(next);
 button.disabled=true;button.textContent='Saving…';
 try{const {data}=await supabase.auth.getSession();if(!data.session)throw new Error('This reset link has expired or has already been used. Request a new one from the sign-in page.');const {error}=await supabase.auth.updateUser({password});if(error)throw error;if(feedback)feedback.innerHTML=msg('Your password has been updated. You are signed in.');const resetUser=data.session.user;setTimeout(()=>{goAfterAuth(resetUser);},900);}
 catch(error){if(feedback)feedback.innerHTML=msg(error.message||'Could not update your password. Request a new reset link and try again.',true);if(button.isConnected){button.disabled=false;button.textContent='Save new password';}}
}
async function startGoogleSignIn(){const button=document.querySelector('#google-signin');if(button?.disabled)return;if(button){button.disabled=true;button.textContent='Opening Google…';}const feedback=document.querySelector('#account-feedback');const next=pendingNextPath();if(next)rememberNextPath(next);const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/auth/callback',queryParams:{access_type:'offline',prompt:'select_account'}}});if(error){if(feedback)feedback.innerHTML=msg(error.message,true);if(button?.isConnected){button.disabled=false;button.textContent='Continue with Google';}}}
async function finishGoogleSignIn(){const next=pendingNextPath();if(next)rememberNextPath(next);const {data,error}=await supabase.auth.getSession();if(error||!data.session){render(shell('Sign-in incomplete','Google sign-in did not finish.','Please try again or use your email and password.',`<a class="btn coral" href="/sign-in${next?'?next='+encodeURIComponent(next):''}" data-link>Back to sign in</a>`));return;}const u=data.session.user;const {error:profileError}=await supabase.from('profiles').upsert({user_id:u.id,full_name:u.user_metadata?.full_name||u.user_metadata?.name||u.email,institution:u.user_metadata?.institution||'',department:u.user_metadata?.department||''},{onConflict:'user_id',ignoreDuplicates:true});if(profileError){render(shell('Profile setup','Your Google account connected, but your profile could not be prepared.',profileError.message,`<a class="btn coral" href="/profile" data-link>Open profile</a>`));return;}await goAfterAuth(u);}
async function handleAuth(e){e.preventDefault();const f=e.target;if(!(f instanceof HTMLFormElement))return;const mode=f.dataset.authMode||(location.pathname.replace(/\/+$/,'')==='/sign-up'?'signup':'signin');const fd=new FormData(f),email=String(fd.get('email')||'').trim().toLowerCase(),password=String(fd.get('password')||''),feedback=document.querySelector('#account-feedback');const submit=f.querySelector('button[type="submit"]');if(submit.disabled)return;submit.disabled=true;submit.textContent='Please wait…';const next=pendingNextPath();if(next)rememberNextPath(next);
 try{let result;const authError=validateAuthInput(email,password,mode);if(authError)throw new Error(authError);if(mode==='signup'){result=await supabase.auth.signUp({email,password,options:{data:{full_name:fd.get('full_name')},emailRedirectTo:location.origin+'/auth/callback'+(next?'?next='+encodeURIComponent(next):'')}});if(result.error)throw result.error;const u=result.data.user;if(u&&result.data.session){const {error}=await supabase.from('profiles').upsert({user_id:u.id,full_name:fd.get('full_name')},{onConflict:'user_id'});if(error)throw error;}if(result.data.session){feedback.innerHTML=msg('Account created. Complete your student profile to continue.');await goToProfileSetup(next);return;}showConfirmationResend(email,'Account created. Check your email for the confirmation link, then sign in to complete your student profile.');}else{result=await supabase.auth.signInWithPassword({email,password});if(result.error)throw result.error;const u=result.data.user;const {error:profileError}=await supabase.from('profiles').upsert({user_id:u.id,full_name:u.user_metadata?.full_name||u.email,institution:u.user_metadata?.institution||'',department:u.user_metadata?.department||''},{onConflict:'user_id',ignoreDuplicates:true});if(profileError)throw profileError;await goAfterAuth(u);return;}}
 catch(err){const message=String(err?.message||'Something went wrong. Please try again.');if(mode==='signin'&&(/email not confirmed/i.test(message)||err?.code==='email_not_confirmed'))showConfirmationResend(email,'Your email has not been confirmed yet. Request a fresh confirmation link below, then check your inbox.');else if(/invalid login credentials/i.test(message))feedback.innerHTML=msg('The email or password is incorrect. Check both and try again.',true);else if(/user already registered/i.test(message))feedback.innerHTML=msg('An account already exists for this email. Sign in instead.',true);else feedback.innerHTML=msg(message,true);}finally{submit.disabled=false;submit.textContent=mode==='signup'?'Create account':'Sign in';}}
async function dashboardPage(){
 const u=await userNow();if(!u){legacyPage('/');return;}
 const results=await Promise.all([
  supabase.from('profiles').select('*').eq('user_id',u.id).maybeSingle(),
  supabase.from('applications').select('*',{count:'exact',head:true}).eq('user_id',u.id),
  supabase.from('entries').select('*',{count:'exact',head:true}).eq('user_id',u.id),
  supabase.from('placements').select('id',{count:'exact',head:true}).eq('listing_status','open').eq('availability_status','open').eq('verified',true).or('deadline.is.null,deadline.gte.'+localDateKey()),
  supabase.from('placements').select('id',{count:'exact',head:true}).eq('listing_status','open').eq('availability_status','check_availability').or('deadline.is.null,deadline.gte.'+localDateKey()),
  supabase.from('applications').select('id,organisation,role_title,status').eq('user_id',u.id).order('updated_at',{ascending:false}).limit(3),
  supabase.from('notifications').select('id,title,message,href,read_at,created_at').eq('user_id',u.id).order('created_at',{ascending:false}).limit(5),
  supabase.from('saved_searches').select('id,name,query_text,state,course,alerts_enabled,created_at').eq('user_id',u.id).order('created_at',{ascending:false}).limit(5),
  supabase.from('app_admins').select('user_id').eq('user_id',u.id).maybeSingle()
 ]);
 const p=results[0].data||{},appsCount=results[1].count||0,entriesCount=results[2].count||0,placementsCount=(results[3].count||0)+(results[4].count||0),recent=results[5].data||[];
 const notifications=results[6].data||[],savedSearches=results[7].data||[],isAdmin=Boolean(results[8].data);
 const recommendationResult=await supabase.rpc('search_siwes_placements',{
  p_query:null,p_state:p.preferred_state||p.state||null,p_course:p.course_of_study||p.department||null,p_limit:6,p_offset:0
 });
 const recommendations=rankOpportunities(p,recommendationResult.data||[]).slice(0,4);
 const name=p.full_name||u.user_metadata?.full_name||u.user_metadata?.name||u.email?.split('@')[0]||'there';
 const missing=!p.full_name||!p.institution||!p.department||!p.course_of_study||!p.level;
 const start=p.start_date?new Date(p.start_date+'T00:00:00'):null,elapsed=start&&!Number.isNaN(start.getTime())?Math.max(0,Math.floor((Date.now()-start.getTime())/2592000000)):0,progress=start?Math.min(100,Math.round(elapsed/Number(p.siwes_duration_months||6)*100)):0;
 const next=(entriesCount>0?'<a class="btn coral" href="/reports" data-link>Draft my report</a>':'<a class="btn coral" href="/logbook" data-link>Add my first logbook entry</a>');
 const recentHtml=recent.length?recent.map(x=>'<div class="dashboard-recent"><b>'+esc(x.organisation)+'</b><span>'+esc(x.role_title||'SIWES placement')+'. '+esc(x.status)+'</span></div>').join(''):'<p>No applications yet. Save a placement to keep track of it here.</p>';
 const recommendationHtml=recommendationResult.error?'<p class="form-note">Recommendations are temporarily unavailable.</p>':recommendations.length?recommendations.map(x=>'<div class="dashboard-recent"><b>'+esc(x.opportunity.organisation)+'</b><span>'+esc(x.opportunity.role_title||'SIWES opportunity')+'</span><small>'+esc(x.reasons.join(', ')||'Worth reviewing based on your profile')+'</small><a class="text-link" href="/application-kit?organisation='+encodeURIComponent(x.opportunity.organisation)+'&role='+encodeURIComponent(x.opportunity.role_title||'SIWES placement')+'" data-link>Prepare an application</a></div>').join(''):'<p>No close matches found yet. Try a wider search across all locations.</p>';
 const notificationHtml=notifications.length?notifications.map(n=>'<div class="dashboard-recent '+(n.read_at?'':'notification-unread')+'"><b>'+esc(n.title)+'</b><span>'+esc(n.message)+'</span>'+(n.href?'<a class="text-link" href="'+esc(n.href)+'" data-link>View opportunity</a>':'')+(!n.read_at?'<button class="text-link mark-notification-read" data-id="'+esc(n.id)+'" type="button">Mark as read</button>':'')+'</div>').join(''):'<p>No new notifications. Save a search to receive in-app alerts when matching opportunities are added.</p>';
 const savedHtml=savedSearches.length?savedSearches.map(x=>'<div class="dashboard-recent"><b>'+esc(x.name)+'</b><span>'+esc([x.query_text,x.course,x.state].filter(Boolean).join(', ')||'All matching opportunities')+'</span><small>'+(x.alerts_enabled?'Alerts on':'Alerts off')+'</small></div>').join(''):'<p>No saved searches yet. Save your filters on the Placements page to follow new matches.</p>';
 const adminHtml=isAdmin?'<section class="dashboard-card"><h2>Opportunity sources and review</h2><p>Manage permitted feeds, sync listings and review newly discovered openings before students see them.</p><a class="btn light" href="/admin/opportunities" data-link>Open opportunity admin</a></section>':'';
 const html='<div class="dashboard-grid"><section class="dashboard-main">'+(missing?'<div class="dashboard-notice"><div><b>Finish setting up your student profile</b><p>Add your institution, course and academic details so placement comparisons can work properly.</p></div><a class="btn coral" href="/profile" data-link>Complete profile</a></div>':'')+'<div class="dashboard-stats"><div><span>Applications</span><b>'+appsCount+'</b></div><div><span>Logbook entries</span><b>'+entriesCount+'</b></div><div><span>Placements to explore</span><b>'+placementsCount+'</b></div></div><section class="dashboard-card"><h2>'+(entriesCount>0?'Turn your logbook into a report':'Start recording your training')+'</h2><p>'+(entriesCount>0?'Your saved activities can help you prepare your technical report. Review the draft before using it.':'A good report starts with accurate daily records. Add a real activity before drafting your report.')+'</p>'+next+'<div class="dashboard-progress"><b>'+progress+'%</b><span>Estimated training progress</span><div><i style="width:'+progress+'%"></i></div><small>'+(start?elapsed+' month(s) since your start date.':'Add your SIWES start date in your profile.')+'</small></div></section><section class="dashboard-card"><h2>Opportunities worth checking</h2><p class="form-note">Matches use your course and preferred location. Always check the employer’s requirements and availability.</p>'+recommendationHtml+'<a class="text-link" href="/placements" data-link>Search all opportunities</a></section><section class="dashboard-card"><h2>Your SIWES steps</h2><div class="dashboard-actions"><a href="/placements" data-link>Find placements</a><a href="/eligibility" data-link>Check eligibility</a><a href="/applications" data-link>Track applications</a><a href="/application-kit" data-link>Write a strong application</a><a href="/logbook" data-link>Keep your logbook</a><a href="/reports" data-link>Prepare your report</a></div></section>'+adminHtml+'</section><aside class="dashboard-side"><section class="dashboard-card"><h2>'+esc(name)+'</h2><p>'+esc(p.course_of_study||p.department||'Add your course of study')+'</p><p>'+esc(p.institution||'Add your institution')+'</p><a class="text-link" href="/profile" data-link>Edit profile</a></section><section class="dashboard-card">'+recentHtml+'<a class="text-link" href="/applications" data-link>Open tracker</a></section><section class="dashboard-card">'+savedHtml+'<a class="text-link" href="/placements" data-link>Manage searches</a></section><section class="dashboard-card" id="notification-panel">'+notificationHtml+'</section></aside></div>';
 render(shell('Student workspace','Welcome back, '+esc(name.split(' ')[0])+'.','Your SIWES workspace is ready. Pick up where you left off.',html));
 const panel=document.querySelector('#notification-panel');
 panel?.addEventListener('click',async e=>{
  const b=e.target.closest('.mark-notification-read');if(!b||b.disabled)return;
  b.disabled=true;
  const {error}=await supabase.from('notifications').update({read_at:new Date().toISOString()}).eq('id',b.dataset.id).eq('user_id',u.id);
  if(error){b.disabled=false;alert('Could not update notification: '+error.message);return;}
  if(currentPath()==='/')dashboardPage();
 });
}

async function adminOpportunitiesPage(){
 const u=await userNow();
 if(!u){render(shell('Opportunity admin','Restricted workspace.','Sign in with an authorised SIWESPath administrator account.', '<a class="btn coral" href="/sign-in" data-link>Sign in</a>'));return;}
 const membership=await supabase.from('app_admins').select('user_id').eq('user_id',u.id).maybeSingle();
 if(membership.error||!membership.data){render(shell('Opportunity admin','Access restricted.','This area is only available to authorised SIWESPath administrators.',msg('Your account does not have permission to manage opportunity sources or approve listings.',true)));return;}
 const [sourcesResult,runsResult,queueResult]=await Promise.all([
  supabase.from('opportunity_sources').select('*').order('created_at',{ascending:false}).limit(100),
  supabase.from('opportunity_ingestion_runs').select('*').order('started_at',{ascending:false}).limit(15),
  supabase.from('placements').select('id,organisation,role_title,field,state,description,source_url,application_url,source_published_at,deadline,created_at,source_type,auto_imported,source_id').eq('listing_status','needs_review').order('created_at',{ascending:false}).limit(100)
 ]);
 if(sourcesResult.error||runsResult.error||queueResult.error){
  render(shell('Opportunity admin','Could not load the review workspace.','Refresh the page or check administrator permissions.',msg((sourcesResult.error||runsResult.error||queueResult.error).message,true)));return;
 }
 const sources=sourcesResult.data||[],runs=runsResult.data||[],queue=queueResult.data||[];
 const sourceOptions=sources.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('');
 const sourceHtml=sources.length?sources.map(s=>'<article class="admin-source-row"><div><h3>'+esc(s.name)+'</h3><p>'+esc(s.source_type.toUpperCase())+'. '+esc(s.source_key)+'</p><small>'+(s.last_synced_at?'Last sync '+fmt(String(s.last_synced_at).slice(0,10)):'Never synced')+'. '+esc(s.last_sync_status||'Not run')+'</small>'+(s.last_sync_message?'<p class="form-note">'+esc(s.last_sync_message)+'</p>':'')+'</div><div class="admin-source-flags"><span class="placement-verification '+(s.authorized_to_republish?'verified':'unverified')+'">'+(s.authorized_to_republish?'Republishing permission recorded':'Review permission first')+'</span><label><input type="checkbox" class="source-active-toggle" data-id="'+esc(s.id)+'" '+(s.active?'checked':'')+'> Active</label><label><input type="checkbox" class="source-auto-toggle" data-id="'+esc(s.id)+'" '+(s.auto_publish?'checked':'')+' '+(s.authorized_to_republish?'':'disabled')+'> Auto-publish permitted feed</label></div></article>').join(''):'<p>No feed sources configured yet. Add an employer careers API or an authorised RSS feed below.</p>';
 const queueHtml=queue.length?queue.map(p=>'<article class="admin-review-row"><div class="placement-meta"><span>'+(p.auto_imported?'Automatically discovered':'Student submitted')+'</span><span>'+esc(p.source_type||'Source not stated')+'</span></div><h3>'+esc(p.organisation)+'</h3><b>'+esc(p.role_title||'SIWES placement')+'</b><p>'+esc(p.description||'No description supplied.')+'</p><div class="placement-details"><span><b>Location:</b> '+esc(p.state||'Not stated')+'</span><span><b>Deadline:</b> '+fmt(p.deadline)+'</span></div><div class="placement-actions">'+(p.source_url&&safeUrl(p.source_url)?'<a class="text-link" href="'+esc(safeUrl(p.source_url))+'" target="_blank" rel="noopener noreferrer">Open original listing</a>':'')+(p.application_url&&safeUrl(p.application_url)?'<a class="text-link" href="'+esc(safeUrl(p.application_url))+'" target="_blank" rel="noopener noreferrer">Open apply page</a>':'')+'<button class="btn coral review-decision" data-id="'+esc(p.id)+'" data-decision="approve" type="button">Approve and publish</button><button class="btn light review-decision" data-id="'+esc(p.id)+'" data-decision="reject" type="button">Reject</button><button class="text-link review-decision" data-id="'+esc(p.id)+'" data-decision="close" type="button">Close listing</button></div></article>').join(''):'<p>No opportunities are waiting for review. New feeds will appear here when they discover relevant roles.</p>';
 const runHtml=runs.length?'<div class="admin-run-list">'+runs.map(r=>'<div class="admin-run-row"><b>'+esc(r.source_name||'All sources')+'</b><span>'+esc(r.status)+'</span><small>'+fmt(String(r.started_at||'').slice(0,10))+'. '+Number(r.fetched_count||0)+' found. '+Number(r.inserted_count||0)+' added. '+Number(r.updated_count||0)+' refreshed. '+Number(r.expired_count||0)+' expired</small>'+(r.error_message?'<p class="form-note">'+esc(r.error_message)+'</p>':'')+'</div>').join('')+'</div>':'<p>No sync history yet.</p>';
 const body='<div class="admin-overview"><div><h2>Find more openings without losing control of quality.</h2><p>Connect publicly documented careers feeds, run a sync and review newly discovered SIWES roles. A listing is not considered employer-confirmed simply because it appears in a public feed.</p></div><button id="run-opportunity-sync" class="btn coral" type="button">Run sources now</button></div>'+
 '<section class="admin-section"><div class="admin-section-head"><div><h2>Connected careers feeds</h2></div></div>'+sourceHtml+
 '<details class="admin-add-source"><summary>Add a permitted source</summary><form id="opportunity-source-form" class="workbench app-form">'+
 '<label class="app-field"><span>Organisation / source name</span><input name="name" required placeholder="e.g. Example Nigeria"></label>'+
 '<label class="app-field"><span>Source type</span><select name="source_type"><option value="greenhouse">Greenhouse public job board</option><option value="lever">Lever public postings</option><option value="ashby">Ashby public job postings</option><option value="rss">RSS / Atom feed</option></select></label>'+
 '<label class="app-field"><span>Board token, site slug or RSS URL</span><input name="source_key" required placeholder="Greenhouse board token, Lever site name, Ashby board name or https://.../feed.xml"></label>'+
 '<label class="app-field"><span>Location scope</span><input name="state_scope" value="Nigeria" required placeholder="Nigeria, Lagos, or Nationwide / Remote"></label>'+
 '<label class="admin-consent"><input type="checkbox" name="authorized_to_republish"> I have checked the source terms and have permission to republish its job listings on SIWESPath with attribution and a link to the original listing.</label>'+
 '<label class="admin-consent"><input type="checkbox" name="auto_publish"> Allow new matching listings from this source to publish automatically after sync. Leave unchecked to send everything to the review queue.</label>'+
 '<p class="form-note">Auto-publishing is available only when you confirm republication permission. Use public listings only. Do not add private ATS endpoints, candidate records or employer credentials.</p>'+
 '<button class="btn coral" type="submit">Save source</button><div id="source-feedback"></div></form></details></section>'+
 '<section class="admin-section"><div class="admin-section-head"><div><h2>Check new opportunities before students see them</h2></div><span class="form-note">'+queue.length+' waiting</span></div>'+queueHtml+'</section>'+
 '<section class="admin-section"><h2>Recent ingestion runs</h2>'+runHtml+'</section>'+
 '<section class="admin-guidance"><b>Source quality rules</b><p>Use only feeds you are authorised to republish. Keep original apply links, close expired roles, review new feeds before publication, and never infer that a vacancy is open from an old listing. Incomplete feeds are never treated as full snapshots for expiry checks.</p></section>';
 render(shell('Admin','Opportunity source manager.','Connect feeds, review incoming roles and keep the student directory trustworthy.',body));
 const sourceForm=document.querySelector('#opportunity-source-form');
 sourceForm.addEventListener('submit',async e=>{
  e.preventDefault();
  if(sourceForm.querySelector('button[type=submit]')?.disabled)return;
  const fd=new FormData(sourceForm);
  const authorised=fd.get('authorized_to_republish')==='on';
  const auto=fd.get('auto_publish')==='on';
  if(auto&&!authorised){document.querySelector('#source-feedback').innerHTML=msg('Confirm that you have permission to republish before enabling automatic publication.',true);return;}
  const button=sourceForm.querySelector('button[type=submit]');button.disabled=true;button.textContent='Saving source…';
  const {error}=await supabase.from('opportunity_sources').insert({
   name:String(fd.get('name')||'').trim(),
   source_type:fd.get('source_type'),
   source_key:String(fd.get('source_key')||'').trim(),
   state_scope:String(fd.get('state_scope')||'Nigeria').trim(),
   authorized_to_republish:authorised,
   auto_publish:authorised&&auto,
   active:true,
   created_by:u.id
  });
  if(error){document.querySelector('#source-feedback').innerHTML=msg('Could not save source: '+error.message,true);button.disabled=false;button.textContent='Save source';return;}
  adminOpportunitiesPage();
 });
 document.querySelector('#run-opportunity-sync').onclick=async()=>{
  const button=document.querySelector('#run-opportunity-sync');if(button.disabled)return;button.disabled=true;button.textContent='Syncing sources…';
  const {data,error}=await supabase.functions.invoke('sync-opportunities',{body:{action:'sync'}});
  if(error){alert('Source sync failed: '+error.message);button.disabled=false;button.textContent='Try sync again';return;}
  const results=(data?.results||[]).map(r=>r.source+': '+r.status+(r.inserted!==undefined?'. '+r.inserted+' added':'')+(r.error?'. '+r.error:'')).join('\n');
  alert(results||data?.message||'No active permitted sources were configured.');
  adminOpportunitiesPage();
 };
 document.querySelectorAll('.source-active-toggle').forEach(input=>input.addEventListener('change',async()=>{
  const {error}=await supabase.from('opportunity_sources').update({active:input.checked,updated_at:new Date().toISOString()}).eq('id',input.dataset.id);
  if(error){alert('Could not update source: '+error.message);input.checked=!input.checked;}
 }));
 document.querySelectorAll('.source-auto-toggle').forEach(input=>input.addEventListener('change',async()=>{
  const source=sources.find(x=>x.id===input.dataset.id);
  if(input.checked&&!source?.authorized_to_republish){input.checked=false;alert('Record source permission first.');return;}
  if(input.checked&&!window.confirm('Enable automatic publication for this source? Confirm that SIWESPath is allowed to republish its listings.')){input.checked=false;return;}
  const {error}=await supabase.from('opportunity_sources').update({auto_publish:input.checked,updated_at:new Date().toISOString()}).eq('id',input.dataset.id);
  if(error){alert('Could not update publishing setting: '+error.message);input.checked=!input.checked;}
 }));
 document.querySelectorAll('.review-decision').forEach(button=>button.addEventListener('click',async()=>{
  if(button.disabled)return;
  const decision=button.dataset.decision;
  if(decision==='approve'&&!window.confirm('Publish this listing after checking its source, location, deadline and apply link?'))return;
  if(decision==='reject'&&!window.confirm('Reject this listing so it will not appear in public search?'))return;
  button.disabled=true;
  const {data,error}=await supabase.functions.invoke('sync-opportunities',{body:{action:'review',placement_id:button.dataset.id,decision}});
  if(error){alert('Review failed: '+error.message);button.disabled=false;return;}
  adminOpportunitiesPage();
 }));
}

async function applicationKitPage(){
 const u=await userNow();
 if(!u){const kitNext='/application-kit'+location.search;rememberNextPath(kitNext);render(shell('Application toolkit','Write a better first message.','Create a free account to prepare a tailored SIWES enquiry, application email, cover letter and follow-up using your student details.', '<div class="guest-feature"><div><h2>Start with a message that sounds like you.</h2><p>Build a professional draft, review every detail and copy it into your email app. Nothing is sent automatically.</p><div class="hero-actions"><a class="btn coral" href="/sign-up?next='+encodeURIComponent(kitNext)+'" data-link>Create free account</a><a class="text-link" href="'+signInNextUrl(kitNext)+'" data-link>Already registered? Sign in</a></div></div></div>'));return;}
 const [profileResult,placementResult,directoryResult]=await Promise.all([
  supabase.from('profiles').select('*').eq('user_id',u.id).maybeSingle(),
  supabase.from('placements').select('id,organisation,role_title,field,state,description,application_url,company_url,employer_email,employer_phone,itf_contact_email,listing_status,availability_status').eq('listing_status','open').in('availability_status',['open','check_availability']).order('organisation',{ascending:true}).limit(300),
  supabase.from('itf_employer_directory').select('id,organisation,address,state,contact_phone,contact_email,business_line,courses,official_url,application_url,source_type').order('organisation',{ascending:true}).limit(500)
 ]);
 if(profileResult.error||placementResult.error||directoryResult.error){
  render(shell('Application toolkit','Your drafts could not be prepared.','Please refresh and try again. Your profile and saved applications have not been changed.',msg('Could not load the organisation directory or student profile. '+(profileResult.error||placementResult.error||directoryResult.error).message,true)));return;
 }
 const p=profileResult.data||{};
 const map=new Map();
 const addTarget=(item,type)=>{
  const name=String(item.organisation||'').trim();if(!name)return;
  const key=name.toLowerCase();
  const email=String(item.employer_email||item.contact_email||'').trim();
  const entry={
   id:type+':'+item.id,name,state:item.state||item.address||'',address:item.address||'',
   email,phone:item.employer_phone||item.contact_phone||'',role_title:item.role_title||'',
   field:item.field||item.business_line||'',courses:item.courses||'',
   application_url:item.application_url||'',company_url:item.company_url||item.official_url||'',
   source_type:item.source_type||''
  };
  if(!map.has(key)){map.set(key,entry);return;}
  const current=map.get(key);
  ['email','phone','address','state','role_title','field','courses','application_url','company_url','source_type'].forEach(k=>{if(!current[k]&&entry[k])current[k]=entry[k];});
 };
 (placementResult.data||[]).forEach(x=>addTarget(x,'placement'));
 (directoryResult.data||[]).forEach(x=>addTarget(x,'directory'));
 const targets=Array.from(map.values()).sort((a,b)=>a.name.localeCompare(b.name));
 const params=new URLSearchParams(location.search);
 const wanted=String(params.get('organisation')||'').trim();
 const initialTarget=targets.find(x=>x.name.toLowerCase()===wanted.toLowerCase())||null;
 const initialRole=String(params.get('role')||initialTarget?.role_title||'').trim();
 const options='<option value="">Choose an organisation or add one below</option>'+targets.map(x=>'<option value="'+esc(x.id)+'" '+(initialTarget&&x.id===initialTarget.id?'selected':'')+'>'+esc(x.name)+(x.state?'. '+esc(x.state):'')+'</option>').join('');
 const studentName=p.full_name||u.user_metadata?.full_name||u.user_metadata?.name||'';
 const studentCourse=p.course_of_study||p.department||'';
 const studentLevel=p.level||'';
 const studentInstitution=p.institution||'';
 const studentDuration=p.siwes_duration_months?String(p.siwes_duration_months)+' months':'';
 const body='<div class="application-kit-intro"><h2>Make the first email count.</h2><p>Choose an organisation, add a few honest details about what you can offer, then create a message you can review and send yourself.</p></div>'+
 '<div class="application-kit-grid"><section class="application-kit-main">'+
 '<form id="application-kit-form" class="application-kit-panel">'+
 '<div class="kit-step"><div><b>Choose where you are applying</b><p>Pick an organisation from the SIWESPath directory or enter one manually.</p></div></div>'+
 '<label class="app-field"><span>Organisation directory</span><select name="target_id" id="kit-target">'+options+'</select></label>'+
 '<div class="application-kit-form-grid"><label class="app-field"><span>Organisation name</span><input name="organisation" id="kit-organisation" value="'+esc(initialTarget?.name||wanted)+'" placeholder="e.g. Company name" required></label><label class="app-field"><span>Role or department</span><input name="role_title" value="'+esc(initialRole)+'" placeholder="e.g. IT / Software Engineering"></label></div>'+
 '<div class="application-kit-form-grid"><label class="app-field"><span>Recruiter name (when known)</span><input name="contact_name" placeholder="Otherwise, we will use Recruitment Team"></label><label class="app-field"><span>Employer email</span><input name="recipient_email" id="kit-recipient" type="email" value="'+esc(initialTarget?.email||'')+'" placeholder="recruitment@company.com"></label></div>'+
 '<p class="form-note">Only use an email address published by the organisation or confirmed by its recruitment team. An enquiry is not proof that a vacancy is open.</p><a class="text-link" id="kit-selected-route" href="#" target="_blank" rel="noopener noreferrer" hidden>Open employer application page</a>'+
 '<div class="kit-step"><div><b>Personalise your application</b><p>Your name, course and school are filled from your profile. Add the details that make this message specific.</p></div></div>'+
 '<div class="application-kit-form-grid"><label class="app-field"><span>Training duration</span><input name="duration" value="'+esc(studentDuration)+'" placeholder="e.g. 6 months"></label><label class="app-field"><span>Expected start date</span><input name="start_date" placeholder="e.g. March 2027"></label></div>'+
 '<label class="app-field"><span>Why this organisation?</span><textarea name="interest" rows="3" placeholder="Mention one real thing about the organisation, its products, services or the team you want to learn from."></textarea></label>'+
 '<label class="app-field"><span>Relevant skills</span><textarea name="skills" rows="2" placeholder="List two or three skills you can actually demonstrate."></textarea></label>'+
 '<label class="app-field"><span>One project or experience that proves those skills</span><textarea name="evidence" rows="3" placeholder="What did you build, contribute to, study or practise? What tools did you use?"></textarea></label>'+
 '<label class="app-field"><span>Portfolio or project link (optional)</span><input name="portfolio" type="url" placeholder="https://..."></label>'+
 '<div class="kit-step"><div><b>Check your contact details</b><p>These details appear in the closing section of your message.</p></div></div>'+
 '<div class="application-kit-form-grid"><label class="app-field"><span>Your email</span><input name="student_email" type="email" value="'+esc(u.email||'')+'" placeholder="you@example.com"></label><label class="app-field"><span>Your phone number</span><input name="student_phone" value="'+esc(p.phone||'')+'" placeholder="+234..."></label></div>'+
 '<button class="btn coral" type="submit">Generate my drafts</button><div id="kit-feedback" aria-live="polite"></div>'+
 '</form>'+
 '<section class="application-kit-preview"><div class="kit-preview-head"><div><h2 id="kit-draft-title">Initial enquiry email</h2></div><span class="kit-draft-status">Editable</span></div>'+
 '<div class="kit-tabs" role="tablist" aria-label="Draft type"><button type="button" class="kit-tab active" data-draft="enquiry">Enquiry email</button><button type="button" class="kit-tab" data-draft="application">Application email</button><button type="button" class="kit-tab" data-draft="coverLetter">Cover letter</button><button type="button" class="kit-tab" data-draft="followUp">Follow-up</button><button type="button" class="kit-tab" data-draft="aiPrompt">AI prompt</button></div>'+
 '<label class="app-field kit-subject-field"><span>Subject line</span><input id="kit-subject" value="" placeholder="Email subject"></label>'+
 '<label class="app-field"><span id="kit-body-label">Email body</span><textarea id="kit-body" rows="18" spellcheck="true"></textarea></label>'+
 '<div class="kit-preview-actions"><button class="btn coral" type="button" id="kit-copy">Copy draft</button><a class="btn light" id="kit-open-email" href="#" hidden>Open in email app</a></div>'+
 '<p class="form-note" id="kit-copy-feedback" aria-live="polite">Edit any bracketed instruction before sending. The preview is a draft, not a sent email.</p>'+
 '</section></section>'+
 '<aside class="application-kit-aside"><section><h2>Five small things matter.</h2><ol><li>Use a clear subject that says SIWES or Industrial Training.</li><li>Address a named recruiter when you have verified their name. Otherwise use the Recruitment Team.</li><li>Explain why you chose that organisation and include one real example of your work.</li><li>Attach an updated CV and your institution introduction letter when requested or accepted.</li><li>Proofread the message and check every date, course and contact detail.</li></ol></section>'+
 '<section class="kit-attachment-note"><b>File names that look professional</b><p>Use simple names such as <code>Firstname_Lastname_CV.pdf</code> and <code>Firstname_Lastname_SIWES_Letter.pdf</code>. Replace the example with the student own name.</p></section>'+
 '<section><ul class="kit-reading"><li><a href="https://careerservices.upenn.edu/channels/cover-letters/" target="_blank" rel="noopener noreferrer">University of Pennsylvania: writing a focused cover letter</a></li><li><a href="https://careerservices.upenn.edu/blog/2020/01/02/the-right-way-to-ask-for-an-internship-in-an-email-with-examples/" target="_blank" rel="noopener noreferrer">Penn: asking for an internship by email</a></li><li><a href="https://career.loyno.edu/students/job-internship-search/email-templates" target="_blank" rel="noopener noreferrer">Loyola: professional email templates</a></li><li><a href="https://www.unlv.edu/career-services-workforce-dev/student-alumni-resources/following-up" target="_blank" rel="noopener noreferrer">UNLV: when and how to follow up</a></li></ul></section>'+
 '<p class="kit-disclaimer">A strong message can improve how clearly a student presents themselves, but no template can guarantee acceptance. Employers make their own decisions and may not be accepting students at the time of contact.</p></aside></div>';
 render(shell('Application toolkit','A better way to introduce yourself.','Prepare a professional SIWES email or cover letter for each organisation. Personalise it, check it and send it yourself.',body));
 const form=document.querySelector('#application-kit-form');
 const targetSelect=document.querySelector('#kit-target');
 const orgInput=document.querySelector('#kit-organisation');
 const emailInput=document.querySelector('#kit-recipient');
 const copyFeedback=document.querySelector('#kit-copy-feedback');
 let activeDraft='enquiry';
 const editedDrafts={};
 let drafts=buildApplicationDrafts({student:{...p,full_name:studentName,course_of_study:studentCourse,level:studentLevel,institution:studentInstitution,email:u.email},target:{name:initialTarget?.name||wanted,role_title:initialRole},form:{}});
 const currentTarget=()=>targets.find(x=>x.id===targetSelect.value)||null;
 const formValues=()=>{const fd=new FormData(form);return {organisation:fd.get('organisation'),role_title:fd.get('role_title'),contact_name:fd.get('contact_name'),recipient_email:fd.get('recipient_email'),duration:fd.get('duration'),start_date:fd.get('start_date'),interest:fd.get('interest'),skills:fd.get('skills'),evidence:fd.get('evidence'),portfolio:fd.get('portfolio'),student_email:fd.get('student_email'),student_phone:fd.get('student_phone')};};
 const refreshDrafts=()=>{
  const values=formValues(),target=currentTarget()||{};
  drafts=buildApplicationDrafts({
   student:{...p,full_name:studentName,course_of_study:studentCourse,level:studentLevel,institution:studentInstitution,email:values.student_email,phone:values.student_phone},
   target:{...target,name:values.organisation||target.name||wanted,role_title:values.role_title||target.role_title||''},
   form:values
  });
  showDraft();
 };
 const updateEmailLink=()=>{
  const open=document.querySelector('#kit-open-email');if(!open)return;
  const email=String(emailInput.value||'').trim();
  const subject=String(document.querySelector('#kit-subject')?.value||'').trim();
  const bodyText=String(document.querySelector('#kit-body')?.value||'');
  if(subject&&activeDraft!=='coverLetter'&&activeDraft!=='aiPrompt'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
   open.href='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(bodyText);
   open.hidden=false;
  }else open.hidden=true;
 };
 const showDraft=()=>{
  const draft=drafts[activeDraft];if(!draft)return;
  const edited=editedDrafts[activeDraft];
  document.querySelector('#kit-draft-title').textContent=draft.label;
  document.querySelector('#kit-subject').value=edited?edited.subject:(draft.subject||'');
  document.querySelector('#kit-subject').disabled=!draft.subject;
  document.querySelector('#kit-body-label').textContent=activeDraft==='coverLetter'?'Cover letter text':activeDraft==='aiPrompt'?'Prompt to copy':'Email body';
  document.querySelector('#kit-body').value=edited?edited.body:draft.body;
  document.querySelectorAll('.kit-tab').forEach(b=>{const isActive=b.dataset.draft===activeDraft;b.classList.toggle('active',isActive);b.setAttribute('aria-selected',String(isActive));});
  updateEmailLink();
 };
 const captureDraftEdit=()=>{editedDrafts[activeDraft]={subject:document.querySelector('#kit-subject').value,body:document.querySelector('#kit-body').value};updateEmailLink();};
 document.querySelector('#kit-subject').addEventListener('input',captureDraftEdit);
 document.querySelector('#kit-body').addEventListener('input',captureDraftEdit);
 emailInput.addEventListener('input',updateEmailLink);
 targetSelect.addEventListener('change',()=>{
  const target=currentTarget();
  if(!target){
   orgInput.value='';
   form.elements.namedItem('role_title').value='';
   emailInput.value='';
   const route=document.querySelector('#kit-selected-route');
   if(route){route.href='#';route.hidden=true;}
   refreshDrafts();return;
  }
  orgInput.value=target.name;
  if(target.role_title&&!form.elements.namedItem('role_title').value)form.elements.namedItem('role_title').value=target.role_title;
  emailInput.value=target.email||'';
  const route=document.querySelector('#kit-selected-route');
  if(route){const href=target.application_url||target.company_url||'';route.href=safeUrl(href)||'#';route.hidden=!safeUrl(href);}
  refreshDrafts();
 });
 form.addEventListener('submit',e=>{e.preventDefault();refreshDrafts();document.querySelector('#kit-feedback').innerHTML=msg(Object.keys(editedDrafts).length?'Drafts updated from your details. Your manual edits to the preview were kept. Review the wording before sending.':'Drafts updated. Review the wording and replace every bracketed instruction before sending.');});
 document.querySelectorAll('.kit-tab').forEach(button=>button.addEventListener('click',()=>{activeDraft=button.dataset.draft;refreshDrafts();}));
 document.querySelector('#kit-copy').addEventListener('click',async()=>{
  const draft=drafts[activeDraft],subject=String(document.querySelector('#kit-subject').value||'').trim(),text=(subject?'Subject: '+subject+'\\n\\n':'')+document.querySelector('#kit-body').value;
  try{await navigator.clipboard.writeText(text);copyFeedback.textContent='Copied. Open your email app or document editor, paste the draft and review it before sending.';}
  catch{const box=document.querySelector('#kit-body');box.focus();box.select();copyFeedback.textContent='Clipboard permission was not available. The draft is selected so you can copy it manually.';}
 });
 const routeLink=document.querySelector('#kit-selected-route');
 const firstRoute=initialTarget?.application_url||initialTarget?.company_url||'';
 if(routeLink){routeLink.href=safeUrl(firstRoute)||'#';routeLink.hidden=!safeUrl(firstRoute);}
 refreshDrafts();
}

async function applicationsPage(){const u=await userNow();if(!u){render(shell('Application tracker','Keep every application moving.','Create an account to save organisations, prepare application messages and track every response.',`<div class="guest-feature"><div><h2>One place for every application.</h2><p>Save a SIWES placement, graduate internship or trainee programme, record when you applied, keep follow-up notes and track replies from saved to offer.</p><ul><li>Save placements you want to contact</li><li>Prepare a clear application message</li><li>Track interviews, offers and follow-ups</li></ul><div class="hero-actions"><a class="btn coral" href="/sign-up?next=/applications" data-link>Create free account</a><a class="text-link" href="/sign-in?next=/applications" data-link>Already registered? Sign in</a></div></div><div class="guest-feature-art"><b>Saved</b><i>→</i><b>Applied</b><i>→</i><b>Response</b></div></div>`));return;}const {data,error}=await supabase.from('applications').select('*').eq('user_id',u.id).order('updated_at',{ascending:false});render(shell('Application tracker','Know where each application stands.','Save opportunities, prepare a message, and record the response you receive.',`<div class="application-actions"><a class="text-link" href="/placements" data-link>Browse placements</a><button id="add-manual-app" class="btn coral" type="button">Add an application</button></div><div id="manual-app"></div><div id="application-list">${error?msg('Could not load applications: '+error.message,true):(data||[]).length?(data||[]).map(a=>`<article class="application-row"><div><h3>${esc(a.organisation)}</h3><p>${esc(a.role_title||'SIWES application')}. Added ${fmt((a.created_at||'').slice(0,10))}</p>${a.application_url?`<a class="text-link" href="${esc(safeUrl(a.application_url))}" target="_blank" rel="noopener noreferrer">Application page</a>`:''}<details class="application-followup"><summary>Notes and follow-up details</summary><form class="application-details-form" data-id="${a.id}"><label class="app-field"><span>Date applied</span><input type="date" name="applied_at" value="${esc(a.applied_at||'')}"></label><label class="app-field"><span>Follow-up date</span><input type="date" name="follow_up_date" value="${esc(a.follow_up_date||'')}"></label><label class="app-field"><span>Notes</span><textarea name="notes" rows="3">${esc(a.notes||'')}</textarea></label><button class="btn light" type="submit">Save details</button></form></details></div><label>Status<select class="app-status" data-id="${a.id}">${['saved','preparing','applied','interview','offer','rejected','withdrawn'].map(x=>`<option value="${x}" ${a.status===x?'selected':''}>${x[0].toUpperCase()+x.slice(1)}</option>`).join('')}</select></label><a class="text-link" data-link href="/application-kit?organisation=${encodeURIComponent(a.organisation)}&role=${encodeURIComponent(a.role_title||"SIWES placement")}">Prepare tailored message</a><button class="text-link delete-app" data-id="${a.id}" type="button">Remove</button></article>`).join(''):'<div class="empty-state"><b>No applications saved yet.</b><p>Save a placement or add an organisation you have contacted.</p></div>'}</div><div id="application-preparation"></div>`));document.querySelector('#add-manual-app').onclick=()=>{const existing=document.querySelector('#manual-app-form');if(existing){existing.querySelector('[name="organisation"]')?.focus();existing.scrollIntoView({behavior:'smooth',block:'nearest'});return;}document.querySelector('#manual-app').innerHTML=`<form id="manual-app-form" class="workbench app-form">${field('Organisation','organisation')}${field('Role / department','role_title','text',false)}${field('Application page / email link','application_url','url',false)}${field('Date applied','applied_at','date',false)}${field('Follow-up date','follow_up_date','date',false)}<label class="app-field"><span>Notes</span><textarea name="notes" rows="3" placeholder="Contact person, reply, next step, or other reminders"></textarea></label>${select('Current status','status',['saved','preparing','applied','interview','offer','rejected','withdrawn'])}${btn('Save application')}<div id="manual-feedback"></div></form>`;};document.querySelector('#manual-app').addEventListener('submit',async e=>{if(e.target.id!=='manual-app-form')return;e.preventDefault();const form=e.target,button=form.querySelector('button[type="submit"]');if(button?.disabled)return;const fd=new FormData(form);const status=fd.get('status');if(button){button.disabled=true;button.textContent='Saving…';}try{const {error}=await supabase.from('applications').insert({user_id:u.id,organisation:String(fd.get('organisation')||'').trim(),role_title:String(fd.get('role_title')||'').trim()||null,application_url:fd.get('application_url')||null,applied_at:fd.get('applied_at')||(status==='applied'?localDateKey():null),follow_up_date:fd.get('follow_up_date')||null,notes:String(fd.get('notes')||'').trim()||null,status});const feedback=document.querySelector('#manual-feedback');if(feedback)feedback.innerHTML=error?msg(error.message,true):msg('Application saved.');if(error&&button?.isConnected){button.disabled=false;button.textContent='Save application';}if(!error&&currentPath()==='/applications')applicationsPage();}catch(error){const feedback=document.querySelector('#manual-feedback');if(feedback)feedback.innerHTML=msg(error?.message||'Could not save this application. Please try again.',true);if(button?.isConnected){button.disabled=false;button.textContent='Save application';}}});document.querySelector('#application-list').addEventListener('submit',async e=>{const form=e.target.closest('.application-details-form');if(!form)return;e.preventDefault();const fd=new FormData(form),button=form.querySelector('button[type=submit]');if(button.disabled)return;button.disabled=true;button.textContent='Saving…';const {error}=await supabase.from('applications').update({applied_at:fd.get('applied_at')||null,follow_up_date:fd.get('follow_up_date')||null,notes:String(fd.get('notes')||'').trim()||null,updated_at:new Date().toISOString()}).eq('id',form.dataset.id).eq('user_id',u.id);if(error){button.disabled=false;button.textContent='Save details';alert('Could not save application details: '+error.message);return;}if(currentPath()==='/applications')applicationsPage();});document.querySelector('#application-list').addEventListener('change',async e=>{if(!e.target.matches('.app-status')||e.target.disabled)return;const selectEl=e.target,current=(data||[]).find(x=>String(x.id)===String(selectEl.dataset.id)),previous=current?.status||selectEl.value;const changes={status:selectEl.value,updated_at:new Date().toISOString()};if(selectEl.value==='applied'&&!current?.applied_at)changes.applied_at=localDateKey();selectEl.disabled=true;try{const {error}=await supabase.from('applications').update(changes).eq('id',selectEl.dataset.id).eq('user_id',u.id);if(error)throw error;if(current){current.status=changes.status;if(changes.applied_at)current.applied_at=changes.applied_at;}}catch(error){selectEl.value=previous;alert('Could not update status: '+(error?.message||'Please try again.'));}finally{if(selectEl.isConnected)selectEl.disabled=false;}});document.querySelector('#application-list').addEventListener('click',async e=>{const del=e.target.closest('.delete-app');if(del){if(del.disabled)return;if(!confirm('Remove this application?'))return;del.disabled=true;const {error}=await supabase.from('applications').delete().eq('id',del.dataset.id).eq('user_id',u.id);if(error){del.disabled=false;alert(error.message);}else if(currentPath()==='/applications')applicationsPage();return;}const prep=e.target.closest('.prepare-app');if(!prep)return;const a=(data||[]).find(x=>x.id===prep.dataset.id);const {data:p}=await supabase.from('profiles').select('*').eq('user_id',u.id).maybeSingle();const draft=`Subject: SIWES Industrial Training Placement Application\n\nDear ${a.organisation} Recruitment Team,\n\nMy name is ${p?.full_name||'[Your name]'}, a ${p?.level||'[level]'} student studying ${p?.course_of_study||p?.department||'[course]'} at ${p?.institution||'[institution]'}. I am writing to ask whether your organisation is accepting students for SIWES industrial training in ${a.role_title||'a relevant department'}.\n\nI would appreciate information about your eligibility requirements, training duration, application process and any documents I should provide.\n\nThank you for your time.\n\nKind regards,\n${p?.full_name||'[Your name]'}\n${p?.department||'[Department]'}\n${p?.institution||'[Institution]'}`;document.querySelector('#application-preparation').innerHTML=`<div class="workbench app-form"><h2>Application message draft</h2><p>Review and personalise this before sending. It is a starting point, not a sent application.</p><textarea id="application-draft" rows="14">${esc(draft)}</textarea><button class="btn coral" id="copy-application" type="button">Copy message</button><div id="copy-feedback"></div></div>`;document.querySelector('#copy-application').onclick=async()=>{try{await navigator.clipboard.writeText(document.querySelector('#application-draft').value);document.querySelector('#copy-feedback').innerHTML=msg('Copied. Review the details before sending.');}catch{document.querySelector('#copy-feedback').innerHTML=msg('Clipboard access unavailable. Select and copy the text manually.',true);}};});}

async function logbookPage(){const u=await userNow();if(!u){render(shell('Digital logbook','Your training, properly recorded.','Create an account to keep your daily SIWES records in one private workspace.',`<div class="guest-feature"><div><h2>Capture the work while it is fresh.</h2><p>Keep your original notes, draft formal entries from rough notes without inventing details, record tools and skills, and build a reliable history for your final report.</p><ul><li>Daily entries grouped by week</li><li>Voice notes and AI logbook drafting from your rough notes</li><li>Original notes preserved for accuracy</li><li>Use saved entries when preparing your report</li></ul><div class="hero-actions"><a class="btn coral" href="/sign-up?next=/logbook" data-link>Create free account</a><a class="text-link" href="/sign-in?next=/logbook" data-link>Already registered? Sign in</a></div></div><div class="guest-feature-art logbook-preview"><span>MON. 09:15</span><b>Reviewed network configuration</b><p>Tools: Windows. Cisco Packet Tracer</p><small>Example layout only. Your entries come from your own work.</small></div></div>`));return;}const [{data:entries,error},{data:savedSummaries,error:summaryError}]=await Promise.all([supabase.from('entries').select('*').eq('user_id',u.id).order('entry_date',{ascending:false}).limit(100),supabase.from('weekly_summaries').select('week_start,summary').eq('user_id',u.id).order('week_start',{ascending:false}).limit(100)]);const weekStart=getWeekStartDateKey;const grouped={};(entries||[]).forEach(e=>{const k=weekStart(e.entry_date);(grouped[k]??=[]).push(e);});const summariesByWeek=new Map((savedSummaries||[]).map(x=>[x.week_start,x]));const weekKeys=[...new Set([...Object.keys(grouped),...(savedSummaries||[]).map(x=>x.week_start)])].sort((a,b)=>b.localeCompare(a));const weeks=weekKeys.map(key=>[key,grouped[key]||[]]);render(shell('Daily logbook','Write it down while it is fresh.','Type or dictate rough notes and AI drafts the formal entry, tools and skills from what you actually did. No activity is invented for you.',`<form id="entry-form" class="workbench app-form"><h2>New logbook entry</h2>${field('Date','entry_date','date')}${'<label class="app-field"><span>Your rough notes</span><textarea name="raw_input" rows="4" required placeholder="e.g. today I helped configure two routers, tested the LAN cables with my supervisor and learnt how IP addresses are assigned…"></textarea></label>'}<div class="voice-tools"><button id="voice-entry" type="button" class="btn light">Record by voice</button><button id="assist-entry" type="button" class="btn light">Draft entry with AI</button><small id="voice-status">Write rough notes, then draft a formal entry with AI. It only uses what you wrote, it does not invent tasks or tools. Review before saving.</small></div>${'<label class="app-field"><span>Formal entry</span><textarea name="formal_entry" rows="4" required placeholder="Write the activity clearly and truthfully…"></textarea></label>'}${field('Tools used (comma separated)','tools','text',false)}${field('Skills practised (comma separated)','skills','text',false)}${btn('Save logbook entry')}<div id="entry-feedback"></div></form><div class="entry-history"><h2>Recent entries</h2>${error?msg('Could not load entries. Please refresh.',true):(entries||[]).map(x=>`<article class="entry-row"><time>${fmt(x.entry_date)}</time><div><h3>${esc(x.formal_entry)}</h3><p>Original note: ${esc(x.raw_input||'Not provided')}</p><small>Tools: ${esc((x.tools||[]).join(', ')||'Not listed')}. Skills: ${esc((x.skills||[]).join(', ')||'Not listed')}</small></div><button type="button" class="text-link delete-entry" data-id="${x.id}">Delete</button></article>`).join('')||'<p>No entries saved yet.</p>'}</div><div class="entry-history"><h2>Weekly summaries</h2><p class="form-note">Summaries are compiled from your saved entries. Review them before using them in your report.</p><div id="weekly-summary-list">${weeks.map(([w,items])=>{const saved=summariesByWeek.get(w);return `<article class="summary-row"><b>Week starting ${fmt(w)}</b><p>${items.length} recorded entr${items.length===1?'y':'ies'}</p>${items.length?`<button type="button" class="text-link make-summary" data-week="${w}">Create / refresh summary</button>`:'<small>No current logbook entries for this saved summary.</small>'}<div id="summary-${w}">${saved?.summary?`<p class="saved-summary">${esc(saved.summary)}</p><small>Saved summary</small>`:''}</div></article>`;}).join('')||'<p>No weekly entries yet.</p>'}${summaryError?msg('Some saved weekly summaries could not be loaded.',true):''}</div></div>`));const dateInput=document.querySelector('[name="entry_date"]'),saveEntryButton=document.querySelector('#entry-form button[type="submit"]'),entryFeedback=document.querySelector('#entry-feedback');dateInput.value=localDateKey();const checkExistingDate=()=>{const existingEntry=(entries||[]).find(item=>item.entry_date===dateInput.value);if(existingEntry){entryFeedback.innerHTML=msg('You have already recorded an entry for '+fmt(dateInput.value)+'. Your saved entry is shown in Recent entries below. Choose a different date to add another entry.');saveEntryButton.disabled=true;saveEntryButton.textContent='Entry already saved for this date';}else{entryFeedback.innerHTML='';saveEntryButton.disabled=false;saveEntryButton.textContent='Save logbook entry';}};dateInput.addEventListener('change',checkExistingDate);checkExistingDate();const raw=document.querySelector('[name="raw_input"]');const formal=document.querySelector('[name="formal_entry"]');document.querySelector('#assist-entry').onclick=async()=>{const note=raw.value.trim(),button=document.querySelector('#assist-entry'),status=document.querySelector('#voice-status');if(button.disabled)return;if(!note){status.textContent='Write or dictate your actual work first.';return;}button.disabled=true;button.textContent='Working…';try{const {data:sessionData}=await supabase.auth.getSession();const accessToken=sessionData.session?.access_token;if(!accessToken)throw new Error('Sign in again to use AI assistance.');const response=await assistFetch({method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+accessToken},body:JSON.stringify({rawInput:note})});const result=await response.json();if(!response.ok)throw new Error(result.error||'AI assistance unavailable.');if(result.formal_entry)formal.value=result.formal_entry;if(result.tools?.length)document.querySelector('[name="tools"]').value=result.tools.join(', ');if(result.skills?.length)document.querySelector('[name="skills"]').value=result.skills.join(', ');status.innerHTML=result.clarification_question?'<div class="ai-clarification"><strong>One more detail needed</strong>'+esc(result.clarification_question)+'</div>':'AI drafted this from your note. Review it carefully before saving.';}catch(err){status.textContent=err.message;}finally{button.disabled=false;button.textContent='Draft entry with AI';}};const recognition=window.SpeechRecognition||window.webkitSpeechRecognition;const voice=document.querySelector('#voice-entry');const voiceStatus=document.querySelector('#voice-status');voice.insertAdjacentHTML('afterend','<small class="voice-note-help">Dictation turns your speech into editable text. It does not save an audio recording.</small>');if(!recognition){voice.disabled=true;voiceStatus.textContent='Voice-to-text is not available in this browser. Open SIWESPath in the latest Chrome or type your notes instead.';}else{voice.onclick=()=>{const rec=new recognition();let transcript='';let voiceError='';rec.lang='en-NG';rec.continuous=false;rec.interimResults=true;voice.disabled=true;voice.textContent='Listening…';voiceStatus.textContent='Listening. Speak clearly and allow microphone access if your browser asks.';rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)transcript+=' '+e.results[i][0].transcript;}voiceStatus.textContent=transcript.trim()?'Speech recognised. Finishing your note…':'Listening for your words…';};rec.onerror=e=>{const messages={'not-allowed':'Microphone access is blocked. Allow microphone access for this site in your browser settings, then try again.','service-not-allowed':'This browser does not allow its speech recognition service. Try the latest Chrome or type your note.','audio-capture':'No working microphone was found. Check your microphone connection and browser permission.','network':'The browser speech service could not connect. Check your internet connection and try again.','no-speech':'No speech was detected. Try again and speak after pressing the button.','aborted':'Voice input was stopped before a note was captured.'};voiceError=messages[e.error]||'Voice input could not start ('+e.error+'). You can type your note instead.';};rec.onend=()=>{if(transcript.trim()){raw.value=(raw.value+' '+transcript).trim();voiceStatus.textContent='Voice note added to your notes. Review the words before saving.';}else voiceStatus.textContent=voiceError||'No speech was captured. Try again or type your note.';voice.disabled=false;voice.textContent='Record by voice';};try{rec.start();}catch(err){voice.disabled=false;voice.textContent='Record by voice';voiceStatus.textContent='The microphone could not start. Check browser permission and try again.';console.error('SIWESPath voice input failed:',err);}};}document.querySelector('#entry-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,fd=new FormData(form),feedback=document.querySelector('#entry-feedback'),saveButton=form.querySelector('button[type="submit"]'),entryDate=String(fd.get('entry_date')||'');if((entries||[]).some(item=>item.entry_date===entryDate)){feedback.innerHTML=msg('You have already saved a logbook entry for '+fmt(entryDate)+'. Check Recent entries below or choose another date.');saveButton.disabled=true;saveButton.textContent='Entry already saved for this date';return;}if(form.dataset.saving)return;form.dataset.saving='1';const payload={entry_date:entryDate,raw_input:fd.get('raw_input'),formal_entry:fd.get('formal_entry'),tools:String(fd.get('tools')||'').split(',').map(x=>x.trim()).filter(Boolean),skills:String(fd.get('skills')||'').split(',').map(x=>x.trim()).filter(Boolean)};saveButton.disabled=true;saveButton.textContent='Saving…';try{const result=await supabase.from('entries').insert({user_id:u.id,...payload});if(result.error){if(result.error.code==='23505')throw new Error('You already have an entry for this date. Choose another date or reload the logbook to edit the existing entry.');throw new Error('Your entry could not be saved. Check your internet connection and try again. If this date already has an entry, choose another date.');}feedback.innerHTML=msg('Your logbook entry was saved.');if(currentPath()==='/logbook')await logbookPage();}catch(err){feedback.innerHTML=msg(err.message||'Something went wrong while saving your entry. Please try again.',true);}finally{delete form.dataset.saving;if(form.isConnected){saveButton.disabled=false;saveButton.textContent='Save logbook entry';}}};document.querySelectorAll('.entry-history').forEach(historyEl=>historyEl.addEventListener('click',async e=>{const del=e.target.closest('.delete-entry');if(del){if(del.disabled)return;if(!confirm('Delete this entry?'))return;del.disabled=true;const {error}=await supabase.from('entries').delete().eq('id',del.dataset.id).eq('user_id',u.id);if(error){del.disabled=false;alert(error.message);}else if(currentPath()==='/logbook')logbookPage();return;}const b=e.target.closest('.make-summary');if(!b||b.disabled)return;const week=b.dataset.week,items=grouped[week]||[];if(!items.length)return;const summary=items.map(x=>fmt(x.entry_date)+': '+x.formal_entry+(x.tools?.length?' Tools: '+x.tools.join(', ')+'.':'')+(x.skills?.length?' Skills: '+x.skills.join(', ')+'.':'')).join('\n');b.disabled=true;b.textContent='Saving summary…';try{const {error}=await supabase.from('weekly_summaries').upsert({user_id:u.id,week_start:week,summary},{onConflict:'user_id,week_start'});const host=document.querySelector('#summary-'+week);if(host)host.innerHTML=error?msg('Could not save summary. '+error.message,true):`<p class="saved-summary">${esc(summary)}</p>${msg('Weekly summary saved.')}`;}finally{if(b.isConnected){b.disabled=false;b.textContent='Create / refresh summary';}}}));}

async function eligibilityPage(){
 const u=await userNow();
 if(!u){
  render(shell('Eligibility','Check whether a placement fits you.','The eligibility checker compares published placement requirements with your course, level, CGPA, preferred state and required SIWES duration. It needs a free account so your academic profile can be saved and reused for each comparison.',`<div class="guest-feature"><div><h2>See the fit before you apply.</h2><p>Sign in, save your academic details once, then compare two opportunities side by side. The result is a guide based on the listing. You still confirm the final requirements with the organisation.</p><ul><li>Course and level fit</li><li>CGPA and duration checks where a listing states them</li><li>Location compared with your preferred state</li></ul><div class="hero-actions"><a class="btn coral" href="/sign-in?next=/eligibility" data-link>Sign in to check eligibility</a><a class="text-link" href="/sign-up?next=/eligibility" data-link>Create a free account</a></div><p class="form-note">Not ready to sign in? <a class="text-link" href="/placements" data-link>Browse placements first</a>.</p></div><div class="guest-feature-art"><b>Your profile</b><i>→</i><b>Placement fit</b></div></div>`));
  return;
 }
 const PAGE_SIZE=25;
 const [{data:p},{data:initialJobs,error:jobError}]=await Promise.all([supabase.from('profiles').select('*').eq('user_id',u.id).maybeSingle(),supabase.from('placements').select('id,created_at,organisation,role_title,field,state,eligible_courses,eligibility_criteria,eligibility,description,listing_status,availability_status,verified,deadline').eq('listing_status','open').in('availability_status',['open','check_availability']).order('created_at',{ascending:false,nullsFirst:false}).order('id',{ascending:true}).limit(PAGE_SIZE)]);
 let profile=p||{},allJobs=initialJobs||[],jobsCursor=allJobs[allJobs.length-1]||null,hasMoreJobs=allJobs.length===PAGE_SIZE;
 let publicJobs=allJobs.filter(j=>getPublicPlacementStatus(j));
 const states=NIGERIAN_STATES.filter(x=>x!=='Nationwide / Remote');
 const courses=['Accounting','Agriculture','Biochemistry','Biology','Business Administration','Chemical Engineering','Chemistry','Civil Engineering','Computer Engineering','Computer Science','Cybersecurity','Data Science','Economics','Electrical/Electronic Engineering','Geology','Information Technology','Information Systems','Mass Communication','Mathematics','Mechanical Engineering','Mechatronics Engineering','Microbiology','Physics','Software Engineering','Statistics','Other / not listed'];
 const options=(list,current)=>list.concat(current&&!list.includes(current)?[current]:[]).map(x=>'<option value="'+esc(x)+'" '+(current===x?'selected':'')+'>'+esc(x)+'</option>').join('');
 const buildPlacementOptions=()=>publicJobs.map(j=>'<option value="'+esc(j.id)+'">'+esc(j.organisation)+'. '+esc(j.state||'Location to confirm')+'</option>').join('');
 const placementOptions=buildPlacementOptions();
 const html='<form id="eligibility-profile" class="workbench app-form"><h2>Your academic profile</h2><label class="app-field"><span>Course / discipline</span><select name="course_of_study" required><option value="">Choose your course</option>'+options(courses,profile?.course_of_study)+'</select></label><label class="app-field"><span>Current level</span><select name="level"><option value="">Choose level</option>'+options(['ND 1','ND 2','HND 1','HND 2','100 level','200 level','300 level','400 level','500 level','600 level'],profile?.level)+'</select></label><div class="profile-grid"><label class="app-field"><span>CGPA (if available)</span><input name="cgpa" type="number" min="0" max="'+Number(profile?.cgpa_scale||5)+'" step="0.01" value="'+(profile?.cgpa??'')+'" placeholder="e.g. 3.50"><small>Leave blank if you do not have a CGPA yet.</small></label><label class="app-field"><span>CGPA scale</span><select name="cgpa_scale"><option value="5" '+(Number(profile?.cgpa_scale||5)===5?'selected':'')+'>5.00</option><option value="4" '+(Number(profile?.cgpa_scale)===4?'selected':'')+'>4.00</option></select></label></div><label class="app-field"><span>Required SIWES duration</span><select name="siwes_duration_months" required>'+options(['3','4','6','12'],String(profile?.siwes_duration_months||6))+'</select></label><label class="app-field"><span>Preferred state</span><select name="preferred_state"><option value="">No preference</option>'+options(states,profile?.preferred_state)+'</select></label><button class="btn coral" type="submit">Save eligibility profile</button><div id="eligibility-feedback"></div></form><div class="eligibility-check"><h2>Compare two opportunities</h2><p class="form-note">Choose two placements to see their requirements side by side against your saved student profile.</p><div class="compare-select-grid"><label class="app-field"><span>First placement</span><select id="eligibility-job-a"><option value="">Choose first placement</option>'+placementOptions+'</select></label><label class="app-field"><span>Second placement</span><select id="eligibility-job-b"><option value="">Choose second placement</option>'+placementOptions+'</select></label></div><div class="directory-pagination"><button id="load-more-eligibility" class="btn light" type="button" '+(hasMoreJobs?'':'hidden')+'>Load more placements</button><p id="eligibility-load-status" class="form-note" role="status" aria-live="polite">Loaded '+publicJobs.length+' opportunities for comparison.</p></div><div id="eligibility-result" class="empty-state">Choose two different placements to compare them side by side.</div></div>';
 render(shell('Eligibility','Find placements that fit your profile.','Save your academic details once, then compare two opportunities side by side.',html));
 const form=document.querySelector('#eligibility-profile');
 bindCgpaScaleValidation(form);
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button[type="submit"]');if(button?.disabled)return;const fd=new FormData(form);const values={user_id:u.id,course_of_study:fd.get('course_of_study')||null,level:fd.get('level')||null,cgpa:fd.get('cgpa')?Number(fd.get('cgpa')):null,cgpa_scale:Number(fd.get('cgpa_scale')||5),siwes_duration_months:Number(fd.get('siwes_duration_months')||6),preferred_state:fd.get('preferred_state')||null};if(button){button.disabled=true;button.textContent='Saving…';}try{const {error}=await supabase.from('profiles').upsert(values,{onConflict:'user_id'});const feedback=document.querySelector('#eligibility-feedback');if(feedback)feedback.innerHTML=error?msg('Your eligibility profile could not be saved. Please try again.',true):msg('Your eligibility profile has been saved.');if(!error){profile={...profile,...values};if(currentPath()==='/eligibility')renderComparison();}}finally{if(button?.isConnected){button.disabled=false;button.textContent='Save eligibility profile';}}};
 const renderComparison=()=>{
  const first=document.querySelector('#eligibility-job-a').value,second=document.querySelector('#eligibility-job-b').value,out=document.querySelector('#eligibility-result');
  if(!first||!second){out.className='empty-state';out.textContent='Choose two different placements to compare them side by side.';return;}
  if(first===second){out.className='empty-state';out.textContent='Choose two different placements. You selected the same placement twice.';return;}
  const selected=[publicJobs.find(j=>j.id===first),publicJobs.find(j=>j.id===second)];
  const makeCard=j=>{
   const criteria=j.eligibility_criteria||j.eligibility||j.description||'No eligibility requirements were supplied.';
   const course=String(profile?.course_of_study||'').toLowerCase(),fieldText=[j.eligible_courses,j.eligibility_criteria,j.eligibility,j.field,j.role_title,j.description].filter(Boolean).join(' ').toLowerCase(),state=String(profile?.preferred_state||'').toLowerCase(),jobState=getPlacementLocationState(j),scale=Number(profile?.cgpa_scale||5),cgpa=profile?.cgpa==null?null:Number(profile.cgpa);
   const courseMatch=course&&fieldText?(fieldText.includes(course)||course.split(/[^a-z]+/).filter(w=>w.length>3).every(w=>fieldText.includes(w))):null;
   const cgpaRule=criteria.match(/(?:minimum|min\.?|at least)\s*(?:CGPA\s*)?([0-9.]+)\s*\/\s*([0-9.]+)/i);
   const minDuration=getMinimumDurationMonths(criteria);
   
   const rows=[['Course',courseMatch===null?'Not enough information':courseMatch?'Possible match, confirm with employer':'No obvious match, ask employer'],['CGPA',cgpaRule?(cgpa===null?'Add your CGPA':Number(cgpaRule[2])===scale?(cgpa>=Number(cgpaRule[1])?'Meets stated minimum':'Below stated minimum'):'Employer uses a '+cgpaRule[2]+'-point scale'):'No minimum CGPA stated'],['Location',!state?'No preferred state selected':jobState==='Location not stated'?'Location not stated by source':(normalizePlacementState(jobState)===normalizePlacementState(state)?'Matches your preference':'Different from your preference')],['Duration',minDuration?(Number(profile?.siwes_duration_months||6)>=minDuration?'Meets stated duration':'Confirm the required duration'):'Not stated clearly']];
   return '<article class="opportunity-compare-card"><h3>'+esc(j.organisation)+'</h3><p>'+esc(j.role_title||j.field||'SIWES opportunity')+'</p><p class="compare-location">'+esc(j.state||'Location to confirm')+'</p><div class="compare-requirements"><b>Published requirements</b><p>'+esc(criteria)+'</p></div><div class="compare-checks">'+rows.map(r=>'<div><b>'+esc(r[0])+'</b><span>'+esc(r[1])+'</span></div>').join('')+'</div></article>';
  };
  out.className='opportunity-compare-grid';out.innerHTML=selected.map(makeCard).join('')+'<p class="form-note compare-footnote">These are indicative comparisons based only on your saved profile and the information in each listing. Confirm all requirements directly with the organisation.</p>';
 };
 document.querySelector('#eligibility-job-a').onchange=renderComparison;document.querySelector('#eligibility-job-b').onchange=renderComparison;
 const loadMoreButton=document.querySelector('#load-more-eligibility');
 loadMoreButton.onclick=async()=>{
  if(loadMoreButton.disabled||!hasMoreJobs)return;
  loadMoreButton.disabled=true;loadMoreButton.textContent='Loading placements…';
  const status=document.querySelector('#eligibility-load-status');status.textContent='Loading more opportunities…';
  let query=supabase.from('placements').select('id,created_at,organisation,role_title,field,state,eligible_courses,eligibility_criteria,eligibility,description,listing_status,availability_status,verified,deadline').eq('listing_status','open').in('availability_status',['open','check_availability']);
  if(jobsCursor){
   if(jobsCursor.created_at){
    const created=pgFilterValue(jobsCursor.created_at);
    query=query.or('created_at.lt.'+created+',and(created_at.eq.'+created+',id.gt.'+pgFilterValue(jobsCursor.id)+'),created_at.is.null');
   }else{
    query=query.is('created_at',null).gt('id',jobsCursor.id);
   }
  }
  const {data:next,error}=await query.order('created_at',{ascending:false,nullsFirst:false}).order('id',{ascending:true}).limit(PAGE_SIZE);
  if(error){status.textContent='Could not load more placements. Please check your connection and try again.';loadMoreButton.disabled=false;loadMoreButton.textContent='Try loading again';return;}
  const items=next||[];allJobs=allJobs.concat(items);jobsCursor=items[items.length-1]||jobsCursor;hasMoreJobs=items.length===PAGE_SIZE;publicJobs=allJobs.filter(j=>getPublicPlacementStatus(j));
  const firstSelect=document.querySelector('#eligibility-job-a'),secondSelect=document.querySelector('#eligibility-job-b'),firstValue=firstSelect.value,secondValue=secondSelect.value;
  firstSelect.innerHTML='<option value="">Choose first placement</option>'+buildPlacementOptions();secondSelect.innerHTML='<option value="">Choose second placement</option>'+buildPlacementOptions();
  firstSelect.value=firstValue;secondSelect.value=secondValue;
  loadMoreButton.hidden=!hasMoreJobs;loadMoreButton.disabled=false;loadMoreButton.textContent='Load more placements';
  status.textContent='Loaded '+publicJobs.length+' opportunities for comparison.';renderComparison();
 };
 if(jobError){document.querySelector('#eligibility-result').innerHTML=msg('Could not load placements. Please refresh and try again.',true);loadMoreButton.hidden=true;}
 if(!publicJobs.length)document.querySelector('#eligibility-result').textContent='There are no current placement listings to compare. Check the Placements page again later.';
}
async function reportPage(){const u=await userNow();if(!u){rememberNextPath('/reports');render(shell('Final report','Your report starts with your logbook.','Sign in to review your saved entries.',`<a class="btn coral" href="/sign-in?next=/reports" data-link>Sign in</a> <a class="text-link" href="/sign-up?next=/reports" data-link>Create free account</a>`));return;}const [{data:entries,error:e1},{data:p},{data:sums}] = await Promise.all([supabase.from('entries').select('entry_date,formal_entry,skills,tools').eq('user_id',u.id).order('entry_date'),supabase.from('profiles').select('*').eq('user_id',u.id).maybeSingle(),supabase.from('weekly_summaries').select('week_start,summary').eq('user_id',u.id).order('week_start')]);const activity=(entries||[]).map(e=>fmt(e.entry_date)+'\n'+e.formal_entry+'\nTools: '+(e.tools||[]).join(', ')+'\nSkills: '+(e.skills||[]).join(', ')).join('\n\n');const saved=await supabase.from('reports').select('content').eq('user_id',u.id).maybeSingle();const base=`STUDENT INDUSTRIAL WORK EXPERIENCE SCHEME REPORT\n\nStudent: ${p?.full_name||''}\nInstitution: ${p?.institution||''}\nDepartment: ${p?.department||''}\nCourse of study: ${p?.course_of_study||''}\nLevel: ${p?.level||''}\nOrganisation: ${p?.organisation||''}\nSupervisor: ${p?.supervisor_name||''}\nTraining start date: ${p?.start_date||''}\n\n1. INTRODUCTION\n[Add the purpose and context of your SIWES placement.]\n\n2. ORGANISATION BACKGROUND\n[Describe the organisation using facts you can verify.]\n\n3. ACTIVITIES AND EXPERIENCE\n${activity||'[Add daily logbook entries first.]'}\n\n4. WEEKLY SUMMARIES\n${(sums||[]).map(x=>'Week starting '+x.week_start+'\n'+x.summary).join('\n\n')||'[Create weekly summaries from your logbook.]'}\n\n5. SKILLS ACQUIRED\n[Describe skills you actually practised and can explain.]\n\n6. CHALLENGES\n[Describe real challenges encountered.]\n\n7. CONCLUSION AND RECOMMENDATIONS\n[Write your own conclusion and recommendations.]\n\nReview and complete every bracketed section. Confirm your institution's required report format before submission.`;const initial=saved.data?.content||base;let reportInitial=initial,savedExists=Boolean(saved.data?.content);render(shell('Final report','Build your report from your own records.','This draft is prepared from the activities and weekly summaries saved in your Digital logbook. Add or correct entries there first, then return here to draft your report.',`<div class="workbench app-form report-editor"><p>${e1?'Some entries could not be loaded. ':''}${saved.error?'Your saved draft could not be loaded, so this editor shows a fresh draft from your logbook. Saving will replace the saved draft. ':''}${(entries||[]).length} logbook entries. ${(sums||[]).length} weekly summaries</p><label class="app-field"><span>Report draft</span><textarea id="report-text" rows="24">${esc(initial)}</textarea></label><div class="report-actions"><button class="btn coral" id="generate-report-ai" type="button">Draft report from my logbook</button><button class="btn coral" id="save-report" type="button">Save draft</button><button class="btn light" id="print-report" type="button">Print / Save as PDF</button><button class="btn light" id="download-report" type="button">Download .txt</button><button class="btn light" id="delete-report" type="button">Delete saved draft</button></div><div id="report-feedback"></div><p class="form-note">This is a working draft, not an institution-approved final report. Fill in all sections and follow your department's SIWES guidelines.</p></div>`));document.querySelector('#generate-report-ai').onclick=async()=>{const button=document.querySelector('#generate-report-ai'),feedback=document.querySelector('#report-feedback'),editor=document.querySelector('#report-text');if(button.disabled)return;if(editor.value.trim()&&editor.value!==reportInitial&&!confirm('Drafting from your logbook will replace the edits in this editor. Continue?'))return;button.disabled=true;button.textContent='Drafting…';try{const {data:sessionData}=await supabase.auth.getSession();const token=sessionData.session?.access_token;if(!token)throw new Error('Sign in again to generate your report.');if(!(entries||[]).length)throw new Error('Add real logbook entries before generating a report.');const response=await assistFetch({method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({action:'report'})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Report drafting failed.');if(editor.isConnected){editor.value=result.report;reportInitial=result.report;}if(feedback?.isConnected)feedback.innerHTML=msg('Gemini drafted this report from your saved Digital logbook entries and weekly summaries. Review every section and complete missing details before saving.');}catch(err){if(feedback?.isConnected)feedback.innerHTML=msg(err.message,true);}finally{if(button.isConnected){button.disabled=false;button.textContent='Draft report from my logbook';}}};document.querySelector('#save-report').onclick=async()=>{const button=document.querySelector('#save-report'),feedback=document.querySelector('#report-feedback');if(button.disabled)return;const content=document.querySelector('#report-text').value;button.disabled=true;button.textContent='Saving…';try{const {error}=await supabase.from('reports').upsert({user_id:u.id,content,updated_at:new Date().toISOString()});if(!error){reportInitial=content;savedExists=true;}if(feedback?.isConnected)feedback.innerHTML=error?msg('Could not save report. '+error.message,true):msg('Report draft saved to your account.');}finally{if(button.isConnected){button.disabled=false;button.textContent='Save draft';}}};document.querySelector('#print-report').onclick=()=>{const content=document.querySelector('#report-text').value,feedback=document.querySelector('#report-feedback');if(!content.trim()){feedback.innerHTML=msg('There is no report text to print yet.',true);return;}const w=window.open('','_blank');if(!w){feedback.innerHTML=msg('Allow pop-ups to print the report.',true);return;}w.opener=null;w.document.write('<!doctype html><html><head><title>SIWESPath report</title><style>body{font:12pt/1.7 Georgia,serif;max-width:780px;margin:40px auto;white-space:pre-wrap} @media print{body{margin:20mm}}</style></head><body>'+esc(content).replace(/\n/g,'<br>')+'</body></html>');w.document.close();w.focus();w.print();};document.querySelector('#delete-report').onclick=async()=>{const button=document.querySelector('#delete-report'),feedback=document.querySelector('#report-feedback'),editor=document.querySelector('#report-text');if(button.disabled)return;if(!savedExists){feedback.innerHTML=msg('There is no saved report draft to delete. The text in this editor has not been saved.');return;}if(!confirm('Permanently delete your saved report draft?'))return;button.disabled=true;button.textContent='Deleting…';try{const {error}=await supabase.from('reports').delete().eq('user_id',u.id);if(!error){savedExists=false;reportInitial=base;if(editor.isConnected)editor.value=base;}if(feedback?.isConnected)feedback.innerHTML=error?msg('Could not delete report draft. '+error.message,true):msg('Saved report draft deleted. This editor now shows a fresh draft from your logbook.');}finally{if(button.isConnected){button.disabled=false;button.textContent='Delete saved draft';}}};document.querySelector('#download-report').onclick=()=>{const content=document.querySelector('#report-text').value,feedback=document.querySelector('#report-feedback');if(!content.trim()){feedback.innerHTML=msg('There is no report text to download yet.',true);return;}const blob=new Blob([content],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='siwespath-report-draft.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};}


async function profilePage(){
 const u=await userNow();if(!u){rememberNextPath('/profile');history.pushState({},'','/sign-in?next=/profile');await runRoute('/sign-in');return;}
 const result=await supabase.from('profiles').select('*').eq('user_id',u.id).maybeSingle(),p=result.data||{};
 const states=NIGERIAN_STATES.filter(x=>x!=='Nationwide / Remote');
 const institutions=['Abia State University','Adamawa State University','Ahmadu Bello University','Air Force Institute of Technology','Akwa Ibom State University','Alex Ekwueme Federal University Ndufu-Alike','Ambrose Alli University','American University of Nigeria','Babcock University','Bayero University Kano','Benue State University','Borno State University','Covenant University','Delta State University','Ebonyi State University','Ekiti State University','Enugu State University of Science and Technology','Federal University Dutse','Federal University of Technology Akure','Federal University of Technology Minna','Federal University of Technology Owerri','Federal University Otuoke','Federal University Wukari','Federal University Lokoja','Federal University Lafia','Federal University Kashere','Federal University Birnin Kebbi','Federal University Gusau','Federal University Dutsin-Ma','Federal University of Agriculture Abeokuta','Gombe State University','Imo State University','Kaduna State University','Kano University of Science and Technology Wudil','Kebbi State University of Science and Technology','Kogi State University','Kwara State University','Lagos State University','Lagos State University of Science and Technology','Nasarawa State University','Nigerian Defence Academy','Nnamdi Azikiwe University','Obafemi Awolowo University','Olabisi Onabanjo University','Osun State University','Plateau State University','Rivers State University','Sokoto State University','Taraba State University','University of Abuja','University of Benin','University of Calabar','University of Ibadan','University of Ilorin','University of Jos','University of Lagos','University of Maiduguri','University of Nigeria Nsukka','University of Port Harcourt','University of Uyo','Usmanu Danfodiyo University','Yobe State University','Other / not listed'];
 const courses=['Accounting','Agriculture','Biochemistry','Biology','Business Administration','Chemical Engineering','Chemistry','Civil Engineering','Computer Engineering','Computer Science','Cybersecurity','Data Science','Economics','Electrical/Electronic Engineering','Geology','Information Technology','Information Systems','Mass Communication','Mathematics','Mechanical Engineering','Mechatronics Engineering','Microbiology','Physics','Software Engineering','Statistics','Other / not listed'];
 const options=(list,current)=>list.concat(current&&!list.includes(current)?[current]:[]).map(x=>'<option value="'+esc(x)+'" '+(current===x?'selected':'')+'>'+esc(x)+'</option>').join('');
 const durations=['3','4','6','12'];
 const start=p.start_date?new Date(p.start_date+'T00:00:00'):null;
 const elapsed=start&&!Number.isNaN(start.getTime())?Math.max(0,Math.floor((Date.now()-start.getTime())/2592000000)):0;
 const duration=Number(p.siwes_duration_months||6);
 const progress=start?Math.min(100,Math.round(elapsed/duration*100)):0;
 const html='<div class="profile-layout"><form id="profile-form" class="workbench app-form"><h2>About you</h2>'+field('Full name','full_name')+field('Phone number','phone','tel',false)+'<h2>Your education</h2><label class="app-field"><span>Institution</span><input name="institution" required list="nigerian-institutions" value="'+esc(p.institution||'')+'" placeholder="Choose or type your institution"><datalist id="nigerian-institutions">'+institutions.map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist></label>'+field('Department','department')+'<label class="app-field"><span>Course of study</span><select name="course_of_study" required><option value="">Choose your course</option>'+options(courses,p.course_of_study)+'</select></label><label class="app-field"><span>Current level</span><select name="level" required><option value="">Choose your level</option>'+options(['ND 1','ND 2','HND 1','HND 2','100 level','200 level','300 level','400 level','500 level','600 level','Other'],p.level)+'</select></label><div class="profile-grid"><label class="app-field"><span>CGPA (if available)</span><input name="cgpa" type="number" min="0" max="'+Number(p.cgpa_scale||5)+'" step="0.01" value="'+(p.cgpa??'')+'" placeholder="e.g. 3.50"><small>Leave this blank if you do not have a CGPA yet.</small></label><label class="app-field"><span>CGPA scale</span><select name="cgpa_scale"><option value="5" '+(Number(p.cgpa_scale||5)===5?'selected':'')+'>5.00</option><option value="4" '+(Number(p.cgpa_scale)===4?'selected':'')+'>4.00</option></select></label></div><h2>Your SIWES placement</h2><label class="app-field"><span>Service status</span><select name="service_status">'+options(['Not started','Searching for placement','Placement secured','Ongoing','Completed'],p.service_status||'Not started')+'</select></label><label class="app-field"><span>Current state of residence</span><select name="state" required><option value="">Choose a state</option>'+options(states,p.state)+'</select></label><label class="app-field"><span>Preferred placement state</span><select name="preferred_state"><option value="">No preference</option>'+options(states,p.preferred_state)+'</select></label>'+field('Host organisation','organisation','text',false)+field('Supervisor name','supervisor_name','text',false)+'<div class="profile-grid">'+field('SIWES start date','start_date','date',false)+field('Expected finish date','end_date','date',false)+'</div><label class="app-field"><span>Required SIWES duration</span><select name="siwes_duration_months">'+options(durations,String(duration))+'</select></label><div class="service-progress"><b>Training progress</b><p>'+(start?elapsed+' month(s) since your start date. '+Math.max(0,duration-elapsed)+' month(s) remaining, estimated.':'Add your start date to track your training period.')+'</p><div><i style="width:'+progress+'%"></i></div></div>'+btn('Save my profile')+'<div id="profile-feedback">'+(result.error?msg('Could not load profile: '+result.error.message,true):'')+'</div><button id="signout" class="text-link" type="button">Sign out</button></form><aside class="profile-aside"><h2>Your profile powers your workspace</h2><p>Your course, CGPA, level and preferred location help SIWESPath compare opportunities more accurately. Update these details whenever they change.</p><a class="text-link" href="/eligibility" data-link>Check placement eligibility</a></aside></div>';
 render(shell('My account','Your SIWES details, in one place.','Complete your student profile once. We will use it across your placements, applications and reports.',html));
 const form=document.querySelector('#profile-form');
 for(const [k,v] of Object.entries(p)){if(form.elements[k])form.elements[k].value=v??'';}
 bindCgpaScaleValidation(form);
 form.onsubmit=async e=>{e.preventDefault();if(form.querySelector('button[type=submit]')?.disabled)return;const fd=new FormData(form);const values={user_id:u.id,full_name:String(fd.get('full_name')||'').trim(),institution:String(fd.get('institution')||'').trim(),department:String(fd.get('department')||'').trim(),phone:fd.get('phone')||null,course_of_study:fd.get('course_of_study')||null,level:fd.get('level')||null,cgpa:fd.get('cgpa')?Number(fd.get('cgpa')):null,cgpa_scale:Number(fd.get('cgpa_scale')||5),state:fd.get('state')||null,preferred_state:fd.get('preferred_state')||null,service_status:fd.get('service_status')||'Not started',organisation:fd.get('organisation')||null,supervisor_name:fd.get('supervisor_name')||null,start_date:fd.get('start_date')||null,end_date:fd.get('end_date')||null,siwes_duration_months:Number(fd.get('siwes_duration_months')||6)};const completion=profileCompletion(values);if(!completion.complete){document.querySelector('#profile-feedback').innerHTML=msg('Complete the required student and academic details before continuing.',true);return;}const saveButton=form.querySelector('button[type=submit]');saveButton.disabled=true;saveButton.textContent='Saving profile…';const {error}=await supabase.from('profiles').upsert(values,{onConflict:'user_id'});if(error){const feedback=document.querySelector('#profile-feedback');if(feedback)feedback.innerHTML=msg(error.message,true);if(saveButton.isConnected){saveButton.disabled=false;saveButton.textContent='Save my profile';}return;}const feedback=document.querySelector('#profile-feedback');if(feedback)feedback.innerHTML=msg('Your profile is complete. Preparing your SIWES workspace…');const next=takeRememberedNextPath();if(next&&next!=='/'){history.replaceState({},'',next);await runRoute(new URL(next,location.origin).pathname);window.scrollTo({top:0,behavior:'instant'});}else{history.replaceState({},'','/');await dashboardPage();}};
 document.querySelector('#signout').onclick=async()=>{const button=document.querySelector('#signout'),feedback=document.querySelector('#profile-feedback');if(button.disabled)return;button.disabled=true;button.textContent='Signing out…';try{const {error}=await supabase.auth.signOut();if(error)throw error;clearUserNowCache();try{sessionStorage.removeItem('siwespath-next');}catch{}history.replaceState({},'','/');location.reload();}catch(error){if(feedback?.isConnected)feedback.innerHTML=msg('Could not sign out: '+(error?.message||'Please check your connection and try again.'),true);if(button.isConnected){button.disabled=false;button.textContent='Sign out';}}};
}

async function termsPage(){render(shell('Terms of use','Use SIWESPath as a student support tool.','Read these points before relying on a listing or generated document.',`<article class="workbench app-form"><h2>Placement listings</h2><p>Listings are provided for discovery and may come from employers, public programme pages or third-party sources. A source marked official means the source is an organisation-controlled page; it does not guarantee that a vacancy is still available. Confirm every intake, eligibility rule, fee, deadline and application channel directly with the organisation.</p><h2>Eligibility comparisons</h2><p>Eligibility results are indicative comparisons based on your saved profile and the information available in each listing. They are not decisions by an employer or your institution.</p><h2>AI-generated content</h2><p>Gemini placement matches, logbook drafts and report drafts are aids for deciding and editing, not verified records or eligibility decisions. A fit score is not an acceptance chance. Review every sentence. SIWESPath must not invent activities, tools, skills, outcomes, supervisor comments or organisation facts. You are responsible for ensuring your logbook and report accurately describe work you actually completed and comply with your institution's requirements.</p><h2>Applications</h2><p>SIWESPath can prepare a draft message but does not submit applications or contact employers on your behalf. You decide what to send and which personal documents to share.</p><h2>Acceptable use</h2><p>Do not upload passwords, financial credentials, government identity numbers, another person's personal information or confidential employer information to AI features. Do not submit false listings or misrepresent your experience.</p><h2>Availability and changes</h2><p>SIWESPath is provided as a student support service. We may update, correct or remove listings and features. No placement, interview, employment or academic result is guaranteed.</p><p><b>Last updated: 27 December 2026</b></p></article>`));}
async function privacyPage(){render(shell('Privacy','Your records belong to your account.','A clear explanation of what SIWESPath stores and what happens when you use its AI features.',`<article class="workbench app-form"><h2>Information you provide</h2><p>SIWESPath stores account and profile details, placement applications, daily logbook entries, weekly summaries and report drafts in Supabase. These records are associated with your signed-in account.</p><h2>Google sign-in</h2><p>If you choose Google sign-in, Supabase receives the identity information Google shares for authentication, such as your email address and basic profile name. SIWESPath does not request access to Gmail, Drive or your contacts.</p><h2>Gemini AI assistance</h2><p>When you ask Gemini to match placements, your course, level, CGPA, preferred state, required duration, the skills and goals note you type, and the current candidate listings are sent to Google's Gemini API. Your name, phone number and email are not sent for matching. When you ask Gemini to draft a logbook entry, the note you submit and the requested transformation are sent to Google's Gemini API. When you ask Gemini to draft a report, the profile details, saved entries and weekly summaries selected for that draft are sent. AI requests are not made automatically. Do not include passwords, NIN, bank details or another person's private information in your notes.</p><h2>AI request records</h2><p>SIWESPath records the account ID, AI action type and request time to enforce a limit of 10 AI requests per hour. The request log does not store the prompt or generated report.</p><h2>Placement listings and external websites</h2><p>Placement pages link to third-party employers and job boards. When you open those websites, their own privacy policies apply. Some application forms may request sensitive identity information. Read their privacy policies and confirm the placement before submitting NIN, identity documents or next-of-kin details. SIWESPath does not need your NIN to assess a listing.</p><h2>Your choices</h2><p>You can edit your profile, remove saved applications, delete logbook entries and delete your saved report draft through the app. For account deletion or other data requests, email <a class="text-link" href="mailto:fawazsibrahim@gmail.com">fawazsibrahim@gmail.com</a>.</p><h2>Cookies and local storage</h2><p>SIWESPath uses your browser local storage to keep you signed in and remember small things like eligibility answers on your own device. We do not run advertising trackers, and we do not sell your data.</p><p>Do not submit confidential employer data or another person's personal information to the AI assistant.</p><p><b>Last updated: 27 December 2026</b></p><p><a class="text-link" href="/contact" data-link>Contact SIWESPath</a> · <a class="text-link" href="/demo" data-link>See the demo</a></p></article>`));}
function contactPage(){
 const view=window.SIWESPathLegacyViews?.['/contact'];
 if(typeof view==='function'){
  render(view());
  if(!app.innerHTML.includes('mailto:fawazsibrahim@gmail.com')){
   app.insertAdjacentHTML('beforeend','<section class="page-body"><div class="shell"><p>Email me directly at <a class="text-link" href="mailto:fawazsibrahim@gmail.com">fawazsibrahim@gmail.com</a>.</p><p><a class="text-link" href="/demo" data-link>See the demo</a> · <a class="text-link" href="/privacy" data-link>Privacy policy</a></p></div></section>');
  }
  return;
 }
 render(shell('Contact','Talk to the person behind SIWESPath.','Questions, corrections or a placement lead? Email me directly. There is no support team, it is just me, Fawaz, so replies can take a little while. I read every message.',`<article class="workbench app-form"><h2>Email</h2><p><a class="text-link" href="mailto:fawazsibrahim@gmail.com">fawazsibrahim@gmail.com</a></p><p>Use this address for placement corrections, dead links, employer listings and account or data requests. Never pay anyone who claims they can sell you a SIWES placement through SIWESPath.</p><p><a class="btn coral" href="mailto:fawazsibrahim@gmail.com?subject=SIWESPath%20enquiry">Write an email</a></p><p><a class="text-link" href="/demo" data-link>See the demo</a> · <a class="text-link" href="/privacy" data-link>Privacy policy</a> · <a class="text-link" href="/placements" data-link>Browse placements</a></p></article>`));
}
function demoPage(){
 render(shell('Demo','See SIWESPath before you sign up.','Open the demo to look at how placement search, applications, the digital logbook and the final report fit together. You do not need an account to look around.',`<article class="workbench app-form"><h2>Try the demo</h2><p>The demo opens as its own page so you can explore it without losing your place here.</p><p><a class="btn coral" href="/demo.html">Open the demo</a></p><p><a class="text-link" href="/placements" data-link>Browse real placements</a> · <a class="text-link" href="/contact" data-link>Contact SIWESPath</a> · <a class="text-link" href="mailto:fawazsibrahim@gmail.com">fawazsibrahim@gmail.com</a></p></article>`));
}
function notFoundPage(){
 render(shell('Page not found','That page is not here.','The link may be old, or the address may have a typo. Your saved records have not been changed.',`<div class="hero-actions"><a class="btn coral" href="/" data-link>Go home</a><a class="btn light" href="/placements" data-link>Browse placements</a><a class="text-link" href="/demo" data-link>See the demo</a></div>`));
 document.title='Page not found | SIWESPath';
 const robots=document.querySelector('meta[name="robots"]');if(robots)robots.setAttribute('content','noindex,nofollow');
}
function legacyPage(path){
 const view=window.SIWESPathLegacyViews?.[path];
 if(typeof view==='function'){render(view());return;}
 render(shell('SIWESPath','Page unavailable','This page could not be loaded. Please try again.',`<a class="btn coral" href="${path}" data-link>Try again</a>`));
}
const guestFeatureStyles=document.createElement('style');guestFeatureStyles.textContent=".guest-feature{display:grid;grid-template-columns:1.1fr .9fr;gap:34px;align-items:center;padding:30px 0 20px}.guest-feature h2{font-family:var(--serif);font-size:clamp(28px,4vw,42px);font-weight:500;line-height:1.12;max-width:540px}.guest-feature p{max-width:560px;line-height:1.7;color:var(--muted)}.guest-feature ul{padding-left:19px;line-height:2;color:var(--ink)}.guest-feature-art{background:#eef2ff;border:1px solid #d9e1ff;padding:28px;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:190px;color:#263b83}.guest-feature-art span{font-size:11px;letter-spacing:.12em;text-transform:uppercase}.guest-feature-art b{background:white;padding:12px 15px;font-size:13px;font-weight:650}.guest-feature-art i{font-style:normal;color:#315cf4}.logbook-preview{display:block;background:#f6f7fb;color:#20243a}.logbook-preview span{display:block;color:#315cf4;margin-bottom:26px}.logbook-preview b{display:block;font:500 25px var(--serif);line-height:1.2}.logbook-preview p{font-size:13px}.logbook-preview small{color:#6d7386}@media(max-width:700px){.guest-feature{grid-template-columns:1fr}.guest-feature-art{min-height:145px;flex-wrap:wrap}}";document.head.appendChild(guestFeatureStyles);

async function employerDirectory(){
 const PAGE_SIZE=25,states=NIGERIAN_STATES.filter(state=>state!=='Nationwide / Remote');
 let data=[],cursor=null,hasMore=true,loadingMore=false,loadError='';
 render(shell('Employer directory','Explore organisations by state.','Browse employer records, published SIWES programmes and ITF or institutional support offices. Support offices can help with local referrals; they are not employers.','<div class="listing-tools"><input id="employer-search" placeholder="Search organisation, course or location" aria-label="Search employers"><select id="employer-state" aria-label="Filter by state"><option value="">All states and FCT</option>'+states.map(s=>'<option value="'+esc(s)+'">'+esc(s)+'</option>').join('')+'<option value="__not_stated__">State not stated by source</option></select></div><div id="employer-results"><p>Loading employer records…</p></div><p class="form-note">Sources: <a class="text-link" href="https://siwes.itf.gov.ng/Identity/LandingPage/viewEmployerRequest" target="_blank" rel="noopener noreferrer">ITF employer requests</a>. <a class="text-link" href="https://siwes.itf.gov.ng/Identity/LandingPage/Empland" target="_blank" rel="noopener noreferrer">ITF registered employers</a>. Contact details are reproduced from public sources and may need confirmation. Where ITF does not publish a location, the state is shown as not stated rather than guessed.</p>'));
 const host=document.querySelector('#employer-results');
 const initial=await supabase.from('itf_employer_directory').select('id,organisation,address,state,contact_phone,contact_email,area_office,business_line,students_requested,courses,source_record_no,source_type,official_url,application_url').order('organisation',{ascending:true}).order('id',{ascending:true}).limit(PAGE_SIZE);
 if(initial.error){host.innerHTML=msg('Could not load the employer directory. '+initial.error.message,true);return;}
 data=initial.data||[];cursor=data[data.length-1]||null;hasMore=data.length===PAGE_SIZE;
 const paint=()=>{
  const q=document.querySelector('#employer-search').value.trim().toLowerCase(),state=document.querySelector('#employer-state').value;
  const rows=data.filter(x=>(!state||(state==='__not_stated__'?getPlacementLocationState(x)==='Location not stated':getPlacementLocationState(x)===state))&&(!q||[x.organisation,x.address,x.business_line,x.courses,x.area_office,x.state].join(' ').toLowerCase().includes(q)));
  const cards=rows.map(x=>'<article class="placement-row"><div class="placement-meta"><span>'+esc(x.business_line||'Organisation')+'</span><span>'+esc(x.source_type||'Employer directory')+'</span></div><h2>'+esc(x.organisation)+'</h2><p>'+esc(x.address||'Address not listed by source')+'</p><div class="placement-details"><span><b>State:</b> '+esc(getPlacementLocationState(x)==='Location not stated'?'Not stated by source':getPlacementLocationState(x))+'</span><span><b>ITF area office:</b> '+esc(x.area_office||'Not stated')+'</span></div>'+(x.students_requested?'<p>Students requested: '+esc(x.students_requested)+'</p>':'')+(x.courses?'<p class="placement-criteria"><b>Courses:</b> '+esc(x.courses)+'</p>':'')+'<div class="placement-actions">'+(x.application_url&&safeUrl(x.application_url)?'<a class="text-link" href="'+esc(safeUrl(x.application_url))+'" target="_blank" rel="noopener noreferrer">Application / programme details</a>':'')+(x.official_url&&safeUrl(x.official_url)&&x.official_url!==x.application_url?'<a class="text-link" href="'+esc(safeUrl(x.official_url))+'" target="_blank" rel="noopener noreferrer">Official website</a>':'')+(x.contact_email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.contact_email)?'<a class="text-link" href="mailto:'+esc(x.contact_email)+'?subject='+encodeURIComponent('SIWES placement enquiry')+'">Email organisation</a>':'')+(x.contact_phone&&/^[+0-9()\\-\s]{7,24}$/.test(x.contact_phone)?'<a class="text-link" href="tel:'+esc(x.contact_phone.replace(/[^+0-9]/g,''))+'">Call organisation</a>':'')+'</div></article>').join('');
  host.innerHTML=(cards?'<div class="placement-list">'+cards+'</div>':'<div class="empty-state"><b>No matching employers in the records loaded.</b><p>Load more records or try another search or state.</p></div>')+'<p class="form-note" role="status" aria-live="polite">Loaded '+data.length+' employer records. Search and state filters apply to loaded records. Load more to search further.</p>'+(hasMore?'<div class="directory-pagination"><button id="load-more-employers" class="btn light" type="button" '+(loadingMore?'disabled':'')+'>'+(loadingMore?'Loading employers…':'Load more employers')+'</button></div>':'<p class="form-note">You have reached the end of the directory.</p>')+(loadError?msg(loadError,true):'');
 };
 async function loadMore(){
  if(loadingMore||!hasMore)return;loadingMore=true;loadError='';paint();
  try{
   let query=supabase.from('itf_employer_directory').select('id,organisation,address,state,contact_phone,contact_email,area_office,business_line,students_requested,courses,source_record_no,source_type,official_url,application_url');
   if(cursor)query=query.or('organisation.gt.'+pgFilterValue(cursor.organisation)+',and(organisation.eq.'+pgFilterValue(cursor.organisation)+',id.gt.'+pgFilterValue(cursor.id)+')');
   const {data:next,error}=await query.order('organisation',{ascending:true}).order('id',{ascending:true}).limit(PAGE_SIZE);
   if(error)throw error;const items=next||[];data=data.concat(items);cursor=items[items.length-1]||cursor;hasMore=items.length===PAGE_SIZE;
  }catch(err){loadError='Could not load more employers. Please check your connection and try again.';console.error('SIWESPath employer pagination failed:',err);}
  finally{loadingMore=false;paint();}
 }
 paint();
 document.querySelector('#employer-search').addEventListener('input',paint);
 document.querySelector('#employer-state').addEventListener('change',paint);
 host.addEventListener('click',async e=>{if(e.target.closest('#load-more-employers'))await loadMore();});
}const routes={
 '/':async()=>{const u=await userNow();if(u)await dashboardPage();else legacyPage('/');},
 '/about':()=>legacyPage('/about'),
 '/how-it-works':()=>legacyPage('/how-it-works'),
 '/resources':()=>legacyPage('/resources'),
 '/contact':contactPage,
 '/demo':demoPage,
 '/terms':termsPage,
 '/privacy':privacyPage,
 '/auth/callback':finishGoogleSignIn,
 '/reset-password':()=>render(resetPasswordPage()),
 '/placements':placements,
 '/seasons':features.seasonsPage,
 '/directory':features.directoryPage,
 '/prep':features.prepPage,
 '/cv-builder':features.cvPage,
 '/mentors':features.mentorsPage,
 '/employers':()=>{history.replaceState({},'','/placements');return placements();},
 '/applications':applicationsPage,
 '/admin/opportunities':adminOpportunitiesPage,
 '/application-kit':applicationKitPage,
 '/logbook':logbookPage,
 '/eligibility':eligibilityPage,
 '/reports':reportPage,
 '/profile':profilePage,
 '/sign-in':()=>authRoute('signin'),
 '/sign-up':()=>authRoute('signup')
};
async function runRoute(path){
 const normalized=(path||'/').replace(/\/+$/,'')||'/';
 const fn=routes[normalized];
 if(!fn){notFoundPage();return;}
 try{
  const gated=['/','/eligibility','/applications','/application-kit','/logbook','/reports'];
  if(gated.includes(normalized)){
   try{
    const u=await userNow();
    if(u){
     const p=await withTimeout(getStudentProfile(u.id),4000);
     if(p&&!profileCompletion(p).complete){await goToProfileSetup(normalized==='/'?'':normalized);return;}
    }
   }catch{/* Public and guest views should still render if auth or profile checks fail. */}
  }
  await fn();
 }
 catch(error){
  console.error('SIWESPath route failed:',normalized,error);
  render(shell('Something went wrong','This page did not load.','Your saved records have not been changed. Check your connection and try again.',`<button class="btn coral" id="retry-page" type="button">Try again</button>`));
  const retry=document.querySelector('#retry-page');if(retry)retry.onclick=()=>runRoute(normalized);
 }
}
document.addEventListener('click',async e=>{
 if(e.target.closest('#google-signin')){e.preventDefault();e.stopImmediatePropagation();startGoogleSignIn();return;}if(e.target.closest('#forgot-password')){e.preventDefault();e.stopImmediatePropagation();requestPasswordReset();return;}
 const a=e.target.closest('a[data-link]');if(!a)return;
 const destination=new URL(a.href,location.origin);
 const path=destination.pathname.replace(/\/$/,'')||'/';
 if(!routes[path])return;
 e.preventDefault();e.stopImmediatePropagation();
 history.pushState({},'',destination.pathname+destination.search+destination.hash);await runRoute(path);window.scrollTo({top:0,behavior:'instant'});
},true);

window.addEventListener('popstate',()=>runRoute(location.pathname));
function syncNavigation(session){
 const topLinks=[['/placements','Placements'],['/placements?cat=graduates','Graduate programmes'],['/directory','Companies'],['/seasons','When to apply'],['/prep','Test prep'],['/cv-builder','CV builder'],['/mentors','Mentors']];
 const links=topLinks;
 const navLinks=document.querySelector('.nav-links');if(navLinks)navLinks.innerHTML=links.map(x=>'<a href="'+x[0]+'" data-link>'+x[1]+'</a>').join('');
 const sheetLinks=[['/placements','Placements'],['/placements?cat=graduates','Graduate programmes'],['/directory','Companies'],['/seasons','When to apply'],['/prep','Test prep'],['/cv-builder','CV builder'],['/mentors','Mentors'],['/logbook','Digital logbook'],['/applications','Applications'],['/how-it-works','How it works']].concat(session?[['/profile','My account']]:[['/sign-in','Sign in'],['/sign-up','Create account']]);
 const mobileNav=document.querySelector('.mobile-nav');if(mobileNav)mobileNav.innerHTML=sheetLinks.map(x=>'<a href="'+x[0]+'" data-link>'+x[1]+'</a>').join('');
 let account=document.querySelector('#account-nav');
 if(!account){const navActions=document.querySelector('.nav-actions');if(!navActions)return;account=document.createElement('a');account.id='account-nav';account.className='btn nav-cta';account.dataset.link='';const menu=document.querySelector('.menu-toggle');navActions.insertBefore(account,menu);}
 account.href=session?'/profile':'/sign-up';account.textContent=session?'My account':'Create account';
}
supabase.auth.onAuthStateChange((_event,session)=>{clearUserNowCache();syncNavigation(session);});
runRoute(location.pathname);
(async()=>{
 try{
  const result=await withTimeout(supabase.auth.getSession(),4000);
  syncNavigation(result?.data?.session||null);
 }catch{syncNavigation(null);}
})();
