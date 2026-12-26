/**
 * Structured data is server-rendered into the HTML so crawlers that do not run
 * JavaScript still see it (19.2).
 */
export function JsonLd({ data }: { data: object | null | (object | null)[] }) {
  // A builder returns null when it has nothing valid to say (an expired job).
  const payload = (Array.isArray(data) ? data : [data]).filter((item): item is object => item !== null)
  return (
    <>
      {payload.map((item, i) => (
        <script
          key={i}
          type="application/ld+json"
          // Only `<` is escaped — JSON-LD must stay valid JSON.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, '\\u003c') }}
        />
      ))}
    </>
  )
}
