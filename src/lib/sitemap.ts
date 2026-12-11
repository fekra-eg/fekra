import type { MetadataRoute } from 'next'

import { DEFAULT_LOCALE, type Locale } from '@/i18n/routing'
import { absoluteUrl } from '@/lib/urls'

/** Each translated canonical gets its own entry and a reciprocal alternate set. */
export function localizedSitemapEntries(path: string, locales: Locale[], lastModified?: string, priority = 0.7): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(locales.map((locale) => [locale, absoluteUrl(path, locale)]))
  if (locales.includes(DEFAULT_LOCALE)) languages['x-default'] = absoluteUrl(path, DEFAULT_LOCALE)
  return locales.map((locale) => ({
    url: absoluteUrl(path, locale),
    lastModified: lastModified ? new Date(lastModified) : undefined,
    changeFrequency: 'weekly',
    priority,
    alternates: { languages },
  }))
}
