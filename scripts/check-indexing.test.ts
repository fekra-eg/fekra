import assert from 'node:assert/strict'
import { test } from 'node:test'

import { withoutCacheBuster } from '../src/lib/redirects'
import { localizedSitemapEntries } from '../src/lib/sitemap'
import { buildMetadata } from '../src/lib/seo'
import { PUBLIC_LOCALES } from '../src/i18n/routing'

test('every approved language gets a sitemap entry matching its page metadata', () => {
  const entries = localizedSitemapEntries('/about', [...PUBLIC_LOCALES], '2026-12-11T00:00:00Z', 0.9)
  assert.equal(entries.length, 5)
  assert.equal(new Set(entries.map((entry) => entry.url)).size, 5)
  for (const [index, locale] of PUBLIC_LOCALES.entries()) {
    const metadata = buildMetadata({ title: 'About', path: '/about', locale, availableLocales: [...PUBLIC_LOCALES] })
    assert.equal(entries[index]?.url, metadata.alternates?.canonical)
    assert.deepEqual(entries[index]?.alternates?.languages, metadata.alternates?.languages)
  }
})

test('a translation without English does not advertise an unavailable English URL', () => {
  const entries = localizedSitemapEntries('/blog/example', ['ar'])
  assert.equal(entries.length, 1)
  assert.ok(entries[0]?.url.endsWith('/ar/blog/example'))
  assert.deepEqual(Object.keys(entries[0]?.alternates?.languages ?? {}), ['ar'])
})

test('home URLs and last-modified dates remain consistent', () => {
  const entries = localizedSitemapEntries('/', ['en', 'ar'], '2026-12-11T00:00:00Z', 1)
  assert.equal(new URL(entries[0]!.url).pathname, '/')
  assert.equal(entries[0]!.url.endsWith('/'), false)
  assert.ok(entries[1]!.url.endsWith('/ar'))
  assert.equal((entries[0]!.lastModified as Date).toISOString(), '2026-12-11T00:00:00.000Z')
})

test('cache-buster cleanup preserves attribution, filters and duplicate useful keys', () => {
  const original = new URL('https://www.fekra-egy.com/blog/?nocache=1&utm_source=google&category=web&category=mobile&nocache=2')
  const clean = withoutCacheBuster(original)
  assert.equal(clean.pathname, '/blog')
  assert.equal(clean.searchParams.has('nocache'), false)
  assert.equal(clean.searchParams.get('utm_source'), 'google')
  assert.deepEqual(clean.searchParams.getAll('category'), ['web', 'mobile'])
  assert.equal(original.searchParams.has('nocache'), true)
  assert.equal(withoutCacheBuster(clean).href, clean.href)
})

test('legacy paths, locales and redirect chains resolve straight to their destination', () => {
  const cases = [
    ['/contact-us/?nocache=1', '/contact'],
    ['/services/?nocache=1', '/services/hire-dedicated-developers'],
    ['/augmented-realityar-development?nocache=1', '/services/hire-dedicated-developers'],
    ['/ar/blog/building-qa-culture-that-ships?nocache=1', '/ar/services/hire-qa-engineers'],
    ['/career/old-position?nocache=1', '/careers'],
    ['/en/contact/?nocache=1', '/contact'],
    ['/?nocache=', '/'],
  ]
  for (const [source, expected] of cases) assert.equal(withoutCacheBuster(new URL(source!, 'https://www.fekra-egy.com')).pathname, expected)
})

test('parameterized legacy redirects preserve the requested category or page', () => {
  const category = withoutCacheBuster(new URL('https://www.fekra-egy.com/category/engineering?nocache=1&utm_source=test'))
  assert.equal(category.pathname, '/blog')
  assert.equal(category.searchParams.get('category'), 'engineering')
  assert.equal(category.searchParams.get('utm_source'), 'test')
  const page = withoutCacheBuster(new URL('https://www.fekra-egy.com/blog/page/2?nocache=1'))
  assert.equal(page.search, '?page=2')
})
