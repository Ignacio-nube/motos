import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import type { Variants } from 'framer-motion'
import { Heart, Flame, Calendar, Gauge, MapPin, GitCompare, AlertCircle } from 'lucide-react'
import type { Moto } from '../types'
import { useFavoritos } from '../hooks/useFavoritos'
import { useComparador } from '../context/ComparadorContext'
import { useToast } from '../context/ToastContext'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatPrice(price: number): string {
  if (!price || price === 0) return 'Consultar precio'
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price)
}

function diasDesde(fechaISO: string): number {
  return Math.floor((Date.now() - new Date(fechaISO).getTime()) / (1000 * 3600 * 24))
}

// ── Heart particle angles (7 directions) ─────────────────────────────────────

const PARTICLE_ANGLES = [0, 51, 103, 154, 206, 257, 309]
const PARTICLE_DISTANCES = [34, 28, 36, 30, 38, 26, 32]

// ── Card variants (used by parent grid stagger) ───────────────────────────────

export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as any },
  },
}

// ── Component ─────────────────────────────────────────────────────────────────

interface Props {
  moto: Moto
  index?: number
  promedioMarca?: number
}

export default function MotoCard({ moto, index = 0, promedioMarca = 0 }: Props) {
  const { isFavorito, toggleFavorito } = useFavoritos()
  const { agregar, quitar, estaComparando, puedeAgregar } = useComparador()
  const { showToast } = useToast()

  // Viewport detection
  const cardRef = useRef<HTMLDivElement>(null)
  const isInView = useInView(cardRef, { once: true, margin: '0px 0px -60px 0px' })

  // Particle bursts
  const [bursts, setBursts] = useState<number[]>([])

  const esOportunidad = promedioMarca > 0 && moto.precio > 0 && moto.precio < promedioMarca * 0.9
  const descPorcentaje = esOportunidad ? Math.round((1 - moto.precio / promedioMarca) * 100) : 0
  const dias = diasDesde(moto.fecha_creacion)
  const favorito = isFavorito(moto.id)
  const comparando = estaComparando(moto.id)

  const pricePct =
    promedioMarca > 0 && moto.precio > 0
      ? Math.min(Math.round((moto.precio / promedioMarca) * 100), 130)
      : null

  // ── Favorito click handler ────────────────────────────────────────────────

  const handleFavoritoClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    // Capture current state BEFORE toggle
    const wasActive = favorito
    // Trigger particle burst
    const burstId = Date.now()
    setBursts((prev) => [...prev, burstId])
    setTimeout(() => setBursts((prev) => prev.filter((id) => id !== burstId)), 750)
    // Toggle + toast
    toggleFavorito(moto.id, e)
    showToast(
      wasActive ? 'Eliminado de favoritos' : 'Agregado a favoritos',
      wasActive ? 'favorito-remove' : 'favorito-add',
    )
  }

  return (
    <motion.div
      ref={cardRef}
      layout
      variants={cardVariants}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      whileHover={{
        y: -6,
        transition: { type: 'spring', stiffness: 300, damping: 22 },
      }}
      style={{
        boxShadow: isInView ? undefined : 'none',
      }}
    >
      <motion.div
        whileHover={{ boxShadow: '0 20px 40px rgba(0,255,136,0.12)' }}
        transition={{ duration: 0.2 }}
        className="group rounded-2xl overflow-hidden flex flex-col h-full relative"
        style={{
          background: '#141720',
          border: `1px solid ${comparando ? 'rgba(0,255,136,0.4)' : '#1E2330'}`,
          boxShadow: comparando ? '0 0 0 2px rgba(0,255,136,0.2)' : undefined,
        }}
      >
        {/* ── Favorito button ──────────────────────────────────────────────── */}
        <div
          className="absolute top-3 right-3 z-20"
          style={{ position: 'absolute' }}
        >
          <motion.button
            onClick={handleFavoritoClick}
            aria-label={favorito ? `Quitar ${moto.titulo} de favoritos` : `Agregar ${moto.titulo} a favoritos`}
            aria-pressed={favorito}
            whileTap={{ scale: 1.4 }}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
            style={{
              position: 'relative',
              padding: 8,
              borderRadius: '50%',
              background: 'rgba(13,15,20,0.8)',
              border: 'none',
              cursor: 'pointer',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Pulse ring when active */}
            {favorito && (
              <motion.span
                animate={{ scale: [1, 1.8, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  border: '1px solid rgba(239,68,68,0.4)',
                  pointerEvents: 'none',
                }}
              />
            )}

            {/* Heart icon */}
            <motion.div
              animate={
                favorito
                  ? { scale: [1, 1.06, 1], transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' } }
                  : { scale: 1 }
              }
            >
              <Heart
                style={{
                  width: 18,
                  height: 18,
                  fill: favorito ? '#ef4444' : 'none',
                  color: favorito ? '#ef4444' : '#8892A4',
                  transition: 'fill 0.2s, color 0.2s',
                }}
              />
            </motion.div>

            {/* Particle bursts */}
            {bursts.map((burstId) =>
              PARTICLE_ANGLES.map((angle, i) => (
                <motion.div
                  key={`${burstId}-${i}`}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 0.5 }}
                  animate={{
                    opacity: [1, 1, 0],
                    x: Math.cos((angle * Math.PI) / 180) * PARTICLE_DISTANCES[i],
                    y: Math.sin((angle * Math.PI) / 180) * PARTICLE_DISTANCES[i],
                    scale: [0.5, 1.3, 0.3],
                  }}
                  transition={{ duration: 0.65, ease: 'easeOut', times: [0, 0.35, 1] }}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    marginTop: -6,
                    marginLeft: -5,
                    pointerEvents: 'none',
                    fontSize: 10,
                    lineHeight: 1,
                    color: favorito ? '#ef4444' : '#8892A4',
                    userSelect: 'none',
                  }}
                  aria-hidden="true"
                >
                  ♥
                </motion.div>
              ))
            )}
          </motion.button>
        </div>

        {/* ── Badges ───────────────────────────────────────────────────────── */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start pointer-events-none">
          {esOportunidad && (
            <motion.span
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold"
              style={{ background: 'rgba(0,255,136,0.15)', color: '#00FF88', border: '1px solid rgba(0,255,136,0.3)' }}
            >
              <Flame className="w-3 h-3" />
              {descPorcentaje}% abajo del prom.
            </motion.span>
          )}
          {moto.destacada && !esOportunidad && (
            <span
              className="px-2.5 py-1 rounded-full text-xs font-bold"
              style={{ background: 'rgba(255,184,0,0.15)', color: '#FFB800', border: '1px solid rgba(255,184,0,0.3)' }}
            >
              DESTACADA
            </span>
          )}
        </div>

        {/* ── Image ────────────────────────────────────────────────────────── */}
        <Link
          to={`/motos/${moto.id}`}
          className="block relative overflow-hidden focus-visible:outline-none"
          style={{ aspectRatio: '4/3', background: '#0D0F14' }}
          tabIndex={-1}
        >
          {moto.imagen_url ? (
            <img
              src={moto.imagen_url}
              alt={moto.titulo}
              width={400}
              height={300}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              loading={index < 4 ? 'eager' : 'lazy'}
              fetchPriority={index < 2 ? 'high' : 'auto'}
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget
                img.style.display = 'none'
                const fb = img.nextElementSibling as HTMLElement | null
                fb?.style.setProperty('display', 'flex')
              }}
            />
          ) : null}
          <div
            className={`w-full h-full ${moto.imagen_url ? 'hidden' : 'flex'} items-center justify-center`}
            style={{ color: '#8892A4' }}
            aria-hidden="true"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </Link>

        {/* ── Content ──────────────────────────────────────────────────────── */}
        <div className="p-4 flex flex-col flex-1">
          <Link to={`/motos/${moto.id}`} className="block focus-visible:outline-none">
            <h3
              className="font-bold text-base leading-tight line-clamp-2 mb-3 transition-colors group-hover:text-primary"
              style={{ color: '#F0F2F7' }}
            >
              {moto.titulo}
            </h3>
          </Link>

          {/* Quick specs */}
          <div className="flex flex-wrap gap-1.5 mb-4" aria-label="Datos técnicos">
            {[
              { icon: <Calendar className="w-3 h-3" />, value: moto.anio ?? 'N/A' },
              {
                icon: <Gauge className="w-3 h-3" />,
                value: moto.kilometraje === 0 ? '0km' : moto.kilometraje ? `${moto.kilometraje.toLocaleString('es-AR')}km` : 'N/A',
              },
              { icon: <MapPin className="w-3 h-3" />, value: 'Tucumán' },
            ].map((item, i) => (
              <span
                key={i}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold"
                style={{ background: '#0D0F14', color: '#8892A4', border: '1px solid #1E2330' }}
              >
                {item.icon}
                {item.value}
              </span>
            ))}
          </div>

          {/* Price vs market bar */}
          {pricePct !== null && (
            <div className="mb-3">
              <div className="flex justify-between text-[10px] mb-1" style={{ color: '#8892A4' }}>
                <span>vs. promedio mercado</span>
                <span style={{ color: pricePct <= 100 ? '#00FF88' : '#ef4444' }}>
                  {pricePct <= 100 ? `-${100 - pricePct}%` : `+${pricePct - 100}%`}
                </span>
              </div>
              <div className="h-1 rounded-full overflow-hidden" style={{ background: '#1E2330' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(pricePct, 100)}%`,
                    background: pricePct <= 90 ? '#00FF88' : pricePct <= 100 ? '#FFB800' : '#ef4444',
                  }}
                />
              </div>
            </div>
          )}

          {/* Price */}
          <div className="mt-auto pt-3 border-t" style={{ borderColor: '#1E2330' }}>
            {!moto.precio || moto.precio === 0 ? (
              <span
                className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg"
                style={{ background: 'rgba(255,184,0,0.1)', color: '#FFB800' }}
              >
                <AlertCircle className="w-4 h-4" />
                Consultar precio
              </span>
            ) : (
              <span
                className="text-2xl font-black tabular-nums"
                style={{ color: '#00FF88' }}
                aria-label={`Precio: ${formatPrice(moto.precio)}`}
              >
                {formatPrice(moto.precio)}
              </span>
            )}

            <div className="flex justify-between items-center text-xs mt-2">
              <span
                className="font-medium px-2 py-0.5 rounded truncate max-w-[60%]"
                style={{ background: '#0D0F14', color: '#8892A4', border: '1px solid #1E2330' }}
              >
                {moto.fuente}
              </span>
              <time dateTime={moto.fecha_creacion} style={{ color: '#8892A4' }}>
                Hace {dias}d
              </time>
            </div>

            {/* Comparar button */}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                comparando ? quitar(moto.id) : agregar(moto)
              }}
              disabled={!comparando && !puedeAgregar}
              className="mt-3 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                border: `1px solid ${comparando ? 'rgba(0,255,136,0.3)' : '#1E2330'}`,
                background: comparando ? 'rgba(0,255,136,0.07)' : 'transparent',
                color: comparando ? '#00FF88' : '#8892A4',
              }}
              aria-label={comparando ? 'Quitar del comparador' : 'Agregar al comparador'}
              aria-pressed={comparando}
            >
              <GitCompare className="w-3.5 h-3.5" />
              {comparando ? 'En comparador' : 'Comparar'}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
