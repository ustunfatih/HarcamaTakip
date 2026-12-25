import { createContext, useContext, useEffect, useRef, type ReactNode, type HTMLAttributes } from 'react'
import { BLOCKS_AVATARS, BlocksAvatar } from '@winkfold/avatars/blocks'
import { X, ChevronLeft, Check, ChevronRight } from 'lucide-react'
import { GlassCard } from '../../components/vendor/onemorethink/glass-card'
import pig from './assets/kumbara.webp'
import { defaults, people } from './model'

export const fonts = ['Sora', 'Manrope', 'Onest', 'Allo', 'Bricolage Grotesque']
export const themes = [
  { id: 'powder', name: 'Pudra', kind: 'Açık', stops: ['#ffedf3', '#efa3bf', '#a33761'] },
  { id: 'porcelain', name: 'Porselen', kind: 'Açık', stops: ['#fafaf6', '#125b50', '#efbc78'] },
  { id: 'sky', name: 'Kobalt', kind: 'Açık', stops: ['#f4f6fb', '#3065ff', '#feac50'] },
  { id: 'ink', name: 'Grafit', kind: 'Koyu', stops: ['#191c1b', '#c1f778', '#bba6ff'] },
  { id: 'lagoon', name: 'Lagün', kind: 'Liquid Glass', stops: ['#a6d6fa', '#4d70ef', '#b3efff'] },
  { id: 'night', name: 'Kutup', kind: 'Liquid Glass', stops: ['#081033', '#6876ff', '#42eadf'] },
  { id: 'pop', name: 'Mercan', kind: 'Açık', stops: ['#fff1eb', '#ea4822', '#feb351'] },
]
export const Design = createContext({ prefs: defaults, glass: false })
export function Mark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      fill="currentColor"
      className="mark"
    >
      <g transform="translate(5 1) skewX(-11)">
        <rect x="1" y="12" width="9.5" height="24" rx="4.75" />
        <rect x="13" y="3" width="9.5" height="33" rx="4.75" />
        <rect x="25" y="15" width="9.5" height="21" rx="4.75" />
        <circle cx="29.75" cy="7.75" r="4.75" />
      </g>
    </svg>
  )
}
export function Brand() {
  return (
    <span className="wordmark">
      <Mark />
      HarcamaTakip
    </span>
  )
}
export function Pig() {
  return <img src={pig} className="pig" alt="" draggable="false" />
}
const avatarColors = ['#9aa7ff', '#ffb45e', '#fc96ba', '#7adac1']
export function Avatar({ person, size = 36, face }: { person: number; size?: number; face?: number }) {
  const { prefs } = useContext(Design)
  return (
    <span className="avatar" style={{ width: size, height: size }} aria-hidden="true">
      <BlocksAvatar
        avatar={BLOCKS_AVATARS[face ?? prefs.avatar[person]].id}
        name={people[person]}
        size={size}
        colors={[avatarColors[person]]}
        background={avatarColors[person]}
        shape="circle"
        motion={prefs.quiet ? 'off' : 'hover'}
        title={false}
      />
    </span>
  )
}
export function Group({ size = 26 }: { size?: number }) {
  return (
    <span className="avatarset">
      {[1, 2, 3].map((i) => (
        <Avatar key={i} person={i} size={size} />
      ))}
    </span>
  )
}
const lightOptics = {
  borderColor: '#ffffff',
  borderAlpha: 0.8,
  light: 0.12,
  tintColor: '#f7fbff',
  dark: { tintColor: '#f7fbff', tint: 0.6 },
}
const darkOptics = {
  borderColor: '#cadbff',
  borderAlpha: 0.32,
  light: 0.12,
  tintColor: '#101936',
  dark: { tintColor: '#101936', tint: 0.65 },
}
export function Card({ children, className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  const { glass, prefs } = useContext(Design)
  const dark = prefs.theme === 'night'
  if (glass)
    return (
      <GlassCard
        className={'card ' + className}
        tint={dark ? 0.65 : 0.6}
        blur={18}
        optics={dark ? darkOptics : lightOptics}
        {...props}
      >
        {children}
      </GlassCard>
    )
  return (
    <div className={'card ' + className} {...props}>
      {children}
    </div>
  )
}
export function Seg({
  items,
  value,
  onChange,
  label,
}: {
  items: string[]
  value: number
  onChange: (v: number) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="seg">
      <i
        aria-hidden="true"
        style={{
          width: 'calc((100% - 8px) / ' + items.length + ')',
          transform: 'translateX(' + value * 100 + '%)',
        }}
      />
      {items.map((item, i) => (
        <button key={item} type="button" aria-pressed={i === value} onClick={() => onChange(i)}>
          {item}
        </button>
      ))}
    </div>
  )
}
export function Choice({
  title,
  hint,
  icon,
  selected,
  onClick,
  tail,
}: {
  title: string
  hint?: string
  icon?: ReactNode
  selected?: boolean
  onClick: () => void
  tail?: ReactNode
}) {
  return (
    <button className="choice" type="button" aria-pressed={selected} onClick={onClick}>
      {icon}
      <span className="grow">
        {title}
        {hint && <small>{hint}</small>}
      </span>
      {tail}
      {selected === true ? (
        <Check size={20} color="var(--accent)" />
      ) : selected === undefined ? (
        <ChevronRight size={17} color="var(--muted)" />
      ) : null}
    </button>
  )
}
export function Switch({
  label,
  hint,
  on,
  change,
}: {
  label: string
  hint?: string
  on: boolean
  change: (v: boolean) => void
}) {
  return (
    <button className="choice" role="switch" aria-checked={on} onClick={() => change(!on)}>
      <span className="grow">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <span className="switch">
        <i />
      </span>
    </button>
  )
}
export function Modal({
  title,
  children,
  close,
  back,
  depth,
}: {
  title: string
  children: ReactNode
  close: () => void
  back: () => void
  depth: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ start: number; time: number } | null>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement
    const el = ref.current!
    el.focus({ preventScroll: true })
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        back()
      }
      if (e.key !== 'Tab') return
      const interactive = Array.from(
        el.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex="0"]'),
      ).filter((i) => i.offsetWidth && !i.matches(':disabled'))
      const start = interactive[0],
        end = interactive.at(-1)
      if (e.shiftKey && (document.activeElement === start || document.activeElement === el)) {
        e.preventDefault()
        end?.focus()
      }
      if (!e.shiftKey && document.activeElement === end) {
        e.preventDefault()
        start?.focus()
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      previous?.focus?.({ preventScroll: true })
    }
  }, [])
  return (
    <div
      className="veil"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="dialog" tabIndex={-1} ref={ref}>
        <div
          className="handle"
          onPointerDown={(e) => {
            drag.current = { start: e.clientY, time: e.timeStamp }
            e.currentTarget.setPointerCapture(e.pointerId)
            ref.current!.style.transition = 'none'
          }}
          onPointerMove={(e) => {
            if (drag.current)
              ref.current!.style.transform =
                'translateY(' + Math.max(0, e.clientY - drag.current.start) + 'px)'
          }}
          onPointerCancel={() => {
            drag.current = null
            if (ref.current) ref.current.style.transform = ''
          }}
          onLostPointerCapture={(e) => {
            if (!drag.current || !ref.current) return
            const delta = e.clientY - drag.current.start
            if (delta > 104 || (delta > 30 && delta / (e.timeStamp - drag.current.time) > 0.6)) close()
            ref.current.style.transition = 'transform .22s ease-out'
            ref.current.style.transform = ''
            drag.current = null
          }}
        >
          <i />
        </div>
        <div className="dialog-title">
          {depth > 1 && (
            <button className="iconbtn" onClick={back} aria-label="Geri">
              <ChevronLeft size={19} />
            </button>
          )}
          <h2 className="grow">{title}</h2>
          <button className="iconbtn" onClick={close} aria-label="Kapat">
            <X size={19} />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
      </div>
    </div>
  )
}
