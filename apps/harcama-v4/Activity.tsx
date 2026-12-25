import { useState, type FormEvent, type ReactNode } from 'react'
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Pencil,
  Plus,
  Search,
  SearchX,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import type { Ctx, Entry, Filter } from './types'
import {
  accounts,
  cats,
  currencySymbol,
  categoryBreakdown,
  categoryName,
  categoryRows,
  dateLabel,
  firstDay,
  parsePrice,
  payments,
  people,
  price,
  sum,
  today,
} from './model'
import { Avatar, Card, Choice } from './ui'
import { localBrand } from './merchant'
import './activity.css'
const logos = import.meta.glob<string>('./assets/brands/*.{svg,png,webp}', {
  query: '?url',
  eager: true,
  import: 'default',
})

const normalize = (value: string) =>
  value
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')

function mark(background: string, content: ReactNode, color = '#fff') {
  return (
    <span className="merchant-mark" aria-hidden="true" style={{ background, color }}>
      {content}
    </span>
  )
}

export function Merchant({ entry }: { entry: Pick<Entry, 'name' | 'cat' | 'category'> }) {
  const brand = localBrand(entry.name, currencySymbol === 'QAR' ? 'QAR' : 'TRY')
  if (brand) {
    const [slug, bg, size, invert] = brand
    const prefix = './assets/brands/' + slug
    const url = logos[prefix + '.webp'] || logos[prefix + '.svg'] || logos[prefix + '.png']
    if (url)
      return mark(
        bg,
        <img
          src={url}
          alt=""
          decoding="async"
          style={{
            width: size + '%',
            height: size + '%',
            filter: invert ? 'invert(1)' : undefined,
          }}
        />,
      )
  }
  const emoji = entry.category?.match(
    /^\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/u,
  )?.[0]
  const { color, icon: Icon } = cats[entry.cat]
  return mark(
    `color-mix(in srgb, ${color} 18%, var(--soft))`,
    emoji && entry.cat === 5 ? <span style={{ fontSize: 21 }}>{emoji}</span> : <Icon size={21} />,
    `color-mix(in srgb, ${color} 65%, var(--ink))`,
  )
}

function FilterSelect({
  label,
  items,
  value,
  change,
}: {
  label: string
  items: string[]
  value?: string
  change: (value?: string) => void
}) {
  return (
    <label className="act-pick" data-active={!!value}>
      <select aria-label={label} value={value || ''} onChange={(e) => change(e.target.value || undefined)}>
        <option value="">{label}</option>
        {items.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  )
}

function filterRows(rows: Entry[], f: Filter) {
  const query = normalize(f.query?.trim() || '')
  return categoryRows(rows, f.category).filter(
    (r) =>
      (f.cat === undefined || r.cat === f.cat) &&
      (!f.date || r.date === f.date) &&
      (!f.account || r.account === f.account) &&
      (!f.person || r.person === f.person) &&
      (!query ||
        normalize([r.name, r.note, categoryName(r), people[r.person], r.account].join(' ')).includes(query)),
  )
}

function ActivityList({ a }: { a: Ctx }) {
  const [filter, setFilter] = useState<Filter>(a.filter)
  const [expanded, setExpanded] = useState(false)
  const [limit, setLimit] = useState(15)
  const update = (patch: Filter) => {
    setFilter({ ...filter, ...patch })
    setLimit(15)
  }
  const selected =
    Number(filter.cat !== undefined) +
    [filter.category, filter.date, filter.account, filter.person].filter(Boolean).length
  const visible = selected > 0 || !!filter.query
  const rows = filterRows(a.d.rows, filter)
  const groups = new Map<string, Entry[]>()
  for (const row of rows) {
    if (!groups.has(row.date)) groups.set(row.date, [])
    groups.get(row.date)!.push(row)
  }
  const categories = categoryBreakdown(
    a.d.rows.filter((r) => filter.cat === undefined || r.cat === filter.cat),
  )
    .map((c) => c.name)
    .sort((x, y) => x.localeCompare(y, 'tr'))
  const breakdown = filter.cat !== undefined && !filter.category ? categoryBreakdown(rows) : []
  const filterAccounts = a.live
    ? Array.from(new Set(a.d.rows.map((r) => r.account))).sort((x, y) => x.localeCompare(y, 'tr-TR'))
    : accounts
  const clear = () => {
    setFilter({})
    setLimit(15)
  }

  return (
    <Card className="act-card">
      <div className="act-toolbar">
        <label className="act-search">
          <Search size={19} />
          <input
            aria-label="İşlem ara"
            placeholder="İşlem ara"
            value={filter.query || ''}
            onChange={(e) => update({ query: e.target.value })}
          />
        </label>
        <button
          className="btn act-toggle"
          aria-label="Filtreler"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal size={18} />
          {selected || null}
        </button>
        <div className="act-filters" data-open={expanded}>
          <FilterSelect
            label="Tüm kategoriler"
            items={categories}
            value={filter.category}
            change={(category) => update({ category })}
          />
          <FilterSelect
            label="Tüm hesaplar"
            items={filterAccounts}
            value={filter.account}
            change={(account) => update({ account })}
          />
          <label className="act-date act-pick" data-active={!!filter.date}>
            <CalendarDays size={17} />
            {filter.date ? dateLabel(filter.date, true) : 'Gün seç'}
            <input
              type="date"
              aria-label="Gün seç"
              value={filter.date || ''}
              min={a.d.start}
              max={a.d.until}
              onChange={(e) => update({ date: e.target.value || undefined })}
            />
          </label>
        </div>
      </div>
      {visible && (
        <div className="act-applied">
          {filter.cat !== undefined && (
            <button onClick={() => update({ cat: undefined })}>
              {cats[filter.cat].name} <X size={14} />
            </button>
          )}
          {filter.category && (
            <button onClick={() => update({ category: undefined })}>
              {filter.category} <X size={14} />
            </button>
          )}
          {filter.account && (
            <button onClick={() => update({ account: undefined })}>
              {filter.account} <X size={14} />
            </button>
          )}
          {filter.date && (
            <button onClick={() => update({ date: undefined })}>
              {dateLabel(filter.date, true)} <X size={14} />
            </button>
          )}
          {!!filter.person && (
            <button onClick={() => update({ person: undefined })}>
              {people[filter.person]} <X size={14} />
            </button>
          )}
          <button className="link" onClick={clear}>
            Temizle
          </button>
        </div>
      )}
      <div className="act-total between" role="status">
        <span>{rows.length} işlem</span>
        <strong>{price(sum(rows))}</strong>
      </div>
      {breakdown.length > 1 && (
        <details className="act-breakdown">
          <summary>
            {breakdown.length} kategorinin dağılımı <ChevronDown size={17} />
          </summary>
          {breakdown.map(({ name, count, cents }) => (
            <Choice
              key={name}
              title={name}
              hint={count + ' işlem'}
              tail={<b>{price(cents / 100)}</b>}
              onClick={() => update({ category: name })}
            />
          ))}
        </details>
      )}
      {!rows.length && (
        <div className="act-empty stack">
          <SearchX size={32} />
          <h2>{visible ? 'Eşleşen işlem yok' : 'Bu dönemde işlem yok'}</h2>
          {visible ? (
            <button className="btn" onClick={clear}>
              Filtreleri temizle
            </button>
          ) : !a.live ? (
            <button className="btn" onClick={() => a.open('add')}>
              <Plus size={17} />
              Harcama ekle
            </button>
          ) : null}
        </div>
      )}
      {Array.from(groups)
        .slice(0, limit)
        .map(([date, items]) => (
          <section key={date} className="act-day">
            <h3 className="between">
              <span>
                {date === today && 'Bugün · '}
                {dateLabel(date, date.slice(0, 4) !== today.slice(0, 4))}
              </span>
              <span>{price(sum(items))}</span>
            </h3>
            {items.map((r) => (
              <button
                key={r.id}
                className="act-entry"
                onClick={() => a.open('entry', r.id)}
                aria-label={`${r.name}, ${price(r.amount)}, ${people[r.person]}, ${categoryName(r)}, ${r.account}`}
              >
                <Merchant entry={r} />
                <span className="act-description">
                  <b>{r.name}</b>
                  <small>
                    <span>{categoryName(r)}</span>
                    <span>{r.planId ? 'Taksit' : r.account}</span>
                  </small>
                </span>
                <span className="act-category">
                  <i style={{ background: cats[r.cat].color }} />
                  {categoryName(r)}
                </span>
                <span className="act-person">
                  <Avatar size={26} person={r.person} />
                  <span>{people[r.person]}</span>
                </span>
                <strong>{price(-r.amount)}</strong>
                <ChevronRight className="act-right" size={16} />
              </button>
            ))}
          </section>
        ))}
      {groups.size > limit && (
        <button className="btn wide" onClick={() => setLimit(limit + 15)}>
          Daha fazla göster
          <ChevronDown size={16} />
        </button>
      )}
    </Card>
  )
}

export function Activity({ a }: { a: Ctx }) {
  return <ActivityList key={JSON.stringify([a.live, a.d.start, a.d.end, a.person, a.filter])} a={a} />
}

function Detail({ a, r }: { a: Ctx; r: Entry }) {
  return (
    <div className="stack act-panel">
      <div className="act-amount">
        <Merchant entry={r} />
        <h2>{r.name}</h2>
        <strong>−{price(r.amount)}</strong>
        <span>{dateLabel(r.date, true)}</span>
      </div>
      <dl className="act-meta">
        <div>
          <dt>Harcayan</dt>
          <dd>
            <Avatar person={r.person} size={26} />
            {people[r.person]}
          </dd>
        </div>
        {r.parts ? (
          r.parts.map((part) => (
            <div key={part.category} className="act-part">
              <dt>{part.category}</dt>
              <dd>{price(part.amount)}</dd>
            </div>
          ))
        ) : (
          <div>
            <dt>Kategori</dt>
            <dd>{categoryName(r)}</dd>
          </div>
        )}
        <div>
          <dt>Hesap</dt>
          <dd>
            <CreditCard size={17} />
            {r.account}
          </dd>
        </div>
        {r.note && (
          <div>
            <dt>Not</dt>
            <dd>{r.note}</dd>
          </div>
        )}
      </dl>
      {r.planId ? (
        <button className="btn wide" onClick={() => a.open('plan', r.planId)}>
          Taksit planını gör
          <ChevronRight size={17} />
        </button>
      ) : !a.live ? (
        <div className="act-actions">
          <button className="btn danger" onClick={() => a.open('delete', r.id)}>
            <Trash2 size={17} />
            Sil
          </button>
          <button className="btn primary" onClick={() => a.open('edit', r.id)}>
            <Pencil size={17} />
            Düzenle
          </button>
        </div>
      ) : null}
    </div>
  )
}

const decimalInput = (value: number) => String(value).replace('.', ',')

function EntryForm({ a, entry }: { a: Ctx; entry?: Entry }) {
  const [name, setName] = useState(entry?.name || '')
  const [date, setDate] = useState(entry?.date || a.filter.date || a.d.until)
  const [person, setPerson] = useState(entry?.person || a.person || a.filter.person || a.profile || 1)
  const [cat, setCat] = useState(entry?.cat ?? a.filter.cat ?? 0)
  const [account, setAccount] = useState(entry?.account || a.filter.account || accounts[0])
  const [note, setNote] = useState(entry?.note || '')
  const [amount, setAmount] = useState(entry ? decimalInput(entry.amount) : '')
  const [error, setError] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('İşletmenin adını gir.')
    const total = parsePrice(amount)
    if (!(total > 0 && total < 10000000)) return setError('0,01 ile 9.999.999,99 TL arasında bir tutar gir.')
    if (date < firstDay || date > today) return setError('Örnek döneme ait geçerli bir tarih seç.')
    const next: Entry = {
      id: entry?.id || 'local-' + Date.now(),
      person,
      cat,
      account,
      date,
      amount: total,
      name: name.trim(),
      note: note.trim(),
    }
    const rows = a.prefs.entries
    a.save({ entries: entry ? rows.map((r) => (r.id === entry.id ? next : r)) : [next, ...rows] })
    a.close()
    if (date < a.d.start || date > a.d.until) a.changeMonth(date)
    if (a.person && person !== a.person) a.selectPerson(person)
    a.toast(entry ? 'Harcama güncellendi' : 'Harcama eklendi')
  }

  return (
    <form className="stack act-panel" onSubmit={submit} onChange={() => setError('')}>
      <label className="act-cost">
        <span>Harcama tutarı</span>
        <span className="act-number">
          ₺
          <input
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            required
            maxLength={14}
            aria-label="Harcama tutarı"
            style={{ width: Math.max(4, amount.length + 0.35) + 'ch' }}
            onChange={(e) => setAmount(e.target.value)}
          />
        </span>
      </label>
      <label className="field">
        İşletme
        <input
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Örn. Migros"
        />
      </label>
      <div className="act-fields">
        <label className="field">
          Kategori
          <select value={cat} onChange={(e) => setCat(+e.target.value)}>
            {cats.map((c, i) => (
              <option value={i} key={i}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Hesap
          <select value={account} onChange={(e) => setAccount(e.target.value)}>
            {accounts.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Harcayan
          <select value={person} onChange={(e) => setPerson(+e.target.value)}>
            {people.slice(1).map((p, i) => (
              <option value={i + 1} key={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Tarih
          <input
            type="date"
            min={firstDay}
            max={today}
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      </div>
      <label className="field">
        Not
        <input
          maxLength={150}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="İsteğe bağlı"
        />
      </label>
      {error && (
        <span className="act-error" role="alert">
          {error}
        </span>
      )}
      <button type="submit" className="btn primary wide">
        <Check size={18} />
        {entry ? 'Değişiklikleri kaydet' : 'Harcamayı kaydet'}
      </button>
    </form>
  )
}

export function EntryPanel({ a, mode, payload }: { a: Ctx; mode: string; payload?: string }) {
  if (a.live && mode !== 'entry') return null
  if (mode === 'add') return <EntryForm a={a} />
  const r =
    a.d.rows.find((e) => e.id === payload) ||
    a.prefs.entries.find((e) => e.id === payload) ||
    payments(a.prefs.plans).find((e) => e.id === payload)
  if (!r) return <p>Bu işlem artık listede yok.</p>
  if (mode === 'entry' || r.planId) return <Detail a={a} r={r} />
  if (mode === 'edit') return <EntryForm a={a} entry={r} />
  if (mode === 'delete')
    return (
      <div className="stack act-panel">
        <p>
          <b>{r.name}</b> için {dateLabel(r.date, true)} tarihinde yapılan <b>{price(r.amount)}</b>{' '}
          tutarındaki harcama silinecek.
        </p>
        <div className="act-actions">
          <button className="btn" onClick={a.back}>
            Vazgeç
          </button>
          <button
            className="btn danger"
            onClick={() => {
              a.save({ entries: a.prefs.entries.filter((e) => e.id !== payload) })
              a.close()
              a.toast('Harcama silindi')
            }}
          >
            <Trash2 size={17} />
            Harcamayı sil
          </button>
        </div>
      </div>
    )
  return null
}
