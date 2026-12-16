# Performance and reliability review · 16 December 2026

Reviewed the web app, Next.js server, Railway production services, PostgreSQL and private file references. Baseline `8c881c1`, release [04cc927](https://github.com/edumorlom/zar-del-fitness/commit/04cc927710c62a9a0abb5ade865cff1578a88711). [Release workflow](https://github.com/edumorlom/zar-del-fitness/actions/runs/49815370564).

## What changed

| Area | Finding | Change |
| --- | --- | --- |
| Client directory | A search rendered every match, retrieved two assessments and counted the entire history per client. | Filter and sort in PostgreSQL, read only the latest measurement and render 40 clients per page. Stable ties by user ID. Changing sort or filters returns to page one. |
| Dashboard | Reused the directory query, including medical conditions, contact details and individual photos. | A dedicated query reads the latest two measurements and only the fields needed for statistics. The weekly chart assigns each check-in once. Late-client links retain coach and plan filters. |
| Edits | An old client form could undo a newer payment, booking or staff change. | Compare the PostgreSQL row revision on update. A conflict requires reloading the record. Coach edits also check the current assignment in the write. |
| Reminders | The hourly scan fetched health measurements for the entire active list. Eligibility could change while other emails were sent. | Filter candidates, recheck account, email, appointment and latest check-in at the atomic claim, then return measurements only for that recipient. Preserve send dates and retry failed sends. |
| Database startup | Replayed schema changes and inspected constraints on each boot. | Run numbered migrations transactionally with a cross-replica lock. Skip reminders on migration failure. Bound connection waits and discard a connection after a failed rollback. |
| Private files | The old route required a rewrite. File access could depend on a filename alone. | Use `/portal/archivos/` everywhere. Check current ownership and the stored reference before signing. Preserve bucket keys and query strings. Clean up associated files when deleting an account. |
| Web | The analytics SDK competed with hydration. Every homepage requested Instagram, even when the visitor stayed at the top. | Load public analytics after window load and fetch Instagram near the section. The portal starts analytics immediately. Very short visits or errors before SDK startup can be missed. |
| Server | Removed WordPress paths fetched the local 404 over HTTP to return 410. A browser could navigate between builds with stale chunks. | Removed historical aliases, the internal request and old language prefixes. Retired URLs now reach the common 404. Current domains, bilingual routes and canonical slashes remain. Enable Next deployment IDs on CI builds. Bound Calendar, email and storage fetches. |

## Independent measurements

**Database.** Local PostgreSQL 18.7, 2,500 synthetic clients with ten check-ins each. Measured 12 calls per operation with Node 26 on the same Mac. Times include result transfer to Node. The list comparison measures the work needed to open the first screen. The dashboard measurement covers the client projection, excluding the chart date query and rendering.

| Measurement | Before | After |
| --- | ---: | ---: |
| Directory median | 12.5 ms | 2.1 ms |
| Directory result serialized to JSON for comparison | 954,180 B | 11,036 B |
| Dashboard client query median | 11.9 ms | 2.6 ms |
| Dashboard result serialized to JSON for comparison | 954,180 B | 428,894 B |
| Directory shared buffer hits in EXPLAIN ANALYZE | 57,594 | 5,173 |
| Latest-photo index probes | 2,500 | 40 |

The directory still inspects all matching users for an accurate total and sort. Its latest-check-in index ran 2,500 times. A separate count or cursor pagination could help at substantially higher scale. Production currently has 259 accounts. No case for increasing CPU, memory or database connection limits emerged.

**Web.** Summed gzip sizes of the distinct initial JS script URLs in homepage HTML. The baseline was 385,059 bytes. The local candidate was 259,388 bytes, about 33% less on the initial path. This defers bytes for analytics-enabled visitors. It does not eliminate the later download.

Compared production builds in headless Chrome at 390 and 1,440 CSS pixels, with 4× CPU slowdown, 60 ms latency, 650 KB/s download and external origins blocked. No page exceptions, broken loaded images or horizontal overflow. Instagram requests before scrolling went from one to zero, followed by one request near the feed. One mobile run showed longest task 104 → 79 ms but total long-task time 192 → 202 ms. Single runs are diagnostic only. The packaged standalone server passed a crawl of 64 public sitemap pages, 252 internal destinations including fragments and 88 local assets. Checked English and Spanish portal instructions in the generated `llms.txt`.

**Server.** Two local rounds of 400 requests per build with eight concurrent clients covered public pages, feed, sitemap, llms.txt and a retired path. The second round measured 6.4 → 5.9 ms p95. The retired path changed semantics, and local cache effects are material. This is a smoke test, not a production capacity forecast.

## Production baseline

- Railway CLI reported 801 requests in the six hours before rollout, 11 ms p95 and no 5xx responses. In a separate sample of 5,000 recent HTTP records, portal paths had 34 ms p95, homepage 14 ms and private file redirects 54 ms. These measure Railway requests, excluding the browser's later download from the bucket.
- The last seven days averaged under 0.01 vCPU per service. The portal used roughly 236 MB and Postgres 62 MB. The database occupied about 9 MB. There were no recorded database deadlocks, no overlapping live appointments and no confirmed future bookings with mismatched next-control timestamps at inspection.
- [PostHog web analytics](https://us.posthog.com/project/774058/web) showed mobile homepage p75 LCP 2,416 ms from 63 values and FCP 2,230 ms from 67 values over seven days. Mobile portal LCP was 1,669 ms from 56 values. These small, different samples cannot establish a regression or an improvement. Two portal sessions reported ChunkLoadError in [error tracking](https://us.posthog.com/project/774058/error_tracking). Deployment skew is one possible cause. The available events do not prove it.
- The app logs included nine aborted connections and one malformed server reference. No reproducible application fault was established from those records. Continue checking them against deployment times.

## Remaining work by priority

1. **Client access.** Four active client records have no email. Verify contact details with staff before linking any identity. No email addresses were inferred.
2. **Private image size.** Six profile objects total 1.24 MB and 16 progress objects total 14.36 MB. A 36-pixel avatar can fetch a full progress photo. Generate private thumbnails on upload and backfill existing objects if mobile transfer is significant. Preserve the same read authorization and deletion lifecycle for thumbnails.
3. **Integration latency.** Calendar and payment provider calls still hold transaction locks to serialize concurrent writes. Monitor connection waits and provider latency. A durable queue with reconciliation would help if timeouts become frequent. A provider may accept a request even when the client times out.
4. **Operations.** Railway's separate `site` service had no custom domains or HTTP logs in the seven-day window. All four public domains pointed to `portal`. Confirm internal dependencies and rollback requirements before retiring the unused service. Check inbound links after removal of historical aliases. Old bookmarks can now produce 404s.
5. **Verification limits.** No real customer login, payment, email send, file mutation or calendar write was used as a production test. The database tests use isolated local schemas and simulated mail. Compare field metrics again after enough new visits, split by page and device.

## Release verification

The workflow passed lint, 69 unit tests, four PostgreSQL integration cases and the production build with 153 static outputs. The integration suite checks simultaneous startup, a fresh schema, versioned URL conversion, repeated cleanup and rollback guards, pagination, role filtering, ordering, concurrent reminders and a simulated email failure.

Railway reported deployment `9a444cee-9385-40ee-8de1-5aeca9a0f3e8` successful. The live HTML identified build `04cc9277`. The previous deployment was removed before running the guarded cleanup transaction. Migration version 1 updated six profile references and one certificate reference. No bucket object was moved. All 23 referenced files returned HTTP 200 to signed metadata-only requests before and after release.

The old role matched the first scope for all accounts. Both old measurement columns and the cancelled-request table contained no data. Removed those three redundant columns and the empty table. Checksums, normalized for the file prefix and retired columns, matched before migration, after migration and after cleanup across 259 accounts, 462 assessments, 266 diets, 247 consents, 37 appointments, 16 progress photos and three payments. There were 57 linked accounts throughout.

After deployment, read-only EXPLAIN ANALYZE on production measured 1.34 ms for the first 40 active clients and 0.82 ms for the dashboard projection. These are individual database executions. Initial JavaScript on the live homepage measured 259,307 bytes gzip, 32.7% below baseline.

All 64 public pages in the live sitemap responded successfully. Cloudflare rewrote six email links in their raw HTML. Chrome confirmed all six became mail links across the two legal documents in both languages. The login page rendered the Clerk form, the guest client directory redirected to sign-in, and the Spanish and English `llms.txt` entries were current. The retired `/es/` and `/tienda/` paths returned 404. The public Instagram and Digui instructions endpoints returned 200.
