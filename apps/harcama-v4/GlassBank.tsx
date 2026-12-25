import { useEffect, useId, useRef } from 'react'
import glassPig from './assets/kumbara.webp'

// Only the summary card moves. The existing 640 px asset supplies both surfaces.
export function GlassBank() {
  const bank = useRef<HTMLSpanElement>(null)
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  useEffect(() => {
    const el = bank.current
    if (!el || !('IntersectionObserver' in window)) return
    let onscreen = false
    const sync = () => {
      el.dataset.playing = String(onscreen && !document.hidden)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        onscreen = entry.intersectionRatio >= 0.25
        sync()
      },
      { threshold: [0, 0.25] },
    )
    observer.observe(el)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return (
    <span ref={bank} className="pig bank" aria-hidden="true">
      <span className="bank-body">
        <svg viewBox="0 0 640 640">
          <defs>
            <clipPath id={id + 'body'}>
              <path d="M0 0H307V130Q363 128 423 155L533 150H640V640H0Z" />
            </clipPath>
            <linearGradient id={id + 'rim'} x2="0" y2="1">
              <stop stopColor="#b4dafa" />
              <stop offset=".45" stopColor="#90b8ea" />
              <stop offset="1" stopColor="#d0dbfa" />
            </linearGradient>
          </defs>
          <image href={glassPig} width="640" height="640" clipPath={'url(#' + id + 'body)'} />
          <path d="M307 131Q364 130 425 155L422 162Q366 151 309 155Z" fill={'url(#' + id + 'rim)'} />
        </svg>
        <svg className="bank-grin" viewBox="0 0 640 640">
          <defs>
            <radialGradient id={id + 'blush'}>
              <stop stopColor="#ff6486" />
              <stop offset="1" stopColor="#ff7697" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse
            cx="224"
            cy="366"
            rx="58"
            ry="32"
            fill={'url(#' + id + 'blush)'}
            transform="rotate(13 224 366)"
          />
          <path
            d="M105 454Q126 504 175 451"
            fill="none"
            stroke="#362136"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M201 369l9 -13m10 16l9 -13m10 16l9 -13"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
            opacity=".85"
          />
        </svg>
      </span>
      <span className="bank-slot">
        <svg className="bank-coin" viewBox="0 0 640 640">
          <defs>
            <clipPath id={id + 'gold'}>
              <path d="M320 122Q318 68 379 21Q433 -17 462 22Q482 49 453 96Q421 146 373 155Q335 158 320 122Z" />
            </clipPath>
          </defs>
          <image href={glassPig} width="640" height="640" clipPath={'url(#' + id + 'gold)'} />
        </svg>
      </span>
      <svg className="bank-joy" viewBox="0 0 640 640">
        <path
          fill="#ff6490"
          stroke="#fff5f6"
          strokeWidth="10"
          d="M310 116C224 75 246 9 291 34Q312 46 312 60C317 29 371 14 371 52Q371 83 310 116Z"
        />
        <path fill="#fff8ce" d="M435 36Q440 87 481 90Q441 95 435 143Q430 96 390 90Q429 87 435 36Z" />
      </svg>
    </span>
  )
}

export function Petals() {
  return (
    <svg className="petals" viewBox="0 0 300 280" aria-hidden="true">
      <g fill="white">
        {[
          [72, 71, 11, 18],
          [271, 146, 17, -7],
          [37, 151, 23, 18],
          [116, 16, 6, -17],
          [284, 67, 10, 24],
        ].map(([x, y, r, angle]) => (
          <g
            key={x}
            transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}
            opacity={r > 16 ? 0.38 : 0.75}
          >
            {[0, 72, 144, 216, 288].map((rot) => (
              <ellipse
                key={rot}
                rx={r * 0.43}
                ry={r * 0.65}
                cy={-r * 0.55}
                transform={'rotate(' + rot + ')'}
              />
            ))}
            <circle r={r * 0.26} fill="#ed94ae" />
          </g>
        ))}
        <path d="M86 124q2 11 10 11q-9 1-10 12q-2-11-10-12q9-1 10-11M240 16q1 8 8 9q-7 0-8 9q-1-8-8-9q7-1 8-9" />
      </g>
    </svg>
  )
}

export function Guilloche() {
  return (
    <svg className="engraving" viewBox="0 0 520 360" preserveAspectRatio="none" fill="none">
      {Array.from({ length: 41 }, (_, i) => (
        <path
          key={i}
          stroke="currentColor"
          strokeWidth=".65"
          d={
            'M -5 ' +
            (130 + i * 3.45) +
            ' C 134 ' +
            (280 + i * 2.3) +
            ', 233 ' +
            (-23 + i * 6) +
            ', 349 ' +
            (117 + i * 2.3) +
            ' S 486 ' +
            (180 - i * 2.9) +
            ', 535 ' +
            (60 - i * 2.1)
          }
        />
      ))}
    </svg>
  )
}
