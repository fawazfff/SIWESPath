# SIWESPath: Web performance and engineering notes

This guide summarises 20 engineering articles, platform guides and case studies, then translates their lessons into practical decisions for SIWESPath.

The goal is a site that feels quick on ordinary Android and iPhone devices, works on inconsistent mobile networks, stays understandable as the code and data grow, and remains safe for students' private records.

## The main lessons

### 1. Measure the experience users actually get

Use the Core Web Vitals as the starting point:

- **Largest Contentful Paint (LCP):** target 2.5 seconds or less.
- **Interaction to Next Paint (INP):** target 200 milliseconds or less.
- **Cumulative Layout Shift (CLS):** target 0.1 or less.

These are targets for the 75th percentile of real visits, not promises about every visit. A fast laptop test does not prove that a low-cost Android phone on a weak connection is fast. Combine lab tests with field data, segment mobile and desktop, and compare releases over time.

**SIWESPath decision:** keep the homepage light and measure the authenticated experience separately. We have not yet collected a reliable mobile field baseline, so no performance score or time improvement is claimed in this release.

### 2. Make the first screen cheap to render

The browser can only prioritise important content early when it can discover that content early. Put the main image in the initial HTML, give it dimensions, and use high fetch priority for the actual hero image. Do not lazy-load the image that determines LCP. Lazy-load images that are genuinely below the fold.

Keep critical CSS small. Avoid loading large application bundles, SDKs, fonts or third-party scripts on pages that do not use them. A public visitor should not have to download account and database code just to read the homepage.

**SIWESPath decision:** the public pages remain static HTML/CSS. The Supabase application bundle is loaded only on app routes, or when a returning signed-in student opens the dashboard. The homepage hero image is preloaded; lower-page imagery is lazy-loaded and has explicit dimensions.

### 3. Treat JavaScript as a cost

Every script costs network transfer, parsing, compilation and execution. That cost is more noticeable on lower-powered phones. Load code only where it is required, split code by route or feature, avoid unnecessary dependencies, and keep event handlers small.

Large tasks on the main thread make buttons and forms feel unresponsive even when the network is fast. Do expensive work later, break it into smaller pieces, and avoid rendering hundreds of large rows at once.

**SIWESPath decision:** preserve the existing static-site architecture rather than adding a framework or microfrontend system without evidence that it is needed. The app is small enough that simple route-level loading and smaller database responses are easier to maintain.

### 4. Make data access predictable as the database grows

A directory should not download every row before it can show its first results. Select only the fields needed on that screen, filter irrelevant rows on the server, return a small first batch, and request more only when the student asks.

Use stable cursor/keyset pagination for long lists. The cursor should contain the sort values and a unique tie-breaker so equal dates or names do not cause duplicate or missing records. Offset pagination gets progressively more expensive at deeper pages because the database still has to skip preceding rows.

Do not fetch an entire table just to display a count. Ask the database for a count without downloading the rows.

**SIWESPath decision:** placements and employer records now load in batches of 25 with keyset cursors. The eligibility comparison list also loads gradually. The dashboard asks Supabase for exact counts rather than pulling every placement record into the browser. Search and filters apply to records currently loaded; the page tells students when more records are available.

### 5. Keep private data private while caching public content

Static assets such as versioned JavaScript, CSS, icons and public images can usually be cached aggressively when their filenames change with their contents. Public pages can be cached when their responses are truly the same for everyone.

Student profiles, applications, logbooks, reports and authenticated API responses are different. Never put a student's private response in a shared public cache. Choose cache headers intentionally, and make the public/private boundary explicit.

**SIWESPath decision:** do not add public caching to the AI endpoint or authenticated student data. It already returns `Cache-Control: no-store`. Any future cache work must be limited to public, identical-for-everyone resources, with cache invalidation considered before adding it.

### 6. Avoid layout jumps and keep controls usable

Images, embeds and other media should reserve their space before they load. Fonts should be selected and delivered so text does not flash or reflow unnecessarily. Do not make content depend on hover because mobile users do not have a hover pointer.

Forms need visible labels, clear error messages, sensible input types and controls that are easy to tap. Maintain readable text and visible keyboard focus. Accessibility improves reliability for everyone, not only people using assistive technology.

**SIWESPath decision:** existing mobile rules keep form controls at 16px to avoid iOS zoom, use larger touch areas and keep text readable. Preserve these rules as features are added.

### 7. Keep the architecture proportional to the product

Large engineering organisations use different patterns because they solve different problems. Microfrontends can help independently deployed teams coordinate a very large product, but they also add deployment, integration and runtime complexity. Incremental static regeneration is useful for framework-based sites with frequently refreshed content, but it is not automatically a reason to migrate a small static app.

Build reusable parts where they reduce duplication. Keep boundaries clear between public content, authenticated student features and server-side AI work. Add infrastructure when traffic, team size or reliability requirements justify it.

**SIWESPath decision:** no framework migration, microfrontends, service workers, or new third-party analytics were added as part of this performance pass. The next step is to measure real traffic and identify the next bottleneck before choosing more infrastructure.

## What changed in this performance pass

- Public visitors no longer download the Supabase application bundle simply to browse the public website.
- The homepage hero image is prioritised; lower-page imagery is deferred and has explicit dimensions.
- The public placements page and employer directory fetch 25 records at a time with keyset cursors.
- The eligibility comparison list fetches more opportunities only when requested.
- The student dashboard uses database-side count queries rather than downloading the entire placements table.
- Regression tests check the inline scripts, cursor pagination and dashboard query shape.
- The existing mobile type-size and touch-target rules are retained.

The first implementation is available in the pull request below. It is not yet a real-device performance benchmark. The preview deployment building successfully only confirms the build completed; it does not prove all user flows work on every mobile browser.

## Practical performance checklist

Before each significant release:

1. Test the homepage and authenticated routes separately.
2. Run Lighthouse or PageSpeed with mobile settings, then inspect the page in Chrome DevTools Performance.
3. Check LCP, INP and CLS instead of focusing on a single Lighthouse score.
4. Test on a real, lower-powered Android phone and an iPhone, preferably on mobile data.
5. Inspect network requests. Confirm public pages do not load the Supabase SDK, and large directories do not request every row at once.
6. Test search, filters, load-more, sign-in, save-to-applications, logbook saving and report drafting.
7. Check accessibility: keyboard navigation, visible focus, form labels, input zoom, contrast and reduced motion.
8. Review Vercel runtime logs and Supabase database performance. Add indexes only when query plans and real usage justify them.
9. Keep user-specific data out of shared caches. Review RLS policies whenever data access changes.
10. Compare field metrics before and after a release. A passing build is not a performance measurement.

## The 20 sources

Each source below contributed a specific engineering practice to the guidance above.

1. [Optimize Largest Contentful Paint — web.dev](https://web.dev/articles/optimize-lcp). Prioritise the actual LCP resource, make it discoverable early, and avoid delaying it behind JavaScript.
2. [Optimize Cumulative Layout Shift — web.dev](https://web.dev/articles/optimize-cls). Reserve space for images and dynamic content so the page does not jump while loading.
3. [Optimize Interaction to Next Paint — web.dev](https://web.dev/articles/optimize-inp). Keep interactions responsive by limiting long main-thread work and splitting expensive tasks.
4. [CSS for Web Vitals — web.dev](https://web.dev/articles/css-web-vitals). Understand how CSS affects rendering, layout stability and interaction latency.
5. [Browser-level image lazy loading for the web — web.dev](https://web.dev/articles/browser-level-image-lazy-loading). Defer off-screen images, but do not lazy-load the LCP image.
6. [Best practices for fonts — web.dev](https://web.dev/articles/font-best-practices). Use efficient font loading and sensible fallbacks to reduce blocking and layout changes.
7. [Reduce JavaScript payloads with code splitting — web.dev](https://web.dev/articles/reduce-javascript-payloads-with-code-splitting). Deliver only the JavaScript required for the current route or feature.
8. [Render-blocking requests — Chrome for Developers](https://developer.chrome.com/docs/performance/insights/render-blocking). Identify resources that delay the first useful render and remove unnecessary blockers.
9. [Performance panel: Analyze your website's performance — Chrome for Developers](https://developer.chrome.com/docs/devtools/performance/overview). Use traces to identify where time is spent in loading, scripting, rendering and interactions.
10. [How Vercel adopted microfrontends — Vercel](https://vercel.com/blog/how-vercel-adopted-microfrontends). Learn why independent teams and deployments can justify microfrontends, and why the pattern is not free.
11. [Incremental Static Regeneration — Vercel](https://vercel.com/docs/incremental-static-regeneration). Understand how framework-rendered content can refresh without rebuilding an entire site.
12. [Simplifying runtime caching on Vercel — Vercel](https://vercel.com/blog/simplifying-runtime-caching-on-vercel). Treat runtime caching as an explicit consistency and invalidation decision, not a blanket speed switch.
13. [Extra Space Storage's build times became 17x faster with Vercel — Vercel customer story](https://vercel.com/customers/extra-space-storages-build-times-became-17x-faster-with-vercel). Learn how build architecture and deployment workflows can matter as a site and team scale.
14. [Default Cache Behavior — Cloudflare](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/). Understand what is cached by default and why cache rules need to match the content being served.
15. [Building Automatic Platform Optimization for WordPress using Cloudflare Workers — Cloudflare](https://blog.cloudflare.com/building-automatic-platform-optimization-for-wordpress-using-cloudflare-workers/). See how edge caching and worker logic can reduce origin work for public content.
16. [The Shopify platform: Performance — Shopify developers](https://shopify.dev/docs/storefronts/themes/best-practices/performance/platform). Apply platform-level performance practices to image delivery, theme code and storefront loading.
17. [Mobius: Adopting JSX While Prioritizing User Experience — Etsy Code as Craft](https://www.etsy.com/codeascraft/mobius-adopting-jsx-while-prioritizing-user-experience). Consider how teams can modernise their implementation without abandoning the user's experience during migration.
18. [Atlassian's Cloud Engineering Overview — Atlassian](https://www.atlassian.com/blog/how-we-build/cloud-overview). Learn how large products organise cloud engineering, shared capabilities and operational practices.
19. [Accessibility for forms — web.dev](https://web.dev/learn/forms/accessibility). Make forms easier to understand and use with accessible labels, instructions and validation.
20. [Debug performance in the field — web.dev](https://web.dev/articles/debug-performance-in-the-field). Use real-user data to understand conditions that lab tests do not reproduce.

## Further reading for database pagination

- [Supabase: Pagination](https://supabase.com/docs/guides/database/pagination)
- [PostgREST: URL grammar and filter syntax](https://postgrest.org/en/stable/references/api/url_grammar.html)
- [PostgreSQL: Indexes](https://www.postgresql.org/docs/current/indexes.html)

The core principle is simple: make the common path light, fetch only what the current screen needs, preserve clear boundaries around student data, and measure real devices before making bigger architectural changes.
