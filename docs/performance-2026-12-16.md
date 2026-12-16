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

## Follow-up release

[Code f83645c](https://github.com/edumorlom/zar-del-fitness/commit/f83645c28b6140ff0eb553b3be52be25b17ee379) · [Deployment workflow](https://github.com/edumorlom/zar-del-fitness/actions/runs/49839474626)

### Private photos

Generated both WebP sizes for all six profile and 16 progress photos. Signed metadata requests checked all 44 copies against the generated byte counts. The original files stay available in the full-screen viewer. The same portal permission check runs before signing a URL for any size. Certificates have no thumbnails. Deleting a photo also schedules removal of both copies.

| All 22 photos | Stored bytes | Reduction from originals |
| --- | ---: | ---: |
| Originals | 15,602,311 | — |
| Avatars, up to 192 px wide | 98,532 | 99.4% |
| Previews, up to 640 px wide | 670,114 | 95.7% |

These figures compare the same set of objects. Actual mobile transfer depends on which images load, cache hits and whether a user opens the originals.

### Appointments and payments

The portal checks external availability before opening a booking transaction. It then checks local availability, permissions and the current appointment under lock. A concurrent change on Google can still occur between the availability check and synchronization. PostgreSQL commits the booking and its synchronization task together. Workers release the database connection before contacting Google and retry failures after a delay. Staff see a retry notice on affected confirmed appointments. The worker reuses a [Google Calendar event ID](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert) and checks the existing event on [duplicate creation](https://developers.google.com/workspace/calendar/api/guides/errors#409_duplicate) to avoid repeating an invitation after a lost response.

Mercado Pago lookups also finish before acquiring database locks. The application records reversals by charge ID to prevent a late approval from restoring a refunded pass. It handles separate charges on one checkout link independently.

The local run passed lint, 71 unit tests, eight integration cases on PostgreSQL 18 and a production build with 153 static outputs. While simulated providers were waiting, every connection in the test pool was idle. The cases include duplicate payment notices, refunds arriving first, appointment edits during delivery, a rolled-back booking, client deletion and cleanup of a partial upload. The packaged server loaded Sharp, served the homepage and scheduled a retry with no Google account connected.

### Railway

Stopped the separate `site` deployment after checking seven days of HTTP, DNS and network activity, service settings, environment references and repository deployment targets. Railway marked deployment `e95d9c56-626e-453d-b980-1395d7a98333` removed. Its configuration remains available for recovery. All four public domains use `portal`.

### Production verification

Railway deployment `3aeab950-d86b-48ef-8b77-b1bd284c799f` succeeded. The homepage and sign-in page returned HTTP 200 with build `f83645c` on all four domains after redirects. Guest access to the directory redirected to sign-in. Guest requests for both thumbnail sizes of an existing private photo returned HTTP 404 with private, no-store caching and no signed redirect. The live sitemap, Digui instructions and bilingual `llms.txt` passed checks. A second storage check found zero missing copies.

PostgreSQL reported migration version 2 with the appointment trigger enabled and an empty sync queue. Checksums matched across all seven original data sets listed below, including all 259 users and 37 appointments. There were 57 linked accounts before and after. No existing booking needed an invitation.

## Remaining checks

- Four active client records have no email. Verify contact details with staff before linking any identity. No email addresses were inferred.
- Monitor calendar retries and compare mobile field metrics after more visits. Check inbound links to retired paths. Old bookmarks can now produce 404s.
- Verification used simulated providers and a private thumbnail backfill. It did not sign in as customers, charge cards, send emails or create live calendar invitations.

## First release verification

The workflow passed lint, 69 unit tests, four PostgreSQL integration cases and the production build with 153 static outputs. The integration suite checks simultaneous startup, a fresh schema, versioned URL conversion, repeated cleanup and rollback guards, pagination, role filtering, ordering, concurrent reminders and a simulated email failure.

Railway reported deployment `9a444cee-9385-40ee-8de1-5aeca9a0f3e8` successful. The live HTML identified build `04cc9277`. The previous deployment was removed before running the guarded cleanup transaction. Migration version 1 updated six profile references and one certificate reference. No bucket object was moved. All 23 referenced files returned HTTP 200 to signed metadata-only requests before and after release.

The old role matched the first scope for all accounts. Both old measurement columns and the cancelled-request table contained no data. Removed those three redundant columns and the empty table. Checksums, normalized for the file prefix and retired columns, matched before migration, after migration and after cleanup across 259 accounts, 462 assessments, 266 diets, 247 consents, 37 appointments, 16 progress photos and three payments. There were 57 linked accounts throughout.

After deployment, read-only EXPLAIN ANALYZE on production measured 1.34 ms for the first 40 active clients and 0.82 ms for the dashboard projection. These are individual database executions. Initial JavaScript on the live homepage measured 259,307 bytes gzip, 32.7% below baseline.

All 64 public pages in the live sitemap responded successfully. Cloudflare rewrote six email links in their raw HTML. Chrome confirmed all six became mail links across the two legal documents in both languages. The login page rendered the Clerk form, the guest client directory redirected to sign-in, and the Spanish and English `llms.txt` entries were current. The retired `/es/` and `/tienda/` paths returned 404. The public Instagram and Digui instructions endpoints returned 200.
