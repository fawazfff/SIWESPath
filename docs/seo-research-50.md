# SIWESPath SEO research: 50 articles read 27 Dec 2026

Goal: rank for SIWES placement keywords in Nigeria. Impressions were 3, clicks 0 on 27 Dec. No spam, no bought links, no fake stats, no personal profile edits.

# SIWESPath SEO research 50 — Part 1/5: Google Search Central (10 docs)

Date read: 27 Dec 2026. Context given: Nigerian SIWES placement site, 74 guides, 85 sitemap URLs, 3 impressions.
Method: each official page below was found by web search and fetched/read in full (spam + AI guides read in two parts). Rules are paraphrased, not copied. Local spot-checks of `~/workspace/siwespath-seo/` (robots.txt, sitemap.xml, guides/) are marked as local observations, separate from Google's rules.

## 1. Crawling / indexing
**In-Depth Guide to How Google Search Works**
https://developers.google.com/search/docs/fundamentals/how-search-works

Rules extracted:
- Search has three gates — crawl, index, serve — and a page can fail at any one; following the Essentials guarantees none of them, and nobody can buy faster crawling or higher ranking.
- Discovery comes from links on known pages and from sitemaps; Googlebot then decides algorithmically what to fetch and how often, renders JavaScript in Chrome, and can be stopped by server/network errors or robots.txt.
- Indexing is understanding plus deduplication: Google reads text, titles, alt text, images/video, clusters near-duplicates and picks one canonical to store/serve; low-quality content, `noindex` meta rules, or a design that makes indexing hard can keep a crawled page out.
- Being indexed does not mean being shown: irrelevance to the query, low quality, or robots meta rules can mean zero impressions despite indexation. Relevance uses hundreds of factors including location, language and device.

Applicability to SIWESPath: 3 impressions with 85 sitemap URLs most likely means most guides are undiscovered, unindexed, or indexed-but-not-served — three different problems needing Search Console page-indexing data to separate. Internal links from the homepage/guides hub and from related guides are a discovery path equal in kind to the sitemap. Nigerian location/language signals help only once pages pass the index gate.

## 2. Sitemaps
**Build and Submit a Sitemap**
https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap

Rules extracted:
- List only the canonical URLs you actually want in results; if the same content lives at several URLs, include the preferred one, not all of them. Sitemap inclusion is also a (weak) canonical signal.
- Use fully-qualified absolute URLs, UTF-8, at the site root so it covers the whole site; limits (50,000 URLs / 50MB) are irrelevant at this size.
- Google ignores `priority` and `changefreq`; it uses `lastmod` only if it is consistently and verifiably accurate, in W3C datetime format.
- Submitting via Search Console or a `Sitemap:` line in robots.txt is only a hint — it does not guarantee download, crawling, or indexing. Above a few dozen URLs, generate the sitemap automatically rather than by hand.

Applicability: Local check — sitemap.xml has 85 absolute URLs, all with `lastmod` 2026-12-27, plus ignored `priority`/`changefreq` tags. If every URL's lastmod is bumped on every edit regardless of real change, Google may stop trusting lastmod entirely. Keep lastmod honest per page; drop priority/changefreq as dead weight. Do not expect resubmission alone to fix impressions.

## 3. Canonical
**How to Specify a Canonical with rel="canonical" and Other Methods**
https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls

Rules extracted:
- Signal strength order: redirects and `rel="canonical"` are strong, sitemap inclusion is weak; signals stack when they agree, and Google may still choose a different canonical — a preference is a hint, not an order.
- Never give conflicting canonical signals (e.g. sitemap says A, canonical tag says B), never use robots.txt or the URL-removal tool for canonicalization, and do not use `noindex` to pick a canonical inside one site.
- Put a self-referential canonical on the canonical page itself, use absolute URLs, keep the tag in a valid `<head>`, and link internally to the canonical version, not duplicates.
- For JavaScript-rendered sites, put the canonical in the initial HTML and make sure JS does not change it; HTTPS is preferred over HTTP unless signals conflict.

Applicability: Local check — guides carry self-referential absolute canonicals and match sitemap URLs, which is the right stacking. Risk area is the app shells (17 routes copied from index.html): each shell must keep its own canonical/title in static HTML, not inherit the homepage's or have JS rewrite it. Verify in Search Console which canonical Google actually chose per guide — near-identical state pages may be clustered with a different page chosen as canonical.

## 4. Structured data
**Intro to How Structured Data Markup Works**
https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data

Rules extracted:
- Structured data labels what is already on the page to help Google understand it and possibly show a rich result; it must describe visible content — no blank pages holding markup, no markup for information users cannot see.
- JSON-LD is the recommended format; Microdata/RDFa are equally valid. Follow Google's feature documentation over schema.org where they differ.
- All required properties for a type must be present to be eligible for enhanced display; fewer complete-and-accurate recommended properties beat many sloppy ones.
- Validate with the Rich Results Test during development and monitor rich-result status reports / URL Inspection after deployment, because templating changes break markup silently.

Applicability: Local check — 74 guides carry Article + BreadcrumbList + FAQPage JSON-LD; homepage carries WebSite/WebApplication/Organization. That is already a lot of markup for 3 impressions, so structured data is not the bottleneck; accuracy is the risk (dates, author, FAQ text must match visible page). Do not add more schema types hoping for impressions. Check each type is still a supported rich-result feature before investing further.

## 5. Mobile
**Mobile-first Indexing Best Practices**
https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing

Rules extracted:
- Google indexes and ranks from the mobile version crawled with the smartphone agent; content only on desktop effectively does not exist for indexing.
- Responsive design (same HTML, same URL) is Google's recommended setup; the rest of the guide mainly guards dynamic-serving and separate m-dot setups.
- Do not lazy-load primary content behind clicks/swipes/typing, do not block resources Google needs to render, and keep robots meta tags identical across versions — a mobile `noindex` can remove the page.
- Headings, structured data, title/meta description, images and alt text should be equivalent on mobile; ads crowding the top of a phone screen can hurt.

Applicability: SIWESPath is responsive and guides are static HTML, so the main checks are: guide text/FAQ/related links fully present without interaction on a phone, no horizontal overflow hiding content, and app-shell pages rendering their real content for the smartphone crawler, not a login wall or empty shell. Most Nigerian student traffic will be mobile, so this is also the user experience, not just indexing.

## 6. Page experience
**Understanding Google Page Experience**
https://developers.google.com/search/docs/appearance/page-experience

Rules extracted:
- There is no single page-experience signal; core ranking looks at several aspects, and owners should improve the overall experience rather than obsess over one or two items.
- Self-check: good Core Web Vitals, HTTPS, displays well on mobile, no excessive/distracting ads, no intrusive interstitials, main content easy to distinguish from the rest.
- Of these, Core Web Vitals are the aspect Google confirms its ranking systems use; the others do not directly raise rankings but align with what the systems reward. A perfect score chased purely for SEO may be wasted time, and good scores do not guarantee top rankings.
- Evaluation is generally per page (with some site-wide assessments), and relevance wins: Google will show the most relevant content even with sub-par experience, but experience can decide between similarly helpful pages.

Applicability: At 3 impressions, page experience is almost certainly not the constraint — relevance/indexation is. Still worth one pass: HTTPS is fine on Vercel; check guide pages on a mid-range Android phone for layout shift (fonts/ads/CTAs), tap targets, and that the sign-up CTA card does not bury the guide content. Do not spend days on Lighthouse scores before pages are indexed.

## 7. Spam policies
**Spam Policies for Google Web Search**
https://developers.google.com/search/docs/essentials/spam-policies

Rules extracted:
- Spam is anything meant to deceive users or manipulate ranking, now explicitly including manipulating generative-AI responses; violations can mean lower ranking or removal, via automated systems or human review (manual action). The list is not exhaustive.
- Scaled content abuse: many pages made primarily to manipulate rankings rather than help users, however produced — including AI-generated pages without added value, scraped/rewritten feeds, or stitched-together content. Hosting such content: exclude it from Search.
- Doorway abuse: many similar pages targeting specific similar queries/regions that funnel users to one destination, or pages closer to search queries than to a browsable hierarchy.
- Also relevant here: keyword stuffing (unnatural repetition, lists of cities/regions a page wants to rank for), link spam (bought/exchanged/automated links; legitimate paid links must be qualified `nofollow`/`sponsored`), hidden text/links, cloaking, and site-reputation abuse (third-party content hosted mainly to borrow a site's ranking signals).

Applicability: This is the sharpest risk in the current setup. Local check — about 42 "companies that accept SIWES students in [state/city]" guides plus about 15 course guides, mostly 270–730 visible words, same structure, same CTA, similar apply/logbook paragraphs. That pattern is exactly what scaled-content and doorway policies describe if the per-state content is not genuinely distinct and useful (named verified organisations, real local detail). It does not need a manual action to hurt: Google can simply cluster/not index near-duplicates. Mitigation is uniqueness per page or consolidation, not more pages. Backlink work must stay earned/qualified — no bought or exchanged links.

## 8. Helpful content
**Creating Helpful, Reliable, People-First Content**
https://developers.google.com/search/docs/fundamentals/creating-helpful-content

Rules extracted:
- Ranking aims to surface content made primarily for people, not for rankings. Warning signs of search-engine-first content: made mainly to attract search visits, lots of content on many topics hoping some ranks, extensive automation, summarising others without added value, fake freshness dates, writing to a supposed preferred word count (there is none).
- Self-assess: original information/research/analysis, substantial and complete coverage, insight beyond the obvious, descriptive non-exaggerated titles, bookmark/share-worthy, substantial value versus other results, no factual errors, not sloppy or mass-produced.
- E-E-A-T (experience, expertise, authoritativeness, trust — trust most important) is not itself a ranking factor; systems use factors that identify it, with extra weight on YMYL topics. Main content is judged on effort, originality, talent/skill and accuracy; AI-generated bulk without manual oversight counts as little/no effort.
- Who/How/Why: make authorship evident with bylines linking to author background, disclose how content was produced (including substantial AI use) where readers would reasonably ask, and keep the why as helping people. Fabricated authors/credentials are deception and a low-quality signal. SEO applied to people-first content is fine.

Applicability: Local check — guides do carry a visible byline ("Written by Fawaz Ibrahim, builder of SIWESPath", updated date, contact), which covers Who. Gaps: no visible sourcing for claims about ITF/allowance/documents, no How disclosure, and state/course guides rarely show first-hand or original data (verified company lists, intake dates, student experiences) that would beat existing Nigerian SIWES blogs. Strengthening the top 10–15 guides with original, checkable detail beats polishing all 74 equally. Keep updated dates honest.

## 9. AI features
**Google's Guide to Optimizing for Generative AI Features on Google Search** (AI Overviews / AI Mode; replaces the older "AI features and your website" page)
https://developers.google.com/search/docs/fundamentals/ai-optimization-guide

Rules extracted:
- Generative AI features are rooted in the same core ranking/quality systems and index: retrieval-augmented generation pulls relevant pages from the index, and query fan-out runs several related searches. Ordinary SEO is still the work.
- Eligibility floor: page indexed and eligible to show in Search with a snippet, meets technical requirements, and the site is included in Search generative-AI features in Search Console. Crawlable, publicly accessible content, good page experience, reduced duplication, JavaScript SEO basics.
- What matters most is unique, non-commodity, people-first content with a point of view, accurate and current, clearly structured with headings, supported by good images/video. Creating a page for every query/fan-out variation to manipulate AI responses violates scaled-content policy.
- Myths to ignore for Google Search: llms.txt/AI text files/Markdown (not used), chunking content, rewriting just for AI or chasing every long-tail variation, inauthentic mentions, and special schema for AI (structured data still helps rich results, just is not required here). Measure via Search Console generative-AI/Insights reports.

Applicability: With 3 impressions, SIWESPath is not yet in the pool AI features retrieve from; there is no separate AI shortcut around indexation and quality. The existing llms.txt neither helps nor harms Google visibility per this guide. The useful move is the same as for classic Search: fewer, stronger, original guides that answer the main question plus its natural follow-ups on one page, instead of one thin page per phrasing/state/course combination.

## 10. Robots
**Create and Submit a robots.txt File**
https://developers.google.com/crawling/docs/robots-txt/create-robots-txt

Rules extracted:
- robots.txt controls crawling access, lives at the host root (one file per protocol/host/port), is plain UTF-8 text, and everything is allowed unless a rule disallows it. Rules are case-sensitive path prefixes; groups start with `User-agent`, `*` matches all crawlers except AdsBot variants, `Allow` can carve exceptions, and `Sitemap:` takes a fully-qualified URL.
- It is a crawl-management tool, not a privacy or removal mechanism: a disallowed URL can still appear in results (e.g. if linked) without its content being read — which also means Google cannot see a `noindex` or canonical on a page it is blocked from crawling.
- Test the live file (private window / Search Console robots.txt report); Google finds and uses it automatically, and cached copies need a refresh request after urgent changes.

Applicability: Local check — current robots.txt allows all, disallows /admin/, /auth/, /reset-password, /profile, /applications, /application-kit, /logbook, /reports, and lists the sitemap. That is broadly right for an app with private routes. Two cautions: (1) disallowed app routes can still be indexed as bare URLs if linked externally — if they must stay out of Search, they need crawlable `noindex` instead of/in addition to disallow, decided deliberately; (2) never disallow guide/asset paths needed for rendering, and re-test after any change since one bad line can block the whole site.

## Top implementation gaps likely (synthesis)

1. **Indexation before everything.** 85 sitemap URLs vs 3 impressions on a new vercel.app site: first split the problem in Search Console (discovered-not-indexed vs crawled-not-indexed vs indexed-not-served vs Google-chosen canonical differs). No schema/CWV/AI tactic matters until guides are indexed and served.
2. **Scaled/doorway pattern in state + course guides.** ~57 templated location/course pages with shared paragraphs risk clustering, non-indexation, and scaled-content/doorway classification. Either add genuinely unique, verified local value per page (named organisations, how intake actually works there, sources, dates checked) or consolidate the weakest into stronger hub pages and exclude the rest from Search/sitemap.
3. **Thin originality / E-E-A-T evidence.** Bylines exist; sourcing, How disclosure, and first-hand data largely do not. Prioritise 10–15 money guides (what is SIWES, find placement, Lagos, logbook sample, report, application letter, ITF allowance/documents) with original detail a student cannot get from a generic blog summary.
4. **Honest freshness signals.** All sitemap lastmod values identical (2026-12-27) and guide updated dates uniform: if not literally true per page, this undermines lastmod trust and reads as fake freshness. Set per-page dates only when content substantively changes.
5. **App-shell canonical/title integrity.** 17 copied shells must each serve correct static title/canonical/meta and real content to the smartphone crawler; one inherited homepage canonical can cluster routes wrongly. Pair with a deliberate robots-vs-noindex decision for private app routes.
6. **Authority/discovery, earned only.** New subdomain, few impressions: internal linking from homepage/hubs is in place, but external discovery is weak. Earned mentions/links from Nigerian student communities, schools, and directories (qualified where paid/sponsored) — no link schemes, which the spam policy names directly.
7. **Not gaps right now:** more structured-data types, llms.txt/AI-specific files, perfect Core Web Vitals scores, sitemap priority/changefreq tuning. Google's own docs say these do not drive indexation or AI inclusion.


---

# SIWESPath SEO Research 50 — Part 2/5: Keywords, Intent, Clusters, Internal Linking, On-Page, Competitor Gap

Date: 2026-12-27 (Africa/Lagos)
Scope: 10 quality articles opened and read from Ahrefs, Semrush and Backlinko. Moz was attempted but moz.com is blocked for fetching in this environment, so no Moz article is counted in the 10 (see Gaps). Rules below are paraphrased in my own words, not quoted. Applicability is for SIWESPath (https://siwespath.vercel.app/) — Nigerian SIWES students: placement search, applications, eligibility, digital logbook, final report, plus its existing /guides/ cluster.

---

## 1. Keyword Research: The Beginner's Guide by Ahrefs
- URL: https://ahrefs.com/seo/keyword-research
- Rules:
  1. Start from seed terms in the words the audience actually uses, then expand with a tool; do not publish on a topic before checking there is real search demand for it.
  2. Mine three sources, not one: your own Search Console queries, competitors' ranking pages/keywords, and places the audience talks (forums, groups, Q&A) for wording tools miss.
  3. Cluster keywords before writing: if the top results for two phrases are nearly the same pages, one page can target both (Ahrefs calls the grouping key Parent Topic); do not create a page per phrase.
  4. Judge a keyword on traffic potential, difficulty, business value and intent together, not volume alone, and not just "easy to rank for".
- Applicability to SIWESPath: Seeds should be student wording, e.g. "SIWES placement", "SIWES logbook", "industrial training letter", "SIWES report", then expanded per course/state. Before adding guide pages, check GSC for queries SIWESPath already gets impressions for and cluster near-duplicates (e.g. logbook example / sample / format variants) into one strong page instead of several thin ones.

## 2. Long Tail Keywords — Backlinko
- URL: https://backlinko.com/hub/seo/long-tail-keywords
- Rules:
  1. Long-tail = low volume, low competition, usually 3-5+ words; individually small, collectively most searches. Specificity, not length alone, is the point — verify with volume/difficulty.
  2. Specific searches convert better because the searcher is further along and knows what they want; head terms are broad and often just learning.
  3. Find them free: Google related searches, autocomplete (seed + a/b/c…), People Also Ask (expanding reveals more), AnswerThePublic/question tools, forums, and GSC queries where you sit on page 2-4.
  4. Use each long-tail either as its own focused page or woven into a broader page; check trend direction, not just current volume.
- Applicability: This is SIWESPath's main opening. A new, low-authority domain will not win "SIWES" head terms against universities/ITF pages, but can win specific ones shaped like course + state + need, or task + format/example. Mine autocomplete/PAA with Nigerian context and GSC page-2 queries first; those are the cheapest wins.

## 3. What Are SEO Keywords: Find Them & Rank Better in 2026 — Backlinko
- URL: https://backlinko.com/hub/seo/seo-keywords
- Rules:
  1. Pick keywords on volume + competition + commercial/action intent together; new sites should start long-tail (usually 4+ words) instead of 1-3 word head terms that can take years.
  2. Question keywords are naturally long-tail and low-competition; surface them with question tools, and get creative seeds by asking real users how they would search, not only from tool suggestions.
  3. Reverse-engineer competitors in your league (similar authority), not the biggest site in the niche, to get keywords you can realistically rank for.
  4. On-page: one main keyword per page, used a handful of times naturally, in title tag and URL, in meta description for click appeal (not as a ranking input), plus natural variations; then send internal links to the new page with descriptive anchors.
- Applicability: Ask actual SIWES students how they searched for placements/logbook help and use that phrasing. Competitor set should be Nigerian student/industrial-training blogs and smaller placement sites, not ITF/university domains. Every /guides/ page gets one primary query; title, URL slug and meta should carry it plainly.

## 4. What is Search Intent? — Ahrefs
- URL: https://ahrefs.com/seo/glossary/search-intent
- Rules:
  1. Intent is the goal behind the query: informational, navigational, transactional, or commercial investigation. Matching the term is not enough; the page must match the goal or it will not rank well.
  2. Read intent off the SERP, not your guess: look at what already ranks and which SERP features appear (snippet = informational, shopping/action results = transactional).
  3. Use the "3 Cs": content type (guide vs landing/tool page), content format (how-to vs list vs comparison), content angle (the hook top pages share, e.g. "for beginners", a year, "free").
  4. Beware unstable SERPs: if top pages churn over months, intent is unclear or shifting, so do not copy them blindly. Study competitors for what is missing, not just what they cover.
- Applicability: Split SIWESPath pages by intent deliberately: informational guides ("how to write…", "what is…"), transactional/tool pages (placements list, eligibility checker, logbook/report generators — searchers wanting to do the task), navigational (brand/login). Do not answer a "find placement in Lagos" transactional query with a long essay, and do not answer a "how to write SIWES report" query with only a sign-up pitch. Check Nigerian SERPs for each target before writing.

## 5. Topical Authority: What It Is, How Google Measures It, and How to Build It — Ahrefs
- URL: https://ahrefs.com/blog/topical-authority/
- Rules:
  1. Authority is topic-level, not keyword-level: cover the full range of related questions around one subject and connect the pages, rather than chasing isolated keywords.
  2. Structure: pillar page (broad overview, guide/what-is/how-to format matching the SERP) + cluster pages going deep on subtopics + internal links both ways + consistent on-topic publishing.
  3. Be selective: discard subtopics with no demand, no business relevance, or outside the topical focus; off-topic content can dilute the focus signal. Combine thin subtopics instead of publishing weak pages.
  4. Depth and firsthand experience beat volume; thin/programmatic pages at scale can suppress the whole domain's quality signal. Keep clusters fresh and complete, track over time. A focused specialist can outrank much stronger generalist domains in its niche.
- Applicability: SIWESPath is naturally a specialist, which is an advantage. Organise /guides/ into a few pillars (e.g. finding a placement, application documents, logbook, final report/defence) with cluster pages under each, and resist drifting into generic student/NYSC/career content that is not SIWES. Do not mass-generate course×state pages without real placement data or unique value per page.

## 6. Internal Links for SEO: An Actionable Guide — Ahrefs
- URL: https://ahrefs.com/blog/internal-links-for-seo/
- Rules:
  1. Internal links do three jobs: discovery/indexing, context via anchor text, and distributing PageRank/authority. Pages with no internal links are hard to find and rank.
  2. Keep important pages within about three clicks of the homepage in a pyramid structure; think topic clusters first, clean URL folders as support, not strict silos that block cross-linking.
  3. Link contextually from relevant, stronger pages to pages you care about; roughly 3-5 contextual links per article is a starting point, placed early in the body, with descriptive varied anchors (never "click here", not identical anchors everywhere).
  4. When updating old content, add links to newer pages; audit for orphan and broken internal links. Excess links dilute value and hurt readability, so every link should genuinely help the reader.
- Applicability: Audit the existing guide cluster for orphans and for guides that never link to the product pages (placements, eligibility, logbook, report) and vice versa. Each guide should link up to its pillar, sideways to 2-3 sibling guides, and once to the relevant tool with a descriptive anchor. Homepage should link to the main pillars/tools, not only app routes.

## 7. Internal Linking for SEO: The Complete Guide — Backlinko
- URL: https://backlinko.com/hub/seo/internal-links
- Rules:
  1. Use keyword-rich but varied anchor text; some exact-match internal anchors are acceptable, identical anchors everywhere looks spammy, and the same anchor must never point to two different pages (it tells Google both pages are the same topic).
  2. Link to and from important pages: find your most-linked/strongest pages and add links from them to new or priority pages that have no backlinks yet; homepage authority should be spent deliberately on hub/priority pages.
  3. Put 1-2 relevant internal links high on the page where it makes sense, keep links dofollow, and use internal links (plus sitemap) to get deep/orphan pages indexed.
  4. Audit internal links once or twice a year (GSC Links report / crawler); avoid automated internal-linking plugins that add links without strategy or user value; add links from old pages to new ones as a routine.
- Applicability: When a new guide or placement page ships, immediately add links from the homepage/pillar and 2-3 older related guides. Check GSC "top linked pages internally" — if privacy/contact/app-shell pages dominate, rebalance toward guides and tools. Keep an anchor map so e.g. "SIWES logbook sample" always points to one URL.

## 8. Keyword Gap Analysis: What It Is & How to Do It — Semrush
- URL: https://www.semrush.com/blog/keyword-gap-analysis/
- Rules:
  1. Keyword gap = terms competitors rank for that you do not (plus terms where they outperform you); content gap is broader, covering topics/pain points across the journey that keywords alone may not reveal. Do both.
  2. Choose true competitors (same niche/geography, organic rivals), not giant adjacent sites, or the output is noise.
  3. Work the Missing, Weak and Untapped lists separately: Missing = create, Weak = improve existing page, Untapped = new opportunities. Filter by competitor top-10 presence and by difficulty you can handle (Semrush suggests KD 0-49 for low-authority sites), then judge intent and volume.
  4. Group gap keywords into topic clusters (pillar + subpages) and keyword clusters (same intent, one page) before creating; then monitor ranking changes.
- Applicability: Without paid Semrush, approximate this free: list Nigerian SIWES/industrial-training sites ranking for target queries, compare their indexed guide topics against SIWESPath's sitemap, and label each gap create/improve/skip. Weak = guides already getting impressions but ranking low in GSC, which should usually be fixed before writing new pages. Content-gap thinking adds journey topics keyword tools miss (rejection, no placement found, supervisor signing logbook, defence questions).

## 9. The Ultimate Keyword Research Checklist for 2025 — Semrush
- URL: https://www.semrush.com/blog/keyword-research-checklist/?ref=6251496248
- Rules:
  1. Order of work: seed keywords from problems you solve → expand → find long-tails → competitor gaps → analyse metrics (volume, difficulty, CPC, SERP features) → determine intent → cluster → prioritise.
  2. Cluster by topic and intent, map each cluster to one page (highest-volume term = primary, rest = secondary), specifically to prevent keyword cannibalisation and to expose content gaps.
  3. Prioritise by funnel/business impact: bottom-of-funnel action terms first, then consideration, then awareness — while still covering all stages over time.
  4. Long-tails build topical authority that later helps rank for competitive terms, and bring targeted traffic more likely to convert.
- Applicability: For SIWESPath, "bottom of funnel" = students ready to act now: find placement, check eligibility, generate logbook/report, application letter. Those tool/landing pages and their supporting guides outrank broad "what is SIWES" awareness content. Maintain a keyword map (one row per URL: primary query, secondary queries, intent, pillar) so two guides never target the same query.

## 10. SEO Copywriting: 10 Tips to Boost Your Content Performance — Semrush
- URL: https://www.semrush.com/blog/seo-copywriting/
- Rules:
  1. Start with specific, low-competition keywords in your niche (country set correctly in the tool), then mine People Also Ask / question sources for sub-questions to answer in the page.
  2. Satisfy intent on every page; check what competitors' ranking articles do and build on it rather than guessing.
  3. On-page basics: unique title tag with target keyword, about 55-60 characters; unique meta description with keyword and a call to action, short enough not to truncate on mobile; unique descriptive H1; heading hierarchy (H2/H3) that tells skimmers what each section gives them.
  4. Write for scanning: short paragraphs, main point first (inverted pyramid), short sentences, plain vocabulary over jargon; add visuals with descriptive filenames/alt text, purposeful CTAs through the page, and a table of contents on long guides.
- Applicability: Guide pages should answer the main question in the first screen, use student questions as H2s, keep titles/meta unique per page (no templated duplicates across course/state pages), and place one clear CTA to the matching SIWESPath tool. Plain Nigerian student English, specific examples (real logbook entries, letter formats), no filler.

---

## Synthesis: working rules for SIWESPath from this batch

1. **Win specific before broad.** New/low-authority domain: target long-tail and question queries (course, state, task, format/example modifiers), build authority, then contest head terms.
2. **One page, one primary query, one intent.** Cluster near-identical phrases onto one page; keep a keyword map to stop cannibalisation across the 30+ guide pages.
3. **Intent decides page type.** Informational = guide; transactional = tool/list/checker page; never swap them. Verify with the actual Nigerian SERP (type, format, angle) before writing.
4. **Pillars + clusters, stay on-topic.** A few SIWES pillars, deep cluster pages, two-way internal links; no generic student-content drift, no thin programmatic pages.
5. **Internal links are the free lever.** 3-5 contextual links per guide, descriptive varied anchors, one anchor = one destination, links from strong/home/pillar pages to new priority pages, no orphans, audit with GSC.
6. **Gap analysis before new content.** Missing = create, Weak (GSC impressions, low position) = improve first, Untapped = consider; compare only against realistic Nigerian competitors.
7. **On-page discipline.** Unique title/meta/H1 with the primary query, answer first, question-shaped H2s, scannable plain writing, one purposeful CTA to the relevant tool.
8. **Demand evidence, not vibes.** Every new page needs a source: GSC query, autocomplete/PAA, competitor ranking, or real student wording. Tool volumes for Nigerian long-tails will often be tiny or absent; treat them as directional and prefer GSC/autocomplete evidence.

## Gaps and limitations of this batch

- **Moz not read directly:** moz.com fetch is blocked by policy in this environment (attempted https://moz.com/beginners-guide-to-seo/keyword-research ). Moz's Beginner's Guide keyword-research chapter and Keyword Research Master Guide (seed keywords → lists → prioritising by relevance/volume/difficulty/organic CTR/priority → grouping → on-page) were only seen via third-party summaries in search results, so they are not counted among the 10. A later batch with browser access should read Moz directly, mainly for its prioritisation/grouping and organic-CTR angle, which the other sources cover less.
- **Semrush topic-cluster/pillar pages not opened directly:** Semrush's dedicated topic clusters, pillar page and topical authority articles did not surface as direct semrush.com results in search; cluster/pillar rules here come from Ahrefs topical authority + Semrush gap/checklist clustering sections. Worth one direct Semrush cluster read in a later batch to cross-check.
- **No Nigeria-specific data:** all sources are global/US-centric; none validates Nigerian SIWES search volumes, seasonality (placement periods), or SERP composition. That must come from GSC, Google autocomplete/PAA in Nigeria, and manual SERP checks.
- **Tool bias:** Ahrefs/Semrush guides assume paid tools (Keywords Explorer, Keyword Gap, clustering). Free equivalents (GSC, autocomplete, PAA, AnswerThePublic limits, competitor sitemap comparison) are noted in applicability but not yet tested as a workflow.
- **Not covered here (other batches):** technical SEO/indexing, E-E-A-T/helpful content, link building/digital PR, local/state landing-page strategy, structured data/FAQ schema, AI search/GEO citations, and measurement. On-page coverage here is copy-level only.


---

# SIWESPath SEO Research 50 — Part 3/5: Authority, E-E-A-T, Links, Local & Programmatic Quality

**Date:** 27 Dec 2026  
**Site:** SIWESPath — https://siwespath.vercel.app/ (Nigerian SIWES placement search, applications, digital logbook, final report; free sign-up)  
**Scope of this batch:** 10 quality articles on E-E-A-T, digital PR / earned backlinks, white-hat link building, local/Nigerian SEO, programmatic SEO quality / scaled-content abuse, and promotion. Plus free backlink/directory opportunities for a Nigerian student platform.

**Hard constraints applied throughout:**
- No bought links, no paid placements presented as editorial, no link exchanges, no comment/forum spam, no mass guest-post blasts.
- No edits to Fawaz's personal profiles (X, LinkedIn, YouTube, GitHub profile, etc.). Anything needing a personal account is flagged **needs his go-ahead** and is not assumed done.
- Free only. Paid tiers are listed only to say "skip for now."
- Known blocker from prior work: SaaSHub/BetaList reject `vercel.app` subdomains, so a custom domain is the unlock for several directories. Launching Next was already queued and More Techies Discover already submitted (per project memory, 26 Dec 2026) — do not duplicate those.

---

## The 10 articles

### 1. What is E-E-A-T? Google experience, expertise and trust — AskAniela
- **URL:** https://askaniela.com/learn/e-e-a-t
- **What it is:** Close reading of Google's Search Quality Rater Guidelines (10 Dec 2026 edition, §3.4) and Google's "Creating helpful, reliable, people-first content" (updated 5 Oct 2026). Updated 11 Dec 2026.
- **Rules extracted:**
  - E-E-A-T = Experience (first-hand/life experience), Expertise (knowledge/skill), Authoritativeness (known go-to source), Trust (accurate, honest, safe, reliable). **Trust is the centre** — "untrustworthy pages have low E-E-A-T no matter how Experienced, Expert, or Authoritative they may seem."
  - E-E-A-T is **not a ranking factor or a score**; Google's systems use a mix of signals that identify content with good E-E-A-T. Any tool selling an "E-E-A-T score" is inventing its own scale.
  - Raters judge from three places: the page itself, what the site says about itself (About/author pages), and **what independent sources say about it** (reviews, references, news). Claims of expertise alone don't count; verifiable credentials and content do.
  - Show Who / How / Why: byline linked to an author page, describe how the work was done, disclose conflicts of interest and AI/automation use where readers would wonder.
  - **Never fabricate authors** — invented names, AI headshots, false credentials are explicitly deceptive/low-trust signals.
  - AI content can meet E-E-A-T if original, helpful, accurate; what fails is low-effort AI at scale to manipulate rankings, and AI credited to invented people.
  - Not every page needs all four: some content is helpful because of experience, some because of expertise. YMYL (health/money/safety/society) gets extra weight.
- **Applicability to SIWESPath:**
  - SIWES advice touches students' academic standing and money (placement fees, stipends, scams), so trust signals matter more than a generic blog: real About page naming who runs it and why, contact route, dated guides, sources cited (ITF/SIWES official guidance), correction/update notes.
  - Experience is SIWESPath's cheapest E-E-A-T: real student stories, real logbook examples (anonymised, with permission), screenshots of the actual product doing the task, "what went wrong" specifics. Do not invent student testimonials or author personas.
  - Authoritativeness cannot be self-declared — it comes from the earned links/mentions in §2 below. E-E-A-T work and link work are the same project.

### 2. Writing pages Google treats as helpful: people-first content, E-E-A-T and AI — Khaotic Digital
- **URL:** https://khaoticdigital.com/guides/seo/content/helpful-content/
- **What it is:** Plain-language synthesis of Google's helpful-content guidance, checked 16 Dec 2026.
- **Rules extracted:**
  - People-first = created to benefit people, not to manipulate rankings. Google's self-assessment: original information/reporting/research/analysis, substantial value vs other results, leaves the reader able to act, not just summarising the obvious.
  - Who: authorship clear where readers expect it; made-up creators are deceptive. How: explain method (what was tested/measured, what AI did). Why: "perhaps the most important question" — answer must be "to help people," not "to get search visits."
  - No preferred word count; writing to a word count is itself a warning sign.
- **Applicability to SIWESPath:**
  - Audit test for every guide: would we send this page to a student who asked the question on WhatsApp? If it mainly exists to catch a keyword variant, merge or improve it.
  - Add a short "How we built this list / last checked" note to placement guides (source, date checked, how a company gets added/removed) — that is the How, and it doubles as trust.
  - Disclose AI help where it is material (e.g. AI placement matching, logbook drafting) in product copy, plainly, without hype.

### 3. 12 Link Building Strategies That Work — Web Tonic
- **URL:** https://www.webtonic.io/blog/link-building-strategies
- **What it is:** White-hat tactic ranking by value per hour, grounded in Google's spam policies.
- **Rules extracted:**
  - Google: any link intended to manipulate rankings is link spam — including exchanges, paid links without `rel=sponsored`, large-scale keyword-anchor article campaigns, low-quality directory submissions. White-hat test: publisher chose the anchor, information changed hands (not money/reciprocal link), relevant site, link would exist without SEO, dozens of considered pitches not thousands of blasts. "If a link would embarrass you in a manual review, it is a liability."
  - Count **referring root domains**, not raw links. Budget 90 days before judging a campaign.
  - Highest return/hour: unlinked brand mentions (often 20–40% convert), broken-link building, original data studies (10–60 links/study, then passive), digital PR/expert sourcing, genuine guest posts, free tools/calculators (compounding), resource pages, embeddable charts, podcasts, roundup inclusion, internal-link consolidation.
  - Only data studies, free tools, and embeddable charts keep earning while you sleep — spend ≥30% of effort on assets, not emails.
  - Prospecting: a good list of 40 relevant sites beats 4,000 scraped. Qualify with a 10-point check (relevance, real traffic, recent publishing, named authors, sane outbound ratio, no rate card, indexed, clean neighbourhood, contactable editor, helps a reader); <7 yes = skip.
  - Guest posting survives only if a real editor would run it with the link removed: real audience, one niche, editor-chosen anchor, named author, one contextual link, price = writing time. A published rate card = link selling.
  - Healthy anchor mix is mostly branded/URL; exact-match commercial <10%. Don't dictate anchors.
  - New site, no authority: lead with broken-link building, niche communities, one strong asset — not national digital PR.
- **Applicability to SIWESPath:**
  - This is the operating manual. SIWESPath already has linkable assets most student blogs don't: a live placements database, eligibility checker, logbook/report tools. Package one asset properly (see §3 plan) instead of begging for homepage links.
  - Internal linking is free authority redistribution: every guide → relevant placement/tool page; every tool page → guides. Do this before outreach.
  - Skip any site with a "write for us / sponsored post price" page, however Nigerian/student-flavoured it looks.

### 4. Digital PR for SEO: Earning Editorial Links — OpenBacklinks Wiki
- **URL:** https://openbacklinks.org/wiki/authority-signals/digital-pr
- **What it is:** Short, practical digital-PR playbook (reviewed 27 Jul 2026), with a worked data-study example.
- **Rules extracted:**
  - Digital PR earns links through **newsworthiness to a specific journalist's beat**, not payment or placement. Original data/surveys get the highest pick-up.
  - Four steps: (1) choose a newsworthy format (survey, data study, expert roundup, seasonal trend — never a product pitch); (2) build a beat-specific journalist list from who covered the topic in the last ~90 days; (3) host the asset on your domain with clear data, methodology, shareable URL — journalists need something to link to; (4) pitch personally, leading with the data point that fits their recent coverage, offer a quote/interview.
  - Measure link quality, referral traffic, and ranking movement after 3–6 months — not vanity mentions.
- **Applicability to SIWESPath:**
  - Realistic Nigerian version: one small original dataset nobody else publishes, e.g. "SIWES placements listed by state/course, Dec 2026" from SIWESPath's own database, or a short student survey (with honest n= and method). Pitch to Nigerian education/tech writers and student-media editors who already cover SIWES/internships — 15–30 personal pitches, not a press-release blast.
  - Seasonal hooks: SIWES season start, ITF registration windows, new academic session. Time the asset to when students/coordinators are searching.
  - Do not pitch national outlets first (per article 3, new-site rule). Student blogs, campus media, and education newsletters are the reachable tier and the relevant one.

### 5. How to Rank on Google in Nigeria — 10-Step SEO Guide for Businesses (2026) — Topweb
- **URL:** https://www.topwebtechnologies.net/blog/how-to-rank-on-google-in-nigeria.html
- **What it is:** Nigeria-specific process guide (published 18 Sep 2026, updated 20 Dec 2026), written from client work.
- **Rules extracted:**
  - Keyword research with Nigerian data (Keyword Planner set to Nigeria); "service + Nigeria / + city" and intent terms (cost, price, how to get).
  - One page per intent, keyword natural in title/H1/first paragraph, plus price/timeline/FAQ where relevant.
  - Mobile first: most Nigerian traffic is phones on 3G/4G — compress images, drop heavy sliders, tappable buttons, test PageSpeed.
  - Google Business Profile wins the map pack for "near me / service + city" — but that is for businesses with a location/customers visiting.
  - Nigerian searchers click results showing prices; "how much does X cost in Nigeria" and "how to get X" posts are a repeatable format, refreshed yearly.
  - Get listed where Google already trusts (Connect Nigeria, VConnect, Nairaland, etc. rank for "companies in Abuja" searches) — a link plus a second place to be found.
  - Measure in Search Console monthly; pages ranked 5–15 are one push from page one. "Crawled, currently not indexed" usually means too similar / not useful enough. No word count guarantees indexing.
  - Timelines: local terms 4–12 weeks; competitive national terms 4–9 months.
- **Applicability to SIWESPath:**
  - SIWESPath is national/online, not a walk-in business, so GBP/map-pack tactics mostly **don't apply** — don't create a fake local listing. The transferable parts: Nigerian phrasing ("companies that accept SIWES students in Lagos," "how to write SIWES logbook," "SIWES placement letter sample"), mobile speed on cheap Android/3G, cost/honesty content (which placements charge fees — scam warnings), directory listings (§4), and Search Console position 5–15 pushes.
  - State/city guide pages are the "service + city" equivalent — but only where the underlying placement data genuinely differs (see articles 7–8).

### 6. Local SEO Nigeria: How Nigerian SMEs Can Rank on Google in 2026 — NPD Academy
- **URL:** https://npdacademy.com/local-seo-nigeria/
- **What it is:** Local-SEO system guide for Nigerian SMEs (updated Jul 2026).
- **Rules extracted:**
  - Local ranking = proximity, relevance, prominence. GBP is the biggest local asset; unclaimed/incomplete profiles are the costliest mistake.
  - NAP (name, address, phone) must be identical everywhere; inconsistencies suppress local rankings.
  - Nigerian directories with real authority named: VConnect Nigeria, BusinessList Nigeria, ConnectNigeria, NGContacts.
  - ~84% of Nigerian searches on mobile (their figure); Google dominates Nigerian search.
  - Mistakes: unclaimed GBP, inconsistent NAP, buying fake reviews.
- **Applicability to SIWESPath:**
  - Mostly a **negative** lesson: SIWESPath has no premises students visit, so proximity/NAP/GBP tactics should not be faked. What transfers: (a) consistent brand name/description/URL across every directory listing (the online equivalent of NAP consistency); (b) the named Nigerian directories are legitimate free listings (§4); (c) never buy reviews or testimonials.
  - If a real, verifiable business address/registration exists later (CAC registration is still pending per project memory), revisit GBP then — not before.

### 7. Programmatic SEO without thin pages — Marketeer
- **URL:** https://marketeer.pro/blog/programmatic-seo-without-thin-pages
- **What it is:** Build rules for template pages that survive Google's scaled-content policy (published 12 Dec 2026).
- **Rules extracted:**
  - Templates aren't banned; **scaled content abuse** is: many pages made mainly to manipulate rankings with little value, however made (AI, humans, or both). Neighbouring policies: doorway abuse (region/city pages funnelling to one page; substantially similar pages outside a browseable hierarchy) and thin affiliation (copied merchant descriptions).
  - Start from data, not a keyword list. Each page must teach the reader something the sibling page doesn't: prices/specs/availability, counts/ratings/hours, own test results, answers that truly differ by case. "If the only thing that changes between two pages is a noun in the heading, you have one page, not two."
  - Write a **publish threshold into the build**: e.g. ≥3 real data fields beyond the name, a row-specific written section, unique-text floor after removing template text, no near-duplicate sibling. Pages below the line render `noindex` and stay out of the sitemap (but can exist for users via navigation).
  - `noindex` + robots.txt block together defeats itself (crawler never sees the noindex). Sitemap lists only pages that passed the gate; honest `lastmod` only.
  - Browseable hierarchy: hub page with its own content → item pages → data-driven cross-links. No orphans, canonicalise duplicates.
  - Disclose data source and update frequency on the page. Launch in batches, watch indexation/impressions in Search Console, widen only if the batch earns it. Site-wide signals exist — a bad batch can drag the whole site.
- **Applicability to SIWESPath:**
  - Directly relevant: SIWESPath already ships state/city guide pages (e.g. companies accepting SIWES students by state/city) and a placements database. Gate rule to adopt: a state/course page is indexable only if it has real, current, distinct data (actual listed companies with course fit, location, how to apply, last-checked date) — not the same paragraph with the state swapped.
  - Thin states: keep the page for users if useful, but `noindex` + out of sitemap until data improves. Publish/expand in batches and check "Crawled – currently not indexed" as the quality signal.
  - Every programmatic page states where the data came from and when it was checked. That is both the anti-spam defence and the E-E-A-T How.

### 8. Programmatic SEO: The Quality Bar Per Page — DataCram
- **URL:** https://datacram.com/seo-guide/programmatic-seo
- **What it is:** Policy-meets-template analysis (29 Oct 2026): where Google's spam policies meet a template page, and building the set so thin rows never become pages.
- **Rules extracted:**
  - Google does not object to programmatic generation; it forbids many pages that add little value. Each page needs facts a searcher cannot get from its siblings.
  - Failure patterns: AI paragraphs padding thin rows (fastest way into the policy), scraped/synonymised rows lifted from competitors or listing sites, every service×adjective×town combination getting a page, hundreds of town pages ending at the same form (doorway), filter combinations as standalone pages with no browseable route.
  - Fixes: prose only where a person adds knowledge the data lacks; data you own/license/compiled yourself; only combinations people search for and you can actually serve; pages only where something real differs.
- **Applicability to SIWESPath:**
  - Don't generate course×state×city permutations speculatively. Expand only where (a) Search Console/autocomplete shows real demand and (b) SIWESPath has distinct placement data to fill the page.
  - Don't scrape competitor/company listings to fill rows — compile/verify placements directly, and say so. Copied listings are both a policy risk and a trust risk if details are wrong.
  - AI-written filler per state is explicitly the risky pattern; human-checked specifics (application route, contact, deadline, stipend/fees if known) are the safe one.

### 9. Content Distribution — Demand Curve (Growth Program)
- **URL:** https://gp.demandcurve.com/lessons/content-distribution
- **What it is:** Distribution framework: owned / acquired / organic channels; repurposing vs cold outreach.
- **Rules extracted:**
  - Four channels: websites (syndication, guest posts, roundups, journalist/influencer outreach), newsletters/email (own list; pitch other newsletters), social media (own profiles; join relevant groups), online communities (Reddit, Quora, Product Hunt, Hacker News, Slack/Discord groups).
  - Repurpose one asset into channel-native formats instead of dropping the same link everywhere.
  - Self-promotion is frowned upon in communities: explain why the piece helps, contribute first, link only where it adds detail.
- **Applicability to SIWESPath:**
  - Owned: site guides + an email list of students (placement alerts by course/state) is the durable channel — every guide/tool should offer a relevant alert signup, not a generic newsletter box.
  - Acquired: pitch student/education newsletters and campus-media roundups with the data asset (article 4), not with "please link our homepage."
  - Communities: Nigerian student spaces (Nairaland Education, campus Facebook/WhatsApp/Telegram groups, r/Nigeria-type spaces) reward a complete, helpful answer in-thread; a bare link drop gets removed and burns the brand. Note: posting as Fawaz in his personal accounts needs his go-ahead per constraints — prepare drafts for him instead.

### 10. Where to launch your startup in 2026: Product Hunt and alternatives — LaunchPad.ng
- **URL:** https://launchpad.ng/resources/where-to-launch-your-startup
- **What it is:** Nigeria/Africa-aware comparison of launch platforms and permanent directories, checked against each platform's own pages on 7 Nov 2026 (prices/rules change often — re-check before submitting).
- **Rules extracted:**
  - Match platform to stage/audience: Product Hunt (free, global tech, high effort on launch day), LaunchPad (free, African/Nigerian, weekly ranking), BetaList (paid, pre-launch), Peerlist/Uneed/Fazier/Microlaunch/DevHunt (daily/weekly boards), SaaSHub/AlternativeTo/Launching Next/G2 (permanent directories buyers search later).
  - **Ask for feedback, not votes** — Product Hunt, Hacker News, Peerlist, AlternativeTo prohibit/penalise vote manipulation; paying someone to hunt/traffic a product breaks Product Hunt rules.
  - Directories need one good submission plus occasional updates; ranked boards reward being online to answer comments.
  - BetaList is paid-only with no free option and rejects free-hosting subdomains — skip for SIWESPath now (also the `vercel.app` issue).
  - Uneed free line = launch ≥50 days away and needs upvote score for a dofollow link; Fazier free tier requires a reciprocal backlink to Fazier (a link exchange — avoid under our rules); Microlaunch free option not described on pages checked.
- **Applicability to SIWESPath:**
  - Best fits now: LaunchPad (African audience, free), Launching Next (already queued — don't resubmit), SaaSHub/AlternativeTo/G2/Crunchbase as permanent listings **after** a custom domain and with honest competitor/alternative framing.
  - Product Hunt/Peerlist need a personal maker profile and a launch day run by Fawaz himself — flag for his decision, prepare assets, don't create accounts in his name.
  - Show HN is a poor fit (not a developer tool tryable without sign-up; strict rules).

**Supporting sources also consulted** (not counted in the 10): Web Tonic corroborated by https://renvyxa.com/blogs/7-white-hat-link-building-strategies-that-actually-work (linkable assets, expert quotes via Qwoted/Featured, broken links, resource pages); digital PR detail from https://www.digitalapplied.com/blog/link-building-2026-digital-pr-outreach-guide (data-led formats: surveys, index reports, calculators, trend analysis); Nigeria context from https://brela.agency/blog/how-to-rank-on-google-nigeria (specificity wins, low local competition, detailed niche articles rank because few Nigerian sites write them); programmatic policy detail from https://www.richexplorer.com/blog/programmatic-seo-llms-google-spam-policies (scaled-content/doorway/thin-affiliation definitions); directory pricing checks from https://maybelabs.ai/blog/startup-directories and https://dev.to/_41cda9e439997374d9a9f/i-manually-checked-100-startup-launch-directories-here-are-16-free-ones-to-start-with-1mgg; Nigerian directory landscape from https://brainito.com/blog/top-free-business-listing-websites-in-nigeria and https://www.radiustheme.com/business-directories-in-nigeria/.

---

## Synthesis: what authority-building looks like for SIWESPath

1. **One linkable asset first, outreach second.** Best candidate: a public, dated, methodology-noted page built from SIWESPath's own data — e.g. "SIWES placements in Nigeria by state and course (checked [date])" with counts, an embeddable chart, and a downloadable logbook/report template pack (no email gate). Second candidate: the eligibility checker / logbook tools themselves, packaged with a clear landing page other sites can cite. Assets earn links passively; outreach alone stops when you stop.
2. **Trust plumbing before promotion.** About page (who runs it, why, contact), dated guides with sources and "last checked," honest fee/scam warnings, AI-use disclosure where material, no invented authors/testimonials, consistent brand name/description/URL everywhere. This is E-E-A-T and it is also what makes an editor comfortable linking.
3. **Earned-link tactics in priority order for a new, no-authority site:** unlinked-mention reclamation (set up alerts for "SIWESPath" — free) → resource-page inclusion (university SIWES pages, student blogs' resource lists) → broken-link replacement (dead SIWES resources on school/student sites) → genuine guest/contributed guides on Nigerian student/education blogs (editorial, no rate card) → small digital-PR pitch of the data asset to education writers → roundup inclusion ("websites for Nigerian students / internship platforms" lists).
4. **Programmatic discipline:** index only state/course pages with distinct, verified data; `noindex` thin ones; batch expansions; watch Search Console indexation as the gate. Quality bar per page, not page count.
5. **Promotion without spam:** complete answers in student communities (drafts for Fawaz to post from his own accounts), newsletter pitches with the data asset, email alerts by course/state as the owned channel. Ask for feedback, never votes.
6. **Expectations:** referring domains, not link count; judge after ~90 days; national competitive terms 4–9 months. A handful of relevant Nigerian education links beats dozens of generic directory links.

---

## Free backlink / directory opportunities

Legend — **Account:** Yes = account/signup needed (in whose name matters; see notes), No = submit without account, Verify = check on the day (rules change). **Fit:** how relevant to a Nigerian student platform. All are free at the tier listed; paid upsells exist on most and are **not** recommended. Re-check each site's current rules/pricing before submitting — several sources above were checked Nov–Dec 2026 and directory terms change monthly.

### A. Nigerian directories & listings (brand consistency + a relevant link)

| Opportunity | Free? | Account needed? | Fit / notes |
|---|---|---|---|
| ConnectNigeria (connectnigeria.com) | Free basic listing | Yes — business account | High relevance; Nigerian business/startup hub with listings, news, events. Use consistent name/description/URL. |
| Finelib (finelib.com) | Free listing | Yes | Nigerian directory/search engine, education category exists; organised by location/niche. |
| VConnect Nigeria (vconnect.com) | Free basic listing | Yes — via Omnibiz signup per some guides | Large Nigerian service directory; more lead-gen than editorial. Verify current signup flow; skip if it forces paid/lead packages. |
| BusinessList Nigeria (businesslist.com.ng) | Free + paid (sources conflict: some list free basic, one says paid-only) | Yes | Long-running, admin-verified. **Verify free tier exists before spending time**; skip if paywalled. |
| NGContacts | Free (per NPD Academy list) | Verify | Named among Nigerian directories with authority; check education category fit. |
| NigeriaDirectory / NGEX / Abbakin listings | Free basic (per entrepreneurs.ng roundups) | Yes/Verify | Lower value; only if submission is quick and listing looks editorial, not a link farm. Apply the 10-point check (article 3) and skip failures. |
| Google Business Profile | Free | Yes — Google account + verification | **Not recommended now:** no premises students visit; fake/local listing risks suspension and violates the honesty rule. Revisit only with real registration/address. |
| Bing Places / Apple Business Connect | Free | Yes | Same caveat as GBP for a non-local online platform; low priority. |

### B. Startup / SaaS directories & launch boards (permanent listings > launch-day spikes)

| Opportunity | Free? | Account needed? | Fit / notes |
|---|---|---|---|
| LaunchPad (launchpad.ng) | Free launch page | Yes | Best African/Nigerian fit; weekly ranking. Needs someone online to answer comments — schedule with Fawaz. |
| Launching Next | Free (paid $99 fast review — skip) | Verify | **Already queued** per project memory (~4-month wait). Do not resubmit; just wait/track. |
| More Techies Discover | Free submission | — | **Already submitted** per project memory (review within 7 business days). Track outcome, don't duplicate. |
| SaaSHub | Free, queued | Yes — domain email verification; must list competitors | Permanent directory, but **rejects `vercel.app`** per prior work. Do after custom domain. |
| AlternativeTo | Free, long queue; links nofollow by default | Yes | Only if positioned as alternative to a named product; declines thin/single-purpose tools. Low priority, post-domain. |
| G2 | Free profile (verification ~3–5 business days) | Yes — business account | B2B software buyers; weak fit for students. Optional brand listing post-domain. |
| Crunchbase | Free profile | Yes — registered user | Press/investor lookup value, not student traffic. Optional; needs accurate founding info only. |
| Indie Hackers (products) | Free | Yes — personal/community account | Maker community; post as founder story, not link drop. Needs Fawaz's participation/go-ahead. |
| Uneed | Free waiting line (≥50 days; dofollow needs upvote score) | Can start without account | Indie/SaaS board; plan the wait, ask for feedback not votes. |
| Peerlist Launchpad | No fee listed; verified profile required | Yes — **personal** verified profile | Needs Fawaz's own profile; only top 5 get a backlink. Flag for his decision. |
| Product Hunt | Free to launch | Yes — **personal** maker account | Global tech audience, high launch-day effort, vote manipulation banned. Flag for his decision; prepare assets in advance. |
| Startup Stash / Fazier / Microlaunch / BetaList | Mixed | Varies | BetaList paid-only + rejects subdomains — **skip**. Fazier free tier demands reciprocal backlink — **skip (link exchange)**. Microlaunch free tier unclear/paid-led — skip unless verified free. Startup Stash free listing claimed in one roundup — verify before use. |
| VC4A / StartupList Africa | Free to start / free to browse | Yes | African startup ecosystem/investor findability; medium effort, grant/accelerator adjacency. Optional. |

### C. Earned editorial opportunities (no directory form — outreach with an asset)

These are the highest-value links and none can be "submitted"; each needs a personal, relevant pitch and an editor's decision. Account needed = generally no (email pitch), except community posting.

| Opportunity type | Examples / where | Account? | Angle that earns the link |
|---|---|---|---|
| Nigerian student/education blogs with SIWES coverage | Myschool, MySchoolGist, Nigerian Scholars (nigerianscholars.com), NGscholars (has SIWES category), Current School News, CampusPortalNG, LinksAfrik | No — pitch editor | Contributed, genuinely useful SIWES guide (logbook, placement letter, avoiding placement scams) with one contextual link to the matching tool/guide. Skip any with a sponsored-post rate card. |
| "Websites for Nigerian students / internship platforms" roundups | Gopius list (https://gopius.com/10-best-websites-for-nigerian-students/), Inside Success Nigeria internship list (https://insidesuccessnigeria.com/6-websites-you-can-use-to-find-new-internship-opportunities/), YabaCampus education-blog lists | No — pitch author | Ask for inclusion/update with a concrete reason: free placement search + logbook + report in one place, current data. Roundup inclusion = 2–6 links per campaign per article 3. |
| University/polytechnic SIWES & departmental pages | School SIWES units, departmental resource pages | No — pitch coordinator/web admin | Resource-page inclusion: free logbook template / eligibility checker students can use. Slow, but the most authoritative relevant links available. |
| Broken-link replacement | Dead SIWES guides/resources linked from school/student sites | No | Find 404'd SIWES resources, publish a better current replacement, email the page owner naming the broken link and the fix. One follow-up max. |
| Unlinked brand mentions | Any article/post naming SIWESPath without linking | No | Polite one-line ask; highest conversion tactic. Requires mention monitoring (free alerts) first. |
| Digital PR / data citation | Nigerian education & tech writers, student-media editors, education newsletters | No | Pitch the dated placements-by-state/course dataset with methodology; lead with the finding that fits their beat. |
| Expert quotes | Qwoted / Featured-type journalist sourcing (free tiers) | Yes — source profile | Short, specific quotes on SIWES/internships/student employability. Profile should be Fawaz as founder — needs his go-ahead. |
| Communities (traffic + occasional links, mostly nofollow) | Nairaland Education forum, campus groups, Quora SIWES questions | Yes — **personal accounts** | Complete in-thread answers; link only where it adds a template/tool. Drafts prepared for Fawaz; no posting in his name without approval, no link drops. |
| Podcasts / campus radio / webinars | Nigerian student/career podcasts, campus media | No — pitch host | Show-notes link; founder story + practical SIWES advice. Needs Fawaz's time. |

### D. Explicitly avoid

- Bought links, "guest post packages," PBNs, comment/forum signature spam, mass directory blasts to low-quality directories (Google names low-quality directory submissions as link spam).
- Reciprocal-link requirements (e.g. Fazier free tier) and vote-buying/vote-asking on launch boards.
- Fake reviews, fake testimonials, invented author/student personas, fake local listings (GBP without premises).
- Scraping competitor listings to fill programmatic pages, and AI-filler state/course pages below the publish threshold.
- Editing Fawaz's personal profiles for backlinks (already ruled out by him) — product/company listings only, and personal-account platforms only with his explicit go-ahead.

---

## Recommended sequence (next 90 days, free only)

1. **Week 1–2 — trust + asset:** About/contact/dated-guide plumbing; publish the data asset page (placements by state/course, methodology, last-checked, embeddable chart, template pack); internal-link audit (guides ↔ tools); set up brand-mention alerts; apply programmatic publish threshold and `noindex` thin state pages.
2. **Week 2–4 — listings:** ConnectNigeria, Finelib, VConnect (verify flow), BusinessList (verify free tier), NGContacts; LaunchPad launch scheduled with Fawaz; track Launching Next / More Techies outcomes. Consistent name/description/URL everywhere.
3. **Month 2 — earned outreach:** 40-site prospect list (student blogs, roundups, school resource pages) qualified by the 10-point check; broken-link and resource-page pitches; 2–3 contributed guides; digital-PR pitch of the data asset to 15–30 education writers.
4. **Month 3 — measure & push:** Search Console positions 5–15 get content/internal-link pushes; count new referring domains; reclaim unlinked mentions; decide with Fawaz on Product Hunt/Peerlist/Indie Hackers (personal accounts) and on a custom domain (unlocks SaaSHub/AlternativeTo/BetaList-class directories and brand trust generally).

**Open decisions for Fawaz:** (1) custom domain timing; (2) personal-account launches (Product Hunt, Peerlist, Indie Hackers, expert-quote profiles, community posting) — prepare-only until he says go; (3) permission to use real student stories/logbook examples (anonymised) for Experience signals; (4) survey/data asset scope and honest sample size.


---

# SIWESPath SEO Research 50 — Part 4/5: Technical

**Date checked:** 27 December 2026  
**Scope:** Core Web Vitals/performance, image SEO, video SEO/sitemap, schema.org rich results (FAQ/HowTo/Organization), accessibility SEO, hreflang/international `en-NG`, technical audit.  
**Site context:** SIWESPath (https://siwespath.vercel.app/) — Nigerian SIWES placement search, eligibility, applications, logbook and final-report tools, plus a large `/guides/` cluster. Local spot-checks below were made against `~/workspace/siwespath-seo/` on 27 Dec 2026; they are not a full live crawl, Lighthouse run, or Search Console export.

## Executive summary

1. **Performance is a template problem, not a page problem.** Pass = LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 at the 75th percentile of real (field) visits, mobile and desktop separately. For SIWESPath the likely levers are the hero image (currently hotlinked from external university domains), the ~137KB `app.js` + ~85KB HTML shells, and any layout shift from late-injected app UI — not micro-optimising guide text.
2. **Image SEO is mostly already in the right shape, with one risk:** real `<img>`, descriptive alt, `width`/`height`, eager + `fetchpriority="high"` hero and lazy below-fold image were found on the homepage. The risk is dependence on third-party image URLs (stability, rights, LCP, cache) and meaningless filenames.
3. **FAQ/HowTo rich results are dead in Google.** HowTo ended Sep 2023; FAQ stopped showing 7 May 2026. SIWESPath guides carry `FAQPage` on 74 files (local count). Keep the visible FAQ content (it helps users and answer extraction), stop adding FAQ/HowTo *expecting a rich result*, and do not rush-delete — Google says leftover markup causes no ranking harm. Spend schema effort on Organization + WebSite + BreadcrumbList + Article (+ VideoObject if a watch page is built).
4. **Organization schema already exists** (with WebSite/WebApplication on the homepage). The job is accuracy: logo ≥112×112px, crawlable, legible on white; `sameAs` only for profiles that are genuinely SIWESPath's own — not Fawaz's personal accounts.
5. **Video is an open opportunity, not a current asset.** No `<video>`/YouTube embed was found in homepage/guides and the sitemap has no `video:` entries. The existing 44-second SIWESPath ad on YouTube could get a dedicated watch page + `VideoObject` + video-sitemap entry; embedding it in a guide alone will not earn video features.
6. **Do NOT add hreflang right now.** SIWESPath has one version (Nigerian English). Hreflang only labels *alternate* versions; a self-only `en-NG` set does nothing. Use `lang="en-NG"`, explicit Nigerian content signals, and revisit hreflang only if a real second locale/language version ships. Never use `ng` alone or geo meta tags.
7. **Accessibility = SEO basics + real user wins.** One H1, nested headings, descriptive links/alt, real HTML text, labels, contrast, keyboard focus. Accessibility score itself is not a ranking factor; its building blocks are.
8. **Technical audit order:** crawl/index first (robots, sitemap cleanliness, canonicals, noindex, rendering of the SPA shells), then CWV, then schema/on-page. A page Google cannot crawl or render cannot rank however good the guide is.

---

## The 10 articles

### 1. Core Web Vitals in 2026: INP, LCP, CLS thresholds and fixes
- **URL:** https://rgdev.studio/resources/blog/core-web-vitals-2026/
- **Type:** Secondary synthesis, checked against web.dev (Web Vitals, Optimize LCP/CLS, INP) and Google Search Central; published 11 Dec 2026.
- **Rules:**
  - Good at 75th percentile of field data, segmented mobile/desktop; all three must pass: **LCP ≤2.5s** (poor >4s), **INP ≤200ms** (poor >500ms), **CLS ≤0.1** (poor >0.25). INP replaced FID 12 Mar 2024 and observes nearly every click/tap/keypress all visit, reporting roughly the worst.
  - CWV are part of Google page-experience ranking signals; weight unpublished — good vitals do not rescue weak content.
  - Field data decides pass/fail (CrUX/Search Console, rolling 28 days); Lighthouse/lab is for diagnosis. CrUX is Chrome-only; Safari 26.2 (Dec 2025) added LCP/INP APIs so own RUM (e.g. `web-vitals` JS) can now see iPhone users; CLS remains Chromium-only.
  - **LCP** splits into TTFB (~40%), resource load delay (<10%), resource load duration (~40%), element render delay (<10%). Fixes in order: LCP image discoverable in HTML as real `<img>` (not CSS/JS), `fetchpriority="high"`, never lazy-load it, cut TTFB/redirects/CDN-cache HTML, AVIF/WebP right-sized with `srcset`. If LCP is text: render-blocking CSS/JS and web fonts.
  - **INP:** input delay + handler time + presentation delay. Split/defer bundles and third-party tags, keep handlers short (paint UI feedback first, yield to main thread), avoid layout thrashing, keep DOM small, `content-visibility:auto` for long off-screen sections.
  - **CLS:** shifts within 500ms of interaction are excluded. Always `width`/`height` or `aspect-ratio` on images/video; reserve space for embeds/ads/iframes; overlay banners instead of pushing content; `font-display:optional` or metric-matched fallback; animate `transform`/`opacity`; stay back/forward-cache eligible.
  - Workflow: field data first → group failing URLs by template → reproduce throttled in lab → ship one change → wait for 28-day field window.
- **Applicability to SIWESPath:** **High.** Nigerian students are largely mobile, often on mid-range Android and variable networks — field p75 will be harsher than a Lagos-office Lighthouse run. Homepage hero already uses eager/high priority (good), but it is hotlinked (`myiuc.com`, second image `claretianuniversity.edu.ng`) so LCP depends on third-party TTFB/cache. The app shell + `app.js` (~137KB) is the INP risk on placements/eligibility interactions (filtering, AI matching UI). Guide pages are static and should pass easily — measure by template (home / guides / placements / app routes), not site average. Add lightweight RUM only if it does not itself hurt INP; Search Console CWV report is the starting point, noting low traffic may mean “not enough data” — then lab + PageSpeed field-origin data is the fallback, labelled as such.

### 2. Image SEO: Alt Text, Formats, Sizes and Lazy Loading
- **URL:** https://ourseo.tools/seo-study/on-page/image-seo/
- **Type:** Secondary study quoting Google Search Central image SEO + lazy-loading guidance and web.dev.
- **Rules:**
  - Google does not index CSS background images; meaningful images must be real `<img>` (inside `<picture>` is fine) with a `src` fallback. Inline SVG: use `<title>` + `aria-labelledby`. One consistent URL per image for caching; avoid cache-busting params.
  - Alt text is the most important image metadata; Google combines it with computer vision + page content. Specific, in-context, short phrase/sentence; no keyword stuffing (spam risk), no “image of”, do not duplicate caption verbatim. Decorative = `alt=""` (empty, not missing). Linked image alt = anchor text describing destination.
  - Filenames are a light clue: short, descriptive, hyphenated (`siwes-students-lagos-placement.webp`), extension matches real format; do not rename existing images just for SEO without redirects.
  - Place images near relevant text/captions on a topically matching page; page title/headings/caption influence image understanding and Discover/Images/text-result thumbnails.
  - Supported formats: BMP, GIF, JPEG, PNG, WebP, SVG, AVIF. Practical default WebP; AVIF smaller with fallback via `<picture>`/CDN; SVG for logo/icons/diagrams. Export at displayed size ×~2 DPR, compress by eye, strip unneeded metadata.
  - Responsive: `srcset` (`w` descriptors) + `sizes`, always keep `src` fallback; `<picture>` for art direction/format. `width`/`height` + `img{max-width:100%;height:auto}` reserves aspect ratio and prevents CLS.
  - Never lazy-load above-the-fold/LCP image; lazy-load below fold with native `loading="lazy"`/IntersectionObserver that loads when visible without scroll/click interaction (Google does not interact with the page).
- **Applicability:** **High, mostly confirmatory.** Homepage already: hero alt “University students collaborating on a practical engineering project”, 960×1080, eager/high; second image lazy/low; logo `alt=""` beside brand text (correct if decorative). Gaps: (a) self-host hero/guide images on the SIWESPath domain/CDN with descriptive filenames — hotlinks can break, slow LCP, and raise rights questions; (b) add `srcset`/`sizes` so phones do not download desktop files; (c) audit guides for missing/duplicate alt and text-in-images (logbook/report screenshots need real text around them, alt summarising the point); (d) preferred-image hygiene for Discover/thumbnails — representative, high-res, not logo, not text-heavy, sane aspect ratio (OG image too).

### 3. Video (VideoObject, Clip, BroadcastEvent) structured data — Google Search Central
- **URL:** https://developers.google.com/search/docs/appearance/structured-data/video
- **Type:** Primary (Google documentation).
- **Rules:**
  - `VideoObject` on watch pages influences description/thumbnail/upload date/duration shown and helps Google find the video; videos can appear in main results, Video mode, Images and Discover. Eligibility ≠ guarantee.
  - Build/test/release: add required properties → follow guidelines → Rich Results Test (fix critical errors) → deploy a few pages → URL Inspection (not blocked by robots/noindex/login) → submit sitemap to keep Google informed.
  - Key moments: Google auto-detects, but prioritises creator-set segments via `Clip` (exact start/end + label, all Search languages), `SeekToAction` (timestamp URL pattern, limited languages incl. English), or YouTube description timestamps. `nosnippet` opts out.
  - LIVE badge via `BroadcastEvent` + Indexing API (livestreams only).
  - Examples show JSON-LD with `name`, `description`, `thumbnailUrl` (multiple aspect ratios), `uploadDate` (ISO 8601 with timezone), `duration` (ISO 8601, e.g. `PT1M54S`), `contentUrl`, `embedUrl`, `creator` Organization, `regionsAllowed`.
- **Applicability:** **Medium — future asset.** No video markup/embed found locally. If the SIWESPath ad/demo gets a watch page (see #10), this is the exact spec: required `name`/`thumbnailUrl`/`uploadDate`, recommended `description`/`duration`/`contentUrl` or `embedUrl`/`creator` = SIWESPath Organization. A 44s video qualifies for Clip key moments (≥30s, deep-linkable — YouTube timestamps are easiest). Do not add VideoObject to pages where the video is not watchable.

### 4. Structured data that still matters after Google's cuts
- **URL:** https://rgdev.studio/resources/blog/structured-data-that-still-matters/
- **Type:** Secondary synthesis of Google changelog/gallery/AI-optimization guide; published 11 Dec 2026. **This is the FAQ/HowTo source.**
- **Rules:**
  - Retired: FAQ limited to gov/health Aug 2023 → **FAQ rich results stopped 7 May 2026, docs removed 15 Jun 2026**; **HowTo removed Sep 2023**; sitelinks search box Nov 2024; seven niche types phased out 2025; Practice Problem Jan 2026. Google: removals do not affect ranking; leftover markup need not be proactively removed and triggers no errors.
  - Still earning features (gallery ~25): baseline for any site = **Organization, WebSite, BreadcrumbList** (logo, knowledge-panel details, site name, breadcrumb trail); plus matching type only: Article/BlogPosting, VideoObject, Product, LocalBusiness, Event, JobPosting, Recipe, SoftwareApplication, ProfilePage/DiscussionForum/QAPage where genuine.
  - Self-serving review stars: LocalBusiness/Organization pages controlling reviews about themselves are ineligible; fake/undisclosed incentivised review markup banned (Jul 2026).
  - No special AI schema: structured data is not required for AI Overviews/AI Mode; visible text is what counts for other assistants (undocumented JSON-LD use).
  - Implementation: prefer JSON-LD; complete required properties (“fewer but complete” beats sloppy volume); markup must match visible content; generate from same data source as page; validate Rich Results Test + Search Console enhancement reports; `WebSite` site-name markup belongs on root URL; breadcrumbs must match visible trail, last item may omit `item`; Article `dateModified` only on meaningful change, author links to real profile.
- **Applicability:** **High — changes priorities.** Local count: `FAQPage`+Question/Answer on 74 guide files, plus Article/BreadcrumbList/Organization/Person/ImageObject on 74, WebSite/WebApplication on homepage. So SIWESPath is over-invested in a retired feature and already has the baseline. Actions: keep visible FAQs (user value, possible answer extraction), stop generating new FAQ/HowTo schema as an SEO tactic, optionally strip FAQPage during a normal template pass to reduce page weight (not urgent, test after), verify BreadcrumbList matches visible breadcrumbs on guides, keep Article dates honest, and never add review/rating schema for SIWESPath itself. `SearchAction` on homepage is sitelinks-search-box era — harmless leftover, do not expect the feature.

### 5. Organization structured data — Google Search Central
- **URL:** https://developers.google.com/search/docs/appearance/structured-data/organization
- **Type:** Primary (Google documentation).
- **Rules:**
  - Homepage Organization markup helps Google understand administrative details, disambiguate the org, and choose logo for Search/knowledge panel. **No required properties**; add as many relevant recommended ones as apply: `name`, `url`, `logo`, `sameAs`, `description`, `email`, `telephone` (with country code), `address` (PostalAddress, `addressCountry` ISO alpha-2), `contactPoint`, `alternateName`, `legalName`, `foundingDate`, identifiers (`iso6523Code`, `leiCode`, `duns`, `globalLocationNumber`) only if real.
  - Place on home page or single about page; not every page. Use most specific subtype (e.g. OnlineStore, LocalBusiness subtype) only if it truly matches.
  - Logo: ≥112×112px, crawlable/indexable URL, Google-Images-supported format, must look right on pure white background; ImageObject needs valid `url`/`contentUrl`.
  - `sameAs`: URLs of pages about the same organization (official social/review profiles); multiple allowed.
  - Validate Rich Results Test; check URL Inspection; page must not be robots/noindex/login blocked.
- **Applicability:** **High, verification job.** Organization already present locally; `logo.png`/`icon-512.png` exist (512px satisfies size if that is the referenced logo and it reads on white — check, especially if logo is light-on-transparent). Only claim facts that are true and visible somewhere: SIWESPath is not CAC-registered yet, so no `legalName`/registration identifiers, no invented address/phone. `sameAs` must be SIWESPath-owned profiles only — do not attach Fawaz's personal X/LinkedIn/YouTube/Telegram without explicit decision, both for entity accuracy and his “don't push stuff in my accounts” boundary. A dedicated SIWESPath YouTube/X/LinkedIn, if created, belongs here and in footer consistently.

### 6. Tell Google about localized versions of your page (hreflang) — Google Search Central
- **URL:** https://developers.google.com/search/docs/specialty/international/localized-versions
- **Type:** Primary (Google documentation). Note: search result URL carried tracking params; canonical doc path above.
- **Rules:**
  - Hreflang labels alternate language/region versions so Google points users to the right one. Scenarios: template-only translation, small regional variations in one language, full translation. Localised versions are duplicates only if main content stays untranslated.
  - Three equivalent methods — HTML `<link rel="alternate" hreflang>`, HTTP headers (useful for PDFs), XML sitemap `xhtml:link` — pick one; using all three adds maintenance, no benefit.
  - Every version lists itself + all others, identical set everywhere; alternate URLs fully-qualified `https://…`; **return links mandatory** — if two pages don't point to each other, tags are ignored; canonicals should be self-referencing per version (from audit guidance, #9).
  - Codes: ISO 639-1 language, optional ISO 3166-1 alpha-2 region: `en-NG` valid, region alone (`ng`) invalid, `en-UK` wrong (GB). Case-insensitive, region uppercase by convention. Add generic catchall (`en`) alongside specific locales; `x-default` = fallback for unmatched languages, esp. language-selector/auto-redirect homepages.
  - Google does not use hreflang or `lang` to detect page language; visible content decides.
- **Applicability:** **Decision: not yet.** SIWESPath is single-version Nigerian English (`lang="en"` found; no hreflang found — correct absence). Adding self-referential `en-NG` + `x-default` alone would label no alternates and risks maintenance errors across 17 shells + 75 guides. Cheap correct steps now: change to `lang="en-NG"`, keep Nigerian place/course/company content explicit, `og:locale=en_NG` if OG is used. Trigger to implement hreflang properly: a real second version (e.g. Ghana `en-GH` placements, or Hausa/Yoruba/Igbo guides) with its own URLs, fully translated main content, reciprocal tags in sitemap (easiest at scale), self-canonicals, and a generic `en`/`x-default` decision.

### 7. Managing multi-regional and multilingual sites — Google Search Central
- **URL:** https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
- **Type:** Primary (Google documentation).
- **Rules:**
  - Multilingual ≠ multi-regional. Different URL per language version; do not swap language via cookies/browser settings on one URL — Googlebot usually crawls from USA without `Accept-Language`, so dynamic variants may never be found.
  - Make language obvious: single language for content + navigation per page, no side-by-side translations, translating only boilerplate creates duplicate-content UX problems.
  - Let users switch: avoid auto-redirecting by guessed language; link to other versions.
  - Geotargeting signals: ccTLD (strong), hreflang, server IP (weak, CDN-blurred), local address/phone/currency/language, local links, Business Profile. Google ignores `geo.position`/`distribution` meta and geotargeting HTML attributes; it does not vary crawler location to discover variants.
  - URL structures: ccTLD (clear targeting, cost/infrastructure/eligibility, one country), subdomain on gTLD (easy separation, ambiguous), subdirectory on gTLD (easy/low maintenance, harder separation), URL parameters (**not recommended**). Vanity ccTLDs (.tv, .me, .io, .ai…) treated as gTLDs. `.vercel.app` carries no Nigeria signal.
  - Duplicate regional content: pick preferred version, use `rel=canonical` + hreflang together.
- **Applicability:** **High for domain/positioning decisions.** SIWESPath's Nigeria targeting currently rests on content (states, courses, companies, SIWES itself) and local links, not domain. A custom domain is already the known unlock for directories; a `.ng` ccTLD would add the strongest country signal but costs money and splits authority if run alongside vercel.app — if bought, migrate fully with 301s, do not run duplicates. Do not add geo meta tags (ignored), do not auto-redirect non-Nigerian visitors, and do not create `?lang=` variants. Server location (Vercel edge) is not a targeting lever.

### 8. Accessibility SEO: Where Accessibility and Search Overlap
- **URL:** https://www.crawllexa.com/blog/accessibility-seo/
- **Type:** Secondary guide, 8 Nov 2026, grounded in WCAG 2.2 AA + Google image/link guidance.
- **Rules:**
  - Accessibility is not a direct ranking factor; overlap practices are: descriptive alt, one H1 + nested H2/H3 (style with CSS, don't skip levels for size), descriptive link text (not “click here”), unique clear titles, captions/transcripts, real HTML text not text-in-images, semantic HTML (`nav/main/button`, lists, tables with headers), `lang` attribute, responsive zoom/reflow, fast/stable pages.
  - No-SEO-effect but do anyway: WCAG AA contrast, keyboard access with visible focus, form labels/error messages announced to screen readers, no flashing, pause controls. Harmful SEO habits: keyword-stuffed alt, hidden text, keyword-chosen headings.
  - Standard: WCAG 2.2 AA (Perceivable, Operable, Understandable, Robust). EU Accessibility Act since 28 Jun 2025, US ADA guidance — legal context, not Nigerian law advice.
  - Audit together: automated (Lighthouse a11y) catches only part → crawl export (missing alt, duplicate titles/H1s, vague anchors) → heading outline per template → keyboard-only main journeys → screen reader (VoiceOver/TalkBack/NVDA) → captions/transcripts. Overlays do not fix underlying code.
  - Checklist: informative alt/decorative empty alt; logical headings; destination-describing links; unique titles; page language; captions; HTML text; correct elements; AA contrast; keyboard + visible focus; labelled forms; enlarged-text/mobile layout.
- **Applicability:** **High.** SIWESPath is form-heavy (sign-up, eligibility, applications, logbook) — labels, error messages, focus order and contrast are conversion issues for students on phones in bright light, not compliance theatre. Guides benefit from heading/link discipline for both screen readers and snippet extraction. Specific checks: every input has a visible `<label>` (not placeholder-only), buttons are `<button>` not clickable divs, placement cards link text names the company/role, colour is not the only status signal in application tracker, tap targets and 200% zoom reflow on logbook tables. Run Lighthouse a11y + keyboard pass on home, one guide, sign-up, eligibility — automated score alone is not proof.

### 9. The Complete Technical SEO Checklist for 2026
- **URL:** https://smartseoaudit.com/guides/technical-seo-checklist-2026
- **Type:** Secondary checklist, published 15 Jan 2026, updated 30 Oct 2026; 50 checks, priority-ordered.
- **Rules:**
  - **Crawl/index first:** `/robots.txt` returns 200 (5xx = stop crawling), does not block CSS/JS, declares `Sitemap:`; sitemap submitted in Search Console, contains only canonical indexable URLs (no redirects/404/noindex); no accidental `noindex` (meta + `X-Robots-Tag`) or `Disallow: /`; don't burn crawl on faceted/calendar/internal-search/login URLs.
  - **Rendering:** critical content in server/static HTML (View Source, not just rendered DOM); native lazy-loading; no infinite scroll without paginated fallback; hydration must not change main content; URL Inspection test where rendering matters.
  - **On-page/URL:** unique title (~60 chars), meta description (~160), one clear H1, logical hierarchy, alt on images; short lowercase hyphenated URLs, no session/tracking/filter params in canonicals, consistent trailing slash, HTTP→HTTPS 301, www/non-www unified.
  - **Canonical/duplicates:** self-referential canonical on every indexable page; pagination self-canonical; UTM canonicalises clean; facets canonicalised or noindexed.
  - **Performance:** CWV thresholds, HTTP/2-3, Brotli, WebP/AVIF + `srcset`, LCP image preloaded not lazy.
  - **Schema/international/security/monitoring:** JSON-LD, Organization home, Breadcrumb non-home, validate; hreflang return tags + x-default + `lang` *if* alternates exist; HTTPS/HSTS/no mixed content, real 404 status (no soft 404); Search Console + Bing Webmaster, log analysis quarterly, automated regression checks per deploy; full audit quarterly and after redesign/migration/deploy changes.
- **Applicability:** **High — use as the audit script.** Local spot-check: robots.txt 200-style file exists, allows `/`, disallows `/admin/ /auth/ /reset-password /profile /applications /application-kit /logbook /reports`, declares sitemap — sensible, but remember robots.txt blocks crawling, not indexing; private app routes that must never appear in results also need `noindex` (and auth), and blocked routes cannot be checked for noindex by Google. Sitemap has 85 `<loc>` entries — verify every one is 200, canonical, indexable, and matches internal links; guide canonicals spot-checked correctly self-referential. Biggest structural risk remains the SPA-shell setup (17 route shells copying index.html): each shell must carry its own title/canonical/OG/schema or Google sees duplicates; critical guide/home content must be in initial HTML, not only after `app.js` runs. Add a deploy-time regression check (canonical/title/robots/sitemap diff) — this site has already had a silent 404-on-direct-load incident.

### 10. Video SEO: How Google Finds and Shows Your Videos
- **URL:** https://beingeo.com/articles/video-seo-videoobject/
- **Type:** Secondary synthesis of Google video best practices + VideoObject docs; published 5 Nov 2026, sources checked 1 Nov 2026.
- **Rules:**
  - Google finds video embedded in standard HTML on an indexable page: `<video>/<embed>/<iframe>/<object>`; must not require swipe/click/keystroke to load, not hidden behind other elements, not loaded via URL fragments; JS-injected players must appear in rendered HTML (URL Inspection). Metadata via structured data, video sitemap, or OG; markup guarantees nothing.
  - **Watch page rule:** page whose main purpose is one video, unique title/description, indexed, video embedded. Only watch pages are eligible for main-result video, Video mode, Key Moments, Live badge. A guide/blog embedding a video is not a watch page (can still rank as text/Image result with video badge). Same video may sit on both. Catch: watch page must already perform in Search before video indexing is considered; indexed page ≠ indexed video.
  - Thumbnail: valid, stable URL, same URL everywhere, reachable by Googlebot/Googlebot-Images (no login), BMP/GIF/JPEG/PNG/WebP/SVG/AVIF, min 60×30px (larger preferred), ≥80% pixels near-opaque. Expiring CDN URLs can prevent indexing.
  - VideoObject required: `name` (unique), `thumbnailUrl`, `uploadDate` (ISO 8601 + timezone). Recommended: `contentUrl` (actual file, most effective fetch), `embedUrl` (player fallback), `description` (unique), `duration` (ISO 8601), `creator`, `regionsAllowed`/`ineligibleRegion` (omit = everywhere), `hasPart` Clip. Markup must match actual video and other metadata.
  - **Video sitemap:** watch-page URL in `<loc>`, player in `<video:player_loc>`, file in `<video:content_loc>`, plus thumbnail/title/description; can live in existing sitemap; structured data + sitemap together is fine. YouTube embeds: still add structured data on own watch page and sitemap entry.
  - Key moments ≥30s + deep-linkable; Clip/SeekToAction/YouTube timestamps. Verify: Rich Results Test → wait days → Search Console Video indexing report, Video rich result report, Performance Videos appearance filter. Guideline violations can earn manual action.
- **Applicability:** **Medium, one clear build.** Create one watch page for the SIWESPath demo/ad (e.g. `/watch/siwespath-demo` or `/demo` if video is the main purpose): unique title/description targeting “SIWESPath demo / how SIWESPath works”, YouTube iframe embed (not click-to-load facade that hides it from Google — or verify rendered HTML if facade used), stable self-hosted thumbnail, VideoObject with `embedUrl`, transcript/captions text on page (accessibility + indexable text), internal links from homepage/guides, video-sitemap entry. Do not create watch pages for every clip; one strong page beats thin duplicates. Expect slow/no video indexing until the page itself earns impressions.

---

## Consolidated gaps for SIWESPath (prioritised)

| # | Gap / decision | Evidence | Fix |
|---|---|---|---|
| 1 | Hero/guide images hotlinked from third-party domains | Homepage `<img>` src on `myiuc.com`, `claretianuniversity.edu.ng` | Self-host WebP/AVIF + `srcset`/`sizes`, descriptive filenames, keep eager/high on LCP only; confirm image rights |
| 2 | FAQPage schema investment in retired rich result | 74 guide files with FAQPage/Question/Answer | Keep visible FAQs; stop adding FAQ/HowTo for Google; optional strip in template pass; reinvest in Breadcrumb/Article accuracy |
| 3 | No video watch page / VideoObject / video sitemap | No embed found; sitemap `video:` count 0 | One demo watch page + VideoObject + transcript + video sitemap entry |
| 4 | `lang="en"` not `en-NG`; no hreflang (correctly) | Homepage lang; zero hreflang | Set `lang="en-NG"` (+ `og:locale`); do not add hreflang until real alternate locale exists |
| 5 | SPA shells duplicate risk | 17 route shells ~85KB each copying index; past direct-load 404 incident | Per-route title/canonical/OG/schema in initial HTML; deploy regression check; URL Inspection per template |
| 6 | Private routes rely on robots.txt | Disallow list for profile/applications/logbook/reports etc. | Confirm auth + `noindex` where needed; robots alone does not deindex |
| 7 | Sitemap cleanliness unverified at 85 URLs | Local `<loc>` count 85 | Crawl sitemap: all 200/canonical/indexable, match internal links + Search Console indexed set |
| 8 | CWV field data unknown by template | No RUM/CrUX evidence in this batch | Search Console CWV + PageSpeed per template; throttled mobile lab for LCP element/INP handlers; fix template, not pages |
| 9 | Organization accuracy | Schema present; logo/sameAs unverified | Logo ≥112px on white, crawlable; sameAs = SIWESPath-owned only; no invented legal/address/phone facts |
| 10 | Accessibility unverified on form flows | Form-heavy product; no audit in this batch | Lighthouse a11y + keyboard + screen-reader pass: labels, errors, focus, contrast, link text, heading order |

## What not to do

- Do not add hreflang, geo meta tags, `?lang=` URLs, or auto-redirects for a single-locale site.
- Do not add FAQ/HowTo schema expecting rich results, review stars for SIWESPath itself, or “AI schema” for AI Overviews.
- Do not lazy-load the hero, put meaningful images in CSS backgrounds, stuff alt text, or rename image URLs without redirects.
- Do not embed video only inside guides and expect Video mode/Key Moments; do not use expiring thumbnail URLs.
- Do not treat Lighthouse score, robots.txt, or valid schema as proof of indexing/ranking — field data, URL Inspection and Search Console reports decide.

## Method note

Four primary Google Search Central docs were read in full (VideoObject, Organization, Localized versions, Multi-regional). The other six are secondary syntheses that cite web.dev/Google sources with check dates in late 2026; their threshold/retirement claims are consistent across sources. Local SIWESPath counts are grep spot-checks, not a crawl — gaps marked “unverified” need the live checks named in the table before being called defects.


---

# SIWESPath SEO Research 50 — Part 5/5: AI Search, Snippets, CTR, Refresh, Indexing + SIWES Intents

Date: 27 Dec 2026. Scope: 10 quality articles covering (1) AI search / GEO / llms.txt, (2) featured snippets / People Also Ask, (3) Search Console CTR optimisation, (4) content refresh / pruning, (5) new-site indexing timeline, (6) Nigerian student / SIWES competitor intents — letters, logbook, allowance, defence, duration, ITF.

Context applied: SIWESPath (siwespath.vercel.app, repo created 20 Dec 2026) already has homepage + /placements indexed, 41-URL sitemap, 30+ guide pages (application/introduction/acceptance letters, logbook sample + mistakes, allowance, duration, defence, ITF Form 8/SCAF, report, CV, course placements, many state/city company pages) and an `/llms.txt`. So the gaps below are mostly **depth, tools, extractable answers and consolidation**, not "write a page about X" — those pages largely exist.

**Headline verdicts**
1. **llms.txt is not a ranking lever.** Google says Search does not use it. Keep the existing file (cheap, may help coding agents / some AI tools), spend zero more time on it, and do not build llms-full.txt / .md mirrors as an SEO project.
2. **GEO = good SEO + quotable specifics.** Indexed + snippet-eligible, answer-first H2s, stats/quotes/citations, brand mentions. No chunking, no AI rewriting, no special schema.
3. **Snippets/PAA are won from page 1 with format-matching.** 40–60-word self-contained answer under a question H2; list/table when Google already shows list/table. FAQ schema no longer earns rich results (per sources, stopped May 2026) — FAQ sections still help extraction, schema does not.
4. **SIWESPath is in week 1.** First impressions (mostly brand) in month 1, first non-brand clicks at 2–4 months, meaningful traffic 6–12 months is normal. Judge nothing by clicks before March 2027; judge by indexed count, impressions, average position.
5. **Competitors win SIWES intents with copy-paste artefacts**, not advice: 3 letter samples by course, filled logbook weeks, the exact ₦15,000/₦10,000 table, defence question lists. SIWESPath's edge is turning each artefact into a **tool** (generator/tracker/logbook/report) competitors don't have.
6. **Biggest internal risk: thin state/city pages** (30+ "companies accept SIWES students in X"). Refresh/merge/prune discipline matters more than publishing more of them.

---

## 1. GEO: how sites get cited by AI search, known vs speculation
- **URL:** https://rgdev.studio/resources/blog/generative-engine-optimization/
- **Rules:**
  - Google AI Overviews / AI Mode run on normal ranking systems; eligibility = indexed + snippet-eligible. No special files, markup, chunking or AI-specific rewriting — Google explicitly lists llms.txt as a thing to ignore.
  - ChatGPT / Claude / Perplexity use their own search crawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot). Blocking them in robots.txt removes you from those answers.
  - Best public evidence (GEO paper, KDD 2024, 10,000 queries + Perplexity test): adding **citations, quotations and statistics** improved visibility ~30–40%; keyword stuffing hurt.
  - Search Console now reports generative-AI impressions/clicks/CTR; other platforms have no comparable reporting.
- **Applicability to SIWESPath:** High. Check robots.txt does not block OAI-SearchBot / PerplexityBot / Claude-SearchBot. Every guide should carry a citable fact with source+date (e.g. ITF allowance rate, duration rule) — that is exactly the statistic+citation pattern AI answers quote.
- **Content gaps / actions:**
  - Add a sourced "key facts" block near the top of allowance, duration, ITF Form 8 guides: fact, source (ITF/FUNAAB FAQ), date checked.
  - Earn mentions, not just links: "best SIWES tools" roundups, student blogs, Devpost/GitHub already done — target Nigerian student/career sites (monoed.africa, careerpath.com.ng style) for a mention.
  - Monthly manual check: ask ChatGPT/Gemini/Perplexity 20 SIWES questions, log who is cited. Free, 30 minutes.

## 2. GEO and AI Search Visibility: The Engineering Behind Being Cited
- **URL:** https://slashdev.io/geo-ai-search-visibility
- **Rules:**
  - Six engineering pieces: crawler access + content signals in robots.txt, an llms.txt listing key pages, clean Markdown versions, structured data matching visible text, answer-first pages with review date + sources, citation measurement.
  - llms.txt format: H1 site name, one-paragraph summary, sections of links with short notes. Only the H1 is required by the proposal.
  - Answer-first: answer in first block, short fact list, last-reviewed date, sources behind third-party claims.
- **Applicability:** Partial. SIWESPath already has a well-formed llms.txt (H1, blockquote summary, main pages, guides). The valuable parts are answer-first + review dates + sources, which also help snippets. Markdown mirrors / content signals are low-ROI for a student guide site.
- **Content gaps / actions:**
  - Add "Last reviewed: [date]" + author line to every guide (also an E-E-A-T / freshness signal).
  - Keep llms.txt updated when guide URLs change; do not expand it into a project.
  - Structured data must match visible text exactly — audit any FAQ/HowTo JSON-LD against the page; remove schema for content not on the page.

## 3. Featured Snippets & People Also Ask (PAA)
- **URL:** https://rankyl.haikalakif.com/docs/aeo/featured-snippets
- **Rules:**
  - You cannot request a snippet with markup; Google decides. You control extractability.
  - Four formats, chosen by query shape: paragraph (40–60-word self-contained answer under the question heading), list, table, video.
  - Process: target queries with an existing snippet where you rank #2–#10 → analyse current snippet format/length/gaps → match format, executed better → place answer immediately after a heading mirroring the query → request indexing → track 2–6 weeks.
  - PAA is recursive; each question is a mini-snippet. Harvest with FAQ sections (4–8 real questions, 40–60 words each) and question-shaped H2/H3s in clusters. FAQ rich results stopped for all sites 2026-05-07 per this source — section helps readers/extraction, schema doesn't.
  - Defend owned snippets by keeping numbers/dates current; staleness flips snippets. AI Overview + snippet together cut CTR ~37% (Amsive, 700k keywords, Apr 2025) — a snippet win is worth less than it was, but still the main zero-click defence.
- **Applicability:** Very high — SIWES queries are textbook snippet queries ("how much is SIWES allowance", "how long is SIWES", "how to fill SIWES logbook"). Tables for allowance/duration, numbered lists for logbook/Form 8 steps, paragraph for definitions.
- **Content gaps / actions:**
  - Rewrite the first answer block of allowance/duration/logbook/defence guides to a standalone 40–60 words naming the subject in sentence 1 (no "It is…").
  - Add a real table (duration × institution × allowance) and real numbered lists in HTML — not text that looks like a list.
  - Collect live PAA questions for the 6 core intents, add the missing ones as H3s. Re-check monthly; PAA sets drift.

## 4. How to find striking-distance queries in Search Console
- **URL:** https://www.rankmysite.app/blog/striking-distance-queries
- **Rules:**
  - Striking distance = position 4–20: already shown, below the click zone. Positions 1–3 already win; past 20 a refresh rarely reaches page 1.
  - Method: Performance → Search results, last 28 days (equal weekdays), all 4 metrics on, export Queries; keep position 4–20, ≥30 impressions/28 days, exclude brand. Note: rare queries are hidden from the table; position is an average.
  - Rank by estimated gain: (expected CTR at realistic target − current CTR) × impressions. Realistic target ≈ halfway to top, never above 3. Reference CTR curve (Sistrix): P1 28.5%, P2 15.7%, P3 11%, P5 7.2%, P10 2.5%.
  - Fix order (from companion guides): cover the query on the page with a heading, fix title tag (query near front), add 3–5 internal links from trafficked pages with descriptive anchors, match what ranks above. Check cannibalisation first if several URLs share a query — then consolidate, don't optimise.
  - CTR-only fix: high impressions + low CTR at a decent position = title/meta problem, not content problem.
- **Applicability:** Not yet — SIWESPath has ~1 week of data and "Performance no data yet" as of 26 Dec. This becomes the core workflow from ~Feb 2027, monthly. Lower the impression floor to ~10–20 while the site is small.
- **Content gaps / actions:**
  - Build the sheet now (template with CTR curve + gain formula) so the first real run is 15 minutes.
  - Title/meta pass on guides *before* data arrives: query phrase first, specific promise, year only where genuinely updated ("2026/2027" on allowance/letters), no clickbait that mismatches the page.
  - Internal-link rule: every guide links to 3–5 siblings + the relevant tool (logbook guide → digital logbook, letter guide → application toolkit, allowance → placements).

## 5. Refresh and prune old content for SEO
- **URL:** https://wpsupport.io/knowledge/content/refresh-and-prune-old-content/
- **Rules:**
  - Audit: export every page with 12 months Search Console (clicks, impressions, position, top query), analytics, backlinks, age, topic overlap. Reuse the sheet quarterly.
  - Decide per page: **Refresh** (ranks but dated/thin) · **Merge** (several weak pages, one topic → strongest survives, redirect rest) · **Redirect** (no value, some links) · **Delete 410 / noindex** (no value, no links, no business use).
  - Refresh without losing what works: keep URL, keep title/H1 close if ranking, read top 5 results for what's missing, update facts/screenshots, short answer first, FAQ from Search Console queries, internal links both ways, honest updated date (never bump for a typo).
  - Quarterly rhythm: refresh 5 biggest decliners, merge 1 overlapping group, prune what died. Cap new publishing until the library is healthy.
- **Applicability:** High, but inverted: SIWESPath's risk is not old content, it's **many new thin pages** (state/city + course placement pages) diluting quality signals before any of them rank. Apply the merge/prune lens at 90 days with real impression data.
- **Content gaps / actions:**
  - At day 90: any state page with 0 impressions and no unique companies → merge into a regional hub or noindex; keep only pages with real, named, course-relevant employers.
  - Cannibalisation check: application letter vs introduction letter vs acceptance letter vs CV — each must own a distinct intent in title/H1/first paragraph, cross-linked, not overlapping samples.
  - Refresh triggers specific to SIWES: new ITF allowance announcement, new academic session (letters/dates), Form 8/SCAF process changes. Date-stamp and update those first.

## 6. New website SEO: what to do in the first 90 days
- **URL:** https://serpkin.com/guides/new-website-seo
- **Rules:**
  - Timeline for a 10–60-page site with few links: first pages indexed **days to 2 weeks**; first impressions **within month 1, mostly brand, positions 50–100**; first page-one result and first non-brand clicks **2–4 months** (narrow queries); meaningful traffic **6–12 months**.
  - Google internal timings (Gary Illyes, Oct 2026): ~20h to discover a new URL, ~1 day sitemap processing, ~1.5h indexing end-to-end — with slow ends of "weeks or never", usually for quality reasons. Reference points, not promises.
  - Days 1–21: pages readable without JavaScript, fix crawl blockers, Search Console day one, submit sitemap. Days 22–60: a few substantial pages for narrow searches, one free tool if it fits, honest comparisons, 5–10 listings.
  - No official "sandbox", but new domains need time for systems to trust them; long-tail traction first, competitive terms 6–12+ months.
- **Applicability:** Direct. SIWESPath is ahead of schedule (indexed homepage/placements in week 1, sitemap success, guides live). The 17-route shell fix matters here: guides/app pages must render content without JS or they won't index — verify each guide's raw HTML contains the answer text.
- **Content gaps / actions:**
  - Set expectations in writing: no click judgement before ~Mar 2027; weekly checks = indexed count, impressions, queries appearing, average position trend.
  - Days 22–60 playbook fits perfectly: narrow pages = course-specific logbook/report examples; free tool = letter generator / allowance calculator / defence question generator; listings = directories already in motion (More Techies, Launching Next) + Nigerian student communities.
  - Request indexing sparingly (quota ~10–12/day/property per owner reports) for the 6 core intent guides first, not every state page.

## 7. SIWES / Internship Application Letter: Format + 3 Samples (competitor: letters intent)
- **URL:** https://www.careerpath.com.ng/guides/siwes-internship-application-letter-sample
- **Rules (what ranks):**
  - Format checklist first (address/date, company address, salutation, capitalised subject "APPLICATION FOR SIWES PLACEMENT"), then **3 full samples by course**: Mechanical Engineering (UNILAG, 6 months), Accounting (Kaduna Polytechnic ND II, 4 months), Computer Science (UNN, 300 level) — each with matric no., duration, start month, attached introduction letter + CV.
  - Competitors (monoed.africa) run *two* near-duplicate letter pages (application letter + request/placement letter) plus email format — intent splitting works in this niche.
  - Winning detail: named department, exact duration, start date, one proof-of-effort line (projects/coursework). Hosts read for dates, course, will-you-show-up.
- **Applicability:** SIWESPath already has application/introduction/acceptance letter guides. The gap is course-specific samples + a generator, which no competitor offers.
- **Content gaps / actions:**
  - Add samples per course cluster (Engineering, CS/IT, Accounting/Business, Sciences/Health, Architecture/QS) as sections or sub-pages, each copy-paste clean in a code/pre block with [brackets].
  - **Tool gap (biggest):** "SIWES letter generator" — form (name, school, course, level, company, duration, start) → formatted letter + email version + WhatsApp-short version. This is the linkable, bookmarkable asset.
  - Email-subject + attachment checklist section ("SIWES Placement Application – Computer Science Student"), and "what not to write" (another company's name left in, no dates).

## 8. How to Fill SIWES Log Book 2026: Daily Entries, Weekly Summary and Examples (competitor: logbook intent)
- **URL:** https://recruitmentalerts.com.ng/how-to-fill-siwes-log-book/
- **Rules (what ranks):**
  - Opens by killing confusion: **no single national logbook format** — issued per institution; follow your school where it differs. ITF requires recording all activities; book vetted/signed by institution supervisor, industry supervisor, ITF.
  - Method: front pages in week 1; daily entry answers 4 questions (task / what *you* did: observe-assist-perform / tools-process / what you learned); jotter daily → transfer neatly weekly; weekly summary = skills gained in 2–5 sentences, not a repeat; weekly supervisor signature, never bulk-sign at the end.
  - Worked examples by day (spreadsheet, backup, Word formatting) + "mistakes that cost marks". Course-specific variants rank too (imtcomputer.net Computer Science logbook+report+defence bundle).
- **Applicability:** SIWESPath has logbook sample + mistakes guides and, uniquely, a **digital logbook product**. Every logbook guide should funnel to it ("jot daily on your phone, export weekly").
- **Content gaps / actions:**
  - **Filled-week examples by course** (CS, Electrical, Mechanical, Accounting, Biochemistry/lab, Architecture): 5 daily entries + weekly summary each. This is the exact artefact students search for the night before signing.
  - "40–70 words per daily entry" formula + action-verb list (configured, calibrated, diagnosed) as a table — snippet/PAA bait.
  - Signature/stamp checklist + what to do if supervisor won't sign / you missed weeks (honest recovery, no backdating advice).
  - Report-from-logbook bridge section linking to report generator.

## 9. SIWES Allowance in Nigeria 2027 (competitor: allowance + duration + ITF intent)
- **URL:** https://techfaculty.ng/blog/siwes-allowance-nigeria-2026-itf-rates
- **Rules (what ranks):**
  - Short answer first: ITF pays **₦2,500/month**, ~**₦15,000 for 6 months** (university), ~**₦10,000 for 4 months** (polytechnic/COE), ~₦7,500 for 3 months. Paid **once, after** training, after school submits logbook + **ITF Form 8**; no fixed date, delays of many months common.
  - Evidence stack: ITF guidelines rate, supervisory allowance ₦250/student/month, ITF 2023 payouts (₦733m to 48,869 university students = ₦15,000 each) — the statistics+citation pattern from article 1, in the wild.
  - Trust move: published correction removing an unsourced ₦25,000–₦30,000/month claim. Employer allowance is separate (large firms reportedly ₦20k–₦80k+/month; many SMEs pay nothing).
  - Duration rules bundled in: 6 months university (end of 200/300/400 level), 4 months ND polytechnic, 24 weeks continuous, one establishment (FUNAAB FAQ corroborates ₦15,000/₦10,000 and Form 08 verification from Jos HQ).
- **Applicability:** SIWESPath has allowance + duration + Form 8 guides — merge the evidence standard: sourced rate, payout maths, correction honesty, employer-vs-ITF split. This cluster is the most snippet/AI-citation-prone on the site.
- **Content gaps / actions:**
  - **Allowance calculator** (duration × institution type → ITF total + realistic budget: transport/feeding in Lagos/Abuja/PH) — tool + table snippet in one.
  - "Why haven't I been paid?" tracker-style guide: Form 8 → school collation → ITF verification → e-payment, where delays happen, what to check (bank details on file, SCAF), scam warning (never send bank details to "ITF agents"; only siwes.itf.gov.ng).
  - Employer allowance by sector table (labelled reported/indicative, dated) — high search demand, competitors' figures are unsourced; beat them with sourcing + date.
  - ITF registration walkthrough (portal account, SCAF commencement, approved disciplines) with screenshots — procedural intent competitors cover thinly.

## 10. How to write a SIWES report and prepare for your defence (competitor: defence intent)
- **URL:** https://www.huddle.ng/guides/how-to-write-a-siwes-report
- **Rules (what ranks):**
  - Defence = brief presentation (8–10 slides: organisation, unit, main work with photo/diagram each, challenges, recommendations) + panel questions. Format varies by department — check time/slides expected.
  - Most-asked questions list: what the organisation does / your unit; walk through one task step by step; explain a tool/term/diagram in your report; relation to your course; biggest problem + response; what you'd do differently.
  - Grading context (monoed.africa): logbook 30–40%, report 30–40%, defence 20–40% (some schools, e.g. BUK, no oral defence). Examiners test: did you do it, do you understand why, can you connect it to coursework. Course-specific question banks rank (lab: Widal test, serum vs plasma; CS: normalisation, MySQL vs PostgreSQL).
- **Applicability:** SIWESPath has defence questions + report guides and a report generator. Gap = rehearsal tool + course banks + slide template.
- **Content gaps / actions:**
  - **Defence prep tool:** paste logbook/report highlights → generated likely questions + 2-minute summary script. Directly extends the existing logbook/report products; competitors (lynktern.pro) already market exactly this.
  - Course-specific question banks (CS/IT, Engineering, Lab Sciences, Accounting, Architecture/QS) with model answer *structure*, not scripts to memorise.
  - Downloadable 8–10 slide outline/template + "bring on the day" checklist (signed logbook, report copies, forms).
  - Viva vs presentation vs no-defence explainer by institution type — PAA material.

---

## Synthesis: SIWES intent map — what ranks, what SIWESPath should own

| Intent | Query shape | Winning format | Competitor proof | SIWESPath move |
|---|---|---|---|---|
| Letters | "SIWES application letter sample" | Format + 3 course samples, copy-paste | careerpath.com.ng, monoed.africa (×2 pages) | Course samples + **letter generator** |
| Logbook | "how to fill SIWES logbook" | Daily 4-question method, filled week, weekly signing | recruitmentalerts.com.ng, siwes.ng | Filled weeks by course + **digital logbook** funnel |
| Allowance | "how much is SIWES allowance" | ₦2,500/mo table, paid after Form 8, sourced | techfaculty.ng, monoed.africa | Sourced table + **calculator** + unpaid guide |
| Duration | "how many months is SIWES" | 6 mo uni / 4 mo poly table, 24 weeks | accountants.ng, FUNAAB FAQ | One canonical table, linked everywhere |
| Defence | "SIWES defence questions" | Question list + slide outline + grading split | huddle.ng, siwes.ng, lynktern.pro | Course banks + **question generator** |
| ITF | "ITF Form 8 / SCAF / registration" | Step list, portal, documents, scam warning | nounupdate.com, sitsng.com | Screenshot walkthrough, siwes.itf.gov.ng only |
| Placement | "companies that accept SIWES students in X" | Named companies by city/course | SIWESPath's own state pages | Keep only pages with real named employers; merge rest |

**Nigerian student search behaviour (inferred from what ranks):** mobile-first, artefact-first ("sample", "format", "how to fill", "how much"), deadline-driven (letter before placement, logbook before signing, defence before panel, allowance after finishing), and distrustful of vague advice — pages that state exact figures, exact durations and exact documents with sources win. Short, scannable, copy-pasteable beats long-form. WhatsApp-shareable assets (generator output, checklist, table screenshot) will travel further than articles.

## Prioritised actions from this batch
1. **Answer-first pass** on the 6 core guides: 40–60-word standalone answer, table/list where Google shows one, sourced fact block, last-reviewed date. (Articles 1–3, 9)
2. **Verify robots.txt** allows OAI-SearchBot, PerplexityBot, Claude-SearchBot, Googlebot; leave llms.txt as-is. (1–2)
3. **Build one tool**: letter generator first (highest intent, clearest gap), then allowance calculator, then defence question generator. (7, 9, 10)
4. **Filled logbook weeks by course** (6 courses) linked to digital logbook. (8)
5. **Search Console routine**: weekly indexed/impressions check now; striking-distance sheet ready for Feb 2027; title/meta pass before data arrives. (4, 6)
6. **Day-90 prune/merge audit** of state/course pages with impression data; cannibalisation check across letter guides. (5)
7. **Expectations**: brand impressions month 1, non-brand clicks month 2–4, meaningful traffic month 6–12. Do not churn strategy on week-2 click data. (6)


---

# Implemented checklist (50-article batch, 27 Dec 2026)

Already live before this batch: 74 guides (36 states + FCT, courses, documents), canonical/OG/Twitter, Article/Breadcrumb/FAQ schema, bylines, hub-spoke internal links, sitemap lastmod, llms.txt, IndexNow, Search Console, Bing Webmaster, Vercel analytics, private-route robots/noindex, titles/descriptions within limits.

New in this batch:
- 6 intent guides: email application sample, when to start applying, placement interview questions, first week of SIWES, application no-reply follow-up, presentation slides outline. Answer-first lede, key-facts box, table/list formats, visible FAQ, share links, related guides, CTA.
- Demo watch page /demo with VideoObject schema, embed, transcript summary; video entry in sitemap.
- Sitemap cleaned: priority/changefreq removed (Google ignores them), 92 URLs.
- robots.txt explicit allow for OAI-SearchBot, PerplexityBot, Claude-SearchBot, Googlebot, Bingbot with private routes still disallowed.
- Core guides (what-is, how-to-find, allowance, logbook sample, application letter, defence): key facts and sources block, ITF source link, last reviewed date, AI drafting disclosure, error-report contact, share links.
- Homepage lang en-NG copied to all 17 route shells. No hreflang (single Nigerian English version, correct per Google localized-versions doc).
- llms.txt updated with new guides and demo. Guides index links all new pages.
- Tests updated: guide count 80+, demo/video sitemap, AI crawlers, clean sitemap, en-NG.

# Backlink opportunities (free, earned only)
Pending Fawaz go-ahead / personal account: Product Hunt, Peerlist, Indie Hackers, LaunchPad.ng launch, university SIWES resource pages outreach, Nigerian student blogs (Myschool, NGscholars, Nigerian Scholars) contributed guides, broken-link replacement outreach.
Already done earlier: More Techies Discover submitted, Launching Next queued. Blocked until custom domain: SaaSHub, AlternativeTo, BetaList (paid/subdomain rejection).
No directory submission made in this batch because the remaining ones need an account in Fawaz name.
Avoid: bought links, reciprocal link schemes, fake reviews/listings, vote manipulation, Google Business Profile (no premises).

# Skipped and why
- Blog subdomain: splits authority, needs custom domain/DNS.
- hreflang: one locale only.
- More state/course permutations: scaled-content/doorway risk; quality threshold instead.
- Self-host hero images: snapshot push is text only, binary cannot ship this route.
- FAQ/HowTo rich results: Google ended them; visible FAQs kept for extraction, no new expectation.
- Letter generator/allowance calculator tools: strong next build, separate product batch.
- Custom .ng domain: best long-term Nigeria signal, needs Fawaz purchase decision.

# Honest timeline
Indexed in days to 2 weeks, brand impressions month 1, first non-brand clicks typically 2 to 4 months, meaningful traffic 6 to 12 months for a new subdomain site. Judge impressions/indexed count weekly, clicks from about Mar 2027. Ranking needs earned mentions and time; no tactic guarantees position.
