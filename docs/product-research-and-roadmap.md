# SIWESPath product and engineering research

**Research set:** 50 distinct product, engineering, job-platform, search, accessibility, security, privacy and candidate-guidance resources.  
**Reviewed:** 23 December 2026  
**Scope:** Nigerian SIWES / industrial training discovery, application preparation, student workflow, source automation and trust.

## What the research says

The important lesson across job platforms, search engines and engineering teams is that a useful directory is a system, not simply a long list of links.

For SIWESPath, that means:

1. **Find every relevant record, not just the rows currently loaded in the browser.** Search and filter on the database, rank useful matches, and paginate consistently.
2. **Make recommendations explainable.** Tell a student why an opportunity is relevant, using course and location information they gave SIWESPath. Let them change those preferences.
3. **Automate collection, not trust.** Use documented employer feeds and explicitly permitted RSS feeds. Record the original listing, source and publication date. Keep newly found opportunities in a review queue by default.
4. **Keep freshness visible.** Expire a listing when its deadline passes. For complete employer feeds, require repeated successful snapshots before treating a missing job as closed. A partial RSS feed is not evidence that an old listing disappeared.
5. **Keep each student’s workspace private.** Saved searches and notifications belong to one account. Source management, approval and publication are administrator-only.
6. **Make applications easier to complete.** Provide specific, editable messages and checklists. Do not claim a vacancy is open when the employer has not confirmed it, and do not promise acceptance.
7. **Protect candidates from scams and unnecessary data collection.** Preserve the official source link, show clear provenance and never request payment or sensitive information to “secure” a placement.

## Changes implemented in this upgrade

### Opportunity discovery

- Replaced browser-only filtering of the first loaded records with PostgreSQL full-text search and server-side pagination across the full opportunity and employer datasets.
- Added filters for location and course / discipline.
- Ranked listings using the student's course and preferred/current state and displayed the reasons for a match.
- Added saved searches and private in-app notifications for newly imported opportunities matching those searches.
- Kept employer directory leads separate from published openings, so an organisation contact is not misrepresented as a vacancy.
- Added original-source links, application links, deadlines and source-check dates to listing cards.

### Automated source collection

The new Supabase Edge Function named **sync-opportunities** supports:

- Greenhouse public Job Board feeds.
- Lever public Postings feeds.
- Ashby public Job Postings feeds.
- RSS / Atom feeds that SIWESPath is authorised to republish.

A scheduled Supabase Cron task invokes the worker daily at **08:00 Africa/Lagos time**. It uses Supabase Vault for its URL and secret token. The raw scheduled token is not available to the browser; only its SHA-256 hash is held in the restricted database table.

The worker:

- Selects only sources explicitly marked as authorised for republication.
- Filters for SIWES, student placement, internship and industrial training roles in Nigeria / the configured Nigerian location scope.
- Keeps the original listing and application URLs.
- Removes HTML and limits feed size, timeouts and job counts.
- Uses source identifiers for idempotent batch upserts.
- Logs source runs and their fetched / added / updated / skipped / expired counts.
- Keeps new records in **needs_review** by default.
- Allows automatic publication only when an administrator records republication permission and explicitly enables auto-publishing for that source.
- Does not auto-expire records from RSS / Atom feeds because these may be partial.
- Requires two complete source snapshots without a job before automatically closing a feed-imported listing.
- Does not fabricate employer contact details.

**Important limitation:** these are employer-specific public feeds, not a global vacancy feed. SIWESPath still needs a curated list of organisations that use these platforms. Workable and SmartRecruiters access may require employer-side API credentials or customer authorisation. Some third-party feeds prohibit redistribution or impose special attribution rules. Do not add a source until its current terms and permission have been checked.

### Administrator workspace

The signed-in administrator can open **/admin/opportunities** to:

- Add and activate source feeds.
- Record whether republication is authorised.
- Choose manual review or permitted auto-publication for each source.
- Run a source sync immediately.
- Review discovered / student-submitted records and approve, reject or close them.
- See recent ingestion runs and errors.

Normal student accounts cannot view this workspace or manage sources. Publishing decisions run through a server-side Edge Function after an admin membership check.

### Student workspace

- Recommendations now appear on the dashboard, with the course/location reasons shown.
- Saved searches are visible from the dashboard.
- In-app opportunity alerts can be marked as read.
- The placement page supports broad search, course and state filters, employer contact leads, search pagination and a save-search action.

## Research references: 50 distinct resources

The notes below are concise takeaways for this product. They are not copied source text.

### Opportunity sources, feeds and publishing rules

1. [Supabase: Scheduling Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions)  
   Use Cron plus pg_net to run a scheduled Edge Function. Supabase recommends storing invocation credentials in Vault. This informed the daily source sync and secret handling.

2. [Supabase: Cron](https://supabase.com/docs/guides/cron)  
   Describes the Postgres job scheduler, SQL scheduling and run monitoring. Useful for repeatable source checks without keeping a server running.

3. [Greenhouse: Job Board API](https://docs.greenhouse.io/job-board)  
   Provides employer-specific published job board data, locations and application destinations. SIWESPath uses the public job-board endpoint, not candidate or private recruiting records.

4. [Lever: Postings API](https://github.com/lever/postings-api/blob/master/README.md)  
   Documents public job postings and their hosted / application URLs. It is a source connector, not a universal index of all Lever employers.

5. [Ashby: Public Job Postings API](https://developers.ashbyhq.com/docs/public-job-posting-api)  
   Exposes an organisation's currently published listings, locations and public descriptions. The isListed field is important when deciding which listings are public.

6. [SmartRecruiters: Posting API](https://developers.smartrecruiters.com/docs/posting-api)  
   Shows how customers can build their own careers pages and search/filter their postings. Access and customer permissions must be established before integrating an employer.

7. [Workable: Using the API to create a careers page](https://help.workable.com/hc/en-us/articles/115012771647-Using-the-Workable-API-to-create-a-careers-page)  
   Workable can expose a company's published jobs to its own careers page. The integration is employer-side and may require credentials; it is not treated as anonymous bulk access.

8. [Remotive: Public RSS Feed](https://remotive.com/remote-jobs/rss-feed)  
   Its feed rules require attribution and links to Remotive and explicitly restrict submission to third-party job sites. Do not ingest it into SIWESPath without separate permission.

9. [Adzuna: Search API](https://developer.adzuna.com/docs/search)  
   Documents job-ad search and its response fields. A future integration needs an app ID / key and confirmation that the desired country endpoint is supported.

10. [Google Search Central: JobPosting structured data](https://developers.google.com/search/docs/appearance/structured-data/job-posting)  
    Explains the requirements for individual job posting pages and how to mark remote / location-specific roles. It also matters for removing or updating expired roles.

11. [Google Search Central: Indexing API Quickstart](https://developers.google.com/search/apis/indexing-api/v3/quickstart)  
    Allows eligible job-posting pages to notify Google when added or removed. It is not a general-purpose indexing shortcut; SIWESPath needs compliant, crawlable individual job pages first.

12. [Google Search Central: Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)  
    A clean sitemap helps discovery of crawlable listing pages. When SIWESPath has server-rendered job detail pages, the sitemap should include canonical URLs and meaningful last-modified dates.

### Database search, indexing, privacy and background work

13. [Supabase: Full Text Search](https://supabase.com/docs/guides/database/full-text-search)  
    Supports indexed database-wide text search. This informed generated tsvector columns and the GIN indexes used by the search RPCs.

14. [Supabase: Managing Postgres Indexes](https://supabase.com/docs/guides/database/postgres/indexes)  
    Indexes speed up common filters and ordering but have write and storage costs. Add indexes to measured access patterns, not every field.

15. [PostgreSQL: GIN Indexes](https://www.postgresql.org/docs/current/gin.html)  
    Explains inverted indexes suitable for multi-value and full-text search. SIWESPath uses GIN for its generated search documents.

16. [PostgreSQL: pg_trgm](https://www.postgresql.org/docs/current/pgtrgm.html)  
    Provides trigram similarity and typo-tolerant text matching. This is a future improvement for misspelled employer names and role searches; it was not enabled in this release.

17. [PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)  
    Explains database-level row access control. Student-owned saved searches and notifications use RLS rather than relying on client-side filtering.

18. [Supabase: Database Webhooks](https://supabase.com/docs/guides/database/webhooks)  
    Shows how row changes can trigger asynchronous external work. Useful for future notification fan-out or integrations when synchronous request handling becomes limiting.

19. [Supabase: pg_net Async Networking](https://supabase.com/docs/guides/database/extensions/pg_net)  
    Describes asynchronous HTTP requests from Postgres. This is what makes the scheduled Edge Function invocation practical without holding up ordinary writes.

20. [Vercel: Queues Concepts](https://vercel.com/docs/queues/concepts)  
    Explains durable queueing and independent consumers. If source volume grows beyond simple scheduled batches, queued ingestion jobs are a sensible next step.

21. [Vercel: Workflows](https://vercel.com/docs/workflows)  
    Covers durable multi-step work, retries and resumability. A future document-review or employer verification workflow could use this if the current sync worker becomes too complex.

22. [Vercel: Functions](https://vercel.com/docs/functions)  
    Covers serverless request lifetimes and resource constraints. Feed parsing must stay bounded, timed out and batched rather than attempting unlimited imports in one request.

23. [Vercel: Running background workers](https://examples.vercel.com/kb/guide/background-workers-on-vercel)  
    Describes patterns for running work outside the immediate user request. The current daily sync is simpler and lives in Supabase; this is a reference for future queue consumers.

24. [GitHub: Rebuilding search for high availability](https://github.blog/engineering/architecture-optimization/how-we-rebuilt-the-search-architecture-for-high-availability-in-github-enterprise-server/)  
    Shows how search availability and failure isolation influence the architecture. SIWESPath starts with database search and should only add distributed search infrastructure when its volume justifies it.

25. [GitHub: The technology behind its new code search](https://github.blog/engineering/the-technology-behind-githubs-new-code-search/)  
    Explains indexing, sharding, query planning, incremental ingestion and consistency. The practical lesson here is to pre-index searchable text and keep ingestion separate from user queries.

26. [Netflix data observability: End-to-end quality at scale](https://www.astronomer.io/podcast/building-an-end-to-end-data-observability-system-at-netflix-with-joseph-machado/)  
    Discusses monitoring data pipelines, not merely whether a job completed. SIWESPath therefore records per-source run counts, errors and expiry outcomes.

### Search, relevance and candidate experience

27. [Indeed: Tips for using Indeed to find a job](https://www.indeed.com/career-advice/finding-a-job/indeed-tips)  
    Reinforces profile completeness, role relevance and applying to roles that match a candidate's experience. SIWESPath uses course and location as initial matching signals.

28. [Indeed: Getting better search results](https://www.indeed.com/career-advice/finding-a-job/tips-on-how-to-get-better-search-results-on-indeed.com)  
    Shows why search terms and filters should be easy to change. The new search keeps the query, location and course visible.

29. [Indeed: How job matching works](https://www.indeed.com/news/releases/how-indeed-job-matching-works)  
    Describes matching candidates and job attributes. SIWESPath uses a small, explainable rule-based match first instead of an opaque ML ranking.

30. [Nielsen Norman Group: Can users control and understand ML-driven UI?](https://www.nngroup.com/articles/machine-learning-ux/)  
    Recommends transparency and user control around machine-learning behaviour. Any future AI recommendations should show why a role is suggested and let students adjust their preferences.

31. [Nielsen Norman Group: Customization vs. Personalization](https://www.nngroup.com/articles/customization-personalization/)  
    Explains the difference between user-selected settings and system-generated personalisation. SIWESPath combines preferred location/course settings with visible relevance reasons.

32. [Nielsen Norman Group: Search, visible and simple](https://www.nngroup.com/articles/search-visible-and-simple/)  
    Recommends making search easy to find and simple to use. Search is a primary action on the placements page rather than a buried advanced filter.

### Form usability, speed and accessibility

33. [Baymard: Usability testing of inline form validation](https://baymard.com/research-articles/inline-form-validation)  
    Shows why validation messages should appear near the relevant field and help users recover. Apply and source forms should explain problems without clearing entered information.

34. [Baymard: Avoid extensive multi-column forms](https://baymard.com/research-articles/avoid-multi-column-forms)  
    Supports a straightforward, single-column flow for forms. Longer onboarding and employer source forms should be grouped into clear steps.

35. [Baymard: Adaptive validation error messages](https://baymard.com/research-articles/adaptive-validation-error-messages)  
    Encourages specific, contextual feedback rather than generic form errors. SIWESPath should tell a student what must be corrected and how.

36. [web.dev: Optimize Cumulative Layout Shift](https://web.dev/articles/optimize-cls)  
    Explains how late-loading content causes layout movement. Reserve image and result space, and avoid loading layouts that jump while search results arrive.

37. [web.dev: Web Vitals](https://web.dev/articles/vitals)  
    Defines real-user experience measurements such as LCP, INP and CLS. Lighthouse and field metrics should be measured on common phones before further performance work is claimed.

38. [W3C: Web Content Accessibility Guidelines 2.2](https://www.w3.org/TR/WCAG22/)  
    Covers keyboard interaction, focus, target size, contrast and accessible controls. SIWESPath should retain these checks across all new filters and dashboard interactions.

39. [MDN: Constraint Validation API](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation)  
    Documents native form validation and custom validity messages. Use browser validation for dates, URLs and required student fields before submitting.

40. [MDN: Client-side form validation](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation)  
    Explains how to make forms understandable and avoid invalid submissions. The browser should help, but server-side validation remains required.

### Security, candidate safety and privacy

41. [OWASP: Secure Code Review Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html)  
    Provides a practical review framework for trust boundaries, authorization and dangerous input. Source URLs, import credentials and admin actions need server-side validation.

42. [OWASP: Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)  
    Explains secure session handling. Student data and administrator access must be checked on every protected operation.

43. [Nigeria Data Protection Act 2023](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf)  
    Governs processing of personal information in Nigeria. Collect only what the SIWES workflow needs, explain why it is collected, and define retention and deletion procedures.

44. [FTC: That job-offer text is probably a scam](https://consumer.ftc.gov/consumer-alerts/2026/04/job-offer-text-probably-scam)  
    Warns about fake recruiters and unrealistic unsolicited offers. Students need reminders to verify employers through official channels and never pay to secure a placement.

45. [FTC: Job Scams](https://consumer.ftc.gov/articles/job-scams)  
    Explains common job scams that seek money or personal information. This supports visible anti-scam guidance on listings and in the application workflow.

46. [FTC: Look out for phony job postings](https://consumer.ftc.gov/consumer-alerts/2022/06/job-hunting-look-out-phony-job-postings)  
    Describes fake listings impersonating legitimate employers. SIWESPath should preserve original sources and review unfamiliar listings.

47. [Indeed Nigeria: Verify suspicious employer communication](https://ng.indeed.com/help/job-seekers/articles/360040122511-how-to-verify-suspicious-employer-communication?co=NG&hl=en)  
    Gives job seekers practical checks for recruiter messages. The platform should link to official company contact channels rather than unverified addresses.

48. [FTC: Job scammers are looking to hire you](https://consumer.ftc.gov/consumer-alerts/2025/07/job-scammers-are-looking-hire-you)  
    Highlights recruiter impersonation and requests for money or personal information. An anti-scam checklist should be part of student onboarding.

### Candidate applications and communication

49. [University of Pennsylvania: The right way to ask for an internship by email](https://careerservices.upenn.edu/blog/2020/01/02/the-right-way-to-ask-for-an-internship-in-an-email-with-examples/)  
    Supports concise, personalised outreach with a clear request and relevant experience. This is the model for the application toolkit's enquiry email.

50. [University of Pennsylvania: Cover letters](https://careerservices.upenn.edu/channels/cover-letters/)  
    Offers practical cover-letter guidance. SIWESPath's cover-letter generator should stay specific, evidence-based and short rather than relying on generic claims.

## Product roadmap

### Now implemented

- Database-wide text search and pagination.
- Course and location filters.
- Explainable course/location recommendations.
- Saved searches and in-app alerts.
- Admin-only employer feed manager and review queue.
- Scheduled public feed ingestion for authorised Greenhouse, Lever, Ashby and RSS sources.
- Feed run history, idempotent batch upserts, source attribution and automatic expiry rules.
- RLS separation for students, notifications, saved searches and administrators.

### Next high-value work

1. **Add more employer feeds:** build the initial list by contacting Nigerian employers and obtaining permission to republish their published vacancies. Add sources one at a time and test the output before enabling auto-publish.
2. **Employer self-service:** let a verified HR contact claim their company profile, post a SIWES opening and close it when filled. Require email-domain or manual verification.
3. **Public listing detail pages:** give every open opportunity a canonical URL, full requirements, location, source, last-checked date, and structured JobPosting data. Add sitemap generation and Google indexing notifications only after the pages meet Google requirements.
4. **Email notifications:** connect a transactional email provider, add opt-in preferences and unsubscribe. In-app alerts are live; outbound notification email is not configured in this release.
5. **Fuzzy search:** evaluate pg_trgm for typing errors and alternate organisation names after collecting common failed searches.
6. **Better eligibility matching:** add structured disciplines, course aliases, level, required duration, CGPA, location mode and work arrangement. Show “meets”, “check” and “does not meet” reasons rather than a single opaque score.
7. **Employer verification:** add a repeatable checklist for official domain, original source, contact channel, deadline, stipend / fees, work location and responsible staff. Keep suspicious listings out of the public index.
8. **Operational monitoring:** alert on repeated feed failures, abnormal listing spikes, stale sources, and notification delivery errors. Track actual search-to-application conversion.
9. **Student support:** add interview preparation, CV review, weekly application reminders, SIWES letter checklist and an application follow-up calendar.
10. **Performance and accessibility checks:** measure Lighthouse / Core Web Vitals on low-cost Android devices and test keyboard / screen-reader flows before redesigning established UI.

## What is deliberately not included

- No scraping of search engine results, login-only career portals or employer dashboards.
- No bulk republishing from feeds with restrictive terms.
- No automatic publication from an unauthorised source.
- No automatic emails to employers or students in this release.
- No AI-generated claims about vacancies, salaries, benefits, eligibility or student experience.
- No promise that a message or application will guarantee acceptance.

## Operating notes

- Source sync runs once daily at 08:00 Lagos time.
- To start importing from a company, an administrator must add its ATS board identifier / RSS URL and record the source's republication permission.
- Sources are not active until permission has been confirmed.
- New records stay in the admin review queue by default.
- To test automation: add one authorised public source, run **Run sources now** from **/admin/opportunities**, inspect the ingestion log and review the resulting records.
