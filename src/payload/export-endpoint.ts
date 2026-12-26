import type { CollectionSlug, Endpoint, Where } from 'payload'
import { mergeListSearchAndWhere } from 'payload/shared'

type Submission = Extract<CollectionSlug, 'contact-submissions' | 'job-applications' | 'newsletter-subscribers'>

/**
 * One CSV cell. Submitted text is attacker-controlled and Excel runs a cell that
 * starts with = + - or @ as a formula, so those get a leading apostrophe. A plain
 * phone number (+20 100…) is not a formula and stays as typed.
 */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  let text = String(value)
  if (/^\s*[=+\-@]/.test(text) && !/^\+[\d ()-]+$/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/**
 * GET /cms-api/<collection>/export — CSV of the rows the list view is showing
 * (same `where` and `search`). Admins only: it is every lead's personal data in one file.
 */
export function exportEndpoint(collection: Submission, columns: string[]): Endpoint {
  return {
    path: '/export',
    method: 'get',
    handler: async (req) => {
      const headers = { 'Cache-Control': 'private, no-store' }
      if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401, headers })
      if (req.user.role !== 'admin') return Response.json({ error: 'Only admins can export' }, { status: 403, headers })

      const where = mergeListSearchAndWhere({
        collectionConfig: req.payload.collections[collection].config,
        search: typeof req.query.search === 'string' ? req.query.search : '',
        where: (req.query.where as Where | undefined) ?? {},
      })
      const lines = [columns.join(',')]
      // ponytail: built in memory; Vercel caps a response at 4.5 MB (~10k leads). Stream it past that.
      for (let page = 1, more = true; more; page++) {
        const result = await req.payload.find({
          // `id` breaks ties so a row can neither repeat nor vanish between pages.
          collection, req, overrideAccess: false, where, page, limit: 500, depth: 1, locale: 'en', sort: ['-createdAt', '-id'],
        })
        for (const doc of result.docs as unknown as Record<string, unknown>[]) {
          lines.push(columns.map((column) => {
            const value = doc[column]
            return csvCell(value && typeof value === 'object' ? (value as { title?: string }).title : value)
          }).join(','))
        }
        more = result.hasNextPage
      }
      req.payload.logger.info({ collection, rows: lines.length - 1, userId: req.user.id }, 'Submissions exported')
      // The BOM is what makes Excel read Arabic names as UTF-8.
      return new Response(`\uFEFF${lines.join('\r\n')}\r\n`, {
        headers: {
          ...headers,
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${collection}-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      })
    },
  }
}
