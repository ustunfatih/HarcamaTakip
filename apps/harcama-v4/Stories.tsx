import { useEffect, useRef, useState, useMemo, type CSSProperties, type PointerEvent } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  X,
  Sparkles,
  Clock3,
  Check,
  ArrowUpRight,
} from 'lucide-react'
import { Avatar, Group, Pig } from './ui'
import { people, dateLabel } from './model'
import { chapters, type Chapter } from './story-data'
import type { Ctx } from './types'
import './stories.css'

function Artwork({ slide }: { slide: Chapter }) {
  const kind = slide.art
  return (
    <span className="reel-art" aria-hidden="true">
      {kind === 'total' ? (
        <Pig />
      ) : kind === 'share' || kind === 'budget' ? (
        <svg viewBox="0 0 104 104" className="reel-ring">
          <circle cx="52" cy="52" r="40" fill="none" stroke="#fff5" strokeWidth="18" />
          <circle
            cx="52"
            cy="52"
            r="40"
            fill="none"
            stroke="white"
            strokeWidth="18"
            transform="rotate(-90 52 52)"
            pathLength="100"
            strokeDasharray={Math.min(100, (slide.ratio || 0) * 100) + ' 100'}
          />
          <text x="52" y="61" textAnchor="middle" fill="white" fontSize="24" fontWeight="750">
            %
          </text>
        </svg>
      ) : kind === 'peak' ? (
        <span className="reel-date">
          <i />
          {Number(slide.day?.slice(-2))}
        </span>
      ) : kind === 'shop' ? (
        <span className="reel-bag">
          <svg viewBox="0 0 100 100">
            <path d="M33 36V26a17 17 0 0 1 34 0v10" stroke="#ffe8f8" strokeWidth="8" fill="none" />
            <path d="M15 28h70l7 55q1 10-9 10H17Q7 93 8 83Z" fill="#ffe1ed" />
            <path d="M15 28h56l6 55q1 10-9 10H17Q7 93 8 83Z" fill="#fff9fa" />
            <path
              d="M30 44a14 14 0 0 0 28 0"
              stroke="var(--tone)"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <Sparkles />
        </span>
      ) : kind === 'next' ? (
        <span className="reel-wallet">
          <span />
          <span />
          <span>
            <Clock3 />
          </span>
        </span>
      ) : (
        <span className="reel-average">
          <ArrowUpRight />
          {[32, 55, 43, 73, 94].map((h, i) => (
            <i key={i} style={{ height: h + '%' }} />
          ))}
        </span>
      )}
    </span>
  )
}

export function StoryStrip({ a }: { a: Ctx }) {
  const slides = useMemo(() => chapters(a.d), [a.d])
  if (!slides.length) return null
  return (
    <section className="reel-section" aria-label="Ayın hikâyesi">
      <div className="between">
        <h2>Ayın hikâyesi</h2>
        <button className="link" onClick={() => a.open('story', 0)}>
          <Play size={15} fill="currentColor" /> Baştan izle
        </button>
      </div>
      <div className="reel-list">
        {slides.map((slide, i) => (
          <button
            key={slide.art}
            className="reel-tile"
            style={{ '--tilt': ((i % 3) - 1) * 3 + 'deg', '--seq': i } as CSSProperties}
            data-reel={slide.art}
            aria-label={slide.title + ' hikâyesini aç'}
            onClick={() => a.open('story', i)}
          >
            <Artwork slide={slide} />
            <span className="reel-play">
              <Play size={11} fill="currentColor" />
            </span>
            <strong>{slide.title}</strong>
          </button>
        ))}
      </div>
    </section>
  )
}

export function StoryPlayer({ a, start }: { a: Ctx; start: number }) {
  // Keep the selected story stable even if a pending refresh finishes while it is open.
  const [slides] = useState(() => chapters(a.d))
  const [idx, set] = useState(start)
  const [paused, pause] = useState(
    () => a.prefs.quiet || matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [holding, hold] = useState(false)
  const [hidden, hide] = useState(document.hidden)
  const dialog = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ x: number; y: number; at: number } | null>(null)
  const isPlaying = !paused && !holding && !hidden
  const slide = slides[idx]
  function step(delta: number) {
    const next = idx + delta
    if (next >= slides.length) a.close()
    else set(Math.max(0, next))
  }
  useEffect(() => {
    const active = document.activeElement as HTMLElement | null
    const change = () => {
      hide(document.hidden)
      hold(false)
      drag.current = null
    }
    document.addEventListener('visibilitychange', change)
    dialog.current?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('visibilitychange', change)
      active?.focus({ preventScroll: true })
    }
  }, [])
  const elapsed = useRef(0)
  useEffect(() => {
    elapsed.current = 0
    if (progress.current) progress.current.style.transform = 'scaleX(0)'
  }, [idx])
  useEffect(() => {
    if (!isPlaying) return
    const started = performance.now() - elapsed.current
    let frame = 0
    const tick = (now: number) => {
      elapsed.current = Math.max(0, now - started)
      const portion = Math.min(1, elapsed.current / 6500)
      if (progress.current) progress.current.style.transform = 'scaleX(' + portion + ')'
      if (portion === 1) step(1)
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [idx, isPlaying, slides.length])

  function finish(e: PointerEvent<HTMLDivElement>) {
    hold(false)
    const from = drag.current
    drag.current = null
    if (!from) return
    const dx = e.clientX - from.x,
      dy = e.clientY - from.y
    if (Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx)) {
      if (dy > 0 && !idx) a.close()
      else step(dy > 0 ? -1 : 1)
    } else if (Math.abs(dx) > 45) step(dx > 0 ? -1 : 1)
    else if (performance.now() - from.at < 330 && Math.hypot(dx, dy) < 16) {
      const rect = e.currentTarget.getBoundingClientRect()
      step(e.clientX < rect.left + rect.width * 0.36 ? -1 : 1)
    }
  }
  if (!slide) return null
  return (
    <div
      className="reel-veil"
      onClick={(e) => {
        if (e.target === e.currentTarget) a.close()
      }}
    >
      <div
        className="reel-player"
        role="dialog"
        aria-modal="true"
        aria-label="Ayın hikâyesi"
        ref={dialog}
        data-reel={slide.art}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === 'Escape') a.close()
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault()
            step(-1)
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault()
            step(1)
          } else if (e.key === ' ' && e.target === e.currentTarget) {
            e.preventDefault()
            pause((p) => !p)
          } else if (e.key === 'Tab') {
            const nodes = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
            )
            if (e.shiftKey && (e.target === nodes[0] || e.target === e.currentTarget)) {
              e.preventDefault()
              nodes.at(-1)?.focus()
            }
            if (!e.shiftKey && e.target === nodes.at(-1)) {
              e.preventDefault()
              nodes[0]?.focus()
            }
          }
        }}
      >
        <div className="reel-track" aria-hidden="true">
          {slides.map((s, i) => (
            <i key={s.art}>
              <span
                ref={i === idx ? progress : null}
                style={{ transform: 'scaleX(' + (i < idx ? 1 : 0) + ')' }}
              />
            </i>
          ))}
        </div>
        <div className="reel-header">
          {a.person ? <Avatar person={a.person} size={36} /> : <Group size={27} />}
          <div className="grow">
            <strong>{people[a.person]}</strong>
            <span>
              {dateLabel(a.d.start)} – {dateLabel(slide.art === 'next' ? a.d.end : a.d.until, true)}
            </span>
          </div>
          <button
            aria-label={paused ? 'Hikâyeyi oynat' : 'Hikâyeyi duraklat'}
            onClick={() => pause((p) => !p)}
          >
            {paused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
          </button>
          <button aria-label="Hikâyeyi kapat" onClick={a.close}>
            <X />
          </button>
        </div>
        <div
          className="reel-tap"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX, y: e.clientY, at: performance.now() }
            hold(true)
          }}
          onPointerUp={finish}
          onPointerCancel={() => {
            drag.current = null
            hold(false)
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div key={slide.art} className="reel-body" aria-live="polite" aria-atomic="true">
            <Artwork slide={slide} />
            <span>{slide.title}</span>
            <strong className={slide.value.length > 14 ? 'reel-long' : ''}>{slide.value}</strong>
            <p>{slide.text}</p>
          </div>
        </div>
        <div className="reel-bottom">
          <button className="reel-detail" onClick={() => a.go(slide.page, slide.filter)}>
            {slide.caption} <ArrowRight size={18} />
          </button>
          <div className="reel-nav">
            <button disabled={!idx} aria-label="Önceki hikâye" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <span>
              {idx + 1} / {slides.length}
            </span>
            <button
              aria-label={idx === slides.length - 1 ? 'Hikâyeyi bitir' : 'Sonraki hikâye'}
              onClick={() => step(1)}
            >
              {idx === slides.length - 1 ? <Check /> : <ChevronRight />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
