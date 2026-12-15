import arabicServices from '@/i18n/dictionaries/ar-services.json'
import serviceLabels from '@/i18n/dictionaries/services-labels.json'
import { availableHref, type Locale, type LocaleAvailability } from '@/i18n/routing'
import type { ServicesMenu } from '@/components/layout/Header'
import { redirectsAway } from '@/lib/redirects'

type Service = { slug: string; title: string; menuRoles?: { label: string }[] | null }
const groups = [
  { slug: 'hire-in-demand-developers', roles: [] },
  {
    slug: 'hire-front-end-developers',
    roles: ['React', 'Angular', 'Vue.js', 'Next.js', 'JavaScript', 'TypeScript'],
  },
  {
    slug: 'hire-back-end-developers',
    roles: [
      'Python',
      'Node.js',
      'Java',
      'Spring Boot',
      '.NET',
      'ASP.NET Core',
      'PHP',
      'Laravel',
      'Yii',
      'Golang',
    ],
  },
  {
    slug: 'hire-full-stack-developers',
    roles: [
      'Full-Stack',
      'MERN Stack',
      'MEAN Stack',
      'Java Full-Stack',
      '.NET Full-Stack',
      'Python Full-Stack',
    ],
  },
  { slug: 'hire-ai-data-experts', roles: [] },
  {
    slug: 'hire-mobile-app-developers',
    roles: ['iOS', 'Android', 'React Native', 'Flutter', 'Kotlin', 'Swift'],
  },
  {
    slug: 'hire-qa-engineers',
    roles: ['Manual QA', 'Automation QA', 'SDET', 'Performance Test', 'Mobile QA', 'API Test'],
  },
  { slug: 'hire-devops-cloud-engineers', roles: [] },
] as const

const approvedArabicGroups: Record<string, { title: string; roles: string[] }> = {
  'hire-in-demand-developers': {
    title: 'Hire In-Demand Developers',
    roles: [
      'AI Developer',
      'MEAN Stack Developers',
      'Data Engineers',
      'Full-Stack Developers',
      'MERN Stack Developers',
      'Python Developers',
      'JavaScript Developers',
      'AWS Developers',
      'CRM Developers',
      'Graphic Designers',
      'Odoo Developers',
      'Blockchain Developers',
    ],
  },
  'hire-full-stack-developers': {
    title: 'Hire Full-Stack Developers',
    roles: [
      'Full-Stack Developers',
      'MERN Stack Developers',
      'MEAN Stack Developers',
      'Java Full-Stack Developers',
      '.NET Full-Stack Developers',
      'Python Full-Stack Developers',
    ],
  },
  'hire-mobile-app-developers': {
    title: 'Hire Mobile App Developers',
    roles: [
      'iOS Developers',
      'Android Developers',
      'React Native Developers',
      'Flutter Developers',
      'Kotlin Developers',
      'Swift Developers',
    ],
  },
  'hire-devops-cloud-engineers': {
    title: 'Hire DevOps & Cloud Engineers',
    roles: [
      'DevOps Engineers',
      'Cloud Engineers',
      'AWS Engineers',
      'Azure Engineers',
      'Google Cloud Engineers',
      'Site Reliability Engineers',
      'Platform Engineers',
      'Kubernetes Engineers',
    ],
  },
  'hire-front-end-developers': {
    title: 'Hire Front-End Developers',
    roles: [
      'React Developers',
      'Angular Developers',
      'Vue.js Developers',
      'Next.js Developers',
      'JavaScript Developers',
      'TypeScript Developers',
    ],
  },
  'hire-back-end-developers': {
    title: 'Hire Back-End Developers',
    roles: [
      'Python Developers',
      'Node.js Developers',
      'Java Developers',
      'Spring Boot Developers',
      '.NET Developers',
      'ASP.NET Core Developers',
      'PHP Developers',
      'Laravel Developers',
      'Yii Developers',
      'Golang Developers',
    ],
  },
  'hire-ai-data-experts': {
    title: 'Hire AI & Data Experts',
    roles: [
      'AI Engineers',
      'Machine Learning Engineers',
      'Data Engineers',
      'Data Scientists',
      'MLOps Engineers',
      'NLP Engineers',
      'Computer Vision Engineers',
      'BI Developers',
    ],
  },
  'hire-qa-engineers': {
    title: 'Hire QA Engineers',
    roles: [
      'Manual QA Engineers',
      'Automation QA Engineers',
      'SDET Engineers',
      'Performance Test Engineers',
      'Mobile QA Engineers',
      'API Test Engineers',
    ],
  },
}

const roleTitle = (technology: string, engineer: boolean, locale: Locale) => {
  const titles = {
    en: `${technology} ${engineer ? 'Engineers' : 'Developers'}`,
    ar: `${engineer ? 'مهندسو' : 'مطورو'} ${technology}`,
    de: `${technology}-${engineer ? 'Engineers' : 'Entwickler'}`,
    fr: `${engineer ? 'Ingénieurs' : 'Développeurs'} ${technology}`,
    es: `${engineer ? 'Ingenieros' : 'Desarrolladores'} ${technology}`,
  }
  return titles[locale]
}

// Role pages whose slug isn't `hire-<role title>`, keyed by the title minus
// "Developers"/"Engineers".
const ROLE_SLUGS: Record<string, string> = {
  '.NET': 'hire-dotnet-core-developers',
  'ASP.NET Core': 'hire-aspnet-developers',
  'Full Stack': 'hire-full-stack-developers',
  'Manual QA': 'hire-manual-qa-testers',
  'Automation QA': 'hire-automation-qa-engineers',
  AI: 'hire-ai-engineers',
  AWS: 'hire-aws-engineers',
}

const slugify = (title: string) =>
  title.toLowerCase().replace(/\.net/g, 'dotnet').replace(/\./g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Explicit groups follow the approved comp independently of the CMS taxonomy. */
export function buildServicesMenu(services: Service[], locale: Locale, availability?: LocaleAvailability): ServicesMenu {
  const bySlug = new Map(services.map((service) => [service.slug, service]))
  // A role links to its own page when one is published, else to its group —
  // the menu used to send ~70 links to 8 pages (FK-24/27). Takes the English
  // title, so every locale resolves the same slug.
  const roleSlug = (englishTitle: string, fallback: string) => {
    const tech = englishTitle.replace(/ (Developers?|Engineers)$/, '')
    return [ROLE_SLUGS[tech], `hire-${slugify(englishTitle)}`].find((slug) => slug && bySlug.has(slug)) ?? fallback
  }
  const href = (slug: string) => availableHref(locale, `/services/${slug}`, availability)
  // English labels are the page's own title, so one page never has two names (FK-25).
  const label = (slug: string, fallback: string) => (locale === 'en' ? bySlug.get(slug)?.title ?? fallback : fallback)

  const menu = groups.flatMap((group) => {
    const service = bySlug.get(group.slug)
    if (!service) return []
    if (locale === 'ar') {
      const approved = approvedArabicGroups[group.slug]!
      const translate = (key: string) => arabicServices[key as keyof typeof arabicServices]
      return [
        {
          title: translate(approved.title),
          slug: group.slug,
          roles: approved.roles.map((label) => ({ title: translate(label), slug: roleSlug(label, group.slug) })),
        },
      ]
    }
    // FK-77/78: the CMS menu roles were never translated for de/fr/es, so
    // labels come from the dictionary, keyed by the English title.
    const labels = (serviceLabels as Record<string, Record<string, string>>)[locale]
    const roles = group.roles.length
      ? group.roles.map((technology) => {
          const english = roleTitle(technology, group.slug === 'hire-qa-engineers', 'en')
          return {
            title: labels?.[english] ?? roleTitle(technology, group.slug === 'hire-qa-engineers', locale),
            slug: roleSlug(english, group.slug),
          }
        })
      : (service.menuRoles ?? []).map((role, i) => {
          // The approved list holds the same roles in English, in CMS order.
          const english = approvedArabicGroups[group.slug]?.roles[i] ?? role.label
          return {
            title: labels?.[english] ?? (locale === 'en' ? english : role.label),
            slug: roleSlug(english, group.slug),
          }
        })
    return [{ title: service.title, slug: service.slug, roles }]
  })

  // The approved comp lists every role in its group, In-Demand included, even
  // when the role also appears in a specialist group.
  return menu.map((group) => ({
    title: group.title,
    slug: group.slug,
    href: href(group.slug),
    roles: group.roles
      .filter((role, i, roles) => roles.findIndex((r) => r.slug === role.slug) === i)
      .map((role) => ({ title: label(role.slug, role.title), slug: role.slug, href: href(role.slug) })),
  }))
}

/** Other roles in the same approved menu group: React relates to Angular and Vue, not Yii (T-17). */
export function relatedRoleSlugs(services: Service[], slug: string): string[] | null {
  const group = buildServicesMenu(services, 'en').find((g) => g.slug !== 'hire-in-demand-developers' && g.roles.some((role) => role.slug === slug))
  return group ? group.roles.map((role) => role.slug).filter((other) => other !== slug && other !== group.slug) : null
}

/**
 * Services no menu group lists. Nothing else links to them, so without the
 * links built from this they are orphans Google crawls but won't index. Derived
 * from the menu, so a service published later is covered without any setup.
 */
export function unlistedServiceSlugs(services: Service[]): string[] {
  const listed = new Set(buildServicesMenu(services, 'en').flatMap((group) => [group.slug, ...group.roles.map((role) => role.slug)]))
  return services.map((service) => service.slug).filter((slug) => !listed.has(slug) && !redirectsAway(`/services/${slug}`))
}
