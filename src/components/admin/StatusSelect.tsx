'use client'

import { toast, useConfig } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

type Props = { collection: string; id: number | string; status: string; statuses: readonly string[]; label: string }

/** Moves a lead on without opening it — a plain PATCH through the collection's own access rules. */
export function StatusSelect({ collection, id, status, statuses, label }: Props) {
  const { config } = useConfig()
  const router = useRouter()
  const [value, setValue] = useState(status)
  const [saving, setSaving] = useState(false)
  const [refreshing, startTransition] = useTransition()

  async function save(next: string) {
    setValue(next)
    setSaving(true)
    try {
      const res = await fetch(`${config.routes.api}/${collection}/${id}?depth=0`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      })
      if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'Your session has expired. Sign in again.' : `Could not save the status (${res.status}).`)
      toast.success(`${label} moved to ${next}.`)
      startTransition(() => router.refresh())
    } catch (error) {
      setValue(status)
      toast.error(error instanceof Error ? error.message : 'Could not save the status.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <select className="fk-dash__select" aria-label={`Status of ${label}`} value={value} disabled={saving || refreshing} onChange={(event) => void save(event.target.value)}>
      {statuses.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  )
}
