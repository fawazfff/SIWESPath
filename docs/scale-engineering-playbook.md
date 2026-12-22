# SIWESPath: Engineering lessons from high-scale products

This playbook distils 20 engineering posts from Meta, Instagram, Discord, Slack, Shopify, Airbnb, Pinterest and Google SRE. It separates the ideas that transfer to SIWESPath from infrastructure that only makes sense at billions of requests.

## The principle: copy the engineering discipline, not the infrastructure bill

A social network with billions of daily interactions and a student service with hundreds of directory records do not need the same architecture. They do benefit from the same habits:

1. Keep the common path small and fast.
2. Fetch only the data the current screen needs.
3. Make writes safe when a user taps twice or a client retries.
4. Bound expensive work with timeouts, quotas and request-size limits.
5. Keep private data protected at the database boundary.
6. Observe tail latency and failure rates, not just average response time.
7. Introduce caches, queues, shards and separate services only after measurements show they are needed.

## What the engineering teams taught us

### 1. Meta and Instagram: simplify the hot path

Meta's infrastructure history shows that systems change as usage grows: caching was introduced when database work on every page load started to hurt latency, and later systems were designed around the actual access patterns of the social graph. Instagram's early engineering write-up makes a particularly useful point for smaller teams: keep the stack simple, do not reinvent standard components, and choose proven tools.

**Applied to SIWESPath:** keep the existing static-site plus Supabase architecture. Public pages do not need the signed-in application bundle. The directory uses small server-side queries, stable cursors and database counts. There is no new cache layer because there is not yet evidence that database reads are the bottleneck.

### 2. Discord: deliver only what a person can use

Discord's web team uses code splitting to load features on demand. Its mobile team has described reducing startup work and keeping large lists lightweight. One of its member-list optimisations sent updates only for the visible part of the list, reducing network traffic, CPU work and battery usage. It also changed course when a third-party list implementation showed blank areas on lower-end Android devices.

**Applied to SIWESPath:** retain route-level loading and batches of 25 for placements and employers. More data is fetched when students request it. Do not render hundreds of rows just because the database contains them. If a future screen grows into hundreds of visible cards, measure it on a low-end Android device before choosing a virtual-list library.

### 3. Shopify: correctness is part of performance

Shopify's Shop app feed work reduced repeated database queries with a cache, but it also treated cache validity as a correctness problem. It invalidated the cache before a write, updated the database, then made the cache valid again. Its rollout compared results from the new path with the database before trusting the cache.

**Applied to SIWESPath:** do not add Redis or a shared feed cache yet. Student applications, profiles, logbooks and reports must stay private and current. The safer performance improvement is to keep reads bounded and writes transactional. The new placement-save RPC is idempotent and checks the database before inserting, so repeated requests return the existing application rather than creating another.

### 4. Google SRE: fail safely instead of letting requests pile up

Google SRE describes load shedding as a way to keep a service available when demand exceeds safe capacity. It also stresses that expensive and less important work should not be allowed to consume all the resources needed for critical operations.

**Applied to SIWESPath:** AI is the expensive path. It now has a single database-enforced quota of 10 requests per student per hour. The quota is consumed before report records are loaded, and simultaneous requests from the same student are serialized in Postgres. Authentication, database and Gemini calls have explicit timeouts. Requests that exceed the AI limit are rejected early with a clear response.

### 5. Airbnb: consistent boundaries and controlled data movement

Airbnb's data architecture posts describe the need for consistent IDs and namespaces when several products share data, while its key-value-store work separates streaming access from bulk ingestion and uses explicit expiration and reversible migration practices.

**Applied to SIWESPath:** keep each student's records tied to their authenticated ID and leave existing data intact. The current applications table contains historical duplicate pairs, so this release does not add a unique constraint that would require deleting or changing old student records. Instead, the database serializes each save operation and checks for an existing row inside the same transaction.

### 6. Pinterest: measure the rare failures

Pinterest's search migration write-up found that a very small fraction of requests could take dramatically longer than normal. Its optimisation posts also show that keeping huge data structures in memory has a cost, and that cache cold-starts can become a new bottleneck.

**Applied to SIWESPath:** avoid treating average response time as the whole story. The next measurement pass should capture slowest-page and slowest-request behaviour on real mobile devices, especially placements, sign-in and report generation. Do not keep full employer or placement tables in browser memory.

### 7. Slack: real-time systems need a real reason to exist

Slack's real-time messaging architecture uses separate channel, gateway and presence services, consistent hashing and stateful servers to distribute messages to large numbers of connected clients.

**Applied to SIWESPath:** do not add WebSockets or a live feed simply because large social apps use them. SIWESPath currently has no chat, presence or collaborative editing feature that needs sub-second push updates. Normal request/response APIs are simpler and sufficient.

## Changes made in this engineering pass

### Atomic AI request limits

The previous API checked the number of requests and inserted a usage row in two separate HTTP calls. Two simultaneous requests could both pass the check before either insert completed.

Now the API calls `consume_ai_request()` as one Postgres transaction. The function takes a transaction-scoped advisory lock for that student, counts the previous hour, and inserts the usage event only if the limit has not been reached. It runs as the authenticated caller, so the existing Row Level Security policies still apply.

The database now also overwrites `created_at` on AI usage rows. A browser client cannot backdate its own usage events to bypass the hourly limit. A composite index on `(user_id, created_at DESC)` supports the quota lookup.

### Idempotent placement saves

The previous flow checked for an existing application in the browser and then sent an insert. Two tabs or devices could both pass the check and create duplicate rows.

Now the client calls `save_placement_once()`. Postgres locks the user/placement pair, checks for an existing application and inserts only when none exists. If one already exists, it returns that application. The save button is disabled before the first asynchronous request, which also prevents accidental repeated taps in the same page.

The database does not delete older duplicate records and does not add a unique constraint until existing data has been reviewed separately.

### Bounded external work

The AI endpoint now:
- Rejects oversized request bodies.
- Applies the usage limit before loading report data.
- Uses explicit timeouts for authentication checks, database reads and Gemini calls.
- Returns a timeout response instead of allowing an upstream request to hang indefinitely.
- Keeps AI output and student-specific requests out of shared caches with `Cache-Control: no-store`.

### Architecture that fits today's product

The site remains a static frontend with Supabase and one server-side AI endpoint. There is no new Redis, Kafka, microservice split, database sharding, WebSocket layer or large frontend framework. Those are valid tools for particular problems, but they would add cost and operational work before SIWESPath has the traffic or team size to justify them.

## Current operating guidance

- Keep the first screen light. Load route-specific application code only where it is needed.
- Keep public directory pages paginated with stable keyset cursors.
- Do not cache student-specific API responses or generated reports in a shared cache.
- Treat retries as normal: writes that can be retried should be idempotent.
- Keep database authorization in RLS and in small, reviewed database functions. Do not put service-role keys in browser code.
- Give expensive third-party requests a timeout and a quota.
- Measure slow requests on real phones before introducing new infrastructure.
- Test changes on both public pages and authenticated pages. A successful deployment only proves that the code built; it does not prove the full student workflow works on every browser.

## Follow-up checks

1. Enable Supabase leaked-password protection in the Auth password settings if the current plan supports it. The Supabase security advisor reports that this setting is disabled. This is a dashboard configuration, not something the frontend can enable.
2. Run Lighthouse/PageSpeed for both the public homepage and signed-in routes, with mobile settings.
3. Test placements, eligibility, save-to-applications, sign-in, logbook and report generation on a lower-end Android phone and an iPhone.
4. Capture p75 and p95 response times for the AI endpoint and page-level interactions before considering caching or further infrastructure.
5. Review any historical duplicate application rows as a separate data-cleanup decision. This release deliberately leaves them intact.

## The 20 engineering sources

1. [Meta: Meta's Infrastructure Evolution and the Advent of AI](https://engineering.fb.com/2025/09/29/data-infrastructure/metas-infrastructure-evolution-and-the-advent-of-ai/) — how Meta evolved its data and infrastructure as its products grew.
2. [Meta: Scaling memcache at Facebook](https://engineering.fb.com/2013/04/15/core-infra/scaling-memcache-at-facebook/) — reducing repeated database work and scaling a cache layer.
3. [Meta: Dragon, a distributed graph query engine](https://engineering.fb.com/2016/03/18/data-infrastructure/dragon-a-distributed-graph-query-engine/) — designing queries for graph data with high read and write volume.
4. [Instagram Engineering: What Powers Instagram](https://medium.com/instagram-engineering/what-powers-instagram-hundreds-of-instances-dozens-of-technologies-adf2e22da2ad) — a small team scaling with simple, proven technologies.
5. [Discord: Using Rust to Scale Elixir for 11 Million Concurrent Users](https://discord.com/blog/using-rust-to-scale-elixir-for-11-million-concurrent-users) — updating only the visible portion of large lists to reduce network and CPU work.
6. [Discord: How Discord Maintains Performance While Adding Features](https://discord.com/blog/how-discord-maintains-performance-while-adding-features) — code splitting and loading features on demand.
7. [Discord: Supercharging Discord Mobile, Our Journey to a Faster App](https://discord.com/blog/supercharging-discord-mobile-our-journey-to-a-faster-app) — startup work, low-end Android performance and list-rendering trade-offs.
8. [Discord: How Discord Reduced Websocket Traffic by 40%](https://discord.com/blog/how-discord-reduced-websocket-traffic-by-40-percent) — cutting network traffic for mobile clients.
9. [Slack Engineering: Real-time Messaging](https://slack.engineering/real-time-messaging/) — partitioning channel and gateway services for real-time delivery.
10. [Shopify: Deconstructing the Monolith](https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity) — evolving toward clear module boundaries without immediately splitting deployment units.
11. [Shopify: Making Shop's Flagship App 20% Faster in 6 Weeks](https://shopify.engineering/shop-app-custom-caching-solution) — feed queries, cache validity, concurrent writes and a careful rollout.
12. [Shopify: Horizontally Scaling the Rails Backend of Shop App with Vitess](https://shopify.engineering/horizontally-scaling-the-rails-backend-of-shop-app-with-vitess) — identify bottlenecks before adopting database sharding.
13. [Airbnb: Building a Next-Generation Key-Value Store](https://airbnb.tech/infrastructure/building-a-next-generation-key-value-store-at-airbnb/) — predictable reads, streaming writes, bulk loads and controlled migrations.
14. [Airbnb: Scaling Beyond One, Data Architecture for a Multi-Product World](https://airbnb.tech/uncategorized/scaling-beyond-one-how-airbnb-evolved-its-data-architecture-for-a-multi-product-world/) — consistent IDs, clear namespaces and product-specific data boundaries.
15. [Pinterest Engineering: Scaling Cache Infrastructure at Pinterest](https://medium.com/pinterest-engineering/scaling-cache-infrastructure-at-pinterest-422d6d294ece) — distributed cache architecture for very high request volumes.
16. [Pinterest Engineering: Debugging the One-in-a-Million Failure](https://medium.com/pinterest-engineering/debugging-the-one-in-a-million-failure-migrating-pinterests-search-infrastructure-to-kubernetes-bef9af9dabf4) — tail latency and rare failures that average metrics can hide.
17. [Pinterest Engineering: How We Scaled the Size of Pinterest's Ad Corpus by 60x](https://medium.com/pinterest-engineering/how-we-scaled-the-size-of-pinterests-ad-corpus-by-60x-d6d5bfa6bf16) — data structures, memory use and reducing unnecessary resident objects.
18. [Pinterest Engineering: Feature Caching for Recommender Systems with Cachelib](https://medium.com/pinterest-engineering/feature-caching-for-recommender-systems-w-cachelib-8fb7bacc2762) — cache hit rates, cold starts and warm-up at large scale.
19. [Google SRE: Using Load Shedding to Survive a Success Disaster](https://cloud.google.com/blog/products/gcp/using-load-shedding-to-survive-a-success-disaster-cre-life-lessons) — reject low-priority work early to protect service availability.
20. [Meta: Spiral, Self-Tuning Services via Real-Time Machine Learning](https://engineering.fb.com/2018/06/28/data-infrastructure/spiral-self-tuning-services-via-real-time-machine-learning/) — observability and continuously tuning many interacting services.

The sources are not a checklist to copy literally. Their most useful shared lesson is to understand the workload first, keep critical paths cheap, make correctness survive concurrency, and add complexity only when measurements justify it.
