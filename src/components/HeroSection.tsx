import { useEffect, useMemo } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { Bike, MapPin, RefreshCw } from 'lucide-react'
import SearchAutocomplete from './SearchAutocomplete'

// ─── Animated counter ─────────────────────────────────────────────────────────
function AnimatedCount({ target, loading }: { target: number; loading: boolean }) {
  const raw = useMotionValue(0)
  const spring = useSpring(raw, { stiffness: 55, damping: 18, restDelta: 1 })
  const display = useTransform(spring, (v) => Math.round(v).toLocaleString('es-AR'))

  useEffect(() => {
    if (!loading && target > 0) raw.set(target)
  }, [target, loading, raw])

  return <motion.span>{display}</motion.span>
}

// ─── Floating particles (CSS-only, stable refs via useMemo) ───────────────────
const PARTICLE_COUNT = 18

interface Particle {
  id: number
  size: number
  left: string
  top: string
  dx: string
  dy: string
  duration: string
  delay: string
}

function useParticles(): Particle[] {
  return useMemo(() => {
    // deterministic pseudo-random so SSR matches
    const seeded = (n: number) => ((Math.sin(n * 9301 + 49297) * 439.545) % 1 + 1) % 1
    return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      id: i,
      size: 2 + seeded(i * 3) * 4,
      left: `${seeded(i * 7) * 100}%`,
      top: `${seeded(i * 11) * 100}%`,
      dx: `${(seeded(i * 13) - 0.5) * 160}px`,
      dy: `${(seeded(i * 17) - 0.5) * 100}px`,
      duration: `${5 + seeded(i * 19) * 10}s`,
      delay: `${seeded(i * 23) * 8}s`,
    }))
  }, [])
}

// ─── Uso chip type ────────────────────────────────────────────────────────────
type Uso = '' | '0km' | 'usada'

const USO_CHIPS: { value: Uso; label: string }[] = [
  { value: '', label: 'Todas' },
  { value: '0km', label: '0 km' },
  { value: 'usada', label: 'Usadas' },
]

const AGENCIES_COUNT = 7 // total scraped agencies
const UPDATED_MINS = 15  // refresh interval shown in trust bar

// ─── Props ────────────────────────────────────────────────────────────────────
interface Props {
  total: number
  loading: boolean
  searchTerm: string
  onSearchChange: (v: string) => void
  onSearchSubmit?: () => void
  uso: Uso
  onUsoChange: (v: Uso) => void
}

// ─────────────────────────────────────────────────────────────────────────────
export default function HeroSection({
  total,
  loading,
  searchTerm,
  onSearchChange,
  onSearchSubmit,
  uso,
  onUsoChange,
}: Props) {
  const particles = useParticles()

  return (
    <section
      aria-label="Hero"
      className="relative rounded-3xl overflow-hidden mb-8"
      style={{ background: 'linear-gradient(135deg, #0D0F14 0%, #141720 55%, #0D0F14 100%)' }}
    >
      {/* ── Decorative background ──────────────────────────────────────────── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {/* Gradient orbs */}
        <div
          className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #00FF88, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-40 -left-40 w-[420px] h-[420px] rounded-full opacity-8"
          style={{ background: 'radial-gradient(circle, #FFB800, transparent 70%)' }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] opacity-5"
          style={{ background: 'radial-gradient(ellipse, #00FF88, transparent 60%)' }}
        />

        {/* Floating particles */}
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute rounded-full bg-primary"
            style={{
              width: p.size,
              height: p.size,
              left: p.left,
              top: p.top,
              '--dx': p.dx,
              '--dy': p.dy,
              animation: `float-particle ${p.duration} ${p.delay} ease-in-out infinite`,
              opacity: 0,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* ── Content ────────────────────────────────────────────────────────── */}
      <div className="relative z-10 px-6 md:px-16 py-12 md:py-18 text-center">

        {/* Live badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-bold mb-6"
          style={{ background: 'rgba(0,255,136,0.08)', borderColor: 'rgba(0,255,136,0.2)', color: '#00FF88' }}
        >
          <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#00FF88' }} />
          Actualizado automáticamente · en vivo
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="font-display font-black text-4xl md:text-6xl lg:text-7xl leading-none tracking-tight mb-4"
          style={{ color: '#F0F2F7' }}
        >
          Todas las motos de{' '}
          <span className="text-gradient-animate">Tucumán</span>
          <br className="hidden md:block" />
          {' '}en un solo lugar
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.16 }}
          className="text-lg md:text-xl max-w-2xl mx-auto mb-8"
          style={{ color: '#8892A4' }}
        >
          Comparamos precios de agencias y vendedores particulares para que
          encuentres tu próxima moto sin dar vueltas.
        </motion.p>

        {/* ── Search pill ──────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.22, type: 'spring', stiffness: 200, damping: 22 }}
          className="max-w-2xl mx-auto mb-5"
        >
          <div
            className="hero-search-pill flex items-center gap-0 rounded-full border transition-all"
            style={{
              background: '#141720',
              borderColor: '#1E2330',
              boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
            }}
          >
            {/* Category chips inside pill */}
            <div className="flex items-center gap-1 pl-3 pr-2 shrink-0">
              {USO_CHIPS.map((chip) => (
                <button
                  key={chip.value}
                  onClick={() => onUsoChange(chip.value)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap"
                  style={{
                    background: uso === chip.value ? 'rgba(0,255,136,0.15)' : 'transparent',
                    color: uso === chip.value ? '#00FF88' : '#8892A4',
                    border: uso === chip.value ? '1px solid rgba(0,255,136,0.35)' : '1px solid transparent',
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Divider */}
            <div className="w-px h-6 shrink-0" style={{ background: '#1E2330' }} />

            {/* Search input */}
            <div className="flex-1 min-w-0 px-3">
              <SearchAutocomplete
                value={searchTerm}
                onChange={onSearchChange}
                onSubmit={onSearchSubmit}
                placeholder="Buscar moto, marca, modelo…"
              />
            </div>

            {/* Search button */}
            <button
              onClick={onSearchSubmit}
              className="mr-1.5 shrink-0 px-5 py-2.5 rounded-full font-bold text-sm transition-all hover:opacity-90 hover:shadow-lg"
              style={{
                background: '#00FF88',
                color: '#0D0F14',
                boxShadow: '0 0 12px rgba(0,255,136,0.3)',
              }}
            >
              Buscar
            </button>
          </div>
        </motion.div>

        {/* ── Trust bar ────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.35 }}
          className="flex items-center justify-center flex-wrap gap-4 text-xs mb-8"
          style={{ color: '#8892A4' }}
        >
          <span className="flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5" style={{ color: '#00FF88' }} />
            <span>
              <span style={{ color: '#F0F2F7', fontWeight: 700 }}>
                {!loading && total > 0 ? total.toLocaleString('es-AR') : '—'}
              </span>{' '}
              motos
            </span>
          </span>
          <span style={{ opacity: 0.3 }}>·</span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" style={{ color: '#FFB800' }} />
            <span>
              <span style={{ color: '#F0F2F7', fontWeight: 700 }}>{AGENCIES_COUNT}</span>{' '}
              agencias
            </span>
          </span>
          <span style={{ opacity: 0.3 }}>·</span>
          <span className="flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Actualizado hace {UPDATED_MINS} min
          </span>
        </motion.div>

        {/* ── Animated counter with pulse ring ─────────────────────────────── */}
        {!loading && total > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.4, type: 'spring', stiffness: 200, damping: 20 }}
            className="inline-flex items-center gap-3"
          >
            {/* Outer pulse ring */}
            <div
              className="relative flex items-center gap-3 px-6 py-3 rounded-2xl"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.07)',
                animation: 'counter-pulse-ring 2.5s ease-in-out infinite',
              }}
            >
              <div className="text-left">
                <div
                  className="font-display font-black text-3xl tabular-nums leading-none"
                  style={{ color: '#00FF88' }}
                >
                  <AnimatedCount target={total} loading={loading} />
                </div>
                <div className="text-xs font-medium mt-0.5" style={{ color: '#8892A4' }}>
                  motos disponibles ahora
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
