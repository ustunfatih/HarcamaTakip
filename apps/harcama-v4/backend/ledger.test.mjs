import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { ledger, readBudgets, readPlan } from './ledger.mjs'

const target = '00000000-0000-4000-8000-000000000001'
const other = '00000000-0000-4000-8000-000000000002'
const selected = { id: target, currency: 'TRY', name: 'Test planı' }
const alternative = { ...selected, id: other }
const ok = (transactions = []) => ({ has_more: false, transactions })
const expense = (id, date, amount = '-₺100,50') => ({ id, date, amount, flag_color: 'blue' })

// All calls terminate here. Do not load local credentials or open the application's DB.
function fake(reply, plans = [alternative, selected]) {
  const windows = []
  const call = async (method, params) => {
    if (method === 'list_plans') {
      assert.deepEqual(params, {})
      return { default_plan_id: other, plans }
    }
    if (method === 'list_scheduled_transactions') {
      assert.deepEqual(params, { plan_id: target })
      return { scheduled_transactions: [] }
    }
    windows.push([params.since_date, params.until_date])
    assert.equal(method, 'list_transactions')
    assert.equal(params.plan_id, target)
    return reply(params)
  }
  return { call, windows }
}

function source(rows) {
  return fake(({ since_date, until_date }) =>
    ok(rows.filter((r) => r.date >= since_date && r.date <= until_date)),
  )
}

function memory(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  return ledger(db)
}

test('SQLite anlık görüntüleri plan bazında birbirinden ayırır', (t) => {
  const store = memory(t)
  assert.equal(store.get(target), null)
  store.put(target, { entries: [{ name: 'Köşe Büfe' }] })
  store.put(other, { entries: [] })
  const copy = store.get(target)
  copy.entries.length = 0
  assert.equal(store.get(target).entries[0].name, 'Köşe Büfe')
  store.put(target, { entries: [{ name: 'Yeni' }] })
  assert.deepEqual(store.get(target), { entries: [{ name: 'Yeni' }] })
  assert.deepEqual(store.get(other), { entries: [] })
})

test('Varsayılan plan ne olursa olsun yalnız istenen TRY planına erişilir', async () => {
  for (const [planId, plans] of [
    ['', [selected]],
    [null, [selected]],
    [target, []],
    [target, [alternative]],
    [target, [{ ...selected, currency: 'USD' }, alternative]],
    [target, [{ ...selected, currency: undefined }]],
  ]) {
    const api = fake(() => ok(), plans)
    await assert.rejects(readPlan(api.call, planId, '2025-01-02'))
    assert.deepEqual(api.windows, [])
  }
})

test('İlk okuma önceki yılbaşından bugüne üç aylık pencereleri boşluksuz kapsar', async () => {
  const api = source([
    expense('old', '2023-12-31'),
    expense('first', '2024-01-01'),
    expense('leap', '2024-02-29'),
    expense('last', '2025-01-02'),
    expense('tomorrow', '2025-01-03'),
  ])
  const snapshot = await readPlan(api.call, target, '2025-01-02')
  assert.equal(snapshot.from, '2024-01-01')
  assert.equal(snapshot.until, '2025-01-02')
  assert.ok(Number.isFinite(Date.parse(snapshot.updatedAt)))
  assert.deepEqual(api.windows, [
    ['2024-01-01', '2024-03-31'],
    ['2024-04-01', '2024-06-30'],
    ['2024-07-01', '2024-09-30'],
    ['2024-10-01', '2024-12-31'],
    ['2025-01-01', '2025-01-02'],
  ])
  assert.deepEqual(snapshot.entries.map((r) => r.date).sort(), ['2024-01-01', '2024-02-29', '2025-01-02'])
})

test('Artımlı okumada son ay yeniden kurulur, silinenler düşer, tarihi değişen işlem tek kalır', async () => {
  const first = source([
    expense('keep', '2025-04-15', '-₺5,00'),
    expense('move', '2025-04-30'),
    expense('delete', '2025-05-01'),
  ])
  const previous = await readPlan(first.call, target, '2025-05-31')
  const before = structuredClone(previous)
  const api = source([expense('move', '2025-05-02', '-₺20,00'), expense('new', '2025-06-05', '-₺7,50')])
  const next = await readPlan(api.call, target, '2025-06-05', previous)
  assert.deepEqual(api.windows, [['2025-05-01', '2025-06-05']])
  assert.deepEqual(previous, before)
  assert.deepEqual(next.entries.map((r) => [r.date, r.amount]).sort(), [
    ['2025-04-15', 5],
    ['2025-05-02', 20],
    ['2025-06-05', 7.5],
  ])
})

test('Yıl değişiminde ve gelecekteki kayıtla karşılaşınca geçmiş baştan okunur', async () => {
  for (const [from, until] of [
    ['2024-01-01', '2025-12-31'],
    ['2025-01-01', '2026-01-03'],
  ]) {
    const previous = { from, until, entries: [{ id: 'stale', date: '2025-02-01' }] }
    const api = source([])
    const snapshot = await readPlan(api.call, target, '2026-01-01', previous)
    assert.deepEqual(api.windows[0], ['2025-01-01', '2025-03-31'])
    assert.deepEqual(api.windows.at(-1), ['2026-01-01', '2026-01-01'])
    assert.deepEqual(snapshot.entries, [])
  }
})

test('has_more işaretli yanıt atılır, alt aralıklar tam olana kadar bölünür', async () => {
  const previous = { from: '2024-01-01', until: '2025-01-02', entries: [] }
  const api = fake(({ since_date, until_date }) =>
    since_date === until_date
      ? ok([expense(since_date, since_date)])
      : { has_more: true, transactions: [expense('partial', since_date, '-₺999,00')] },
  )
  const snapshot = await readPlan(api.call, target, '2025-01-03', previous)
  assert.deepEqual(api.windows, [
    ['2025-01-01', '2025-01-03'],
    ['2025-01-01', '2025-01-02'],
    ['2025-01-01', '2025-01-01'],
    ['2025-01-02', '2025-01-02'],
    ['2025-01-03', '2025-01-03'],
  ])
  assert.deepEqual(snapshot.entries.map((r) => r.date).sort(), ['2025-01-01', '2025-01-02', '2025-01-03'])
  assert.ok(snapshot.entries.every((r) => r.amount === 100.5))
})

test('Tek günlük sınır veya bağlantı hatası önceki SQLite kaydını değiştirmez', async (t) => {
  const store = memory(t)
  const previous = { from: '2024-01-01', until: '2025-01-01', entries: [{ id: 'kept', date: '2025-01-01' }] }
  store.put(target, previous)
  for (const failure of [
    () => ({ has_more: true, transactions: [] }),
    () => {
      throw Error('offline')
    },
  ]) {
    const api = fake(({ since_date, until_date }) => {
      if (since_date !== until_date) return { has_more: true, transactions: [] }
      if (since_date === '2025-01-01') return ok([expense('new', since_date)])
      return failure()
    })
    await assert.rejects(async () => {
      const data = await readPlan(api.call, target, '2025-01-02', store.get(target))
      store.put(target, data)
    })
    assert.deepEqual(api.windows.at(-1), ['2025-01-02', '2025-01-02'])
    assert.deepEqual(store.get(target), previous)
  }
})

test('Eksik yanıt, yanlış veri tipi veya pencere dışı tarih aktarımı durdurur', async () => {
  for (const data of [
    null,
    {},
    { transactions: [] },
    { has_more: 'false', transactions: [] },
    { has_more: false, transactions: {} },
    ok([null]),
    ok([{}]),
    ok([expense('  ', '2024-01-01')]),
    ok([expense('blank', '2024-01-02', ' ')]),
    ok([expense('milliunits', '2024-03-01', -25000)]),
    ok([expense('invalid', '2024-02-30')]),
    ok([expense('timestamp', '2024-02-29T00:00:00Z')]),
    ok([expense('early', '2023-12-31')]),
    ok([expense('late', '2024-04-01')]),
  ]) {
    const api = fake(() => data)
    await assert.rejects(readPlan(api.call, target, '2025-01-01'))
    assert.equal(api.windows.length, 1)
  }
})
test('Her yenileme gelecekteki taksitleri yeniler ve notu saklamaz', async () => {
  const api = source([expense('posted', '2026-01-11')])
  let pending = [
    { ...expense('scheduled', '2026-01-13'), memo: '2/3 | özel not', frequency: 'never', payee_name: 'Test' },
  ]
  const call = (method, params) =>
    method === 'list_scheduled_transactions' ? { scheduled_transactions: pending } : api.call(method, params)
  const snapshot = await readPlan(call, target, '2026-01-11')
  assert.equal(snapshot.entries.length, 1)
  assert.equal(snapshot.installments.length, 1)
  assert.equal(snapshot.installments[0].scheduled[0].index, 2)
  assert.equal(JSON.stringify(snapshot).includes('özel not'), false)
  pending = []
  const next = await readPlan(call, target, '2026-01-11', snapshot)
  assert.equal(next.installments.length, 0)
  assert.deepEqual(next.entries, snapshot.entries)
  for (const invalid of [null, [{ date: '2026-04-31', id: 'x', amount: '-10' }]]) {
    pending = invalid
    await assert.rejects(readPlan(call, target, '2026-01-11', snapshot))
  }
})

const qatari = { ...alternative, currency: 'QAR', name: 'İkinci plan' }
const card = {
  id: 'private-card',
  name: '🟩 Bonus',
  type: 'creditCard',
  closed: false,
  balance: 'private-balance',
  note: 'private-note',
}

function budgets() {
  const calls = []
  const accounts = { [target]: [card], [other]: [card] }
  const posted = {
    [target]: [{ ...expense('try', '2025-01-05'), account_name: card.name, flag_color: 'purple' }],
    [other]: [{ ...expense('qar', '2025-01-05', '-10.50'), account_name: card.name }],
  }
  const call = async (method, params) => {
    calls.push({ method, ...params })
    if (method === 'list_plans') {
      assert.deepEqual(params, {})
      return { plans: [{ ...qatari, id: 'unknown-budget' }, qatari, selected] }
    }
    const id = params.plan_id
    assert.ok(id === target || id === other)
    if (method === 'list_accounts') {
      assert.deepEqual(params, { plan_id: id, include_closed: true })
      return { accounts: accounts[id] }
    }
    if (method === 'list_transactions')
      return ok(posted[id].filter((r) => r.date >= params.since_date && r.date <= params.until_date))
    assert.equal(method, 'list_scheduled_transactions')
    return {
      scheduled_transactions: posted[id].map((r) => ({
        ...r,
        date: '2025-04-10',
        memo: '1/3 | private-memo',
      })),
    }
  }
  return { accounts, posted, calls, call }
}

test('İki bütçe yalnız yapılandırılmış kimliklerle ayrı okunur, özel alanlar saklanmaz', async () => {
  const api = budgets()
  const data = await readBudgets(api.call, target, '2025-03-01', null, other)
  assert.equal(api.calls.filter((c) => c.method === 'list_plans').length, 1)
  assert.equal(data.alternatives.length, 1)
  const [second] = data.alternatives
  const keys = new Set()
  for (const [snapshot, plan, person, amount] of [
    [data, selected, 2, 100.5],
    [second, qatari, 1, 10.5],
  ]) {
    const { source, entries, installments } = snapshot
    assert.deepEqual(source, {
      id: source.id,
      name: plan.name,
      currency: plan.currency,
      accounts: [{ id: source.accounts[0].id, name: card.name, type: card.type }],
    })
    for (const id of [source.id, source.accounts[0].id]) {
      assert.match(id, /^[0-9a-f]{32}$/)
      keys.add(id)
    }
    for (const rows of [entries, installments]) {
      assert.equal(rows.length, 1)
      assert.equal(rows[0].account, card.name)
      assert.equal(rows[0].amount, amount)
      assert.equal(rows[0].person, person)
    }
  }
  assert.equal(keys.size, 4)
  assert.doesNotMatch(JSON.stringify(data), /private-|00000000-0000-4000/)

  api.calls.length = 0
  const single = await readBudgets(api.call, target, '2025-03-02', data)
  assert.deepEqual(single.alternatives, [])
  assert.ok(api.calls.every((c) => c.method === 'list_plans' || c.plan_id === target))
  assert.deepEqual(single.source, data.source)
  for (const [first, second] of [
    [target, target],
    [target, 'missing'],
    [other, target],
    ['', other],
  ]) {
    api.calls.length = 0
    await assert.rejects(readBudgets(api.call, first, '2025-03-01', null, second))
    assert.deepEqual(api.calls, [{ method: 'list_plans' }])
  }
})

test('Kapalı, bilinmeyen veya adaş hesaplar harcama ve taksit kaynağı olamaz', async () => {
  const api = budgets()
  const labels = ['🏳️‍🌈 Kart ', 'Kapalı', 'Birden çok', 'Birden çok ', 'Adaş', 'Adaş']
  api.accounts[target] = labels.map((name, i) => ({
    ...card,
    id: 'card-' + i,
    name,
    closed: i === 1 || i === 3,
  }))
  api.posted[target] = [...labels, '🏳️‍🌈 Kart', 'Kart', undefined].map((account_name, i) => ({
    ...expense('txn-' + i, '2025-01-02'),
    account_name,
  }))
  const data = await readBudgets(api.call, target, '2025-03-01')
  assert.deepEqual(
    data.source.accounts.map((a) => a.name),
    ['🏳️‍🌈 Kart'],
  )
  for (const rows of [data.entries, data.installments]) {
    assert.deepEqual(
      rows.map((r) => r.account),
      ['🏳️‍🌈 Kart'],
    )
  }
})

test('İlk geçişte ve hesap adı tekrar kullanıldığında yalnız ilgili bütçe baştan okunur', async () => {
  const api = budgets()
  const old = {
    from: '2024-01-01',
    until: '2025-02-01',
    entries: [{ date: '2024-02-01', account: 'Yanlış' }],
  }
  const first = await readBudgets(api.call, target, '2025-03-01', old, other)
  assert.deepEqual(
    first.entries.map((e) => e.account),
    [card.name],
  )
  api.calls.length = 0
  api.accounts[target] = [
    { ...card, id: 'new-card' },
    { ...card, name: 'Yeni isim' },
  ]
  api.posted[target] = [{ ...api.posted[target][0], account_name: 'Yeni isim' }]
  const second = await readBudgets(api.call, target, '2025-03-02', first, other)
  assert.deepEqual(
    second.entries.map((e) => e.account),
    ['Yeni isim'],
  )
  assert.equal(second.source.accounts[1].id, first.source.accounts[0].id)
  assert.notEqual(second.source.accounts[0].id, first.source.accounts[0].id)
  assert.deepEqual(second.alternatives[0].entries, first.alternatives[0].entries)
  const start = (id) => api.calls.find((c) => c.method === 'list_transactions' && c.plan_id === id).since_date
  assert.equal(start(target), '2024-01-01')
  assert.equal(start(other), '2025-03-01')
})

test('Hatalı hesap listesi ikinci bütçede bile tüm aktarımı durdurur', async () => {
  for (const rows of [
    null,
    {},
    [null],
    [card, card],
    [{ ...card, closed: undefined }],
    [{ ...card, name: '' }],
  ]) {
    const api = budgets()
    api.accounts[other] = rows
    await assert.rejects(readBudgets(api.call, target, '2025-03-01', null, other), /Hesap/)
  }
})

test('Kategorisiz eski kayıtta geçmiş bir kez yenilenir ve eşleşen bölünmüş işlemin her payı korunur', async () => {
  const api = budgets()
  const first = await readBudgets(api.call, target, '2025-03-01')
  delete first.entries[0].category
  api.posted[target][0].category_name = 'Split'
  const call = async (method, params) => {
    if (method === 'list_current_month') {
      assert.deepEqual(params, { plan_id: target, include_hidden: true })
      return {
        categories: [
          { categories: ['Sağlık', 'Cihaz'].map((id) => ({ id, category_name: id, activity: '-20' })) },
        ],
      }
    }
    if (method === 'list_transactions' && params.category_id) {
      const id = params.category_id
      const row = {
        ...api.posted[target][0],
        id,
        type: 'split',
        parent_transaction_id: 'try',
        category_name: id,
        amount: id === 'Sağlık' ? '-70.20' : '-30.30',
      }
      return ok([row, row, { ...row, id: 'unrelated', parent_transaction_id: 'x' }])
    }
    return api.call(method, params)
  }
  const second = await readBudgets(call, target, '2025-03-02', first)
  assert.equal(second.entries.length, 1)
  assert.equal(second.entries[0].amount, 100.5)
  assert.equal(second.entries[0].cat, 5)
  assert.deepEqual(second.entries[0].parts, [
    { category: 'Sağlık', amount: 70.2 },
    { category: 'Cihaz', amount: 30.3 },
  ])
  const next = await readBudgets(api.call, target, '2025-03-03', second)
  assert.deepEqual(next.entries, second.entries)
  const missing = await readBudgets(
    (method, p) => (p.category_id === 'Cihaz' ? ok([]) : call(method, p)),
    target,
    '2025-03-04',
  )
  assert.equal(missing.entries[0].category, 'Bölünmüş işlem')
  assert.equal(missing.entries[0].parts, undefined)
})
