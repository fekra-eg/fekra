import { sql } from '@payloadcms/db-postgres'
import type { Endpoint, PayloadRequest } from 'payload'

import { isJobOpen, jobDeadline } from '@/lib/job-status'

import { APPLICATION_STATUSES, MESSAGE_STATUSES } from './collections/Submissions'

export const DASHBOARD_RANGES = [7, 30, 90] as const
export type DashboardRange = (typeof DASHBOARD_RANGES)[number]

/** Days are counted in the office's timezone, so a lead at 01:00 in Cairo is today's lead. */
const TIMEZONE = 'Africa/Cairo'

export type CountRow = { kind: string; status: string | null; day: string | null; count: number }

export const parseRange = (value: unknown): DashboardRange | null =>
  DASHBOARD_RANGES.find((range) => String(range) === String(value)) ?? null

/** The `length` calendar days ending on `today` (YYYY-MM-DD), oldest first. */
export function lastDays(today: string, length: number): string[] {
  const end = Date.parse(`${today}T00:00:00Z`)
  return Array.from({ length }, (_, i) =>
    new Date(end - (length - 1 - i) * 86_400_000).toISOString().slice(0, 10),
  )
}

export function summarize(rows: CountRow[], kind: string, statuses: readonly string[], today: string, days: number) {
  const own = rows.filter((row) => row.kind === kind)
  const sum = (list: CountRow[]) => list.reduce((total, row) => total + row.count, 0)
  const window = lastDays(today, days * 2)
  const perDay = new Map<string, number>()
  for (const row of own) if (row.day) perDay.set(row.day, (perDay.get(row.day) ?? 0) + row.count)
  const counts = window.map((day) => perDay.get(day) ?? 0)
  const add = (a: number, b: number) => a + b
  return {
    total: sum(own),
    current: counts.slice(days).reduce(add, 0),
    previous: counts.slice(0, days).reduce(add, 0),
    byStatus: Object.fromEntries(statuses.map((status) => [status, sum(own.filter((row) => row.status === status))])),
    daily: counts.slice(days),
  }
}

/** Everything the overview shows. The caller must already have checked `req.user`. */
export async function getDashboard(req: PayloadRequest, days: DashboardRange) {
  const { payload } = req
  const own = { req, overrideAccess: false, depth: 0, pagination: false } as const

  // ponytail: scans whole submission tables; add a date bound + separate totals past ~100k rows.
  const [counts, perJob, messages, applications, jobs] = await Promise.all([
    payload.db.drizzle.execute(sql`
      select 'messages' as kind, status::text as status, to_char(created_at at time zone ${sql.raw(`'${TIMEZONE}'`)}, 'YYYY-MM-DD') as day, count(*)::int as count
        from contact_submissions group by 1, 2, 3
      union all
      select 'applications', status::text, to_char(created_at at time zone ${sql.raw(`'${TIMEZONE}'`)}, 'YYYY-MM-DD'), count(*)::int
        from job_applications group by 1, 2, 3
      union all
      select 'subscribers', status::text, to_char(created_at at time zone ${sql.raw(`'${TIMEZONE}'`)}, 'YYYY-MM-DD'), count(*)::int
        from newsletter_subscribers group by 1, 2, 3
      union all select 'pages', _status::text, null, count(*)::int from pages group by 1, 2
      union all select 'posts', _status::text, null, count(*)::int from posts group by 1, 2
      union all select 'services', _status::text, null, count(*)::int from services group by 1, 2
      union all select 'jobs', _status::text, null, count(*)::int from jobs group by 1, 2
    `),
    payload.db.drizzle.execute(sql`select job_id, count(*)::int as count from job_applications group by job_id`),
    payload.find({
      ...own, collection: 'contact-submissions', where: { status: { equals: 'new' } }, sort: '-createdAt', limit: 5,
      select: { fullName: true, email: true, company: true, subject: true, status: true, createdAt: true },
    }),
    payload.find({
      ...own, collection: 'job-applications', where: { status: { equals: 'new' } }, sort: '-createdAt', limit: 5, depth: 1,
      select: { fullName: true, email: true, job: true, status: true, createdAt: true },
      populate: { jobs: { title: true } },
    }),
    payload.find({
      ...own, collection: 'jobs', locale: 'en', sort: 'validThrough', limit: 100,
      where: { and: [{ roleStatus: { equals: 'open' } }, { _status: { equals: 'published' } }] },
      select: { title: true, validThrough: true, roleStatus: true },
    }),
  ])

  const rows = counts.rows as CountRow[]
  const now = new Date()
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(now)
  const applicants = new Map((perJob.rows as { job_id: number; count: number }[]).map((row) => [row.job_id, row.count]))
  const { daily: messageDays, ...messageStats } = summarize(rows, 'messages', MESSAGE_STATUSES, today, days)
  const { daily: applicationDays, ...applicationStats } = summarize(rows, 'applications', APPLICATION_STATUSES, today, days)
  const { daily: _unused, ...subscriberStats } = summarize(rows, 'subscribers', ['pending', 'subscribed', 'unsubscribed'], today, days)

  return {
    range: { days, timezone: TIMEZONE },
    generatedAt: now.toISOString(),
    messages: messageStats,
    applications: applicationStats,
    subscribers: subscriberStats,
    daily: lastDays(today, days).map((date, i) => ({
      date, messages: messageDays[i] ?? 0, applications: applicationDays[i] ?? 0,
    })),
    content: Object.fromEntries((['pages', 'posts', 'services', 'jobs'] as const).map((kind) => {
      const count = (status: string) => rows.find((row) => row.kind === kind && row.status === status)?.count ?? 0
      return [kind, { published: count('published'), draft: count('draft') }]
    })) as Record<'pages' | 'posts' | 'services' | 'jobs', { published: number; draft: number }>,
    newMessages: messages.docs.map(({ id, fullName, email, company, subject, status, createdAt }) => ({
      id, fullName, email, company: company ?? null, subject, status: status ?? 'new', createdAt,
    })),
    newApplications: applications.docs.map(({ id, fullName, email, job, status, createdAt }) => ({
      id, fullName, email, job: job && typeof job === 'object' ? job.title : null, status: status ?? 'new', createdAt,
    })),
    openRoles: jobs.docs.map((job) => {
      const deadline = jobDeadline(job.validThrough) ?? null
      return {
        id: job.id, title: job.title, applications: applicants.get(job.id) ?? 0, deadline,
        daysLeft: deadline ? Math.floor((Date.parse(deadline) - now.getTime()) / 86_400_000) : null,
        acceptingApplications: isJobOpen(job, now.getTime()),
      }
    }),
  }
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>

/** GET /cms-api/dashboard?days=7|30|90 — signed-in CMS users only. */
export const dashboardEndpoint: Endpoint = {
  path: '/dashboard',
  method: 'get',
  handler: async (req) => {
    const headers = { 'Cache-Control': 'private, no-store' }
    if (!req.user) return Response.json({ error: 'Unauthorized' }, { status: 401, headers })
    const requested = req.searchParams.get('days')
    const days = requested === null ? 30 : parseRange(requested)
    if (!days) return Response.json({ error: `days must be one of ${DASHBOARD_RANGES.join(', ')}` }, { status: 400, headers })
    return Response.json(await getDashboard(req, days), { headers })
  },
}
