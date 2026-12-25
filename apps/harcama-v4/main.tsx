import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ChartNoAxesCombined,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Gamepad2,
  House,
  Layers,
  Monitor,
  Palette,
  RefreshCw,
  Plus,
  ReceiptText,
  Settings,
  Smartphone,
  Wallet,
  CalendarRange,
  ArrowLeft,
} from 'lucide-react'
import './base.css'
import { Avatar, Brand, Card, Choice, Design, Group, Mark, Modal, themes } from './ui'
import { StoryPlayer } from './Stories'
import {
  LiveGate,
  refreshedSnapshot,
  cloudSync,
  api,
  changedAccount,
  initialPrefs,
  mergePlans,
  timestamp,
  type Account,
  type Snapshot,
} from './Live'
import {
  dateLabel,
  defaults,
  initialReportPerson,
  monthly,
  people,
  report,
  statement,
  today,
  type Period,
} from './model'
import { Preferences, Settings as SettingsPage, SignIn, SourcePicker, type AppState } from './Preferences'
import { Dashboard, Lab, ArrangeCards, ArrangeButton, StoryLink } from './Insights'
import { Activity, EntryPanel } from './Activity'
import { Budget, Plans, PlanPanel } from './Planning'
import { Game } from './Game'
import type { Page, Prefs, Filter } from './types'
import guide from './DESIGN-SYSTEM.md?raw'
import './shell.css'
import './appearance.css'
import './bank.css'

const pages = [
  { id: 'home', title: 'Genel bakış', label: 'Özet', icon: House, View: Dashboard },
  { id: 'activity', title: 'İşlemler', label: 'İşlemler', icon: ReceiptText, View: Activity },
  { id: 'budget', title: 'Bütçe', label: 'Bütçe', icon: Wallet, View: Budget },
  { id: 'plans', title: 'Taksitler', label: 'Taksitler', icon: CalendarRange, View: Plans },
  { id: 'lab', title: 'Analiz', label: 'Analiz', icon: ChartNoAxesCombined, View: Lab },
  { id: 'game', title: 'Tahmin oyunu', label: 'Oyun', icon: Gamepad2, View: Game },
  { id: 'settings', title: 'Ayarlar', label: 'Ayarlar', icon: Settings, View: SettingsPage },
  { id: 'guide', title: 'Tasarım sistemi', label: 'Tasarım sistemi', icon: Palette, View: Guide },
] as const

const titles: Record<string, string> = {
  arrange: 'Kartları sırala',
  period: 'Rapor dönemi · ' + today.slice(0, 4),
  people: 'Kimin harcamaları?',
  account: 'Profil',
  appearance: 'Görünüm',
  limits: 'Bütçe ve ekstre',
  plan: 'Taksit planı',
  newPlan: 'Taksit ekle',
  add: 'Harcama ekle',
  edit: 'Harcamayı düzenle',
  delete: 'Harcama silinsin mi?',
  entry: 'İşlem detayı',
  compare: 'Harcama karşılaştırması',
  daily: 'Günlük hesap',
  categories: 'Kategoriler',
  sync: 'YNAB bağlantısı',
  sources: 'Bütçe ve hesaplar',
  offline: 'Çevrimdışı',
  access: 'Aile erişimi',
  face: 'Avatarını seç',
  phrase: 'Oyun sözü',
  reset: 'Örneği sıfırla',
  screens: 'Tüm ekranlar',
}
const storageKey = 'harcama-v4-demo-1'
function load<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem(storageKey + key) ?? 'null') ?? initial
  } catch {
    return initial
  }
}
function store(key: string, value: unknown) {
  try {
    localStorage.setItem(storageKey + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
function pageFromHash(): Page {
  return pages.find((item) => item.id === location.hash.slice(1))?.id || 'home'
}
function Guide({ a }: { a: AppState }) {
  return (
    <div className="setting-grid">
      <div className="stack">
        <Card>
          <h2>Renk ve yüzey</h2>
          <p className="muted">Tema değiştiğinde grafikler, kontroller ve yüzeyler birlikte değişir.</p>
          <div className="swatches">
            {['accent', 'ink', 'muted', 'green', 'red', 'soft', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5'].map(
              (name) => (
                <div key={name}>
                  <i style={{ background: 'var(--' + name + ')' }} />
                  {name}
                </div>
              ),
            )}
          </div>
          <button className="btn" onClick={() => a.open('appearance')}>
            <Palette size={18} />
            {themes.find((t) => t.id === a.prefs.theme)?.name} · Temayı değiştir
          </button>
        </Card>
        <Card className="stack">
          <h2>Tipografi · {a.prefs.font}</h2>
          <span className="big-amount">
            ₺35.284<span>,64</span>
          </span>
          <h1>Genel bakış</h1>
          <h2>Son işlemler</h2>
          <p>Market alışverişi</p>
          <small>19 Aralık · Kredi kartı</small>
        </Card>
      </div>
      <div className="stack">
        <Card className="stack">
          <h2>Bileşenler</h2>
          <div className="row">
            <Mark />
            <Group size={38} />
          </div>
          {!a.live && (
            <button className="btn primary" onClick={() => a.open('add')}>
              <Plus size={19} />
              Harcama ekle
            </button>
          )}
          <button className="btn" onClick={() => a.open('period')}>
            <CalendarDays size={18} />
            {a.d.label}
          </button>
          <button className="link" onClick={() => a.go('lab')}>
            Grafik örnekleri
            <ChevronRight size={16} />
          </button>
        </Card>
        <Card className="stack">
          <h2>Etkileşim ve erişim</h2>
          <p>
            Bir kartta bir soru yanıtlıyoruz. Grafiğin yanında sayı, rengin yanında etiket var. Dokunarak
            açılan detaylar klavyeden de seçilebilir.
          </p>
          <p className="muted">
            Görünüm menüsünden büyük yazıyı ve azaltılmış hareketi dene. Escape ile bir önceki pencereye dön.
          </p>
          <button className="btn" onClick={() => a.open('screens')}>
            <Layers size={18} />
            Tüm ekranlar
          </button>
          <button className="link" onClick={a.intro}>
            Açılışı oynat
          </button>
        </Card>
        <Card className="stack">
          <h2>Tasarım kılavuzu</h2>
          <p className="muted">
            Altı temanın renkleri, bileşen ölçüleri, grafik kuralları, örnek hesaplar ve erişilebilirlik
            kontrolleri.
          </p>
          <a
            className="btn"
            download="HarcamaTakip-4-Tasarim-Sistemi.md"
            href={'data:text/markdown;charset=utf-8,' + encodeURIComponent(guide)}
          >
            Kılavuzu indir (.md)
          </a>
        </Card>
      </div>
    </div>
  )
}
function Screens({ a }: { a: AppState }) {
  return (
    <div className="screens">
      <div className="screen-grid">
        {pages.map(({ id, title, icon: Icon }) => (
          <button key={id} className="btn" onClick={() => a.go(id)}>
            <Icon size={18} />
            {title}
          </button>
        ))}
      </div>
      <h3>{a.live ? 'Kısayollar' : 'Örnek akışlar'}</h3>
      {!a.live && (
        <Choice title="Google ile giriş" hint="Aile hesapları ve erişim reddi" onClick={a.logout} />
      )}
      {[
        'add',
        'limits',
        'newPlan',
        'appearance',
        ...(a.sources ? ['sources'] : []),
        'sync',
        'offline',
        'people',
        'period',
      ]
        .filter((name) => !a.live || !['add', 'offline'].includes(name))
        .map((name) => (
          <Choice title={titles[name]} key={name} onClick={() => a.open(name)} />
        ))}
      <Choice title="Açılışı oynat" onClick={a.intro} />
    </div>
  )
}
function Panel({ a, name, payload }: { a: AppState; name: string; payload?: any }) {
  if (name === 'arrange') return <ArrangeCards a={a} />
  if (name === 'sources') return <SourcePicker a={a} />
  if (name === 'screens') return <Screens a={a} />
  if (['entry', 'edit', 'delete', 'add'].includes(name))
    return <EntryPanel a={a} mode={name} payload={payload} />
  if (['plan', 'newPlan', 'limits'].includes(name)) return <PlanPanel a={a} mode={name} payload={payload} />
  return <Preferences a={a} mode={name} />
}

function Navigation({ a, page, dock = false }: { a: AppState; page: Page; dock?: boolean }) {
  const visible = pages.slice(0, dock ? 5 : 6)
  const selected = visible.findIndex((item) => item.id === page)
  return (
    <nav aria-label="Ana menü" className={dock ? 'dock' : 'tabs'}>
      {dock && selected >= 0 && (
        <i
          aria-hidden="true"
          className="dock-active"
          style={{ transform: 'translateX(' + selected * 100 + '%)' }}
        />
      )}
      {visible.map(({ id, label, icon: Icon }) => (
        <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => a.go(id)}>
          <Icon size={dock ? 22 : 18} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
function Header({ a, page }: { a: AppState; page: Page }) {
  return (
    <header className="topbar" data-glass-skip="">
      <div className="shell-wrap">
        <button aria-label="HarcamaTakip ana sayfa" onClick={() => a.go('home')}>
          <Brand />
        </button>
        <Navigation a={a} page={page} />
        <div className="quick">
          <button
            className="device-btn"
            aria-label="Telefon görünümü"
            title="Telefon görünümü"
            onClick={a.mode}
          >
            <Smartphone size={20} />
          </button>
          {page === 'home' && (
            <button
              className="sync-btn"
              disabled={a.busy}
              aria-busy={a.busy}
              aria-label={
                a.busy ? 'Yenileniyor' : a.live && !a.canSync ? 'Son aktarımı yükle' : 'YNAB’dan yenile'
              }
              title={a.live && !a.canSync ? 'Son aktarımı yükle' : 'YNAB’dan yenile'}
              onClick={a.sync}
            >
              <RefreshCw size={20} />
            </button>
          )}
          <button aria-label="Görünüm" title="Tema ve yazı tipi" onClick={() => a.open('appearance')}>
            <Palette size={21} />
          </button>
          <button aria-label="Profil" title="Profil ve ayarlar" onClick={() => a.open('account')}>
            <Avatar person={a.profile} size={37} />
          </button>
        </div>
      </div>
    </header>
  )
}
function Toolbar({ a, page, title }: { a: AppState; page: Page; title: string }) {
  const action =
    page === 'budget'
      ? 'limits'
      : page === 'plans'
        ? 'newPlan'
        : !a.live && ['activity', 'home'].includes(page)
          ? 'add'
          : ''
  const secondary = ['guide', 'settings'].includes(page)
  const Trigger = action === 'limits' ? Settings : Plus
  return (
    <div className="toolbar" data-page={page}>
      <div className="row">
        {secondary && (
          <button className="iconbtn" aria-label="Özete dön" onClick={() => a.go('home')}>
            <ArrowLeft size={19} />
          </button>
        )}
        <h1>{title}</h1>
        {page === 'home' && a.d.rows.length > 0 && <StoryLink a={a} />}
      </div>
      {!secondary && (
        <div className="filters">
          <button
            className="btn"
            aria-label={'Kişi seç · ' + people[a.person]}
            onClick={() => a.open('people')}
          >
            {a.person ? <Avatar person={a.person} size={25} /> : <Group size={25} />}
            {people[a.person]} <ChevronDown size={15} />
          </button>
          <button className="btn" onClick={() => a.open('period')}>
            <CalendarDays size={18} />
            {a.d.label}
            <ChevronDown size={15} />
          </button>
          {page === 'home' && <ArrangeButton a={a} />}
          {action && (
            <button
              className="btn primary"
              aria-label={action === 'limits' ? 'Bütçeyi düzenle' : titles[action]}
              onClick={() => a.open(action)}
            >
              <Trigger size={19} />
              <span>{action === 'limits' ? 'Bütçeyi düzenle' : titles[action]}</span>
            </button>
          )}
        </div>
      )}
      {secondary && (
        <button className="btn" aria-label="Tüm ekranlar" onClick={() => a.open('screens')}>
          <Layers size={16} />
          <span>Tüm ekranlar</span>
        </button>
      )}
    </div>
  )
}

let audio: AudioContext | undefined
function sound() {
  try {
    audio ??= new AudioContext()
    const tone = audio.createOscillator(),
      gain = audio.createGain()
    tone.connect(gain)
    gain.connect(audio.destination)
    const now = audio.currentTime
    tone.frequency.setValueAtTime(660, now)
    tone.frequency.exponentialRampToValueAtTime(460, now + 0.055)
    gain.gain.setValueAtTime(0.034, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
    tone.start()
    tone.stop(now + 0.085)
  } catch {
    /* Audio can be disabled by the browser. */
  }
}

function App({ account, data }: { account?: Account; data?: Snapshot }) {
  const live = !!account
  const pending = useRef(Promise.resolve())
  const [prefs, setPrefs] = useState<Prefs>(() => {
    const saved = account && data ? initialPrefs(account, data) : { ...defaults, ...load('-data', {}) }
    return saved.theme === 'forest' ? { ...saved, theme: 'powder' } : saved
  })
  const [profile, setProfile] = useState(
    () => account?.profile ?? (location.hash === '#giris' ? 0 : load('-profile', 1)),
  )
  const [remember, rememberSet] = useState(() => account?.remember ?? load('-remember', true))
  const [person, setPerson] = useState(() => initialReportPerson(account?.profile))
  const [period, choosePeriod] = useState<Period>(monthly(today))
  const [filter, setFilter] = useState<Filter>({})
  const [page, setPage] = useState<Page>(pageFromHash)
  const [phone, setPhone] = useState(
    () =>
      (location.search.includes('telefon') || location.hash === '#telefon') &&
      matchMedia('(min-width:730px)').matches,
  )
  const [notice, message] = useState('')
  const [status, setStatus] = useState(data ? timestamp(data) : 'Az önce')
  const [until, setUntil] = useState(data?.until)
  const [sources, setSources] = useState(data?.sources)
  const [busy, setBusy] = useState(false)
  const [stack, dialogs] = useState<{ name: string; payload?: any }[]>([])
  const [solid, setSolid] = useState(false)
  const [intro, play] = useState(
    () => !prefs.quiet && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const scroller = useRef<HTMLDivElement>(null)
  const timer = useRef<number>(0)
  const current = stack.at(-1)
  const active = pages.find((p) => p.id === page)!
  const Screen = active.View
  const effective = period.kind === 'statement' ? statement(prefs.cuts[person || profile || 1]) : period
  const d = useMemo(
    () => report(prefs, person, effective, live),
    [prefs.entries, prefs.plans, prefs.limits, person, effective.start, effective.end, effective.kind],
  )
  function toast(msg: string) {
    clearTimeout(timer.current)
    message(msg)
    timer.current = window.setTimeout(() => message(''), 2250)
  }
  function top() {
    scroller.current?.scrollTo({ top: 0 })
  }
  function close() {
    dialogs([])
  }
  function navigate(p: Page, f: Filter = {}) {
    setFilter(f)
    setPage(p)
    close()
    top()
  }
  function go(p: Page, f: Filter = {}) {
    if (page !== p) history.pushState({ filter: f }, '', '#' + p)
    navigate(p, f)
  }
  function refresh() {
    if (busy) return
    setBusy(true)
    if (live) {
      if (cloudSync) toast('YNAB’dan yeni veriler isteniyor…')
      refreshedSnapshot(account)
        .then((snapshot) => {
          if (snapshot.sourceKey !== account.sourceKey) return changedAccount(true)
          setSources(snapshot.sources)
          setPrefs((old) => ({ ...old, entries: snapshot.entries, plans: mergePlans(old.plans, snapshot) }))
          setStatus(timestamp(snapshot))
          setUntil(snapshot.until)
          toast(
            snapshot.updatedAt
              ? cloudSync || account.canSync
                ? 'YNAB verileri güncellendi'
                : 'Son aktarım yüklendi'
              : 'Henüz aktarım yok',
          )
        })
        .catch((e) =>
          toast(
            e.message === '429'
              ? 'Bir dakika sonra tekrar dene.'
              : e.message === '410'
                ? 'Mac mini yanıt vermedi. Son görünüm korundu.'
                : 'Veriler alınamadı. Son görünüm korundu.',
          ),
        )
        .finally(() => setBusy(false))
      return
    }
    window.setTimeout(() => {
      setStatus(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }))
      setBusy(false)
      toast('Örnek veriler güncellendi')
    }, 720)
  }
  function save(patch: Partial<Prefs>) {
    if (live) {
      if ('entries' in patch) return
      const localPatch = patch.plans ? { ...patch, plans: patch.plans.filter((p) => !p.scheduled) } : patch
      setPrefs((prev) => ({
        ...prev,
        ...localPatch,
        plans: localPatch.plans
          ? [...prev.plans.filter((p) => p.scheduled), ...localPatch.plans]
          : prev.plans,
      }))
      pending.current = pending.current.then(async () => {
        try {
          await api('preferences', { profile, patch: localPatch, sourceKey: account.sourceKey })
        } catch {
          toast('Kaydedilemedi. Bağlantını kontrol et.')
        }
      })
      return
    }
    const updated = { ...prefs, ...patch }
    setPrefs(updated)
    if (!store('-data', updated)) toast('Tarayıcı kayda izin vermedi')
  }
  function setRemember(value: boolean) {
    if (live) {
      api('remember', { profile, remember: value })
        .then(() => rememberSet(value))
        .catch(() => toast('Oturum ayarı kaydedilemedi.'))
      return
    }
    rememberSet(value)
    store('-remember', value)
    store('-profile', value ? profile : 0)
  }
  function login(p: number) {
    if (live) return
    setProfile(p)
    store('-profile', remember ? p : 0)
    setPerson(0)
    choosePeriod(monthly(today))
    history.replaceState(null, '', '#home')
    navigate('home')
    play(!prefs.quiet && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  }
  function logout() {
    close()
    if (live) {
      pending.current
        .then(() => api('logout'))
        .then(() => changedAccount())
        .catch(() => toast('Çıkış yapılamadı. Bağlantını kontrol et.'))
      return
    }
    setProfile(0)
    store('-profile', 0)
    setPage('home')
    history.replaceState(null, '', '#giris')
  }
  useEffect(() => {
    const change = () => navigate(pageFromHash(), history.state?.filter)
    const contrast = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)')
    const reduce = () => setSolid(contrast.matches)
    reduce()
    contrast.addEventListener('change', reduce)
    window.addEventListener('popstate', change)
    return () => {
      contrast.removeEventListener('change', reduce)
      window.removeEventListener('popstate', change)
    }
  }, [])
  useEffect(() => {
    if (!intro) return
    const id = setTimeout(() => play(false), prefs.quiet ? 300 : 1150)
    return () => clearTimeout(id)
  }, [intro])
  const a: AppState = {
    live,
    selectedAccounts: sources?.budgets
      .find((b) => b.id === sources.selection.planId)
      ?.accounts.filter((a) => sources.selection.accountIds.includes(a.id)),
    sources,
    applySource: async (selection) => {
      if (!account || !sources?.canEdit) throw Error('Yetki gerekli')
      await pending.current
      await api('sources', { profile, selection, sourceKey: account.sourceKey })
      changedAccount(true)
    },
    canSync: cloudSync || account?.canSync,
    d,
    prefs,
    person,
    profile,
    filter,
    go,
    save,
    close,
    toast,
    period: effective,
    login,
    logout,
    setRemember,
    remember,
    open: (name, payload) => dialogs((s) => [...s, { name, payload }]),
    back: () => dialogs((s) => s.slice(0, -1)),
    selectPerson: (p) => {
      setPerson(p)
      if (!p && period.kind === 'statement') choosePeriod(monthly(today))
      setFilter({})
      top()
    },
    choose: (next) => {
      choosePeriod(next)
      setFilter({})
      close()
      top()
    },
    changeMonth: (iso) => {
      choosePeriod(monthly(iso))
      setFilter({})
      top()
    },
    reset: () => {
      if (live) return
      save(defaults)
      setPerson(0)
      choosePeriod(monthly(today))
      setRemember(true)
      go('home')
      toast('Örnek bütçe yenilendi')
    },
    intro: () => {
      close()
      play(true)
    },
    mode: () => setPhone(!phone),
    phone,
    sync: refresh,
    busy,
    status,
  }
  const glass = !solid && ['lagoon', 'night'].includes(prefs.theme)
  return (
    <Design.Provider value={{ prefs, glass }}>
      <div className={'stage' + (phone ? ' preview' : '')}>
        {phone && (
          <button className="return" onClick={a.mode}>
            <Monitor size={17} />
            Masaüstüne dön
          </button>
        )}
        <div
          className="frame"
          data-page={page}
          data-theme={prefs.theme}
          data-dark={['ink', 'night'].includes(prefs.theme)}
          data-glass={glass}
          data-large={prefs.large}
          data-quiet={prefs.quiet}
          style={{ '--font': "'" + prefs.font + "',system-ui,sans-serif" } as CSSProperties}
          onClickCapture={(e) => {
            if (prefs.sound && (e.target as HTMLElement).closest('button')) sound()
          }}
        >
          {glass && (
            <div className="wall" aria-hidden="true">
              <i />
              <i />
            </div>
          )}
          <div className="scene" inert={!!current || intro}>
            {profile ? (
              <>
                <Header a={a} page={page} />
                <div className="scroller" ref={scroller} id="scroller">
                  <main className="shell-wrap">
                    <Toolbar a={a} page={page} title={active.title} />
                    {live && (!until || until < d.until) && !['settings', 'guide'].includes(page) && (
                      <button className="sync-warning" onClick={() => a.open('sync')}>
                        {until
                          ? 'YNAB kayıtları ' + dateLabel(until, true) + ' tarihine kadar güncel.'
                          : 'YNAB kayıtları henüz alınmadı.'}
                        <span>Aktarımı kontrol et</span>
                      </button>
                    )}
                    <div
                      className="content"
                      key={page + '-' + person + '-' + d.start + '-' + d.until + '-' + JSON.stringify(filter)}
                    >
                      <Screen a={a} />
                    </div>
                    <footer>
                      <button onClick={() => a.open('sync')}>
                        <i />
                        {busy ? 'Yenileniyor…' : live ? 'YNAB MCP · ' + status : 'YNAB · Örnek veri'}
                      </button>
                      <span>{dateLabel(today, true)}</span>
                      <button onClick={() => a.open('screens')}>
                        <Layers size={15} /> Tüm ekranlar
                      </button>
                      <button onClick={() => a.go('settings')}>
                        <Settings size={15} /> Ayarlar
                      </button>
                    </footer>
                  </main>
                </div>
                <Navigation a={a} page={page} dock />
              </>
            ) : (
              <SignIn a={a} />
            )}
          </div>
          {current?.name === 'story' ? (
            <StoryPlayer a={a} start={current.payload ?? 0} />
          ) : (
            current && (
              <Modal
                key={current.name + stack.length}
                title={titles[current.name]}
                close={close}
                back={a.back}
                depth={stack.length}
              >
                <Panel a={a} {...current} />
              </Modal>
            )
          )}
          {intro && (
            <button className="intro" aria-label="Açılışı geç" onClick={() => play(false)}>
              <Mark size={76} />
              <span>HarcamaTakip</span>
            </button>
          )}
          <div role="status" className={'toast' + (notice ? ' visible' : '')}>
            {notice && <Check size={17} />}
            {notice}
          </div>
        </div>
      </div>
    </Design.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  document.documentElement.dataset.live ? (
    <LiveGate>{(account, data) => <App account={account} data={data} />}</LiveGate>
  ) : (
    <App />
  ),
)
