// Synthetic MCP rows only. No account, token or network is needed.
import assert from 'node:assert/strict'
import test from 'node:test'
import { normalize } from './normalize.mjs'

const members = [
  { person: 1, flag: 'blue' },
  { person: 1, flag: 'green' },
  { person: 2, flag: 'purple' },
  { person: 3, flag: 'orange' },
]
const sample = {
  id: '00000000-0000-4000-8000-000000000001',
  amount: '-₺1.234,50',
  date: '2026-12-19',
  category_name: '🛒 Market',
  account_name: 'Örnek Kart',
  payee_name: 'Mahalle Bakkalı',
  flag_color: 'blue',
  approved: true,
  cleared: 'cleared',
  memo: 'Bu bilgi sadece YNAB’da kalmalı',
}
const rows = (...overrides) => overrides.map((patch, i) => ({ ...sample, id: 'test-' + i, ...patch }))
const read = (...overrides) => normalize(rows(...overrides), members)

test('Yalnız Entry alanları kalır, dış kimlik gizlenir, satıcı ve hesap korunur', () => {
  const [item] = normalize([Object.freeze(sample)], members)
  assert.match(item.id, /^ynab-[a-f0-9]{32}$/)
  assert.deepEqual(item, {
    id: item.id,
    name: 'Mahalle Bakkalı',
    date: '2026-12-19',
    amount: 1234.5,
    person: 1,
    cat: 0,
    category: '🛒 Market',
    account: 'Örnek Kart',
  })
  assert.equal(normalize([{ ...sample, memo: 'Başka not' }], members)[0].id, item.id)
  const [missing] = read({ payee_name: undefined, account_name: undefined })
  assert.equal(missing.name, 'Bilinmeyen satıcı')
  assert.equal(missing.account, 'Diğer hesap')
})

test('Bir kişinin iki rengi olabilir, izin verilmeyen veya çelişkili renk aktarılmaz', () => {
  const colors = ['blue', 'green', 'purple', 'orange', 'red', 'yellow', undefined, '', 'Blueberry', 1]
  const input = rows(...colors.map((flag_color) => ({ flag_color })))
  assert.deepEqual(
    normalize(input, members).map((r) => r.person),
    [1, 1, 2, 3],
  )
  const conflict = [...members, { person: 2, flag: 'Blue' }, members[0], { person: 0, flag: 'red' }]
  assert.deepEqual(
    normalize(input, conflict).map((r) => r.person),
    [1, 2, 3],
  )
  assert.deepEqual(normalize(input, []), [])
  assert.deepEqual(normalize(input, [null, { person: '1', flag: 'green' }]), [])
})

test('Türkçe ve İngilizce TRY çıkışları kuruşu korur', () => {
  const values = ['-₺1.234.567,89', '-₺1,234,567.89', '₺-0,01', '−1 234,90 TL', '-TRY 3.50', '-42', '-5,2']
  assert.deepEqual(
    read(...values.map((amount) => ({ amount }))).map((r) => r.amount),
    [1234567.89, 1234567.89, 0.01, 1234.9, 3.5, 42, 5.2],
  )
})

test('Simge içermeyen QAR çıkışları desteklenir, yabancı simgeler kabul edilmez', () => {
  const input = rows(
    ...['-12.50', '-12,50 QAR', 'QAR -12.50', '-₺1,00', '-20 TRY', '-3 TL', '-$4.00'].map((amount) => ({
      amount,
    })),
  )
  assert.deepEqual(
    normalize(input, members, { currency: 'QAR' }).map((r) => r.amount),
    [12.5, 12.5, 12.5],
  )
  assert.deepEqual(
    normalize(input, members).map((r) => r.amount),
    [12.5, 1, 20, 3],
  )
  assert.deepEqual(normalize(input, members, { currency: 'USD' }), [])
})

test('Pozitif, sıfır, başka para birimi, belirsiz veya bozuk tutarlar kabul edilmez', () => {
  const invalid = [
    '₺1.234,56',
    '+₺45,80',
    '0',
    '-0.00',
    '-$12.50',
    '-42 EUR',
    '-₺15 ₺',
    '1-2',
    '-1e3',
    '-1.234',
    '-1,234',
    '-12,34,567.89',
    '-2.3333',
    '-9 8',
    '-9999999999999999.99',
    -100000,
    null,
    undefined,
    {},
    '',
    'NaN',
    '-Infinity',
  ]
  assert.deepEqual(read(...invalid.map((amount) => ({ amount }))), [])
})

test('Silinenler, transferler, kart ödemeleri ve sistem gelirleri dışarıda kalır', () => {
  assert.deepEqual(
    read(
      { deleted: true },
      { transfer_account_name: 'Birikim' },
      { transfer_account_id: 'older-api' },
      { payee_name: 'Transfer : Banka' },
      { category_name: 'Credit Card Payments' },
      { category_name: 'Kredi Kartı Ödemesi' },
      { category_name: 'Inflow: Ready to Assign' },
      { category_name: 'Gelir' },
      { category_name: 'Income' },
      { category_name: 'Maaş' },
    ),
    [],
  )
})

test('ISO gün doğrulaması artık yıl, ay sonu ve bozuk alanları ayırt eder', () => {
  const dates = ['2026-02-29', '2026-04-31', '2026-13-01', '2024-02-29', '2026-1-5', '19.12.2026', null]
  assert.deepEqual(
    read(...dates.map((date) => ({ date }))).map((r) => r.date),
    ['2024-02-29'],
  )
  assert.deepEqual(
    read({ id: '' }, { id: undefined }, { id: {} }, { type: 'unknown' }, { category_name: [] }),
    [],
  )
  assert.deepEqual(normalize([null, undefined, false], members), [])
  assert.deepEqual(normalize({ transactions: [sample] }, members), [])
})

test('Aynı kayıt tek kez sayılır, farklı tutara sahip aynı kimlik güvenle atlanır', () => {
  const a = { ...sample, id: 'a' }
  const b = { ...sample, id: 'b' }
  assert.equal(normalize([a, b, a, { ...b, memo: 'Değişti' }], members).length, 2)
  const changed = { ...a, amount: '-₺10' }
  assert.deepEqual(normalize([a, changed, a, b], members), normalize([b], members))
  assert.deepEqual(normalize([changed, a], members), [])
})

test('Bölünmüş işlemde parçalar ve ana kayıt birlikte sayılmaz', () => {
  const parent = { ...sample, type: 'transaction', category_name: 'Split', amount: '-100,00' }
  const part = { ...sample, id: 'child', type: 'split', amount: '-20,00', parent_transaction_id: parent.id }
  for (const input of [
    [part, parent],
    [parent, part, part],
  ]) {
    assert.deepEqual(
      normalize(input, members).map((r) => r.amount),
      [100],
    )
  }
  assert.deepEqual(
    normalize([part, part], members).map((r) => r.amount),
    [20],
  )
  assert.deepEqual(normalize([part, { ...parent, flag_color: 'red' }], members), [])
  assert.deepEqual(read({ type: 'split' }, { parent_transaction_id: '' }), [])
})

test('Türkçe ve İngilizce kategoriler uygulamanın altı grubuna karşılık gelir', () => {
  const cases = [
    ['Gıda', 'Groceries'],
    ['YEME İÇME', 'Dining Out'],
    ['Alışveriş', 'Shopping'],
    ['🚗 Ulaşım', 'Transportation'],
    ['Ev ve Faturalar', 'Utilities'],
    ['Diğer', 'Uncategorized', 'Sağlık', undefined],
  ]
  cases.forEach((examples, i) => {
    const output = read(...examples.map((category_name) => ({ category_name, memo: 'Kira' })))
    assert.deepEqual(
      output.map((r) => r.cat),
      examples.map(() => i),
    )
  })
})
