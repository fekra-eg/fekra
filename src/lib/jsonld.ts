import { jobDeadline } from './job-status'
import type { Locale } from '@/i18n/routing'
import { absoluteUrl, siteUrl } from './urls'

/**
 * Structured data (18.8 / 19.4). Every builder takes only data that is also
 * visible on the page — schema that contradicts the rendered content is a
 * validation failure, not a ranking trick.
 */

type Office = {
  city?: string | null
  country?: string | null
  addressLine?: string | null
  phone?: string | null
  email?: string | null
  countryCode?: string | null
  isHeadquarters?: boolean | null
}

export function organizationSchema(settings: {
  siteName?: string | null
  legalName?: string | null
  tagline?: string | null
  socialProfiles?: { url: string }[] | null
  offices?: Office[] | null
}) {
  const hq = settings.offices?.find((o) => o.isHeadquarters) ?? settings.offices?.[0]
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrl()}/#organization`,
    // Same name as the WebSite node so Google sees one consistent brand.
    name: 'Fekra Technologies',
    alternateName: settings.siteName ?? undefined,
    legalName: settings.legalName ?? undefined,
    // A sentence about the company, not the tagline (T-08).
    description:
      'Fekra Technologies is a software outsourcing company in Egypt providing vetted developers, dedicated engineering teams and custom software development.',
    slogan: settings.tagline ?? undefined,
    foundingDate: '2017',
    areaServed: [...new Set(settings.offices?.map((o) => o.countryCode).filter(Boolean))],
    url: siteUrl(),
    // On-domain and the same mark as the favicon, so Search shows one brand
    // icon; the CMS upload was an off-site webp (Google wants a crawlable,
    // square raster of at least 112px).
    logo: `${siteUrl()}/icon-512.png`,
    // Profiles only: a wa.me chat link is not an identity of the organisation (T-08).
    sameAs: settings.socialProfiles?.map((s) => s.url).filter((url) => url && !/(^|\/\/)(wa\.me|api\.whatsapp\.com)\b/i.test(url)),
    address: hq
      ? {
          '@type': 'PostalAddress',
          streetAddress: hq.addressLine ?? undefined,
          addressLocality: hq.city ?? undefined,
          addressCountry: hq.countryCode ?? undefined,
        }
      : undefined,
    contactPoint: settings.offices
      ?.filter((o) => o.phone || o.email)
      .map((o) => ({
        '@type': 'ContactPoint',
        contactType: 'sales',
        telephone: o.phone ?? undefined,
        email: o.email ?? undefined,
        areaServed: o.countryCode ?? undefined,
      })),
  }
}

export function websiteSchema(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl()}/#website`,
    url: siteUrl(),
    // Google's site name (the label above the result) comes from here (19.4).
    name: 'Fekra Technologies',
    alternateName: ['Fekra Tech', 'FekraTech', 'FEKRA', 'فكرة تك', 'فكرة'],
    inLanguage: locale,
    publisher: { '@id': `${siteUrl()}/#organization` },
  }
}

export function breadcrumbSchema(items: { name: string; path: string }[], locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path, locale),
    })),
  }
}

export function articleSchema(post: {
  title: string
  excerpt?: string | null
  path: string
  locale: Locale
  imageUrl?: string | null
  publishedAt?: string | null
  updatedAt?: string | null
  /** FK-38: a real Person; without one the organisation stays the author. */
  author?: { name: string; jobTitle?: string | null; url?: string | null; image?: string | null } | null
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt ?? undefined,
    mainEntityOfPage: absoluteUrl(post.path, post.locale),
    image: post.imageUrl ?? undefined,
    inLanguage: post.locale,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt ?? post.publishedAt ?? undefined,
    author: post.author
      ? {
          '@type': 'Person',
          name: post.author.name,
          jobTitle: post.author.jobTitle ?? undefined,
          url: post.author.url ?? `${absoluteUrl(post.path, post.locale)}#author`,
          sameAs: post.author.url ? [post.author.url] : undefined,
          image: post.author.image ?? undefined,
          worksFor: { '@id': `${siteUrl()}/#organization` },
        }
      : { '@id': `${siteUrl()}/#organization` },
    publisher: { '@id': `${siteUrl()}/#organization` },
  }
}

export function serviceSchema(service: { title: string; summary?: string | null; path: string; locale: Locale }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.summary ?? undefined,
    url: absoluteUrl(service.path, service.locale),
    provider: { '@id': `${siteUrl()}/#organization` },
  }
}

/**
 * 10.9 — only emitted while the role is open. Closing a job removes the schema
 * rather than leaving an expired posting indexed. A passed expiry date does
 * too. With no expiry date set, none is claimed: the old default of 90 days
 * after publishing told Google open roles had expired (batch 9).
 */
export function jobPostingSchema(job: {
  title: string
  description: string
  path: string
  locale: Locale
  publishedAt?: string | null
  validThrough?: string | null
  employmentType?: string | null
  workModel?: string | null
  city?: string | null
  countryCode?: string | null
  organizationName: string
}) {
  const datePosted = job.publishedAt
  if (!datePosted || !Number.isFinite(Date.parse(datePosted))) return null
  const validThrough = jobDeadline(job.validThrough)
  if (validThrough && !(Date.parse(validThrough) >= Date.now())) return null
  const remote = job.workModel === 'remote'
  const country = job.countryCode ? new Intl.DisplayNames('en', { type: 'region' }).of(job.countryCode) : undefined

  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    url: absoluteUrl(job.path, job.locale),
    datePosted,
    validThrough,
    employmentType: job.employmentType ?? 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: job.organizationName,
      sameAs: siteUrl(),
      logo: new URL('/icon-512.png', siteUrl()).toString(),
    },
    jobLocationType: remote ? 'TELECOMMUTE' : undefined,
    // Google rejects a TELECOMMUTE posting without the country it hires from (T-04).
    applicantLocationRequirements: remote && country ? { '@type': 'Country', name: country } : undefined,
    // A remote role has no workplace; never a fake "100% Remote — Egypt" locality.
    jobLocation: remote
      ? undefined
      : {
          '@type': 'Place',
          address: {
            '@type': 'PostalAddress',
            addressLocality: job.city ?? undefined,
            addressCountry: job.countryCode ?? undefined,
          },
        },
  }
}

export function faqSchema(items: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
}
