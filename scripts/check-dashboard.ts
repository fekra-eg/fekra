/** Dashboard arithmetic and CSV safety. npx tsx scripts/check-dashboard.ts */
import assert from 'node:assert/strict'
import { lastDays, parseRange, summarize, type CountRow } from '../src/payload/dashboard'
import { csvCell } from '../src/payload/export-endpoint'

assert.deepEqual(lastDays('2026-03-01', 3), ['2026-02-27', '2026-02-28', '2026-03-01'])
assert.equal(parseRange('30'), 30)
assert.equal(parseRange('31'), null)
assert.equal(parseRange(['7', '30']), null)

const row = (status: string, day: string, count: number, kind = 'messages'): CountRow => ({ kind, status, day, count })
const result = summarize(
  [row('new', '2026-12-22', 2), row('spam', '2026-12-22', 1), row('new', '2026-12-16', 4), row('new', '2026-12-15', 8), row('closed', '2026-01-01', 16), row('new', '2026-12-22', 99, 'applications')],
  'messages', ['new', 'spam', 'closed', 'replied'], '2026-12-22', 7,
)
assert.deepEqual(result, {
  total: 31, current: 7, previous: 8,
  byStatus: { new: 14, spam: 1, closed: 16, replied: 0 },
  daily: [4, 0, 0, 0, 0, 0, 3],
})

assert.equal(csvCell('=HYPERLINK("http://x")'), `"'=HYPERLINK(""http://x"")"`)
assert.equal(csvCell('  @SUM(A1)'), `'  @SUM(A1)`)
assert.equal(csvCell("+1+cmd|'/c calc'!A0"), `'+1+cmd|'/c calc'!A0`)
assert.equal(csvCell('+20 100 123 4567'), '+20 100 123 4567')
assert.equal(csvCell('أحمد, علي'), '"أحمد, علي"')
assert.equal(csvCell(null), '')
console.log('ok')
