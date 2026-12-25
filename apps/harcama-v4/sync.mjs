import { settings, database, localDay } from './backend/config.mjs'
import { ledger, readBudgets } from './backend/ledger.mjs'
import { withYnab } from './backend/codex.mjs'
process.umask(0o077)
const { linkId, planId, secondaryPlanId } = settings()
const db = database()
try {
  const store = ledger(db)
  const previous = process.argv.includes('--full') ? null : store.get(planId)
  const data = await withYnab(linkId, (call) =>
    readBudgets(call, planId, localDay(), previous, secondaryPlanId),
  )
  store.put(planId, data)
  console.log(
    'YNAB MCP aktarımı tamamlandı.',
    data.from,
    '–',
    data.until,
    '·',
    data.entries.length,
    'harcama',
    data.installments.length,
    'plan',
    data.installments.reduce((n, p) => n + p.scheduled.length, 0),
    'taksit',
  )
} catch (error) {
  console.error('YNAB MCP aktarımı tamamlanamadı. Önceki kayıt korundu.', error.code || 'MCP_SYNC_FAILED')
  process.exitCode = 1
} finally {
  db.close()
}
