import { cats, dateLabel, days, percent, price, spendingChange, sum } from './model.ts'
import type { Report, Filter, Page } from './types.ts'

export type Chapter = {
  art: 'total' | 'share' | 'peak' | 'shop' | 'budget' | 'next' | 'average'
  title: string
  value: string
  text: string
  page: Page
  filter?: Filter
  caption: string
  ratio?: number
  day?: string
}
export function chapters(d: Report): Chapter[] {
  const list: Chapter[] = []
  if (d.rows.length) {
    list.push({
      art: 'total',
      title: 'Toplam harcama',
      value: price(d.total),
      text:
        'Bu dönemde ' +
        d.rows.length +
        ' işlem yapıldı.' +
        (d.before
          ? d.total === d.before
            ? ' Harcama önceki dönemle aynı kaldı.'
            : ' Harcama önceki döneme göre ' + spendingChange(d.total, d.before).label + '.'
          : ''),
      page: 'activity',
      caption: 'İşlemleri gör',
    })
    const category = d.totals.indexOf(Math.max(...d.totals))
    const share = d.total ? d.totals[category] / d.total : 0
    list.push({
      art: 'share',
      title: 'En büyük pay',
      value: cats[category].name,
      ratio: share,
      text:
        'Bu kategoriye ' +
        price(d.totals[category]) +
        ' gitti. Toplam harcamadaki payı ' +
        percent(share) +
        '.',
      page: 'activity',
      filter: { cat: category },
      caption: 'Kategoriyi incele',
    })
    const daily = new Map<string, number>()
    const stores = new Map<string, number>()
    for (const row of d.rows) {
      daily.set(row.date, (daily.get(row.date) || 0) + Math.round(row.amount * 100))
      if (row.name && row.name !== 'Bilinmeyen satıcı' && !row.planId)
        stores.set(row.name, (stores.get(row.name) || 0) + 1)
    }
    const [date, cents] = [...daily].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
    list.push({
      art: 'peak',
      title: 'En yüksek gün',
      value: dateLabel(date),
      day: date,
      text:
        'O gün ' +
        d.rows.filter((r) => r.date === date).length +
        ' işlemde toplam ' +
        price(cents / 100) +
        ' harcandı.',
      page: 'activity',
      filter: { date },
      caption: 'O günü aç',
    })
    const shop = [...stores].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'))[0]
    if (shop && shop[1] > 1) {
      const [name, n] = shop
      list.push({
        art: 'shop',
        title: 'En sık uğranan',
        value: name,
        text:
          n +
          ' alışverişte toplam ' +
          price(sum(d.rows.filter((r) => !r.planId && r.name === name))) +
          ' harcandı.',
        page: 'activity',
        filter: { query: name },
        caption: 'Alışverişleri gör',
      })
    }
    if (d.budget) {
      list.push({
        art: 'budget',
        title: 'Bütçe durumu',
        value: percent(d.total / d.budget),
        ratio: d.total / d.budget,
        text:
          d.left < 0
            ? 'Bütçe ' + price(Math.abs(d.left)) + ' aşıldı.'
            : d.left === 0
              ? 'Bütçenin tamamı kullanıldı.'
              : 'Toplam bütçe ' + price(d.budget) + '. Harcamalardan sonra ' + price(d.left) + ' kaldı.',
        page: 'budget',
        caption: 'Bütçeyi incele',
      })
    } else {
      const n = days(d.start, d.until)
      list.push({
        art: 'average',
        title: 'Günlük ortalama',
        value: price(Math.round((d.total * 100) / n) / 100),
        text: n + ' günün ' + daily.size + ' gününde harcama yapıldı. Ortalama tüm günleri kapsıyor.',
        page: 'activity',
        caption: 'Harcama günlerini gör',
      })
    }
  }
  if (d.pending.length)
    list.push({
      art: 'next',
      title: 'Sıradaki taksitler',
      value: price(sum(d.pending)),
      text:
        'Bu dönemde ' +
        d.pending.length +
        ' taksit bekliyor. İlk ödeme ' +
        dateLabel(d.pending[0].date) +
        ' · ' +
        price(d.pending[0].amount) +
        '.',
      page: 'plans',
      caption: 'Taksitleri incele',
    })
  return list
}
