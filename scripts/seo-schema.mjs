// Structured data generator for SIWESPath.
//
// Run after changing data/programmes.json, seo-faq.mjs or the homepage body:
//   node scripts/seo-schema.mjs --write
// It syncs the shared app body from index.html into every route shell
// (heads stay per-route), then rewrites the marked schema block in each
// public page head. Safe to run repeatedly: blocks are replaced, not added.
//
// Honesty rules baked in here:
// - JobPosting only for programmes that are verified (checked on the
//   company page) AND open. Unverified job-site leads and closed
//   programmes are never marked up as jobs.
// - No salary or identifier is invented. datePosted is the date the
//   listing was last checked on the company page (per-programme
//   last_checked, else the site-wide check date printed on the
//   homepage), which Google requires for job results; it is not
//   claimed as the company's original posting date. validThrough
//   appears only when the company published a closing date.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HOME_FAQ, PLACEMENTS_FAQ } from '../seo-faq.mjs';

const ROOT = new URL('../', import.meta.url);
const SITE = 'https://siwespath.vercel.app';
const read = f => readFileSync(new URL(f, ROOT), 'utf8');
const write = (f, s) => writeFileSync(new URL(f, ROOT), s);

// Public app pages that get breadcrumb schema. Private/noindex routes
// (applications, logbook, profile, reports, auth, admin) and the
// homepage (the breadcrumb root) are deliberately left out.
export const PUBLIC_PAGES = {
  placements: 'Placements',
  directory: 'Companies',
  seasons: 'When to apply',
  prep: 'Test prep',
  'cv-builder': 'CV builder',
  mentors: 'Mentors',
  eligibility: 'Eligibility',
  'how-it-works': 'How it works',
  about: 'About',
  resources: 'Resources',
  contact: 'Contact',
  employers: 'For employers',
  privacy: 'Privacy Policy',
  terms: 'Terms of Use',
  demo: 'Demo'
};

// Route shells whose body must stay identical to index.html.
export const SHELLS = [
  'about', 'application-kit', 'applications', 'contact', 'cv-builder',
  'directory', 'eligibility', 'employers', 'how-it-works', 'logbook',
  'mentors', 'placements', 'prep', 'profile', 'reports', 'reset-password',
  'resources', 'seasons', 'sign-in', 'sign-up',
  'admin/opportunities', 'auth/callback'
];

export function breadcrumb(name, url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name, item: url }
    ]
  };
}

export function faqPage(faq) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a }
    }))
  };
}

export const isVerifiedOpen = p => p.verified === true && p.status === 'open';
export const verifiedOpenProgrammes = programmes => programmes.filter(isVerifiedOpen);

const countryFor = location =>
  /switzerland/i.test(location) ? 'CH'
    : /saudi arabia/i.test(location) ? 'SA'
      : /germany/i.test(location) ? 'DE'
        : 'NG';

export function jobPostingFor(p) {
  const parts = [p.role + ' at ' + p.company + '.'];
  if (p.eligibility) parts.push('Who can apply: ' + p.eligibility.replace(/\.?\s*$/, '.'));
  if (p.status_label) parts.push('Status: ' + p.status_label + '.');
  parts.push('Location: ' + (p.location || 'Nigeria') + '.');
  parts.push('Stipend: ' + (p.stipend || 'not stated') + '.');
  parts.push('Apply on the company page.');
  const job = {
    '@type': 'JobPosting',
    title: p.role,
    description: parts.join(' '),
    hiringOrganization: { '@type': 'Organization', name: p.company },
    directApply: false
  };
  if (/remote/i.test(p.location || '')) {
    job.jobLocationType = 'TELECOMMUTE';
    job.applicantLocationRequirements = { '@type': 'Country', name: 'Nigeria' };
  } else {
    job.jobLocation = {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: p.location || 'Nigeria',
        addressCountry: countryFor(p.location || '')
      }
    };
  }
  // SIWES and graduate internships are internships. Trainee schemes vary
  // and the adverts state no clean type, so OTHER is the honest value.
  job.employmentType =
    (p.category === 'siwes' || p.category === 'graduate') ? 'INTERN' : 'OTHER';
  job.datePosted = p.last_checked || '2026-12-28';
  if (p.closing_date) job.validThrough = p.closing_date;
  if (p.apply_url) job.url = p.apply_url;
  return job;
}

function itemList(name, description, url, programmes) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    description,
    url,
    numberOfItems: programmes.length,
    itemListElement: programmes.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: jobPostingFor(p)
    }))
  };
}

export function placementsItemList(programmes) {
  return itemList(
    'Open SIWES and graduate programmes checked on company pages',
    'Programmes on SIWESPath that are open and were checked against the company page. Leads from job sites and closed programmes are not included. Confirm eligibility and deadlines on the company page before applying.',
    SITE + '/placements',
    verifiedOpenProgrammes(programmes)
  );
}

export function seasonsItemList(programmes) {
  const dated = verifiedOpenProgrammes(programmes)
    .filter(p => p.closing_date)
    .sort((a, b) => a.closing_date.localeCompare(b.closing_date));
  return itemList(
    'Programmes with published closing dates',
    'Open programmes on SIWESPath where the company published a closing date, soonest first. Leads from job sites and closed programmes are not included.',
    SITE + '/seasons',
    dated
  );
}

export function guidesItemList() {
  const files = readdirSync(new URL('guides/', ROOT))
    .filter(f => f.endsWith('.html') && f !== 'index.html')
    .sort();
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'SIWES guides for Nigerian students',
    url: SITE + '/guides',
    numberOfItems: files.length,
    itemListElement: files.map((f, i) => {
      const slug = f.replace(/\.html$/, '');
      const title = (read('guides/' + f).match(/<title>([^<]*)<\/title>/) || [])[1] || slug;
      return {
        '@type': 'ListItem',
        position: i + 1,
        name: title.replace(/\s*\|\s*SIWESPath\s*$/, ''),
        url: SITE + '/guides/' + slug
      };
    })
  };
}

const START = '<!-- seo-schema:start -->';
const END = '<!-- seo-schema:end -->';
const block = schemas =>
  START + schemas.map(s =>
    '\n<script type="application/ld+json">' + JSON.stringify(s) + '</script>').join('') +
  '\n' + END;

function putBlock(file, schemas) {
  const html = read(file);
  const marked = new RegExp(START + '[\\s\\S]*?' + END);
  const next = marked.test(html)
    ? html.replace(marked, block(schemas))
    : html.replace('</head>', block(schemas) + '\n</head>');
  if (next !== html) write(file, next);
  return next !== html;
}

export function syncShellBodies() {
  const body = read('index.html').split('</head>')[1];
  const changed = [];
  for (const shell of SHELLS) {
    const file = shell + '.html';
    const html = read(file);
    const next = html.split('</head>')[0] + '</head>' + body;
    if (next !== html) { write(file, next); changed.push(file); }
  }
  return changed;
}

export function writeSchema() {
  const programmes = JSON.parse(read('data/programmes.json'));
  const changed = [...syncShellBodies()];
  const put = (file, schemas) => { if (putBlock(file, schemas)) changed.push(file); };

  put('index.html', [faqPage(HOME_FAQ)]);
  for (const [slug, name] of Object.entries(PUBLIC_PAGES)) {
    const schemas = [breadcrumb(name, SITE + '/' + slug)];
    if (slug === 'placements') schemas.push(faqPage(PLACEMENTS_FAQ), placementsItemList(programmes));
    if (slug === 'seasons') schemas.push(seasonsItemList(programmes));
    put(slug + '.html', schemas);
  }
  put('guides/index.html', [guidesItemList()]);
  return changed;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv.includes('--write')) {
    console.log('Usage: node scripts/seo-schema.mjs --write');
    process.exit(1);
  }
  const changed = writeSchema();
  console.log(changed.length ? 'Updated:\n' + changed.join('\n') : 'Already up to date.');
}
