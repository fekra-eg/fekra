import { Gutter } from '@payloadcms/ui'
import Link from 'next/link'
import { createLocalReq, type AdminViewServerProps, type Payload, type TypedUser } from 'payload'

import { APPLICATION_STATUSES, MESSAGE_STATUSES } from '@/payload/collections/Submissions'
import { DASHBOARD_RANGES, getDashboard, parseRange, type Dashboard, type DashboardRange } from '@/payload/dashboard'

import { StatusSelect } from './StatusSelect'

const STAGES: Record<(typeof APPLICATION_STATUSES)[number], string> = {
  new: 'New', reviewing: 'Reviewing', interviewing: 'Interviewing', hired: 'Hired', rejected: 'Rejected',
}

const number = (value: number) => value.toLocaleString('en')
const plural = (count: number, one: string) => `${number(count)} ${one}${count === 1 ? '' : 's'}`
const day = (value: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(value))
const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? '?'

const ago = (value: string, now: string) => {
  const hours = Math.round((Date.parse(value) - Date.parse(now)) / 3_600_000)
  const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  return hours > -1 ? 'just now' : hours > -24 ? format.format(hours, 'hour') : format.format(Math.round(hours / 24), 'day')
}

/** Top of the axis, always even so the halfway gridline is a whole number. */
const axisMax = (highest: number) => {
  for (let power = 1; ; power *= 10) for (const step of [2, 4, 10]) if (step * power >= highest) return step * power
}

const waiting = ({ messages, applications }: Dashboard) => {
  const people = applications.byStatus.new ?? 0
  const notes = messages.byStatus.new ?? 0
  if (!people && !notes) return 'Nobody is waiting for you'
  return `${[people && plural(people, 'applicant'), notes && plural(notes, 'message')].filter(Boolean).join(' and ')} waiting for you`
}

/** The /admin landing view. Not behind Suspense: streaming the numbers separately measured 0.5s slower. */
export function DashboardOverview({ payload, user, searchParams }: AdminViewServerProps & { user?: TypedUser | null }) {
  if (!user) return null
  const days = parseRange(searchParams?.days) ?? 30
  const collections = `${payload.config.routes.admin}/collections`
  return (
    <Gutter className="fk-dash">
      <header className="fk-dash__bar">
        <h1>Overview</h1>
        <Link className="fk-dash__btn" prefetch={false} href={`${collections}/jobs/create`}>Add job</Link>
        <Link className="fk-dash__btn fk-dash__btn--main" prefetch={false} href={`${collections}/posts/create`}>Write article</Link>
      </header>
      <Body payload={payload} user={user} days={days} />
    </Gutter>
  )
}

async function Body({ payload, user, days }: { payload: Payload; user: TypedUser; days: DashboardRange }) {
  const admin = payload.config.routes.admin
  const list = (slug: string, status?: string) =>
    `${admin}/collections/${slug}${status ? `?where[or][0][and][0][status][equals]=${status}` : ''}`

  let data: Dashboard
  try {
    data = await getDashboard(await createLocalReq({ user }, payload), days)
  } catch (error) {
    payload.logger.error({ err: error }, 'dashboard overview failed')
    return <p className="fk-dash__error" role="alert">The overview could not be loaded. Reload the page to try again. The menu still works and your content is not affected.</p>
  }

  const change = ({ current, previous }: { current: number; previous: number }) =>
    current === previous ? 'Same as before' : `${number(Math.abs(current - previous))} ${current > previous ? 'more' : 'fewer'} than before`
  const max = axisMax(Math.max(...data.daily.map((d) => d.messages + d.applications)))
  const roles = [...data.openRoles].sort((a, b) => b.applications - a.applications)
  const busiest = Math.max(1, ...roles.map((role) => role.applications))
  const state = ({ published, draft }: { published: number; draft: number }) => `${published} live${draft ? `, ${plural(draft, 'draft')}` : ''}`
  const manage = [
    ['Pages', list('pages'), state(data.content.pages)],
    ['Blog', list('posts'), state(data.content.posts)],
    ['Services', list('services'), state(data.content.services)],
    ['Careers', list('jobs'), state(data.content.jobs)],
    ['Newsletter', list('newsletter-subscribers'), plural(data.subscribers.byStatus.subscribed ?? 0, 'subscriber')],
    ['Media', list('media'), 'Images and files'],
    ['Navigation', `${admin}/globals/header`, 'Header menu'],
    ['Settings', `${admin}/globals/site-settings`, 'Contact and email'],
  ] as const

  return (
    <>
      <section className="fk-dash__hero">
        <h2>{waiting(data)}</h2>
        <ol className="fk-dash__stages" aria-label="Applicants by stage">
          {(Object.keys(STAGES) as (keyof typeof STAGES)[]).map((stage) => {
            const count = data.applications.byStatus[stage] ?? 0
            return (
              <li key={stage}>
                <Link prefetch={false} href={list('job-applications', stage)}>
                  <strong>{number(count)}</strong>
                  <span>{STAGES[stage]}</span>
                  <span className="fk-dash__meter" aria-hidden="true"><i style={{ width: `${(count / Math.max(1, data.applications.total)) * 100}%` }} /></span>
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      <div className="fk-dash__grid">
        <div>
          <section className="fk-dash__panel">
            <div className="fk-dash__title"><h2>Messages to answer</h2><Link prefetch={false} href={list('contact-submissions', 'new')}>See all</Link></div>
            {data.newMessages.length ? (
              <ul className="fk-dash__queue">
                {data.newMessages.map((message) => (
                  <li key={message.id}>
                    <Link prefetch={false} href={`${list('contact-submissions')}/${message.id}`}>
                      <span className="fk-dash__avatar" aria-hidden="true">{initial(message.fullName)}</span>
                      <span className="fk-dash__who"><b><bdi>{message.subject}</bdi></b><span><bdi>{message.fullName}</bdi>{message.company && <>, <bdi>{message.company}</bdi></>}</span></span>
                      <time dateTime={message.createdAt}>{ago(message.createdAt, data.generatedAt)}</time>
                    </Link>
                    <StatusSelect collection="contact-submissions" id={message.id} status={message.status} statuses={MESSAGE_STATUSES} label={message.fullName} />
                  </li>
                ))}
              </ul>
            ) : <p className="fk-dash__empty">Every message has been answered.</p>}
          </section>

          <section className="fk-dash__panel">
            <div className="fk-dash__title"><h2>Applicants to review</h2><Link prefetch={false} href={list('job-applications', 'new')}>See all</Link></div>
            {data.newApplications.length ? (
              <ul className="fk-dash__queue">
                {data.newApplications.map((application) => (
                  <li key={application.id}>
                    <Link prefetch={false} href={`${list('job-applications')}/${application.id}`}>
                      <span className="fk-dash__avatar" aria-hidden="true">{initial(application.fullName)}</span>
                      <span className="fk-dash__who"><b><bdi>{application.fullName}</bdi></b><span><bdi>{application.job ?? 'Deleted role'}</bdi></span></span>
                      <time dateTime={application.createdAt}>{ago(application.createdAt, data.generatedAt)}</time>
                    </Link>
                    <StatusSelect collection="job-applications" id={application.id} status={application.status} statuses={APPLICATION_STATUSES} label={application.fullName} />
                  </li>
                ))}
              </ul>
            ) : <p className="fk-dash__empty">Every applicant has been reviewed.</p>}
          </section>

          <section className="fk-dash__panel">
            <div className="fk-dash__title"><h2>Manage the website</h2></div>
            <ul className="fk-dash__content">
              {manage.map(([label, href, note]) => <li key={label}><Link prefetch={false} href={href}><b>{label}</b><span>{note}</span></Link></li>)}
            </ul>
          </section>
        </div>

        <div>
          <section className="fk-dash__panel">
            <div className="fk-dash__title">
              <h2>Activity</h2>
              <nav className="fk-dash__range" aria-label="Period">
                {DASHBOARD_RANGES.map((range) => (
                  <Link key={range} prefetch={false} scroll={false} href={`${admin}?days=${range}`} aria-current={range === days ? 'true' : undefined}>{range} days</Link>
                ))}
              </nav>
            </div>
            <div className="fk-dash__totals">
              <div><span><i data-series="applications" />Applications</span><strong>{number(data.applications.current)}</strong><small>{change(data.applications)}</small></div>
              <div><span><i data-series="messages" />Messages</span><strong>{number(data.messages.current)}</strong><small>{change(data.messages)}</small></div>
            </div>
            <div className="fk-dash__chart" aria-hidden="true">
              <div className="fk-dash__axis"><span>{number(max)}</span><span>{number(max / 2)}</span><span>0</span></div>
              <div className="fk-dash__plot">
                {data.daily.map((d, i) => (
                  <div key={d.date} className="fk-dash__day" data-side={i < data.daily.length / 2 ? 'start' : 'end'}>
                    {d.messages > 0 && <i data-series="messages" style={{ height: `${(d.messages / max) * 100}%` }} />}
                    {d.applications > 0 && <i data-series="applications" style={{ height: `${(d.applications / max) * 100}%` }} />}
                    <div className="fk-dash__tip"><b>{day(d.date)}</b><span>{plural(d.applications, 'application')}</span><span>{plural(d.messages, 'message')}</span></div>
                  </div>
                ))}
              </div>
              <div className="fk-dash__dates"><span>{day(data.daily[0]!.date)}</span><span>{day(data.daily.at(-1)!.date)}</span></div>
            </div>
            <details>
              <summary>Show daily numbers</summary>
              <table>
                <thead><tr><th scope="col">Day</th><th scope="col">Applications</th><th scope="col">Messages</th></tr></thead>
                <tbody>
                  {data.daily.filter((d) => d.messages || d.applications).reverse().map((d) => (
                    <tr key={d.date}><th scope="row">{day(d.date)}</th><td>{d.applications}</td><td>{d.messages}</td></tr>
                  ))}
                </tbody>
              </table>
            </details>
          </section>

          <section className="fk-dash__panel">
            <div className="fk-dash__title"><h2>Open roles</h2><Link prefetch={false} href={list('jobs')}>See all</Link></div>
            {roles.length ? (
              <ul className="fk-dash__roles">
                {roles.map((role) => (
                  <li key={role.id}>
                    <Link prefetch={false} href={`${list('jobs')}/${role.id}`}>
                      <b>{role.title}</b><span>{number(role.applications)}</span>
                      <span className="fk-dash__meter" aria-hidden="true"><i style={{ width: `${(role.applications / busiest) * 100}%` }} /></span>
                      {role.deadline && (!role.acceptingApplications || (role.daysLeft ?? 99) <= 14) && (
                        <small>{role.acceptingApplications ? `Closes ${day(role.deadline)}` : `Closed ${day(role.deadline)}, no longer accepting`}</small>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="fk-dash__empty">No open roles. Add a job to start receiving applications.</p>}
          </section>
        </div>
      </div>
    </>
  )
}
