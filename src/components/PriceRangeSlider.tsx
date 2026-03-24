import { useRef } from 'react'

interface Props {
  min: number
  max: number
  value: [number, number]
  onChange: (value: [number, number]) => void
  step?: number
  formatLabel?: (v: number) => string
}

export default function PriceRangeSlider({
  min,
  max,
  value,
  onChange,
  step = 500_000,
  formatLabel,
}: Props) {
  const [lo, hi] = value
  const containerRef = useRef<HTMLDivElement>(null)

  const pct = (v: number) => ((v - min) / (max - min)) * 100

  function handleLo(e: React.ChangeEvent<HTMLInputElement>) {
    const next = Math.min(Number(e.target.value), hi - step)
    onChange([next, hi])
  }

  function handleHi(e: React.ChangeEvent<HTMLInputElement>) {
    const next = Math.max(Number(e.target.value), lo + step)
    onChange([lo, next])
  }

  const label = formatLabel ?? ((v: number) =>
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format(v)
  )

  return (
    <div className="space-y-3">
      {/* Labels */}
      <div className="flex justify-between text-sm font-medium">
        <span className="text-muted">{label(lo)}</span>
        <span style={{ color: '#00FF88' }} className="font-bold">
          {hi >= max ? 'Sin límite' : label(hi)}
        </span>
      </div>

      {/* Track */}
      <div ref={containerRef} className="relative h-5 flex items-center">
        <div className="range-track w-full">
          {/* Green fill between handles */}
          <div
            className="range-fill"
            style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
          />
        </div>
        {/* Lo thumb */}
        <input
          type="range"
          className="dual-range"
          min={min}
          max={max}
          step={step}
          value={lo}
          onChange={handleLo}
          aria-label="Precio mínimo"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={lo}
          aria-valuetext={label(lo)}
        />
        {/* Hi thumb */}
        <input
          type="range"
          className="dual-range"
          min={min}
          max={max}
          step={step}
          value={hi}
          onChange={handleHi}
          aria-label="Precio máximo"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={hi}
          aria-valuetext={hi >= max ? 'Sin límite' : label(hi)}
        />
      </div>

      {/* Edge labels */}
      <div className="flex justify-between text-xs text-muted">
        <span>{label(min)}</span>
        <span>Sin límite</span>
      </div>
    </div>
  )
}
