# SIWESPath SEO research: 10 articles read 27 Dec 2026

Goal: rank for SIWES placement keywords in Nigeria, city and course searches, logbook and report searches. No spam, no bought links, no fake stats.

## Articles read

1. Google Search Central, SEO Starter Guide. https://developers.google.com/search/docs/fundamentals/seo-starter-guide
Rules: no ranking secret. Helpful people-first content wins. Unique descriptive titles, meta descriptions, descriptive URLs, canonical for duplicates, internal links with descriptive anchor text, alt text, sitemap, promotion, wait weeks to judge impact. Meta keywords unused, keyword stuffing is spam, subdomain vs subdirectory is a business choice.

2. Google Search Central, SEO Guide for Web Developers. https://developers.google.com/search/docs/fundamentals/get-started-developers
Rules: crawlable a href links, every page linked from another findable page, sitemap, semantic HTML, text visible in DOM not only JavaScript or CSS, unique title and description per page, robots and noindex control, structured data for rich results, secure fast accessible mobile.

3. Ahrefs, Internal Links for SEO. https://ahrefs.com/blog/internal-links-for-seo/
Rules: internal links help discovery, context through anchor text, and PageRank flow. Pyramid structure, every page within 3 clicks of homepage, topic clusters, link to pages you care about, descriptive varied anchors, important links early in main content, 3 to 5 contextual links per article, breadcrumbs, related content sections, audit regularly.

4. Ahrefs, On-Page SEO Checklist. https://ahrefs.com/blog/on-page-seo-checklist/
Rules: short descriptive URL with target keyword, compelling title and meta, title in one H1, get to point fast, descriptive subheadings, match search intent, cover topic in full, information gain, show experience and expertise, readability, Core Web Vitals, featured snippet answers, optimized images, internal links both ways, external resources, schema.

5. Ahrefs, How to Rank Higher on Google. https://ahrefs.com/blog/how-to-rank-higher-on-google/
Rules: choose one keyword per page, match intent type format angle, cover subtopics, update stale pages, on-page basics, internal links, merge similar pages instead of cannibalising, earn backlinks, track rankings, repeat.

6. Backlinko, Complete SEO Checklist. https://backlinko.com/seo-checklist
Rules: Search Console, Bing Webmaster, analytics, KPIs, competitor gaps, long tail and question keywords, low competition first for new sites, keyword in URL, clean URL, front-load keyword in title, title modifiers, keyword in first 150 words naturally, scannable headings, image filename and alt, internal links, technical health, AI search visibility.

7. E-E-A-T in SEO Explained. https://drbseo.com/eeat-seo/
Rules: E-E-A-T is not a score. Show real author name and honest bio, about and contact pages, real experience and specific detail, cite original sources, earn mentions honestly, no bought links, HTTPS, working contact, privacy policy, no placeholder or broken pages.

8. How to Build Topical Authority. https://www.thechalklabs.com/ai-seo/how-to/build-topical-authority
Rules: one narrow subject, collect real questions in user words, one page per intent, hub links to every spoke, spokes link to hub and 2 to 3 siblings, answer first, original value per page, audit overlap quarterly, do not mass produce near duplicates, scaled content abuse risk.

9. Core Web Vitals in 2026. https://rgdev.studio/resources/blog/core-web-vitals-2026/
Rules: LCP 2.5s or less, INP 200ms or less, CLS 0.1 or less at 75th percentile. Hero image discoverable in HTML, fetchpriority high, never lazy load LCP image, compress and resize images, width and height to stop layout shift, defer heavy JavaScript, reserve space for late content.

10. IndexNow Explained. https://starwalkin.net/postpilot/resources/indexnow-guide/
Rules: free protocol, key file at root, ping Bing Yandex Seznam Naver when URLs change, Google does not participate, submit canonical live URLs only, one ping per publish or meaningful update, no guarantee of indexing.

## Keyword map for SIWESPath

- Homepage: SIWES placement Nigeria, find SIWES placements.
- Placements: SIWES placements, companies accepting SIWES students.
- City guides: SIWES placement in Lagos, Abuja, Kaduna, Ibadan, Port Harcourt, Enugu, Kano, Benin City, Ilorin, Abeokuta, Akure.
- Course guides: SIWES placement for computer science, engineering, accounting and each course page.
- Documents: SIWES application letter, introduction letter, acceptance letter, logbook sample, report sample, CV sample.
- Process: what is SIWES, how to find SIWES placement, ITF allowance, duration, defence questions.

## Implemented 27 Dec 2026

- Every guide: visible breadcrumb, BreadcrumbList schema, author byline Fawaz Ibrahim, updated date, Article author Person and dateModified, Twitter card title description image, article modified time.
- Homepage: meta keywords removed, author updated, Organization founder contact and sameAs, WebSite SearchAction to placements search, Twitter image.
- Sitemap lastmod on all 85 URLs (74 guides, 36 states + FCT).
- llms.txt with main pages and all 74 guides for AI crawlers.
- IndexNow key file at root, ping after deploy.
- Already present and verified: canonical, OG, FAQ and Article schema, internal related links, CTA, robots, favicons, manifest, image alt width height fetchpriority lazy below fold.

## Skipped and why

- Blog subdomain: splits authority, needs DNS and custom domain, guides path already indexed.
- Bought links, fake reviews, fake stats: spam and trust risk.
- Self-host hero images: snapshot push is text only, binary images cannot ship this route. Hero already has dimensions, eager fetchpriority high, preload, alt. Below fold image lazy.
- SearchAction only added because placements search parameter really works.
- Bing Webmaster done 27 Dec (imported from Search Console, sitemap processing). Vercel Web Analytics script added to all pages, privacy page updated; dashboard enable may still be needed in Vercel project settings.

## Full audit 27 Dec 2026
- Titles shortened to 65 chars or less, descriptions 110 to 165 chars, all 74 guides plus home/privacy/terms, test enforced.
- Privacy/terms WebPage schema and fuller descriptions. Logo width/height for CLS.
- Private routes: robots disallow plus app.js noindex,nofollow per route.
- Vercel Web Analytics cookieless script on every page.
- Tests 59/59.
