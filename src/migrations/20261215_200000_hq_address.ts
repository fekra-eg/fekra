import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

/*
 * Content, not schema: the headquarters address. The site said only "Cairo,
 * Egypt"; FEKRA's Google Business Profile and the office's own map link give
 * 6 Al Dokki St, Dokki, Giza (SEO review 13 Oct 2026, batch 9). Matching them
 * lets Google tie the website to the listing. Only the headquarters' address
 * line changes; an editor can still change it in Site Settings afterwards.
 */
const ADDRESS = {
  en: '6 Al Dokki St, Dokki, Giza, Egypt',
  ar: '6 شارع الدقي، الدقي، الجيزة، مصر',
  de: '6 Al Dokki St, Dokki, Gizeh, Ägypten',
  fr: '6 rue Al Dokki, Dokki, Gizeh, Égypte',
  es: '6 calle Al Dokki, Dokki, Guiza, Egipto',
} as const

type Office = { id?: string; isHeadquarters?: boolean | null; addressLine?: string | null }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const [locale, address] of Object.entries(ADDRESS) as [keyof typeof ADDRESS, string][]) {
    const settings = (await payload.findGlobal({ slug: 'site-settings', locale, depth: 0, fallbackLocale: false, req })) as { offices?: Office[] | null }
    const offices = settings.offices ?? []
    const hq = offices.find((office) => office.isHeadquarters)
    // A database without the seeded offices has nothing to correct.
    if (!hq) return
    await payload.updateGlobal({
      slug: 'site-settings',
      locale,
      depth: 0,
      req,
      context: { disableRevalidate: true },
      data: { offices: offices.map((office) => (office.id === hq.id ? { ...office, addressLine: address } : office)) } as never,
    })
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Content: restore it in Site Settings if ever needed.
}
