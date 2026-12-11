import redirectMap from '../../redirects.json'

const FROM = new Set(redirectMap.map((r) => r.from))

/** A path next.config 301s away. Never list it: sitemaps and hubs must link the destination. */
export const redirectsAway = (path: string) => FROM.has(path)

/** Remove only the obsolete cache-buster, preserving filters and attribution. */
export function withoutCacheBuster(requestUrl: URL): URL {
  const url = new URL(requestUrl)
  url.searchParams.delete('nocache')
  url.pathname = url.pathname.replace(/\/+$/, '') || '/'
  url.pathname = url.pathname.replace(/^\/en(?=\/|$)/, '') || '/'
  const visited = new Set<string>()
  // The redirect map uses literal segments and single-segment :parameters.
  // Resolve the same map here so old paths plus nocache still take one hop.
  while (!visited.has(url.pathname)) {
    visited.add(url.pathname)
    const segments = url.pathname.split('/')
    let destination: string | undefined
    for (const entry of redirectMap) {
      const pattern = entry.from.split('/')
      if (pattern.length !== segments.length) continue
      const parameters: Record<string, string> = {}
      if (!pattern.every((segment, index) => {
        if (!segment.startsWith(':')) return segment === segments[index]
        parameters[segment.slice(1)] = segments[index] ?? ''
        return Boolean(segments[index])
      })) continue
      destination = entry.to.replace(/:([a-zA-Z]+)/g, (token, name: string) => parameters[name] ?? token)
      break
    }
    if (!destination) break
    const target = new URL(destination, url)
    url.pathname = target.pathname
    for (const [key, value] of target.searchParams) url.searchParams.set(key, value)
  }
  return url
}
