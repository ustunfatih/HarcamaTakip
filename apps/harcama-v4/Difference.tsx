import { ArrowDownRight, ArrowUpRight, Info } from 'lucide-react'
import { Seg } from './ui'
import { currencySymbol, spendingChange } from './model'
import './difference.css'

type Delta = ReturnType<typeof spendingChange>
type UnitProps = { unit: number; setUnit: (unit: number) => void }

export function UnitSwitch({ unit, setUnit }: UnitProps) {
  return (
    <div className="delta-switch">
      <Seg label="Fark birimi" items={[currencySymbol, '%']} value={unit} onChange={setUnit} />
    </div>
  )
}

export function Difference({ delta, unit }: { delta: Delta; unit: number }) {
  const { difference, amount, rate } = delta
  const Arrow = difference > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <b className="delta" data-unit={unit} data-direction={Math.sign(difference)}>
      {difference !== 0 && <Arrow size={15} strokeWidth={2.4} aria-hidden="true" />}
      <span className="delta-amount">{amount}</span>
      <span className="delta-rate">{rate ?? (difference ? 'Yeni' : '—')}</span>
    </b>
  )
}

export function PeriodDifference({
  current,
  previous,
  period,
  days,
  onDetails,
  unit,
  setUnit,
}: UnitProps & {
  current: number
  previous: number
  period: string
  days?: number
  onDetails?: () => void
}) {
  const delta = spendingChange(current, previous)
  const reference = days
    ? period + ' ayının ilk ' + days + ' gününe'
    : period === 'Önceki dönem'
      ? 'Önceki döneme'
      : period + (/^\d{4}$/.test(period) ? ' yılına' : ' ayına')
  const direction = delta.difference > 0 ? 'fazla' : delta.difference < 0 ? 'az' : 'aynı'
  const content = (
    <>
      {previous > 0 && <Difference delta={delta} unit={unit} />}
      <span className="delta-context">
        {previous > 0 ? reference + ' göre ' + direction : 'Önceki dönem boş'}
        {onDetails && <Info size={14} aria-hidden="true" />}
      </span>
    </>
  )
  return (
    <div className="period-difference">
      {onDetails ? (
        <button className="compare" onClick={onDetails}>
          {content}
        </button>
      ) : (
        <div className="compare">{content}</div>
      )}
      {previous > 0 && <UnitSwitch unit={unit} setUnit={setUnit} />}
    </div>
  )
}
