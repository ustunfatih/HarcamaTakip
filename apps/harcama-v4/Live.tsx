import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Brand, Card, Pig, Switch } from './ui'
import { defaults, setCurrency } from './model'
import type { Prefs, Entry, Plan } from './types'

export type Selection = { planId: string; accountIds: string[] }
export type SourceState = {
  budgets: {
    id: string
    name: string
    currency: string
    accounts: { id: string; name: string; type: string }[]
  }[]
  selection: Selection
  defaultSelection?: Selection
  canEdit: boolean
}
export type Account = {
  profile: number
  canSync?: boolean
  remember: boolean
  prefs: Partial<Prefs>
  sourceKey?: string
}
export type Snapshot = {
  entries: Entry[]
  updatedAt: string | null
  until?: string
  installments?: Plan[]
  sources?: SourceState
  sourceKey?: string
}
type Challenge = { clientId: string | null; nonce: string }
type GoogleIdentity = {
  initialize(options: {
    client_id: string
    nonce: string
    callback: (data: { credential: string }) => void
  }): void
  renderButton(element: HTMLElement, options: Record<string, string | number>): void
}
type GoogleWindow = Window & { google?: { accounts: { id: GoogleIdentity } } }
const channel =
  typeof BroadcastChannel === 'function' && document.documentElement.dataset.live
    ? new BroadcastChannel('ht4-account')
    : null
export function changedAccount(keepPage = false) {
  channel?.postMessage('changed')
  if (!keepPage) history.replaceState(null, '', location.pathname + location.search + '#home')
  location.reload()
}
export async function api<T>(route: string, input: object = {}): Promise<T> {
  const response = await fetch((document.documentElement.dataset.api || '/api/') + route, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-Harcama': 'v4' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(route === 'refresh' ? 125000 : 15000),
  })
  if (response.status === 401 || response.status === 409) location.reload()
  if (!response.ok) throw new Error(String(response.status))
  return response.json()
}

export const cloudSync = document.documentElement.dataset.sync === 'cloud'
export async function refreshedSnapshot(account: Account): Promise<Snapshot> {
  const input = { profile: account.profile, sourceKey: account.sourceKey }
  if (!cloudSync) return api<Snapshot>(account.canSync ? 'refresh' : 'expenses', input)
  type Result = Snapshot | { pending: true; id: string }
  let result = await api<Result>('refresh', input)
  const deadline = Date.now() + 305000
  while ('pending' in result) {
    if (Date.now() > deadline) throw Error('410')
    await new Promise((resolve) => setTimeout(resolve, 5000))
    result = await api<Result>('refresh-status', { ...input, id: result.id })
  }
  return result
}

function Login({ challenge }: { challenge: Challenge }) {
  const [remember, rememberSet] = useState(true)
  const remembered = useRef(true)
  const target = useRef<HTMLDivElement>(null)
  const [hint, setHint] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const { clientId, nonce } = challenge
    if (!clientId) {
      setHint('Aile hesapları henüz tanımlanmadı.')
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client?hl=tr'
    const failure = () =>
      setHint('Google giriş ekranı yüklenemedi. İnternet bağlantını kontrol edip tarayıcıda tekrar dene.')
    const timer = setTimeout(failure, 12000)
    script.onerror = () => {
      clearTimeout(timer)
      failure()
    }
    script.onload = () => {
      clearTimeout(timer)
      const id = (window as GoogleWindow).google?.accounts?.id
      if (!id || !target.current) return failure()
      setHint('')
      id.initialize({
        client_id: clientId,
        nonce,
        callback: async ({ credential }) => {
          setBusy(true)
          try {
            await api('google', { credential, remember: remembered.current })
            changedAccount()
          } catch (error) {
            setHint(
              error instanceof Error && error.message === '403'
                ? 'Bu hesap doğrulanamadı. Aile listendeki Google hesabıyla tekrar dene.'
                : 'Bağlantı kesildi. Yeniden dene.',
            )
            setBusy(false)
          }
        },
      })
      id.renderButton(target.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        locale: 'tr',
        width: Math.min(340, target.current.clientWidth),
      })
    }
    document.head.appendChild(script)
    return () => {
      clearTimeout(timer)
      script.remove()
    }
  }, [challenge])
  return (
    <>
      <Pig />
      <h1>Aile bütçen cebinde.</h1>
      <p className="muted">Kendi cihazında aile listendeki Google hesabınla bir kez giriş yap.</p>
      <div className="google-target" ref={target} hidden={!!hint || busy} />
      {busy && <p role="status">Hesabın doğrulanıyor…</p>}
      {hint && (
        <>
          <p role="alert">{hint}</p>
          <button className="btn primary wide" onClick={() => location.reload()}>
            Tekrar dene
          </button>
        </>
      )}
      <Switch
        label="Bu cihazı hatırla"
        hint="Paylaşılan bir cihazdaysan kapat."
        on={remember}
        change={(v) => {
          remembered.current = v
          rememberSet(v)
        }}
      />
      <details className="login-help">
        <summary>Girişte sorun mu yaşıyorsun?</summary>
        <p>
          Bu sayfayı Safari veya Chrome’da aç. Açılır pencerelere izin ver ve aile hesabını seç. Google adresi
          kabul etmezse uygulama sahibinin bu adresi Google’da tanımlaması gerekir.
        </p>
      </details>
    </>
  )
}

export function mergePlans(manual: Plan[] | undefined, data: Snapshot) {
  return [...(data.installments || []), ...(manual || []).filter((plan) => !plan.scheduled)]
}
export function initialPrefs(user: Account, data: Snapshot): Prefs {
  return {
    ...defaults,
    limits: [0, 0, 0, 0],
    targets: [[], ...Array.from({ length: 3 }, () => Array(6).fill(0))],
    cuts: [0, 1, 1, 1],
    ...user.prefs,
    plans: mergePlans(user.prefs.plans, data),
    entries: data.entries,
  }
}
export function timestamp(data: Snapshot) {
  return data.updatedAt
    ? new Date(data.updatedAt).toLocaleString('tr-TR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Henüz aktarım yok'
}

export function LiveGate({ children }: { children: (account: Account, data: Snapshot) => ReactNode }) {
  const [session, setSession] = useState<Account | Challenge>()
  const [data, setData] = useState<Snapshot>()
  const [error, fail] = useState(false)
  useEffect(() => {
    let active = true
    async function load() {
      try {
        const current = await api<Account | Challenge>('session')
        if (!active) return
        setSession(current)
        if ('profile' in current) {
          const snapshot = await api<Snapshot>('expenses', {
            profile: current.profile,
            sourceKey: current.sourceKey,
          })
          if (!active) return
          const sources = snapshot.sources
          setCurrency(sources?.budgets.find((b) => b.id === sources.selection.planId)?.currency)
          setData(snapshot)
        }
      } catch {
        if (active) fail(true)
      }
    }
    void load()
    const reset = () => location.reload()
    const show = (e: PageTransitionEvent) => {
      if (e.persisted) reset()
    }
    channel?.addEventListener('message', reset)
    window.addEventListener('pageshow', show)
    return () => {
      active = false
      channel?.removeEventListener('message', reset)
      window.removeEventListener('pageshow', show)
    }
  }, [])
  useEffect(() => {
    if (!session || !('profile' in session)) return
    const check = async () => {
      if (document.hidden) return
      const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date())
      if (day !== document.documentElement.dataset.live) return location.reload()
      try {
        const current = await api<Account | Challenge>('session')
        if (
          !('profile' in current) ||
          current.profile !== session.profile ||
          current.sourceKey !== session.sourceKey
        )
          location.reload()
      } catch {
        fail(true)
      }
    }
    const id = setInterval(check, 300000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [session])
  if (!error && data && session && 'profile' in session) return children(session, data)
  return (
    <div className="stage">
      <div className="frame" data-theme={defaults.theme}>
        <div className="signin">
          <Card className="login-card">
            <Brand />
            {error ? (
              <>
                <p role="alert">Hesabına ulaşılamadı. Bağlantını kontrol et.</p>
                <button className="btn primary" onClick={() => location.reload()}>
                  Tekrar dene
                </button>
              </>
            ) : session && 'clientId' in session ? (
              <Login challenge={session} />
            ) : (
              <p role="status">Oturumun kontrol ediliyor…</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
