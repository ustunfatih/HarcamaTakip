import assert from 'node:assert/strict'
import test from 'node:test'
import { scheduledPlans } from './installments.mjs'

const members = [
  { person: 1, flag: 'blue' },
  { person: 1, flag: 'green' },
  { person: 2, flag: 'purple' },
  { person: 3, flag: 'orange' },
]
function payment(id, date, memo, fields = {}) {
  return {
    id,
    date,
    memo,
    frequency: 'never',
    amount: '-₺1.250,00',
    account_name: 'Örnek kart',
    payee_name: 'Örnek mağaza',
    flag_color: 'blue',
    category_name: 'Alışveriş',
    ...fields,
  }
}
const plans = (...rows) => scheduledPlans(rows, members)
const first = payment('a', '2026-12-31', '4/6')
const second = payment('b', '2027-02-01', '5/6', { amount: '-1,249.99 TRY', flag_color: 'green' })
const last = payment('c', '2027-02-26', '6/6 | özel not', { amount: '-₺1.250,01' })

test('Gerçek tarihleri, sıraları ve kuruşları korur, ilk üç ödemeyi üretmez', () => {
  const result = plans(last, first, second)
  assert.equal(result.length, 1)
  const [{ id, scheduled, ...plan }] = result
  assert.deepEqual(plan, {
    name: 'Örnek mağaza',
    account: 'Örnek kart',
    cat: 2,
    category: 'Alışveriş',
    person: 1,
    amount: 1250,
    start: first.date,
    count: 6,
  })
  assert.deepEqual(
    scheduled.map(({ id, ...fields }) => fields),
    [
      { date: first.date, amount: 1250, index: 4 },
      { date: second.date, amount: 1249.99, index: 5 },
      { date: last.date, amount: 1250.01, index: 6 },
    ],
  )
  assert.equal(new Set(scheduled.map((s) => s.id)).size, 3)
  assert.equal(plans(second, last)[0].id, id)
  assert.deepEqual(plans(first, second, last), result)
  assert.ok(!JSON.stringify(result).includes('özel not'))
})

test('Tekrarlı ödeme için de yalnız verilen tarih kullanılır', () => {
  for (const [memo, index] of [
    ['7/12', 7],
    ['Taksit: 4 / 12', 4],
    ['10/12. taksit', 10],
    ['Taksit sayısı: 12, kalan taksit sayısı: 3', 10],
    ['Açıklama | TOPLAM TAKSİT SAYISI: 12 | KALAN TAKSİT SAYISI: 1 | not', 12],
    ['toplam 12 taksit, kalan 3', 10],
    ['TOPLAM TAKSİT: 12 | KALAN: 2', 11],
    ['Toplam 12, kalan 1 taksit | açıklama', 12],
    ['açıklama | 4/12', 4],
    ['açıklama|7/12|özel not', 7],
  ]) {
    const result = plans(payment('test', '2027-01-15', memo, { frequency: 'monthly', flag_color: 'orange' }))
    assert.equal(result.length, 1, memo)
    assert.equal(result[0].count, 12)
    assert.equal(result[0].person, 3)
    assert.deepEqual(
      result[0].scheduled.map((s) => s.index),
      [index],
    )
    assert.ok(!JSON.stringify(result).includes('açıklama'))
  }
})

test('Aynı alıcıda aynı ay başlayan iki farklı alışverişin ödemeleri karışmaz', () => {
  const rows = [
    { ...first, date: '2026-12-27' },
    { ...first, date: '2026-12-28', id: 'd', amount: '-₺1.251,00' },
    { ...second, date: '2027-01-26', id: 'e', amount: '-₺1.251,00' },
    { ...second, date: '2027-01-27' },
  ]
  const result = plans(...rows)
  assert.deepEqual(
    result.map((p) => p.scheduled.map((s) => s.amount)),
    [
      [1250, 1249.99],
      [1251, 1251],
    ],
  )
  assert.deepEqual(plans(...rows.reverse()), result)
  assert.equal(plans(rows[0], rows[2]).length, 2)
})

test('Çok yakın iki tutarda dahi aynı kuruşlu ödemeye öncelik verir', () => {
  const result = plans(
    first,
    { ...first, id: 'd', amount: '-1250,02' },
    { ...second, id: 'e', amount: '-1250,02' },
    { ...second, amount: '-1250,00' },
  )
  assert.equal(result.length, 2)
  for (const p of result)
    assert.deepEqual(
      p.scheduled.map((s) => s.amount),
      [p.amount, p.amount],
    )
})

test('Kişi, hesap, satıcı, kategori, taksit sayısı, zaman ve sıra bilgileri eşleşmelidir', () => {
  for (const patch of [
    { flag_color: 'purple' },
    { account_name: 'İkinci kart' },
    { payee_name: 'Diğer mağaza' },
    { category_name: 'Giyim' },
    { amount: '-₺1.260,00' },
    { memo: '5/12' },
    { memo: '6/6' },
    { memo: '4/6' },
    { date: '2027-01-01' },
    { date: '2027-03-01' },
  ]) {
    const result = plans(first, { ...second, ...patch })
    assert.deepEqual(
      result.map((p) => p.scheduled.length),
      [1, 1],
      JSON.stringify(patch),
    )
  }
})

test('Tarih, normal açıklama, eksik veya çelişkili sıra bilgisi taksit oluşturmaz', () => {
  for (const memo of [
    undefined,
    null,
    12,
    '',
    'Aylık ödeme',
    '12/02/2027',
    '2026/12/31',
    '2/3/26',
    '4/2027',
    'ödeme 4/6',
    '4/6 tarihinde',
    '0/3',
    '13/12',
    '1/0',
    '1/999',
    '3 / 6 / 9',
    'açıklama | 12/03/2027',
    'açıklama | 2/3 tarihinde',
    '3/6 | 4/6',
    'toplam 12 taksit, kalan 0',
    'toplam 3 taksit kalan 4',
    '12 taksit',
  ])
    assert.deepEqual(plans({ ...first, memo }), [], String(memo))
})

test('Yalnız işaretli transfer çıkışı hesaba katılır, hedef hesap ve özel not aktarılmaz', () => {
  const transfer = {
    transfer_account_name: 'Özel kredi hesabı',
    transfer_account_id: 'private-destination',
    payee_name: 'Transfer : Özel kredi hesabı',
    category_name: 'Credit Card Payments',
  }
  const a = Object.freeze({ ...first, ...transfer, memo: 'özel bilgi | 4/6' })
  const b = Object.freeze({ ...second, ...transfer, memo: '5/6 | özel bilgi' })
  const batch = plans(a, b, { ...a, id: 'incoming', amount: '₺1.250,00' })
  assert.equal(batch.length, 1)
  assert.equal(batch[0].account, first.account_name)
  assert.equal(batch[0].name, 'Borç taksiti')
  assert.deepEqual(
    batch[0].scheduled.map((s) => s.index),
    [4, 5],
  )
  assert.doesNotMatch(JSON.stringify(batch), /Özel kredi hesabı|private-destination|özel bilgi/)
  assert.deepEqual(plans({ ...a, memo: 'normal transfer' }), [])
  assert.deepEqual(plans({ ...a, memo: '12/03/2027' }), [])
  assert.deepEqual(plans({ ...a, flag_color: undefined }), [])
  assert.deepEqual(plans({ ...a, category_name: 'Gelir' }), [])
  assert.deepEqual(plans({ ...a, amount: '₺1.250,00' }), [])
  assert.equal(plans({ ...a, payee_name: 'Örnek Banka' })[0].name, 'Örnek Banka')
  assert.equal(plans({ ...a, payee_name: undefined })[0].name, 'Borç taksiti')
  assert.equal(plans(a, { ...b, transfer_account_id: 'other' }).length, 2)
})

test('Bozuk, gelir, silinmiş veya aile dışı kayıtları işlemez', () => {
  for (const patch of [
    { flag_color: undefined },
    { flag_color: 'yellow' },
    { amount: '₺100,00' },
    { amount: '-$120.00' },
    { transfer_account_name: {} },
    { splits: [null] },
    { payee_name: [] },
    { category_name: 'Inflow: Ready to Assign' },
    { date: '2027-02-29' },
    { deleted: true },
    { id: '' },
  ])
    assert.deepEqual(plans({ ...first, ...patch }), [], JSON.stringify(patch))
  assert.deepEqual(plans(undefined, null, false, {}), [])
  assert.deepEqual(scheduledPlans(null, members), [])
  assert.deepEqual(scheduledPlans([first], []), [])
})

test('Aynı kaynak bir kez sayılır, çelişkili kayıtlar sessizce birleştirilmez', () => {
  assert.deepEqual(plans(first, second, first, second), plans(first, second))
  assert.deepEqual(plans(first, { ...first, memo: '4/6 | yeni bilgi' }), plans(first))
  assert.deepEqual(plans(first, { ...first, memo: '5/6' }), [])
  assert.deepEqual(plans(first, { ...first, amount: '-₺650,00' }), [])
})
