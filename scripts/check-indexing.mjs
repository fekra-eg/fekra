#!/usr/bin/env node
/** Read-only HTTP audit. Optional input is a JSON array of { url, issue }. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const base = new URL(process.argv[2] || 'https://www.fekra-egy.com').origin
const input = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : []
const output = process.argv[4] || '/private/tmp/fekra-indexing-audit'
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)=["']([^"']*)["']/g)].map(([, key, value]) => [key.toLowerCase(), value.replaceAll('&amp;', '&')]))
const normalize = (url) => new URL(url).href
const failures = []
const cache = new Map()
async function inspect(url) {
  url = normalize(url)
  if (cache.has(url)) return cache.get(url)
  const request = async () => {
    try {
      const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'FEKRA-indexing-audit', accept: 'text/html' } })
      const html = await response.text()
      const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => attrs(tag))
      const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => attrs(tag))
      return {
        url, status: response.status, location: response.headers.get('location'), contentType: response.headers.get('content-type'),
        canonical: links.find((link) => link.rel === 'canonical')?.href ?? null,
        languages: Object.fromEntries(links.filter((link) => link.rel === 'alternate' && link.hreflang).map((link) => [link.hreflang, link.href])),
        robots: metas.filter((meta) => ['robots', 'googlebot'].includes(meta.name)).map((meta) => meta.content),
        robotsHeader: response.headers.get('x-robots-tag'),
        title: html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? null,
        // Language-switcher links carry hreflang; they are not editorial links.
        links: [...new Set([...html.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => attrs(tag)).filter((a) => a.href && !a.hreflang)
          .flatMap((a) => { try { return [new URL(a.href, url)] } catch { return [] } }).filter((link) => link.protocol.startsWith('http')).map((link) => link.origin + link.pathname))],
        nocacheLinks: [...new Set([...html.matchAll(/<a\b[^>]*href=["']([^"']*[?&](?:amp;)?nocache=[^"']*)/gi)].map(([, href]) => href))],
      }
    } catch (error) { return { url, status: 0, error: error.message } }
  }
  const task = (async () => {
    const first = await request()
    return first.status === 0 ? request() : first
  })()
  cache.set(url, task)
  return task
}
async function batch(items, fn) {
  const results = []
  for (let i = 0; i < items.length; i += 6) results.push(...await Promise.all(items.slice(i, i + 6).map(fn)))
  return results
}
const sitemapResponse = await fetch(`${base}/sitemap.xml`, { signal: AbortSignal.timeout(30000) })
const sitemap = await sitemapResponse.text()
const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, xml]) => ({
  url: xml.match(/<loc>(.*?)<\/loc>/)?.[1],
  languages: Object.fromEntries([...xml.matchAll(/<xhtml:link\b[^>]*>/g)].map(([tag]) => attrs(tag)).map((link) => [link.hreflang, link.href])),
}))
if (sitemapResponse.status !== 200 || !entries.length) failures.push('Sitemap missing or empty')
// A failed CMS read once published only the static routes, silently dropping 535 URLs.
for (const section of ['/blog/', '/services/']) if (!entries.some((entry) => entry.url?.includes(section))) failures.push(`Sitemap lists no ${section} pages`)
// It refreshes hourly; two days old means refreshes are failing and new pages are missing.
if (Number(sitemapResponse.headers.get('age')) > 172800) failures.push(`Sitemap is stale: ${sitemapResponse.headers.get('age')}s old`)
const locs = entries.map((entry) => normalize(entry.url))
const advertised = [...new Set(entries.flatMap((entry) => [entry.url, ...Object.values(entry.languages)]).map(normalize))]
const missingLocaleEntries = advertised.filter((url) => !locs.includes(url))
if (missingLocaleEntries.length) failures.push(`${missingLocaleEntries.length} language URLs have no sitemap <loc> entry`)
if (new Set(locs).size !== locs.length) failures.push('Duplicate sitemap entries')
const origin = new URL(entries[0]?.url || base).origin
const localUrl = (url) => { const source = new URL(url); return `${base}${source.pathname}${source.search}` }
const pages = await batch(advertised, async (url) => {
  const page = await inspect(localUrl(url))
  const expected = entries.find((entry) => normalize(entry.url) === url || Object.values(entry.languages).some((href) => normalize(href) === url))
  const problems = []
  if (page.status !== 200) problems.push(`HTTP ${page.status}`)
  if (!page.canonical || normalize(page.canonical) !== url) problems.push('Canonical mismatch')
  if (/noindex/i.test([...(page.robots || []), page.robotsHeader].join(','))) problems.push('Noindex')
  if (page.nocacheLinks?.length) problems.push('Internal nocache links')
  if (!page.title) problems.push('Missing title')
  for (const [language, href] of Object.entries(expected?.languages || {})) if (page.languages?.[language] !== href) problems.push(`Hreflang mismatch: ${language}`)
  if (Object.keys(page.languages || {}).length !== Object.keys(expected?.languages || {}).length) problems.push('Hreflang count mismatch')
  if (problems.length) failures.push(`${url}: ${problems.join(', ')}`)
  return { ...page, advertisedUrl: url, problems }
})
// A page only its own translations link to is an orphan: Google crawls it from
// the sitemap, then leaves it "Crawled - currently not indexed".
const key = (url) => new URL(url).pathname.replace(/\/$/, '') || '/'
const language = (pathname) => pathname.match(/^\/(ar|de|fr|es)(?=\/|$)/)?.[1] ?? 'en'
const neutral = (pathname) => pathname.replace(/^\/(ar|de|fr|es)(?=\/|$)/, '') || '/'
const known = new Set(advertised.map(key))
const linked = new Set()
let crossLanguageLinks = 0
for (const page of pages) {
  const from = key(page.advertisedUrl)
  const wrong = []
  for (const link of page.links || []) {
    if (![base, origin].includes(new URL(link).origin)) continue
    const to = key(link)
    if (neutral(to) !== neutral(from)) linked.add(to)
    // The home page is exempt: legal pages cite the bare site address.
    if (to !== '/' && language(from) !== 'en' && language(to) === 'en' && known.has(`/${language(from)}${to}`)) wrong.push(to)
  }
  crossLanguageLinks += wrong.length
  if (wrong.length) failures.push(`${page.advertisedUrl}: links to English instead of its own language: ${wrong.join(', ')}`)
}
const orphans = [...known].filter((pathname) => !linked.has(pathname))
for (const orphan of orphans) failures.push(`${orphan}: orphan, no other page links to it`)
const exported = await batch(input, async (row) => {
  let url = localUrl(row.url)
  const hops = []
  for (let i = 0; i < 6; i++) {
    const page = await inspect(url)
    hops.push(page)
    if (![301, 302, 303, 307, 308].includes(page.status) || !page.location) break
    url = new URL(page.location, url).href
    if (new URL(url).origin === origin) url = localUrl(url)
  }
  const final = hops.at(-1)
  const healthy = final.status === 200 && final.canonical && !/noindex/i.test([...(final.robots || []), final.robotsHeader].join(','))
  const retired = [404, 410].includes(final.status)
  const asset = final.status === 200 && /^(image\/|font\/|application\/manifest\+json)/i.test(final.contentType || '')
  const booking = final.status === 200 && new URL(final.url).hostname === 'calendly.com' && /^\/(?:[a-z]{2}\/)?(?:book-a-call|meeting)\/?$/.test(new URL(row.url).pathname)
  const classification = booking ? 'external-booking' : asset ? 'non-page-resource' : healthy ? hops.length > 1 ? 'redirect-to-indexable-page' : normalize(final.canonical) === normalize(row.url) ? 'indexable-page' : 'canonical-duplicate' : retired ? 'removed-page' : 'needs-attention'
  if (classification === 'needs-attention') failures.push(`${row.url}: ${hops.map((hop) => hop.status).join(' -> ')}`)
  return { ...row, classification, hops }
})
const robotsResponse = await fetch(`${base}/robots.txt`, { signal: AbortSignal.timeout(30000) })
const robots = await robotsResponse.text()
if (robotsResponse.status !== 200 || !robots.includes(`Sitemap: ${origin}/sitemap.xml`)) failures.push('Robots sitemap declaration missing')
const summary = {
  checkedAt: new Date().toISOString(), base, sitemapEntries: entries.length, advertisedUrls: advertised.length,
  missingLocaleEntries: missingLocaleEntries.length, pagesWithProblems: pages.filter((page) => page.problems.length).length,
  orphans: orphans.length, crossLanguageLinks,
  exportedUrls: exported.length,
  exportClassifications: Object.fromEntries([...new Set(exported.map((row) => row.classification))].map((name) => [name, exported.filter((row) => row.classification === name).length])),
  failures,
}
mkdirSync(output, { recursive: true })
writeFileSync(path.join(output, 'audit.json'), JSON.stringify({ summary, missingLocaleEntries, robots, pages, exported }, null, 2) + '\n')
const csv = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
writeFileSync(path.join(output, 'exported-urls.csv'), [
  ['URL', 'Reported issue', 'Classification', 'HTTP chain', 'Final URL', 'Canonical'],
  ...exported.map((row) => [row.url, row.issue, row.classification, row.hops.map((hop) => hop.status).join(' -> '), row.hops.at(-1).url, row.hops.at(-1).canonical]),
].map((row) => row.map(csv).join(',')).join('\n') + '\n')
console.log(JSON.stringify(summary, null, 2))
process.exitCode = failures.length ? 1 : 0
