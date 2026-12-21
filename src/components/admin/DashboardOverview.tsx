import Link from 'next/link'
import { createLocalReq, type Payload, type TypedUser } from 'payload'

import { APPLICATION_STATUSES, MESSAGE_STATUSES } from '@/payload/collections/Submissions'
import { DASHBOARD_RANGES, getDashboard, parseRange, type Dashboard } from '@/payload/dashboard'

import { StatusSelect } from './StatusSelect'

type Props = { payload: Payload; user?: TypedUser | null; searchParams?: Record<string, string | string[] | undefined> }

const day = (value: string, timeZone = 'UTC') =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone }).format(new Date(value))

/** Top of the axis, always even so the halfway gridline is a whole number. */
const axisMax = (highest: number) => {
  for (let power = 1; ; power *= 10) for (const step of [2, 4, 10]) if (step * power >= highest) return step * power
}

export async function DashboardOverview({ payload, user, searchParams }: Props) {
  if (!user) return null
  const days = parseRange(searchParams?.days) ?? 30
  const admin = payload.config.routes.admin
  const list = (slug: string, status?: string) =>
    `${admin}/collections/${slug}${status ? `?where[or][0][and][0][status][equals]=${status}` : ''}`

  let data: Dashboard
  try {
    data = await getDashboard(await createLocalReq({ user }, payload), days)
  } catch (error) {
    // The collection cards below must stay usable when the numbers cannot load.
    payload.logger.error({ err: error }, 'dashboard overview failed')
    return <p className="fk-dash__error" role="alert">The overview could not be loaded. Reload the page to try again. Your content is not affected.</p>
  }

  const delta = ({ current, previous }: { current: number; previous: number }) => {
    const change = current - previous
    return `${change > 0 ? '+' : change < 0 ? '−' : '±'}${Math.abs(change)} vs previous ${days} days`
  }
  const accepting = data.openRoles.filter((role) => role.acceptingApplications).length
  const tiles = [
    { label: 'Contact messages', value: data.messages.current, note: delta(data.messages), href: list('contact-submissions') },
    { label: 'Job applications', value: data.applications.current, note: delta(data.applications), href: list('job-applications') },
    { label: 'Confirmed subscribers', value: data.subscribers.byStatus.subscribed ?? 0, note: `${data.subscribers.byStatus.pending ?? 0} waiting to confirm`, href: list('newsletter-subscribers', 'subscribed') },
    { label: 'Roles accepting applications', value: accepting, note: `${data.openRoles.length - accepting} past their deadline`, href: list('jobs') },
  ]
  const max = axisMax(Math.max(...data.daily.map((d) => d.messages + d.applications)))

  return (
    <div className="fk-dash">
      <header className="fk-dash__head">
        <h1>Overview</h1>
        <nav className="fk-dash__range" aria-label="Period">
          {DASHBOARD_RANGES.map((range) => (
            <Link key={range} href={`${admin}?days=${range}`} aria-current={range === days ? 'true' : undefined}>{range} days</Link>
          ))}
        </nav>
      </header>

      <ul className="fk-dash__tiles">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Link href={tile.href}>
              <span>{tile.label}</span>
              <strong>{tile.value.toLocaleString('en')}</strong>
              <small>{tile.note}</small>
            </Link>
          </li>
        ))}
      </ul>

      <div className="fk-dash__cols">
        <section>
          <h2>New messages <Link href={list('contact-submissions', 'new')}>View all {data.messages.byStatus.new}</Link></h2>
          {data.newMessages.length ? (
            <ul className="fk-dash__queue">
              {data.newMessages.map((message) => (
                <li key={message.id}>
                  <Link href={`${list('contact-submissions')}/${message.id}`}>
                    <b dir="auto">{message.subject}</b>
                    <small dir="auto">{[message.fullName, message.company, day(message.createdAt, data.range.timezone)].filter(Boolean).join(' · ')}</small>
                  </Link>
                  <StatusSelect collection="contact-submissions" id={message.id} status={message.status} statuses={MESSAGE_STATUSES} label={message.fullName} />
                </li>
              ))}
            </ul>
          ) : <p>No messages waiting for a reply.</p>}
        </section>

        <section>
          <h2>New applications <Link href={list('job-applications', 'new')}>View all {data.applications.byStatus.new}</Link></h2>
          {data.newApplications.length ? (
            <ul className="fk-dash__queue">
              {data.newApplications.map((application) => (
                <li key={application.id}>
                  <Link href={`${list('job-applications')}/${application.id}`}>
                    <b dir="auto">{application.fullName}</b>
                    <small dir="auto">{[application.job ?? 'Deleted role', day(application.createdAt, data.range.timezone)].join(' · ')}</small>
                  </Link>
                  <StatusSelect collection="job-applications" id={application.id} status={application.status} statuses={APPLICATION_STATUSES} label={application.fullName} />
                </li>
              ))}
            </ul>
          ) : <p>No applications waiting for review.</p>}
        </section>
      </div>

      <section>
        <h2>Submissions per day</h2>
        <ul className="fk-dash__legend">
          <li><i data-series="messages" />Contact messages</li>
          <li><i data-series="applications" />Job applications</li>
        </ul>
        <div className="fk-dash__chart" aria-hidden="true">
          <div className="fk-dash__axis"><span>{max}</span><span>{max / 2}</span><span>0</span></div>
          <div className="fk-dash__plot">
            {data.daily.map((d, i) => (
              <div key={d.date} className="fk-dash__day" data-side={i < data.daily.length / 2 ? 'start' : 'end'}>
                {d.applications > 0 && <i data-series="applications" style={{ height: `${(d.applications / max) * 100}%` }} />}
                {d.messages > 0 && <i data-series="messages" style={{ height: `${(d.messages / max) * 100}%` }} />}
                <div className="fk-dash__tip"><b>{day(d.date)}</b><span>Messages: {d.messages}</span><span>Applications: {d.applications}</span></div>
              </div>
            ))}
          </div>
          <div className="fk-dash__dates"><span>{day(data.daily[0]!.date)}</span><span>{day(data.daily.at(-1)!.date)}</span></div>
        </div>
        <details>
          <summary>Show as table</summary>
          <table>
            <thead><tr><th scope="col">Day</th><th scope="col">Messages</th><th scope="col">Applications</th></tr></thead>
            <tbody>
              {data.daily.filter((d) => d.messages || d.applications).reverse().map((d) => (
                <tr key={d.date}><th scope="row">{day(d.date)}</th><td>{d.messages}</td><td>{d.applications}</td></tr>
              ))}
            </tbody>
          </table>
          <p>Days with no submissions are left out.</p>
        </details>
      </section>

      <div className="fk-dash__cols">
        <section>
          <h2>Open roles</h2>
          {data.openRoles.length ? (
            <table>
              <thead><tr><th scope="col">Role</th><th scope="col">Applications</th><th scope="col">Deadline</th></tr></thead>
              <tbody>
                {data.openRoles.map((role) => (
                  <tr key={role.id}>
                    <th scope="row"><Link href={`${list('jobs')}/${role.id}`}>{role.title}</Link></th>
                    <td>{role.applications}</td>
                    <td>
                      {!role.deadline ? 'None' : !role.acceptingApplications ? `⚠ Passed ${day(role.deadline)}` : (role.daysLeft ?? 99) <= 7 ? `⚠ ${day(role.deadline)}, closing soon` : day(role.deadline)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p>No roles are published and open.</p>}
        </section>

        <section>
          <h2>Pipeline and content</h2>
          <table>
            <thead><tr><th scope="col">Applications</th><th scope="col">All time</th></tr></thead>
            <tbody>
              {APPLICATION_STATUSES.map((status) => (
                <tr key={status}><th scope="row"><Link href={list('job-applications', status)}>{status}</Link></th><td>{data.applications.byStatus[status]}</td></tr>
              ))}
            </tbody>
          </table>
          <table>
            <thead><tr><th scope="col">Content</th><th scope="col">Published</th><th scope="col">Draft</th></tr></thead>
            <tbody>
              {(['pages', 'posts', 'services', 'jobs'] as const).map((slug) => (
                <tr key={slug}><th scope="row"><Link href={list(slug)}>{slug}</Link></th><td>{data.content[slug].published}</td><td>{data.content[slug].draft}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  )
}
