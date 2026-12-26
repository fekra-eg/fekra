import { isJobOpen } from '@/lib/job-status'
import { createHash } from 'crypto'

import { NextResponse, after } from 'next/server'

import { notify } from '@/lib/notify'
import { payloadClient } from '@/lib/payload'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { MIN_FILL_SECONDS, applicationSchema, validateCv } from '@/lib/validation'
import { verifyBot } from '@/lib/bot-protection'

export const runtime = 'nodejs'
export const maxDuration = 30

/**
 * Job application endpoint (10.3 - 10.8 / 21.4).
 *
 * The CV is validated server-side and stored in the private applicant-files
 * collection; the public never gets a readable URL for it.
 */
export async function POST(request: Request) {
  const limit = rateLimit(`apply:${clientIp(request)}`, 3, 60_000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'rate_limited', fields: { cv: 'tooMany' } },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    )
  }

  const form = await request.formData().catch(() => null)
  if (!form) return NextResponse.json({ error: 'bad_request' }, { status: 400 })

  const raw = Object.fromEntries(form.entries())
  const parsed = applicationSchema.safeParse({ ...raw, consent: raw.consent === 'on' })
  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form')
      fields[key] =
        issue.message === 'phone'
          ? 'phone'
          : key === 'email'
            ? 'email'
            : key === 'linkedin'
              ? 'url'
              : 'required'
    }
    return NextResponse.json({ error: 'invalid', fields }, { status: 422 })
  }

  const data = parsed.data
  const jobId = Number(data.jobId)
  const tooFast = data.startedAt ? (Date.now() - data.startedAt) / 1000 < MIN_FILL_SECONDS : false
  if (data.website || tooFast) return NextResponse.json({ ok: true })

  const file = form.get('cv')
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'invalid', fields: { cv: 'required' } }, { status: 422 })
  }
  const fileProblem = validateCv(file)
  if (fileProblem) {
    return NextResponse.json({ error: 'invalid', fields: { cv: fileProblem } }, { status: 422 })
  }

  if (!await verifyBot(request, raw, 'application')) {
    return NextResponse.json({ error: 'verification_failed', fields: { botToken: 'required' } }, { status: 422 })
  }

  // Fail closed rather than accepting a CV into a bucket configured for
  // public media. Operators must migrate existing objects before switching.
  if (process.env.S3_PUBLIC_HOST && (!process.env.S3_PRIVATE_BUCKET || process.env.S3_PRIVATE_BUCKET === process.env.S3_BUCKET)) {
    return NextResponse.json({ error: 'server_error' }, { status: 503 })
  }

  const payload = await payloadClient()
  const buffer = Buffer.from(await file.arrayBuffer())
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()

  /*
   * The application is saved (or already was), so the candidate is done
   * waiting. Notifying the team runs after the response — and outside the try,
   * where a failed recipient lookup used to fall into the cleanup branch below
   * and delete the CV of an application that had been stored.
   */
  const notifyTeam = (jobTitle: string, adminPath: string, resubmitted = false) => after(async () => {
    try {
      const settings = await payload.findGlobal({
        slug: 'site-settings',
        depth: 0,
        select: { careersEmails: true },
      })
      await notify(payload, {
        to: (settings.careersEmails as string[] | undefined) ?? [],
        subject: `${resubmitted ? 'Re-submitted' : 'New'} application: ${jobTitle}`,
        replyTo: data.email,
        adminPath,
        // The CV itself, so the team can read it straight from the inbox.
        attachments: [{ filename: `CV - ${data.fullName.replace(/[^\p{L}\p{N} .'-]/gu, '').trim() || 'applicant'}${extension}`, content: buffer }],
        rows: [
          ['Role', jobTitle],
          ['Name', data.fullName],
          ['Email', data.email],
          ['Phone', data.phone],
          ['LinkedIn', data.linkedin],
          ['Language', data.locale],
          ['Note', data.coverNote],
        ],
      })
    } catch (error) {
      payload.logger.error({ err: error }, 'application notification failed')
    }
  })

  let uploadedId: string | number | null = null
  let jobTitle = ''
  try {
    // `select` skips the joins across every localized/rich-text column — only
    // three fields decide whether the role accepts applications.
    const job = await payload.findByID({
      collection: 'jobs',
      id: jobId,
      locale: data.locale && ['en', 'ar', 'de', 'fr', 'es'].includes(data.locale) ? data.locale as 'en' | 'ar' | 'de' | 'fr' | 'es' : 'en',
      depth: 0,
      select: { title: true, roleStatus: true, validThrough: true, _status: true },
    })
    if (!job || !isJobOpen(job) || job._status !== 'published') {
      return NextResponse.json({ error: 'closed', fields: { cv: 'required' } }, { status: 409 })
    }
    jobTitle = String(job.title)

    // 10.7 — the unique index rejects a duplicate; no read-then-write race.
    const dedupeKey = createHash('sha256')
      .update(`${data.email.toLowerCase()}:${jobId}`)
      .digest('hex')

    // Never trust the client filename on disk — Payload gets a safe, derived name.
    const safeName = `${dedupeKey.slice(0, 12)}${extension}`

    const uploaded = await payload.create({
      collection: 'applicant-files',
      overrideAccess: true,
      depth: 0,
      disableTransaction: true, // one row + one S3 PUT — see api/contact
      data: { originalName: file.name },
      file: { data: buffer, name: safeName, mimetype: file.type, size: file.size },
    })
    uploadedId = uploaded.id

    const application = await payload.create({
      collection: 'job-applications',
      overrideAccess: true,
      depth: 0, // nothing reads the populated job/cv back — skip the re-fetch
      disableTransaction: true, // single flat INSERT — see api/contact
      data: {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        linkedin: data.linkedin || undefined,
        coverNote: data.coverNote,
        job: jobId,
        cv: uploaded.id,
        dedupeKey,
        locale: data.locale,
        sourcePath: data.sourcePath,
        utmSource: data.utmSource,
        utmMedium: data.utmMedium,
        utmCampaign: data.utmCampaign,
        referrer: data.referrer,
      },
    })

    notifyTeam(jobTitle, `/admin/collections/job-applications/${application.id}`)
    return NextResponse.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    // If the application record fails after the private upload succeeds, do
    // not leave an orphaned CV in storage. Notification failures never reach
    // this branch because notify() deliberately logs and resolves.
    if (uploadedId !== null) {
      await payload
        .delete({ collection: 'applicant-files', id: uploadedId, overrideAccess: true })
        .catch((cleanupError) => {
          payload.logger.error(
            { err: cleanupError, uploadedId },
            'failed to clean up orphaned applicant file',
          )
        })
    }
    // A duplicate is a success from the candidate's point of view (10.7) —
    // and still reaches the team, who otherwise never see the second attempt
    // (a newer CV, or the same person applying again from another language).
    if (message.includes('dedupeKey') || message.includes('duplicate key')) {
      notifyTeam(jobTitle, '/admin/collections/job-applications', true)
      return NextResponse.json({ ok: true, duplicate: true })
    }
    // Payload also validates file contents, beyond our extension/MIME checks.
    const uploadError = error as { data?: { errors?: { path?: string }[] } }
    if (uploadError.data?.errors?.some((issue) => issue.path === 'file')) {
      return NextResponse.json({ error: 'invalid', fields: { cv: 'fileType' } }, { status: 422 })
    }
    payload.logger.error({ err: error }, 'application submission failed')
    return NextResponse.json({ error: 'server_error' }, { status: 500 })
  }
}
