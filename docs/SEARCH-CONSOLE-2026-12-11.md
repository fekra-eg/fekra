# Search Console indexing review — 11 December 2026

Status: **deployed and verified on the live website**. Google recrawling, sitemap submission and Search Console validation remain separate pending actions.

## Deployed release and final live verification

The fixes are live at https://www.fekra-egy.com. Vercel deployment `dpl_CULQHuofPkTXytuxNfKMUfBHRBqb` (`fekra-p6gts9u3i-fekra2.vercel.app`) was built with the project's production settings, checked using authenticated CLI requests before promotion, and promoted to the production domains on 11 December 2026. The source change is committed as `d55b57c` on `review/31oct-2026`.

The complete public-domain audit finished at **21:51:56 UTC on 11 December 2026** with **zero failures**.

| Check | Before deployment | After deployment |
| --- | --- | --- |
| Sitemap `<loc>` entries | 99 | **545** |
| Distinct advertised page URLs | 495 | **545** |
| Language URLs missing their own `<loc>` | 396 | **0** |
| Advertised pages with HTTP/canonical/hreflang/noindex problems | 0 / 495 | **0 / 545** |
| Exported cache-buster canonical duplicates | 49 returning HTTP 200 | **49 redirect to clean URLs** |
| Public robots policy | Allows Googlebot | **Allows Googlebot** |
| Database health endpoint | Not part of the initial audit | **HTTP 200, status ok, production environment** |

The 130 original export records now classify as 117 redirects to indexable pages, four intentionally retired URLs, three indexable HTML pages and six non-page resources. The 24 follow-up records were rechecked after promotion: 14 redirect to indexable FEKRA pages, six end in HTTP 410, and four booking paths redirect to Calendly. Thus **all 154 supplied records were checked after deployment**.

The live sitemap returns `Age: 0` and `x-vercel-cache: MISS`, rather than the previously observed four-day-old cached XML. Both English and Arabic exit-plan articles, and the other newly published articles, appear in the sitemap.

Public-domain smoke checks also passed for 11 key pages, four representative cache-buster redirects, robots.txt and the database health endpoint. They explicitly checked that the public page responses have no noindex response header or meta directive. Before promotion, the protected deployment alias had a platform noindex header; this was absent on the promoted public domain, consistent with [Vercel's response-header policy](https://vercel.com/docs/headers/response-headers).

Evidence files on the task host:

- `/private/tmp/fekra-indexing-after/audit.json` — all 545 page checks and 130 original export checks.
- `/private/tmp/fekra-indexing-after/exported-urls.csv` — original exported URLs and their final destinations.
- `/private/tmp/fekra-indexing-remaining.json` — the 24 follow-up records, refreshed at 21:51 UTC.
- `/private/tmp/fekra-deployment-smoke.json` — public-domain smoke results.
- `/private/tmp/fekra-indexing-release-source.json` — deployed source hashes and rollback deployment.

Rollback target: `dpl_5abZ3ygFTf3XQLiqQqHQmbrLiXzN` / `fekra-ig24p8e48-fekra2.vercel.app`.

## Before-deployment website verification

The full read-only audit finished at **21:28 UTC on 11 December 2026** against https://www.fekra-egy.com.

| Check | Result |
| --- | --- |
| Existing sitemap entries | 99 |
| Distinct URLs including language alternates | 495 |
| URLs returning HTTP 200 | 495 / 495 |
| Matching self-canonical and sitemap hreflang tags | 495 / 495 |
| Advertised pages with noindex | 0 |
| Advertised pages with internal `nocache` links | 0 |
| Googlebot access in robots.txt | Allowed on public routes |

These HTTP checks establish technical eligibility, not whether Google has indexed a URL.

## Supplied exports

The Drilldown workbook concerns **Page with redirect**. The Validation workbook concerns **Alternate page with proper canonical tag**. The original ZIP contains a separate **Crawled — currently not indexed** report. Two additional ZIPs supplied afterward contain all 20 reported 404 examples and all four noindex examples; their live verification is recorded below.

| Export URLs checked | Current behavior |
| --- | --- |
| 68 redirect examples | Redirect to an HTTP 200 page with an indexable canonical |
| 4 redirect examples | Retired `/ind` or `/ind/education` URLs now end in HTTP 410 |
| 49 canonical examples | `nocache` variants return HTTP 200 and canonicalize to the clean URL |
| 3 crawled HTML pages | HTTP 200, self-canonical, indexable and internally linked |
| 6 crawled resources | Two fonts, three favicon query URLs and a web manifest; these are not HTML pages |

The export totals are 72 redirect URLs, 49 canonical duplicates and nine crawled URLs, covering all 130 supplied records. The canonical export contains eight validation failures and 41 pending records.

The three HTML pages are `/blog/outsourcing-exit-plan`, `/ar/blog/outsourcing-exit-plan`, and `/es/services/consulting-training`. Both exit-plan articles are linked from their locale's blog listing and contain server-rendered article content and BlogPosting schema. The Spanish service page has server-rendered content, Service and FAQPage schema. No technical noindex/canonical block was found; Google can still choose not to index an eligible page.

Redirect sources, duplicate query URLs and deliberately retired pages should not be indexed. Their continued appearance in these categories does not establish a website defect. In particular, moving a duplicate from the canonical category into the redirect category does not mean Google should index the original URL.

Sources: `https___www.fekra-egy.com_-Coverage-Drilldown-2026-12-11.xlsx`, Table!A2:B73 and Metadata!A1:B3; `https___www.fekra-egy.com_-Coverage-Validation-2026-12-11.xlsx`, Table!A2:C50 and Metadata!A1:B3; `https___www.fekra-egy.com_-Coverage-Drilldown-2026-12-11.zip`, Metadata.csv and Table.csv.

## Follow-up exports: 404 and noindex

All **24 additional URL records** were checked live at **21:36 UTC on 11 December 2026**. The supplied exports now cover every category in the screenshot, with 154 records across the five reports (some URLs occur in more than one category).

| Report | Examples | Current live result |
| --- | --- | --- |
| Not found (404) | 14 | Single HTTP 301 redirect to an HTTP 200 FEKRA page with matching canonical and `index, follow` |
| Not found (404) | 6 | Retired industry URLs end in HTTP 410 Gone |
| Excluded by noindex | 4 | Booking URLs redirect to the working Calendly booking destination |

**No reported 404 example still ends in HTTP 404.** The six retired URLs are `/ind/transportation`, `/ind/education`, `/ind/food`, and their trailing-slash versions. The slash versions first return HTTP 308 and then HTTP 410. These retired industry pages have no successor in the current site's route policy, so they should remain excluded rather than redirecting to an unrelated homepage.

The four noindex examples are `/book-a-call`, `/book-a-call/`, `/meeting`, and `/fr/meeting`. The first two return HTTP 301 to `/meeting`. The meeting URLs return HTTP 307 to `https://calendly.com/fekra-egy-info/30min`, which returns HTTP 200. FEKRA's redirect responses have no `X-Robots-Tag: noindex` or noindex meta directive. The external Calendly destination declares `noindex`; that is a destination policy, not an accidental FEKRA marketing-page exclusion. These booking redirect URLs are deliberately absent from the sitemap.

The 404 examples' last-crawled dates precede the current behavior. Google must recrawl before its reports reflect the redirects and removals. No additional source-code change is needed for these 24 examples, and no Google validation request was submitted.

Sources: `https___www.fekra-egy.com_-Coverage-Drilldown-2026-12-11 (1).zip` and `https___www.fekra-egy.com_-Coverage-Drilldown-2026-12-11 (2).zip`, Metadata.csv and Table.csv. Per-URL evidence is saved in `/private/tmp/fekra-indexing-remaining.json`.

## Implemented changes

- The sitemap is generated dynamically from current published content. The live CDN returned a cached version with `Age: 336434` seconds, last modified on 7 December, omitting ten published articles including the exit-plan article. A query-string cache-bypass probe returned the same old XML. The existing publication hook already requests sitemap revalidation; request-time generation removes dependence on that cached XML being purged.
- Each approved translated page receives its own sitemap `<loc>` entry, with the same reciprocal hreflang set and `x-default` as its metadata. The candidate generated from current public CMS responses contains **545 entries**, versus 99 in the live cached sitemap. The previously advertised 495 alternate URLs remain included; 50 language URLs for ten additional articles are added.
- GET and HEAD requests carrying `nocache` redirect permanently to their clean URL. Legacy paths, English prefixes and trailing slashes are resolved at the same time. Campaign tags, category filters, pagination and other query values survive.
- Private/API routes and static assets remain outside the public-page cleanup. Retired routes retain their intended error response.
- `scripts/check-indexing.mjs` provides a repeatable read-only audit and writes per-URL JSON and CSV evidence. An optional input JSON array accepts `{ "url": "...", "issue": "..." }` records.

## Local verification

- Six regression tests pass, covering translated sitemap entries versus page metadata, languages without English, root canonical spelling, query preservation, legacy chains and parameterized redirects.
- All 117 non-retired exported URLs redirect to the expected clean destination in the local production server. The four retired URLs were checked on the live website.
- Useful-query and static-image controls return HTTP 200 without a cleanup redirect.
- The actual sitemap generator was tested with public CMS responses substituted for its data client: seven pages, 20 posts, 76 services and nine jobs. It produces 545 unique entries, including all five exit-plan locales. The 50 URLs absent from the cached sitemap were also checked live: all return HTTP 200 with matching canonical/hreflang and no noindex directive.
- TypeScript, lint for changed files and whitespace checks pass.
- An isolated Next.js production build passes. It used `COMING_SOON=true` to avoid querying or changing the live CMS; it is a compilation/redirect verification build, not a full CMS-backed production-content build.

Reproduce the regression checks:

```sh
node --import tsx --test scripts/check-indexing.test.ts
pnpm typecheck
node scripts/check-indexing.mjs https://www.fekra-egy.com /path/to/url-records.json /private/tmp/fekra-indexing-after
```

## Google submission and validation still required

Vercel access was restored after the user signed in as `fekra-eg`, and deployment is complete. The previous live source was based on `b96797f8c3634a8e0e90023652418bde1e6c0f77`; the released application adds only the reviewed indexing changes to that base. The unrelated local admin import-map change was excluded from the release inputs; Vercel generated its production import map during the normal build.

Search Console browser attachment was unavailable, and native browser navigation failed with an application/clipboard timeout. No sitemap submission, indexing request or Validate fix action was performed.

Next actions in Search Console:

1. Submit or re-submit `https://www.fekra-egy.com/sitemap.xml` under Sitemaps.
2. Use URL Inspection's live test and request indexing for `/blog/outsourcing-exit-plan`, `/ar/blog/outsourcing-exit-plan`, and `/es/services/consulting-training`.
3. Allow Google to recrawl the 404/noindex examples: they already redirect or return an intentional HTTP 410, and the booking paths correctly lead to Calendly. Fonts, icons and manifests should not be treated as missing articles.
4. Validate corrected unintended exclusions only when their existing validation is not already running. Redirect sources, retired pages and private routes should remain excluded. Google decides whether technically eligible pages enter its index.

Google controls recrawling and indexing. Its documentation says validation commonly takes about two weeks and can take longer: [Page indexing report](https://support.google.com/webmasters/answer/7440203).

## Separate dependency finding

Next.js 16.4.4 emitted a security-upgrade notice. A production dependency audit also reports advisories, including Next.js issues patched in 16.4.5 or later. Dependency upgrades were not included in this indexing patch. The saved audit should be reviewed as a separate maintenance change.
