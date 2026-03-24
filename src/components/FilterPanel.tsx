import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

// ─── Constants ────────────────────────────────────────────────────────────────
const PRECIO_MIN_DEFAULT = 500_000
const PRECIO_MAX_DEFAULT = 20_000_000
const CURRENT_YEAR = new Date().getFullYear()

// ─── Helpers ──────────────────────────────────────────────────────────────────
function parseARS(raw: string): number {
  const digits = raw.replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

function formatARS(value: number): string {
  if (!value) return ''
  return `$ ${value.toLocaleString('es-AR')}`
}

// ─── Divider ──────────────────────────────────────────────────────────────────
function Divider() {
  return <div style={{ height: 1, background: '#1E2330', margin: '4px 0' }} />
}

// ─── Section label ────────────────────────────────────────────────────────────
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="text-xs font-bold uppercase tracking-wider mb-3"
      style={{ color: '#8892A4' }}
    >
      {children}
    </p>
  )
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface FilterPanelProps {
  marcasUnicas: string[]
  onAfterApply?: () => void
}

// ─────────────────────────────────────────────────────────────────────────────
export default function FilterPanel({ marcasUnicas, onAfterApply }: FilterPanelProps) {
  const [searchParams, setSearchParams] = useSearchParams()

  // Read current URL values
  const urlMin   = Number(searchParams.get('precio_min') ?? 0)
  const urlMax   = Number(searchParams.get('precio')     ?? 0)
  const urlMarca = searchParams.get('marca') ?? ''
  const urlAnio  = Number(searchParams.get('anio') ?? 0)
  const urlKm    = Number(searchParams.get('km')   ?? 0)

  // Staged state
  const [stRawMin,  setStRawMin]  = useState(urlMin)
  const [stRawMax,  setStRawMax]  = useState(urlMax)
  const [stMarca,   setStMarca]   = useState(urlMarca)
  const [stAnio,    setStAnio]    = useState(urlAnio)
  const [stKm,      setStKm]      = useState(urlKm)

  // Display strings for price inputs (allows free typing before blur)
  const [displayMin, setDisplayMin] = useState(urlMin ? formatARS(urlMin) : '')
  const [displayMax, setDisplayMax] = useState(urlMax ? formatARS(urlMax) : '')

  // Sync staged ← URL when URL changes (chip removals from ActiveFilters)
  useEffect(() => {
    setStRawMin(urlMin);  setDisplayMin(urlMin ? formatARS(urlMin) : '')
    setStRawMax(urlMax);  setDisplayMax(urlMax ? formatARS(urlMax) : '')
    setStMarca(urlMarca)
    setStAnio(urlAnio)
    setStKm(urlKm)
  }, [urlMin, urlMax, urlMarca, urlAnio, urlKm])

  // Detect pending changes
  const hasChanges =
    stRawMin !== urlMin ||
    stRawMax !== urlMax ||
    stMarca  !== urlMarca ||
    stAnio   !== urlAnio ||
    stKm     !== urlKm

  const anyActiveFilter = urlMin > 0 || urlMax > 0 || urlMarca || urlAnio > 0 || urlKm > 0

  // ── Apply staged → URL ─────────────────────────────────────────────────────
  const applyFilters = useCallback(() => {
    if (!hasChanges) return
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        stRawMin > PRECIO_MIN_DEFAULT ? next.set('precio_min', String(stRawMin)) : next.delete('precio_min')
        stRawMax > 0 && stRawMax < PRECIO_MAX_DEFAULT ? next.set('precio', String(stRawMax)) : next.delete('precio')
        stMarca  ? next.set('marca', stMarca)       : next.delete('marca')
        stAnio > 0 ? next.set('anio', String(stAnio)) : next.delete('anio')
        stKm > 0   ? next.set('km',   String(stKm))   : next.delete('km')
        next.delete('page')
        return next
      },
      { replace: false }
    )
    onAfterApply?.()
  }, [hasChanges, stRawMin, stRawMax, stMarca, stAnio, stKm, setSearchParams, onAfterApply])

  // ── Limpiar ────────────────────────────────────────────────────────────────
  const limpiarFiltros = useCallback(() => {
    setStRawMin(0);  setDisplayMin('')
    setStRawMax(0);  setDisplayMax('')
    setStMarca('');  setStAnio(0);  setStKm(0)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        ;['precio_min', 'precio', 'marca', 'anio', 'km', 'page'].forEach((k) => next.delete(k))
        return next
      },
      { replace: false }
    )
  }, [setSearchParams])

  // KM slider gradient fill %
  const kmPct = (stKm / 100_000) * 100

  // Year options (newest first)
  const yearOptions = Array.from(
    { length: CURRENT_YEAR - 2000 + 1 },
    (_, i) => CURRENT_YEAR - i
  )

  return (
    <div className="space-y-5">

      {/* ── PRECIO ──────────────────────────────────────────────────────────── */}
      <div>
        <SectionLabel>Precio (ARS)</SectionLabel>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="text"
            inputMode="numeric"
            placeholder="$ Mínimo"
            value={displayMin}
            onChange={(e) => setDisplayMin(e.target.value)}
            onBlur={() => {
              const val = parseARS(displayMin)
              setStRawMin(val)
              setDisplayMin(val ? formatARS(val) : '')
            }}
            className="flex-1 min-w-0 px-3 py-2.5 rounded-xl text-sm focus:outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid #1E2330',
              color: '#F0F2F7',
            }}
          />
          <span style={{ color: '#8892A4', fontWeight: 600, userSelect: 'none', flexShrink: 0 }}>—</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="$ Máximo"
            value={displayMax}
            onChange={(e) => setDisplayMax(e.target.value)}
            onBlur={() => {
              const val = parseARS(displayMax)
              setStRawMax(val)
              setDisplayMax(val ? formatARS(val) : '')
            }}
            className="flex-1 min-w-0 px-3 py-2.5 rounded-xl text-sm focus:outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid #1E2330',
              color: '#F0F2F7',
            }}
          />
        </div>
      </div>

      <Divider />

      {/* ── MARCA ───────────────────────────────────────────────────────────── */}
      <div>
        <SectionLabel>Marca</SectionLabel>
        {/* Single-row horizontal scroll with fade hint */}
        <div style={{ position: 'relative' }}>
          <div
            className="scrollbar-hide"
            style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}
          >
            {/* "Todas" chip */}
            <button
              type="button"
              onClick={() => setStMarca('')}
              style={{
                flexShrink: 0,
                padding: '5px 12px',
                borderRadius: 9999,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 180ms ease-out',
                background: !stMarca ? 'rgba(0,255,136,0.12)' : 'rgba(255,255,255,0.04)',
                border:     !stMarca ? '1px solid rgba(0,255,136,0.35)' : '1px solid #1E2330',
                color:      !stMarca ? '#00FF88' : '#8892A4',
              }}
            >
              Todas
            </button>
            {marcasUnicas.map((marca) => {
              const active = stMarca === marca
              return (
                <button
                  key={marca}
                  type="button"
                  onClick={() => setStMarca(active ? '' : marca)}
                  style={{
                    flexShrink: 0,
                    padding: '5px 12px',
                    borderRadius: 9999,
                    fontSize: 12,
                    fontWeight: 600,
                    textTransform: 'capitalize',
                    cursor: 'pointer',
                    transition: 'all 180ms ease-out',
                    background: active ? 'rgba(0,255,136,0.12)' : 'rgba(255,255,255,0.04)',
                    border:     active ? '1px solid rgba(0,255,136,0.35)' : '1px solid #1E2330',
                    color:      active ? '#00FF88' : '#8892A4',
                  }}
                >
                  {marca}
                </button>
              )
            })}
          </div>
          {/* Right fade hint — indicates more content to scroll to */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              bottom: 2,
              width: 28,
              background: 'linear-gradient(to right, transparent, #141720)',
              pointerEvents: 'none',
            }}
          />
        </div>
        {/* Show selected brand name below the strip */}
        {stMarca && (
          <p style={{ fontSize: 11, color: '#00FF88', marginTop: 6, textTransform: 'capitalize' }}>
            Seleccionada: <strong>{stMarca}</strong>
          </p>
        )}
      </div>

      <Divider />

      {/* ── AÑO ─────────────────────────────────────────────────────────────── */}
      <div>
        <SectionLabel>Año desde</SectionLabel>
        <div style={{ position: 'relative' }}>
          <select
            value={stAnio}
            onChange={(e) => setStAnio(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl text-sm appearance-none focus:outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: stAnio > 0 ? '1px solid rgba(0,255,136,0.35)' : '1px solid #1E2330',
              color: stAnio > 0 ? '#F0F2F7' : '#8892A4',
              cursor: 'pointer',
              paddingRight: 32,
            }}
          >
            <option value={0} style={{ background: '#141720', color: '#8892A4' }}>
              Cualquier año
            </option>
            {yearOptions.map((y) => (
              <option key={y} value={y} style={{ background: '#141720', color: '#F0F2F7' }}>
                {y}
              </option>
            ))}
          </select>
          {/* Custom arrow */}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#8892A4',
              fontSize: 12,
              pointerEvents: 'none',
              userSelect: 'none',
            }}
          >
            ▾
          </span>
        </div>
      </div>

      <Divider />

      {/* ── KILOMETRAJE ─────────────────────────────────────────────────────── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
          <SectionLabel>Km máximo</SectionLabel>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: stKm > 0 ? '#00FF88' : '#8892A4',
              marginTop: -12, // pull up to align with label
            }}
          >
            {stKm === 0 ? 'Sin límite' : `${stKm.toLocaleString('es-AR')} km`}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100_000}
          step={5_000}
          value={stKm}
          onChange={(e) => setStKm(Number(e.target.value))}
          className="km-range"
          style={{
            background: `linear-gradient(to right, #00FF88 0%, #00FF88 ${kmPct}%, #1E2330 ${kmPct}%, #1E2330 100%)`,
          }}
          aria-label="Kilometraje máximo"
        />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 10,
            color: '#8892A4',
            marginTop: 6,
          }}
        >
          <span>0 km</span>
          <span>100.000 km</span>
        </div>
      </div>

      {/* ── APPLY ───────────────────────────────────────────────────────────── */}
      <div style={{ paddingTop: 4, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button
          type="button"
          onClick={applyFilters}
          disabled={!hasChanges}
          className="w-full py-3.5 rounded-2xl font-bold text-sm transition-all"
          style={{
            fontFamily: 'Syne, sans-serif',
            background: '#00FF88',
            color: '#0D0F14',
            border: 'none',
            cursor: hasChanges ? 'pointer' : 'not-allowed',
            opacity: hasChanges ? 1 : 0.4,
            boxShadow: hasChanges ? '0 0 20px rgba(0,255,136,0.35)' : 'none',
            transition: 'all 200ms ease-out',
          }}
        >
          Aplicar filtros
        </button>

        {anyActiveFilter && (
          <button
            type="button"
            onClick={limpiarFiltros}
            className="w-full text-xs font-medium text-center py-1.5 rounded-xl transition-colors"
            style={{
              color: '#8892A4',
              background: 'none',
              border: '1px solid #1E2330',
              cursor: 'pointer',
            }}
          >
            Limpiar filtros
          </button>
        )}
      </div>
    </div>
  )
}
