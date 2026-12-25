export type Page = 'home' | 'activity' | 'budget' | 'plans' | 'lab' | 'game' | 'settings' | 'guide'
export type Entry = {
  id: string
  name: string
  date: string
  amount: number
  person: number
  cat: number
  category?: string
  parts?: { category: string; amount: number }[]
  note?: string
  account: string
  planId?: string
  scheduled?: boolean
}
export type Plan = {
  id: string
  name: string
  start: string
  count: number
  person: number
  amount: number
  cat: number
  category?: string
  account?: string
  accountId?: string
  scheduled?: { id: string; date: string; amount: number; index: number }[]
}
export type Filter = {
  cat?: number
  category?: string
  date?: string
  person?: number
  query?: string
  account?: string
}
export type Prefs = {
  limits: number[]
  targets: number[][]
  cuts: number[]
  plans: Plan[]
  entries: Entry[]
  theme: string
  font: string
  large: boolean
  quiet: boolean
  sound: boolean
  arrangement?: string[]
  pin: string
  avatar: number[]
  gameLine: string
}
export type Report = {
  rows: Entry[]
  prev: Entry[]
  previousMonth?: Entry[]
  total: number
  before: number
  budget: number
  left: number
  daily: number
  pending: Entry[]
  start: string
  end: string
  until: string
  previousStart: string
  previousEnd: string
  label: string
  comparison: string
  daysLeft: number
  months: number
  totals: number[]
  shares: number[]
}
export type Ctx = {
  live: boolean
  selectedAccounts?: { id: string; name: string }[]
  d: Report
  person: number
  profile: number
  prefs: Prefs
  save: (patch: Partial<Prefs>) => void
  go: (page: Page, filter?: Filter) => void
  filter: Filter
  selectPerson: (p: number) => void
  changeMonth: (iso: string) => void
  open: (name: string, payload?: any) => void
  close: () => void
  back: () => void
  toast: (msg: string) => void
}
