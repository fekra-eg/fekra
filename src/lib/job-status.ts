/** Payload's day picker saves midnight. Include the selected calendar day. */
export function jobDeadline(value?: string | null) {
  if (!value) return undefined
  return /^\d{4}-\d\d-\d\d(?:T00:00:00(?:\.000)?Z)?$/.test(value)
    ? value.slice(0, 10) + 'T23:59:59.999Z'
    : value
}

export function isJobOpen(job: { roleStatus?: string | null; validThrough?: string | null }, now = Date.now()) {
  const deadline = jobDeadline(job.validThrough)
  return job.roleStatus === 'open' && (!deadline || Date.parse(deadline) >= now)
}
