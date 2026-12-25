import { useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, Layers, RotateCcw, Star } from 'lucide-react'
import { cats, money, people, currencySymbol } from './model'
import type { Ctx } from './types'
import { Card } from './ui'
import './game.css'

function Misket({ stars }: { stars?: number }) {
  const happy = stars !== undefined && stars >= 2
  const surprised = stars === 0
  return (
    <svg className="tg-cat" viewBox="0 0 288 230" aria-hidden="true">
      <g fill="currentColor">
        <path d="M40 64q0 13 13 13-13 0-13 13 0-13-13-13 13 0 13-13ZM237 122q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10Z" />
        <circle cx="68" cy="34" r="3" />
        <circle cx="252" cy="97" r="3" />
      </g>
      <ellipse cx="146" cy="212" rx="96" ry="10" fill="#142049" opacity=".2" />
      <g className="tg-tail" strokeLinecap="round" fill="none">
        <path d="M164 189C240 226 280 150 235 164" stroke="#f59445" strokeWidth="23" />
        <path d="M255 172Q251 158 235 164" stroke="#fff1cd" strokeWidth="23" />
        <path d="M236 185l10 17" stroke="#df6926" strokeWidth="10" />
      </g>
      <path d="M89 182q2-56 57-56t56 58q1 26-22 26h-70q-24 0-21-28" fill="#ed8737" />
      <path d="M107 209q-1-51 37-51t37 51" fill="#fff1cd" />
      <g className="tg-head" transform={happy ? 'rotate(4 145 145)' : 'rotate(-7 145 145)'}>
        <path d="M78 102Q70 36 87 38q11 0 38 23h42q26-23 38-23 15-2 8 64" fill="#ffac50" />
        <path d="M87 86q-2-32 1-33 4 0 27 21m60 0q25-21 28-21 3 1 1 33" fill="#ff815f" />
        <path d="M66 119q0-59 79-59t79 59q0 48-79 48t-79-48" fill="#ffb757" />
        <path d="M119 62q1 20 8 20 4 0 3-21m9-1q0 28 6 28t6-28m10 1q-2 21 3 21 7 0 8-20" fill="#e9762c" />
        <path
          d="M72 139q10-20 36-13c24 6 20-8 37-8s13 14 37 8q26-7 36 13-15 28-73 28t-73-28"
          fill="#fff1cd"
        />
        <g stroke="#432722" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d="m89 128-33-6m32 14-29 5m141-13 33-6m-32 14 29 5" />
          {happy ? (
            <path d="M96 111q10-19 21 0m56 0q10-19 21 0" strokeWidth="7" />
          ) : (
            <g className="tg-eyes" fill="#39242b" stroke="none">
              {[107, 183].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy="108" rx={surprised ? 12 : 9} ry="13" />
                  <circle cx={x + 3} cy="102" r="3.5" fill="white" />
                </g>
              ))}
            </g>
          )}
          {surprised ? (
            <ellipse cx="145" cy="141" rx="6" ry="8" fill="#432722" />
          ) : (
            <path d="M132 134q5 8 13-3 8 11 13 3" />
          )}
        </g>
        <path d="M139 125q-3-4 6-4t6 4l-6 6Z" fill="#432722" />
        {happy && <path d="M135 137q9 23 20 0l-10-4Z" fill="#ff7760" />}
      </g>
      <g fill="#fff1cd">
        <rect x="77" y="182" width="45" height="30" rx="15" />
        <rect x="168" y="182" width="45" height="30" rx="15" />
      </g>
      <g className="tg-bubble" transform="rotate(8 231 52)">
        <path d="M204 68a32 32 0 1 1 17 12l-18 6Z" fill="#fff" />
        <g fill="none" stroke="#243451" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          {stars === undefined ? (
            <path d="M222 41a9 9 0 1 1 13 8q-5 3-5 7m0 10v.1" />
          ) : happy ? (
            <path d="m218 50 9 9 18-21" />
          ) : (
            <path d="M231 34v20m0 10v.1" />
          )}
        </g>
      </g>
    </svg>
  )
}

type Answer = { guess: number; diff: number; stars: number }

function readGuess(raw: string) {
  const t = raw.trim().replace(/\s/g, '')
  if (/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(t)) {
    return Number(t.replaceAll('.', '').replace(',', '.'))
  }
  return /^\d+\.\d{1,2}$/.test(t) ? Number(t) : NaN
}

function Round({ a }: { a: Ctx }) {
  const { d, person, prefs } = a
  const options = [
    { name: 'Toplam', amount: d.total, icon: Layers },
    ...cats.map((cat, i) => ({ ...cat, amount: d.totals[i] })).filter((x) => x.amount > 0),
  ]
  const [index, setIndex] = useState(0)
  const [raw, setRaw] = useState('')
  const [answers, setAnswers] = useState<Record<number, Answer>>({})
  const play = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const { name, amount } = options[index]
  const guess = readGuess(raw)
  const invalid = !Number.isFinite(guess) || guess > 1e12
  const result = answers[index]
  const score = Object.values(answers).reduce((total, entry) => total + entry.stars, 0)
  const played = Object.keys(answers).length
  const done = played === options.length
  const question = person ? people[person] + ' ne kadar harcadı?' : 'Ne kadar harcadık?'
  const place = index === 0 ? 'Toplam' : name
  function moveTo(i: number, reveal = false) {
    setIndex(i)
    setRaw('')
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true })
      if (reveal) play.current?.scrollIntoView({ block: 'nearest' })
    })
  }
  function next() {
    if (done) {
      setAnswers({})
      moveTo(0)
      return
    }
    const nextIndex = options.findIndex((_, i) => i > index && !answers[i])
    moveTo(nextIndex < 0 ? options.findIndex((_, i) => !answers[i]) : nextIndex)
  }
  function submit() {
    if (invalid || result) return
    const diff = Math.round((guess - amount) * 100) / 100
    const error = Math.abs(diff) / amount
    const stars = error <= 0.05 ? 3 : error <= 0.15 ? 2 : error <= 0.3 ? 1 : 0
    setAnswers({ ...answers, [index]: { guess, diff, stars } })
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }))
  }
  if (d.total <= 0)
    return (
      <Card className="tg-empty">
        <Misket />
        <h2>Henüz harcama yok</h2>
        <p className="muted">Oynamak için başka bir kişi veya dönem seç.</p>
      </Card>
    )
  return (
    <div className="tg stack" data-quiet={prefs.quiet}>
      <Card className="tg-main">
        <div className="tg-stage">
          <div className="tg-score between">
            <span>
              {played} / {options.length} tur
            </span>
            <span>
              <Star size={17} fill="#ffda73" stroke="#ffda73" />
              {score} yıldız
            </span>
          </div>
          <Misket key={index + '-' + result?.stars} stars={result?.stars} />
          {result && prefs.gameLine.trim() && <p className="tg-line">{prefs.gameLine.trim()}</p>}
        </div>
        <div className="tg-play" ref={play}>
          <div className="tg-meta muted">
            {people[person]} · {d.label}
          </div>
          <div className="tg-topic">{place}</div>
          {result ? (
            <>
              <h2 ref={title} tabIndex={-1}>
                {result.diff === 0
                  ? 'Tam isabet!'
                  : ['Misket de şaşırdı!', 'Yaklaştın!', 'Çok yakın!', 'Harika tahmin!'][result.stars]}
              </h2>
              <div className="tg-result" role="status">
                {[
                  ['Harcama', amount],
                  ['Tahminin', result.guess],
                ].map(([label, value]) => (
                  <div className="tg-bar" key={label}>
                    <div className="between">
                      <span>{label}</span>
                      <b>{money(+value)}</b>
                    </div>
                    <i>
                      <span style={{ width: (+value / Math.max(amount, result.guess)) * 100 + '%' }} />
                    </i>
                  </div>
                ))}
                <p>
                  {result.diff
                    ? money(Math.abs(result.diff)) +
                      (result.diff > 0 ? ' fazla' : ' eksik') +
                      ' söyledin.'
                    : 'Tutarı doğru bildin.'}{' '}
                  {result.stars > 0 && <b>+{result.stars} yıldız</b>}
                </p>
              </div>
              <button type="button" className="btn primary wide" onClick={next}>
                {done ? (
                  <>
                    Yeniden oyna <RotateCcw size={18} />
                  </>
                ) : (
                  <>
                    Sıradaki tur <ArrowRight size={18} />
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <h2 ref={title} tabIndex={-1}>
                {question}
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  submit()
                }}
              >
                <label className="tg-guess">
                  <span aria-hidden="true">{currencySymbol}</span>
                  <input
                    aria-label="Tahminin, Türk lirası"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    maxLength={22}
                    value={raw}
                    aria-invalid={!!raw && invalid}
                    onChange={(e) => setRaw(e.target.value)}
                  />
                </label>
                {raw && invalid && (
                  <p className="tg-error" role="alert">
                    Tutarı 1.250 veya 1.250,50 gibi yaz.
                  </p>
                )}
                <button type="submit" className="btn primary wide" disabled={invalid}>
                  Tahmin et <ArrowRight size={18} />
                </button>
              </form>
            </>
          )}
        </div>
      </Card>
      <Card className="tg-options">
        <div className="between">
          <h2>{done ? 'Tüm turları tamamladın!' : 'Konunu seç'}</h2>
          {done && (
            <b>
              {score} / {options.length * 3} yıldız
            </b>
          )}
        </div>
        <div className="tg-picks">
          {options.map(({ name, icon: Icon }, i) => (
            <button key={name} aria-pressed={i === index} onClick={() => moveTo(i, true)}>
              <Icon size={17} />
              {name}
              {answers[i] && (
                <span aria-label={answers[i].stars + ' yıldız'}>
                  {answers[i].stars ? (
                    <>
                      {answers[i].stars}
                      <Star size={13} fill="currentColor" />
                    </>
                  ) : (
                    <Check size={15} />
                  )}
                </span>
              )}
            </button>
          ))}
        </div>
        <details>
          <summary>
            Yıldızları nasıl kazanırım? <ChevronDown size={18} />
          </summary>
          <p>
            Gerçek tutardan en fazla %5 uzaklaşırsan 3, %15 uzaklaşırsan 2, %30 uzaklaşırsan 1 yıldız
            kazanırsın. Her konuda bir tahmin hakkın var. Kişiyi veya dönemi değiştirince oyun baştan başlar.
          </p>
        </details>
      </Card>
    </div>
  )
}

export function Game({ a }: { a: Ctx }) {
  return <Round a={a} key={[a.person, a.d.start, a.d.end, ...a.d.totals].join('/')} />
}
