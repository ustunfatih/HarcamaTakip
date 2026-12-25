import { useRef, useState } from 'react'
import {
  CalendarDays,
  CalendarRange,
  Check,
  CreditCard,
  Database,
  Gamepad2,
  KeyRound,
  Layers,
  LogOut,
  Palette,
  Play,
  RefreshCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import {
  categoryBreakdown,
  dateLabel,
  days,
  firstDay,
  monthLabel,
  monthly,
  people,
  plusMonth,
  price,
  spendingChange,
  statement,
  sum,
  today,
  type Period,
} from './model'
import { Avatar, Brand, Card, Choice, fonts, Group, Pig, Switch, themes } from './ui'
import type { Selection, SourceState } from './Live'
import type { Ctx } from './types'
import './preferences.css'

export type AppState = Ctx & {
  sources?: SourceState
  applySource: (selection: Selection) => Promise<void>
  canSync?: boolean
  period: Period
  choose: (period: Period) => void
  remember: boolean
  setRemember: (b: boolean) => void
  logout: () => void
  login: (p: number) => void
  reset: () => void
  intro: () => void
  mode: () => void
  phone: boolean
  sync: () => void
  status: string
  busy: boolean
}

function Google() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">
      <path
        fill="#4285f4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.09-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34a853"
        d="M12 23c2.97 0 5.46-.98 7.29-2.65l-3.57-2.77c-1 .66-2.27 1.06-3.72 1.06-2.87 0-5.31-1.94-6.18-4.55H2.13v2.84A11 11 0 0 0 12 23Z"
      />
      <path fill="#fbbc05" d="M5.82 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.13a11 11 0 0 0 0 9.86Z" />
      <path
        fill="#ea4335"
        d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.16-3.16A10.6 10.6 0 0 0 12 1a11 11 0 0 0-9.87 6.07l3.69 2.84C6.69 7.3 9.13 5.36 12 5.36Z"
      />
    </svg>
  )
}
export function SignIn({ a }: { a: AppState }) {
  const [step, set] = useState(0)
  return (
    <div className="signin">
      <Card className="login-card">
        <Brand />
        {step === 0 ? (
          <>
            <Pig />
            <h1>Aile bütçen cebinde.</h1>
            <p className="muted">Kendi cihazında Google hesabınla bir kez giriş yap.</p>
            <button className="google" onClick={() => set(1)}>
              <Google />
              Google ile devam et
            </button>
            <Switch
              label="Bu cihazı hatırla"
              hint="Kendi cihazında açık bırakabilirsin."
              on={a.remember}
              change={a.setRemember}
            />
          </>
        ) : step === 1 ? (
          <>
            <h2>Hesabını seç</h2>
            <p className="muted">Yalnızca davetli aile üyeleri giriş yapabilir.</p>
            {people.slice(1).map((p, i) => (
              <Choice key={p} title={p} icon={<Avatar person={i + 1} />} onClick={() => a.login(i + 1)} />
            ))}
            <Choice title="Başka bir hesap" icon={<Google />} onClick={() => set(2)} />
            <button className="link" onClick={() => set(0)}>
              Geri dön
            </button>
          </>
        ) : (
          <>
            <KeyRound className="lock" size={40} />
            <h2>Bu hesap aile listesinde yok</h2>
            <p className="muted">Aileye davet edildiğin Google hesabını seçerek tekrar dene.</p>
            <button className="btn primary wide" onClick={() => set(1)}>
              Hesap seçimine dön
            </button>
          </>
        )}
        <small>Prototip · Gerçek Google hesabına bağlanmaz.</small>
      </Card>
    </div>
  )
}
function Appearance({ a }: { a: AppState }) {
  const { prefs, save } = a
  return (
    <>
      <h3>Tema</h3>
      <div className="theme-grid">
        {themes.map((t) => (
          <button key={t.id} aria-pressed={prefs.theme === t.id} onClick={() => save({ theme: t.id })}>
            <span
              className="swatch"
              style={{ background: 'linear-gradient(135deg,' + t.stops.join(',') + ')' }}
            >
              <span />
              <i />
              {prefs.theme === t.id && (
                <b>
                  <Check size={14} strokeWidth={3} />
                </b>
              )}
            </span>
            {t.name}
            <small>{t.kind}</small>
          </button>
        ))}
      </div>
      <h3>Yazı tipi</h3>
      <div className="font-grid">
        {fonts.map((f) => (
          <button
            aria-pressed={prefs.font === f}
            key={f}
            style={{ fontFamily: f }}
            onClick={() => save({ font: f })}
          >
            <b>Aa</b>
            {f}
          </button>
        ))}
      </div>
      <Switch label="Büyük yazı" on={prefs.large} change={(v) => save({ large: v })} />
      <Switch label="Hareketi azalt" on={prefs.quiet} change={(v) => save({ quiet: v })} />
    </>
  )
}

function DatePicker({ a }: { a: AppState }) {
  const [start, setStart] = useState(a.d.start)
  const [end, setEnd] = useState(a.d.until)
  const [custom, expand] = useState(a.period.kind === 'custom')
  const { period, choose, person, prefs } = a
  const range = statement(prefs.cuts[person || a.profile])
  return (
    <>
      <div className="months-picker">
        {Array.from({ length: 12 }, (_, i) => {
          const m = monthly(plusMonth(firstDay, i))
          return (
            <button
              key={i}
              disabled={m.start > today}
              className="btn"
              aria-pressed={period.kind === 'month' && period.start === m.start}
              onClick={() => choose(m)}
            >
              {monthLabel(m.start, false)}
            </button>
          )
        })}
      </div>
      <Choice
        icon={<CalendarDays size={20} />}
        title="Bu yıl"
        hint={'1 Ocak – ' + dateLabel(today, true)}
        selected={period.kind === 'year'}
        onClick={() => choose({ kind: 'year', start: firstDay, end: today.slice(0, 4) + '-12-31' })}
      />
      <Choice
        icon={<Wallet size={20} />}
        title="Ekstre dönemi"
        hint={
          people[person || a.profile] + ' · ' + dateLabel(range.start) + ' – ' + dateLabel(range.end, true)
        }
        selected={period.kind === 'statement'}
        onClick={() => {
          if (!person) a.selectPerson(a.profile)
          choose(range)
        }}
      />
      <Choice
        icon={<CalendarRange size={20} />}
        title="Tarih aralığı"
        selected={custom}
        onClick={() => expand(!custom)}
      />
      {custom && (
        <div className="stack">
          <div className="row">
            <label className="field grow">
              Başlangıç
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                min={firstDay}
                max={today}
              />
            </label>
            <label className="field grow">
              Bitiş
              <input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                min={start}
                max={today}
              />
            </label>
          </div>
          <button
            className="btn primary"
            disabled={!start || !end || start > end || end > today || start < firstDay}
            onClick={() => choose({ kind: 'custom', start, end })}
          >
            Uygula
          </button>
        </div>
      )}
    </>
  )
}
function Equation({ a, mode }: { a: Ctx; mode: string }) {
  const { d } = a
  const compare = mode === 'compare'
  const delta = spendingChange(d.total, d.before)
  const rows: [string, number][] = compare
    ? [
        [dateLabel(d.start) + ' – ' + dateLabel(d.until, true), d.total],
        [dateLabel(d.previousStart) + ' – ' + dateLabel(d.previousEnd, true), d.before],
        ['Fark', delta.difference],
      ]
    : d.daysLeft && d.budget
      ? [
          ['Bütçe', d.budget],
          ['Harcanan', -d.total],
          ['Bekleyen taksitler', -sum(d.pending)],
          ['Kullanılabilir', Math.max(0, d.left - sum(d.pending))],
          ['Günlük pay', d.daily],
        ]
      : [
          ['Toplam harcama', d.total],
          ['Günlük ortalama', Math.round(d.total / days(d.start, d.until))],
        ]
  return (
    <div className="stack">
      <p className="muted">
        {compare
          ? 'Seçtiğin aralıktaki harcamayı önceki dönemle karşılaştırıyoruz.'
          : d.daysLeft && d.budget
            ? 'Bekleyen taksitleri ayırdık. Geriye kalanı bugün dahil ' +
              d.daysLeft +
              ' güne bölüp aşağı yuvarladık.'
            : days(d.start, d.until) + ' günlük harcamayı gün sayısına böldük.'}
      </p>
      {rows.map(([title, n]) => (
        <div className="between" key={title}>
          <span>{title}</span>
          <b>{price(n)}</b>
        </div>
      ))}
      {compare && delta.rate && (
        <div className="between">
          <span>Yüzde farkı</span>
          <b>
            {delta.difference > 0 ? '+' : delta.difference < 0 ? '−' : ''}
            {delta.rate}
          </b>
        </div>
      )}
      <button className="btn primary" onClick={() => a.go(compare ? 'lab' : 'plans')}>
        {compare ? 'Grafikleri incele' : 'Taksitleri gör'}
      </button>
    </div>
  )
}

function Account({ a }: { a: AppState }) {
  return (
    <div>
      <Choice
        title={people[a.profile]}
        hint={a.live ? 'Google · Aile üyesi' : 'Google · Örnek oturum'}
        icon={<Avatar person={a.profile} size={42} />}
        onClick={() => a.open('face')}
      />
      <Choice title="Ayarlar" icon={<Settings2 size={21} />} onClick={() => a.go('settings')} />
      <Choice title="Tahmin oyunu" icon={<Gamepad2 size={21} />} onClick={() => a.go('game')} />
      <Choice title="Görünüm" icon={<Palette size={21} />} onClick={() => a.open('appearance')} />
      <Choice title="Tüm ekranlar" icon={<Layers size={21} />} onClick={() => a.open('screens')} />
      <Choice title="Tasarım sistemi" icon={<Sparkles size={21} />} onClick={() => a.go('guide')} />
      <Choice
        title={a.live ? 'Çıkış yap' : 'Google girişini dene'}
        icon={a.live ? <LogOut size={21} /> : <Google />}
        onClick={a.logout}
      />
    </div>
  )
}

function SourceChoice({ a }: { a: AppState }) {
  if (!a.sources) return null
  const { budgets, selection } = a.sources
  const budget = budgets.find((b) => b.id === selection.planId)
  const selected = budget?.accounts.filter((account) => selection.accountIds.includes(account.id)) || []
  const summary = !selected.length
    ? 'Hesap seçilmedi'
    : selected.length === 1
      ? selected[0].name
      : selected.length + ' hesap'
  return (
    <Choice
      title="Bütçe ve hesaplar"
      hint={budget ? budget.name + ' · ' + summary : 'Bütçe seçilmedi'}
      icon={<CreditCard size={20} />}
      onClick={() => a.open('sources')}
    />
  )
}

const accountTypes: Record<string, string> = {
  checking: 'Vadesiz hesap',
  savings: 'Birikim hesabı',
  cash: 'Nakit',
  creditCard: 'Kredi kartı',
  lineOfCredit: 'Kredi limiti',
  otherAsset: 'Diğer varlık',
  otherLiability: 'Diğer borç',
}

function sameSelection(a: Selection, b: Selection) {
  return (
    a.planId === b.planId &&
    a.accountIds.length === b.accountIds.length &&
    a.accountIds.every((id) => b.accountIds.includes(id))
  )
}

export function SourcePicker({ a }: { a: AppState }) {
  const list = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<Selection>()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!a.sources) return <p role="alert">Hesap listesi yüklenemedi. YNAB verilerini yenile.</p>
  const { budgets, selection, defaultSelection } = a.sources
  const editable = a.profile === 1 && a.sources.canEdit
  const current = editable && draft ? draft : selection
  const { planId, accountIds } = current
  const budget = budgets.find((b) => b.id === planId)
  const accounts = budget?.accounts || []
  const saved = (id: string) => planId === selection.planId && selection.accountIds.includes(id)
  const pinned = (id: string) =>
    defaultSelection?.planId === planId && defaultSelection.accountIds.includes(id) ? 2 : Number(saved(id))
  // Pin the default and saved choices without moving rows underneath a tap.
  const visible = accounts
    .filter(({ id }) => editable || saved(id))
    .sort((left, right) => pinned(right.id) - pinned(left.id))
  const all = accounts.map(({ id }) => id)
  const count = accountIds.length
  const valid = count > 0 && accountIds.every((id) => all.includes(id))
  const canApply = editable && valid && !saving && !sameSelection(current, selection)
  function change(next: Selection) {
    setFailed(false)
    setDraft(next)
  }
  function choosePlan(id: string) {
    change([selection, defaultSelection].find((s) => s?.planId === id) || { planId: id, accountIds: [] })
  }
  async function apply() {
    if (!canApply) return
    setFailed(false)
    setSaving(true)
    try {
      await a.applySource(current)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="stack source-picker">
      <div className="row source-guide">
        <Group size={22} />
        <p className="grow">
          {editable
            ? 'Seçtiğin hesaplardaki harcamaları ve taksitleri tüm aile görür.'
            : 'Tüm aile aynı hesapların harcamalarını ve taksitlerini görür. Seçimi Fatih değiştirebilir.'}
        </p>
      </div>
      {editable ? (
        <label className="field">
          YNAB bütçesi
          <select value={planId} onChange={(e) => choosePlan(e.target.value)} disabled={saving}>
            {!budget && (
              <option value={planId} disabled>
                Bütçe seç
              </option>
            )}
            {budgets.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} · {b.currency}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <div className="grow">
          <small>YNAB bütçesi</small>
          <b>
            {budget?.name} · {budget?.currency}
          </b>
        </div>
      )}
      <div>
        <div className="between source-actions">
          <b>Hesaplar</b>
          <small className="grow" role="status">
            {count} seçili
          </small>
          {editable && !!all.length && (
            <div className="row">
              <button
                className="link"
                disabled={saving || count === all.length}
                onClick={() => change({ planId, accountIds: all })}
              >
                Tümünü seç
              </button>
              <button
                className="link"
                disabled={saving || !count}
                onClick={() => change({ planId, accountIds: [] })}
              >
                Temizle
              </button>
            </div>
          )}
        </div>
        {visible.length > 0 ? (
          <div
            className="source-list"
            role="group"
            aria-label="Hesaplar"
            key={planId}
            ref={list}
            tabIndex={editable ? undefined : 0}
          >
            {visible.map(({ id, name, type }) => {
              const checked = accountIds.includes(id)
              const label = (
                <span className="grow">
                  {name}
                  {accountTypes[type] && <small>{accountTypes[type]}</small>}
                </span>
              )
              return editable ? (
                <label key={id} className="row" data-selected={checked}>
                  {label}
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={saving}
                    onChange={() =>
                      change({
                        planId,
                        accountIds: checked ? accountIds.filter((item) => item !== id) : [...accountIds, id],
                      })
                    }
                  />
                </label>
              ) : (
                <div key={id} className="row">
                  {label}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="muted">Bu bütçede kullanılabilir hesap yok.</p>
        )}
      </div>
      {editable && (
        <>
          {all.length > 0 && !valid && <small role="status">En az bir hesap seç.</small>}
          {failed && <p role="alert">Seçimin kaydedilemedi. Tekrar dene.</p>}
          <button className="btn primary" disabled={!canApply} onClick={apply}>
            {saving ? 'Kaydediliyor…' : 'Tüm aileye uygula'}
          </button>
          {defaultSelection && (
            <button
              className="link"
              disabled={saving || sameSelection(current, defaultSelection)}
              onClick={() => {
                change(defaultSelection)
                if (list.current) list.current.scrollTop = 0
              }}
            >
              Varsayılana dön
            </button>
          )}
        </>
      )}
    </div>
  )
}

export function Settings({ a }: { a: AppState }) {
  const { prefs, save } = a
  return (
    <div className="setting-grid">
      <div className="stack">
        <Card>
          <h2>Hesabım</h2>
          <Choice
            title={people[a.profile]}
            icon={<Avatar person={a.profile} size={44} />}
            hint="Avatarı değiştir"
            onClick={() => a.open('face')}
          />
          <Switch
            label="Bu cihazı hatırla"
            hint={
              a.live
                ? a.remember
                  ? 'Bu cihazda her kullanımda oturumun bir yıl uzar.'
                  : 'Oturum en fazla 12 saat açık kalır.'
                : a.remember
                  ? 'Örnek oturum, çıkış yapana kadar açık kalır.'
                  : 'Sayfayı yenilediğinde yeniden giriş yaparsın.'
            }
            on={a.remember}
            change={a.setRemember}
          />
          <Choice
            title="Çıkış yap"
            hint="Google giriş ekranını aç"
            icon={<LogOut size={21} />}
            onClick={a.logout}
          />
        </Card>
        <Card>
          <h2>Bütçe ve veriler</h2>
          <SourceChoice a={a} />
          <Choice title="Bütçe ve ekstre" icon={<Wallet size={20} />} onClick={() => a.open('limits')} />
          <Choice
            title="YNAB"
            hint={a.status + (a.live ? ' · MCP' : ' · Örnek veri')}
            icon={<Database size={20} />}
            onClick={() => a.open('sync')}
          />
          <Choice
            title="Giriş ve aile erişimi"
            icon={<ShieldCheck size={20} />}
            onClick={() => a.open('access')}
          />
        </Card>
        <Card>
          <h2>Tercihler</h2>
          <Switch label="Arayüz sesleri" on={prefs.sound} change={(v) => save({ sound: v })} />
          <Choice
            title="Oyun sözü"
            hint={prefs.gameLine || 'Misket’in sözünü kişiselleştir'}
            icon={<Gamepad2 size={21} />}
            onClick={() => a.open('phrase')}
          />
          <Choice title="Açılışı yeniden oynat" icon={<Play size={19} />} onClick={a.intro} />
          <Choice title="Tüm ekranlar" icon={<Layers size={19} />} onClick={() => a.open('screens')} />
          <Choice title="Tasarım sistemi" icon={<Sparkles size={20} />} onClick={() => a.go('guide')} />
          {!a.live && (
            <Choice title="Örneği sıfırla" icon={<RefreshCcw size={19} />} onClick={() => a.open('reset')} />
          )}
        </Card>
      </div>
      <Card className="settings-appearance">
        <h2>Görünüm</h2>
        <Appearance a={a} />
      </Card>
    </div>
  )
}
export function Preferences({ a, mode }: { a: AppState; mode: string }) {
  const { prefs, profile, d } = a
  const [line, setLine] = useState(prefs.gameLine)
  switch (mode) {
    case 'account':
      return <Account a={a} />
    case 'appearance':
      return <Appearance a={a} />
    case 'period':
      return <DatePicker a={a} />
    case 'compare':
    case 'daily':
      return <Equation a={a} mode={mode} />
    case 'categories':
      return (
        <div>
          {categoryBreakdown(d.rows).map(({ name, count, cents }) => (
            <Choice
              key={name}
              title={name}
              hint={count + ' işlem'}
              onClick={() => a.go('activity', { category: name })}
              tail={<b>{price(cents / 100)}</b>}
            />
          ))}
          {!d.rows.length && <p className="muted">Bu dönemde harcama yok.</p>}
        </div>
      )
    case 'people':
      return people.map((name, i) => (
        <Choice
          key={i}
          title={i ? name : 'Tüm aile'}
          icon={i ? <Avatar person={i} size={38} /> : <Group size={22} />}
          onClick={() => {
            a.selectPerson(i)
            a.close()
          }}
          selected={i === a.person}
        />
      ))
    case 'access':
      return (
        <div className="stack">
          <p className="muted">
            Giriş izni olan üç kişi de aile raporunu görebilir. Raporu bir kişiye göre süzmek, oturum açan
            hesabı değiştirmez.
          </p>
          {people.slice(1).map((name, i) => (
            <div key={name} className="row">
              <Avatar person={i + 1} />
              {name}
              {profile === i + 1 ? ' · Sen' : ''}
              {a.live && <small>{['Mavi ve yeşil', 'Mor', 'Turuncu'][i]}</small>}
            </div>
          ))}
          <button className="btn" onClick={a.logout}>
            <Google />
            {a.live ? 'Çıkış yap' : 'Google girişini dene'}
          </button>
        </div>
      )
    case 'sync':
      if (a.live)
        return (
          <div className="stack">
            <div className="row">
              <Database size={24} />
              <b>Aile bütçesi · YNAB MCP</b>
            </div>
            <SourceChoice a={a} />
            <p className="muted">
              Seçili hesaplarda aile renkleriyle işaretli harcamaları görüyorsun. Gelirler ve transferler
              harcama toplamına girmez. Notunda taksit bilgisi olan planlı ödemeler, borç transferleri dahil,
              Taksitler’de görünür. Buradaki değişiklikler YNAB’a gönderilmez.
            </p>
            <div className="between">
              <span>Son aktarım</span>
              <b>{a.status}</b>
            </div>
            <button className="btn primary" disabled={a.busy} onClick={a.sync}>
              <RefreshCcw size={18} />
              {a.busy ? 'Yükleniyor…' : a.canSync ? 'YNAB’dan yenile' : 'Son aktarımı yükle'}
            </button>
          </div>
        )
      return (
        <div className="stack">
          <div className="row">
            <Database size={24} />
            <b>Aile bütçesi</b>
          </div>
          <p className="muted">
            19 Aralık 2026 tarihli örnek verilerle çalışıyorsun. Tüm değişiklikler bu tarayıcıda kalır. YNAB’a
            veri gönderilmez.
          </p>
          <div className="between">
            <span>Son yenileme</span>
            <b>{a.status}</b>
          </div>
          <button className="btn primary" disabled={a.busy} onClick={a.sync}>
            <RefreshCcw size={18} />
            {a.busy ? 'Yenileniyor…' : 'Eşitlemeyi dene'}
          </button>
          <button className="link" onClick={() => a.open('offline')}>
            Bağlantı kesilirse ne olur?
          </button>
        </div>
      )
    case 'offline':
      return (
        <div className="stack">
          <p>YNAB’a ulaşılamadı. En son kaydedilen harcamaları görüyorsun.</p>
          <button
            className="btn primary"
            onClick={() => {
              a.back()
              a.sync()
            }}
          >
            Tekrar dene
          </button>
        </div>
      )
    case 'face':
      return (
        <div className="faces">
          {Array.from({ length: 20 }, (_, i) => (
            <button
              key={i}
              aria-pressed={prefs.avatar[profile] === i}
              aria-label={'Avatar ' + (i + 1)}
              onClick={() => {
                a.save({ avatar: prefs.avatar.map((n, j) => (j === profile ? i : n)) })
                a.close()
              }}
            >
              <Avatar person={profile} face={i} size={44} />
            </button>
          ))}
        </div>
      )
    case 'phrase':
      return (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            a.save({ gameLine: line.trim() })
            a.close()
            a.toast('Oyun sözü kaydedildi')
          }}
        >
          <label className="field">
            Misket ne söylesin?
            <input
              placeholder="Hadi, bir tahmin yap!"
              value={line}
              maxLength={60}
              onChange={(e) => setLine(e.target.value)}
            />
          </label>
          <button className="btn primary">Kaydet</button>
          <button type="button" className="link" onClick={() => setLine('')}>
            Varsayılana dön
          </button>
        </form>
      )
    case 'reset':
      return (
        <div className="stack">
          <p>
            Eklediğin örnek işlemler ve bu tarayıcıdaki tercihler silinecek. İlk günkü örnek bütçeye
            dönülecek.
          </p>
          <button className="btn danger" onClick={a.reset}>
            Örneği sıfırla
          </button>
          <button className="btn" onClick={a.close}>
            Vazgeç
          </button>
        </div>
      )
    default:
      return null
  }
}
