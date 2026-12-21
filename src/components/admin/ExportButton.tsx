'use client'

import { Button, useAuth, useConfig, useListQuery } from '@payloadcms/ui'
import { usePathname, useSearchParams } from 'next/navigation'

/** Downloads the list as filtered on screen. The endpoint enforces the admin rule; this only hides the button. */
export function ExportButton() {
  const { user } = useAuth()
  const { config } = useConfig()
  const { data } = useListQuery()
  const search = useSearchParams().toString()
  const collection = usePathname().split('/collections/')[1]?.split('/')[0]

  if (user?.role !== 'admin' || !collection || !data?.totalDocs) return null
  return (
    <Button el="anchor" url={`${config.routes.api}/${collection}/export${search ? `?${search}` : ''}`} buttonStyle="secondary" size="small">
      Export {data.totalDocs} to CSV
    </Button>
  )
}
