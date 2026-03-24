import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, X, AlertCircle, Image as ImageIcon } from 'lucide-react'
import type { Moto } from '../../../types'

interface RevisionProps {
  motos: Moto[]
  onApprove: (id: string) => Promise<void>
  onReject: (id: string, title: string) => void
  loading: boolean
}

function MotoImg({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) {
    return (
      <div className={`flex items-center justify-center bg-white/5 text-white/20 ${className ?? ''}`}>
        <ImageIcon className="w-5 h-5" aria-hidden="true" />
      </div>
    )
  }
  return (
    <img
      src={src} alt={alt}
      referrerPolicy="no-referrer" loading="lazy"
      onError={() => setBroken(true)}
      className={`w-full h-full object-cover ${className ?? ''}`}
    />
  )
}

function PriceBadge({ precio }: { precio: number }) {
  if (!precio || precio === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-warning bg-warning/10 px-2 py-0.5 rounded-md">
        <AlertCircle className="w-3 h-3" aria-hidden="true" />
        Consultar
      </span>
    )
  }
  return (
    <span className="font-semibold tabular-nums text-white">
      ${precio.toLocaleString('es-AR')}
    </span>
  )
}

export default function Revision({ motos, onApprove, onReject, loading }: RevisionProps) {
  const [approving, setApproving] = useState<string | null>(null)

  const handleApprove = async (id: string) => {
    setApproving(id)
    await onApprove(id)
    setApproving(null)
  }

  if (loading) {
    return (
      <div className="grid gap-5">
        {[1, 2, 3].map(i => (
          <div key={i} className="rounded-2xl p-5 border border-white/[0.06] flex gap-5 bg-card">
            <div className="w-56 h-36 rounded-xl shrink-0 shimmer-skeleton" />
            <div className="flex-1 space-y-3 pt-2">
              <div className="h-4 shimmer-skeleton w-16 rounded" />
              <div className="h-6 shimmer-skeleton w-3/4 rounded" />
              <div className="h-4 shimmer-skeleton w-1/3 rounded" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (motos.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-2xl p-16 text-center border border-white/[0.06] bg-card"
      >
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-primary" aria-hidden="true" />
        </div>
        <h3 className="font-display text-lg font-semibold text-white mb-2">Todo al día</h3>
        <p className="text-sm text-white/40 max-w-xs mx-auto">No hay publicaciones pendientes de revisión.</p>
      </motion.div>
    )
  }

  return (
    <div className="grid gap-4">
      <AnimatePresence mode="popLayout">
        {motos.map((moto, i) => (
          <motion.article
            key={moto.id}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -40, transition: { duration: 0.2 } }}
            transition={{ duration: 0.25, delay: i * 0.05 }}
            className="rounded-2xl p-5 border border-white/[0.06] flex flex-col md:flex-row gap-5 items-start md:items-center bg-card"
          >
            {/* Image */}
            <div className="w-full md:w-52 h-32 rounded-xl overflow-hidden shrink-0 bg-white/5">
              <MotoImg src={moto.imagen_url} alt={moto.titulo} className="rounded-xl" />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-warning/10 text-warning rounded-full text-xs font-bold uppercase tracking-wide mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
                Pendiente
              </span>
              <h3 className="font-display text-lg font-semibold text-white leading-tight mb-1 text-balance">{moto.titulo}</h3>
              <p className="text-sm text-white/40">
                {moto.marca}
                {moto.cilindrada && <> · {moto.cilindrada}</>}
                {moto.anio && <> · {moto.anio}</>}
                {' '}&mdash; <PriceBadge precio={moto.precio} />
              </p>
              {moto.fuente && (
                <p className="text-xs text-white/25 mt-1">Fuente: {moto.fuente}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex md:flex-col gap-2 w-full md:w-auto shrink-0">
              <button
                onClick={() => handleApprove(moto.id)}
                disabled={approving === moto.id}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl font-semibold text-sm transition-colors border border-primary/20 hover:border-primary/40 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                {approving === moto.id
                  ? <span className="w-4 h-4 rounded-full border-2 border-primary/40 border-t-primary animate-spin" aria-hidden="true" />
                  : <Check className="w-4 h-4" aria-hidden="true" />
                }
                Aprobar
              </button>
              <button
                onClick={() => onReject(moto.id, moto.titulo)}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-white/[0.04] hover:bg-danger/10 text-white/40 hover:text-danger rounded-xl font-semibold text-sm transition-colors border border-white/[0.06] hover:border-danger/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
              >
                <X className="w-4 h-4" aria-hidden="true" /> Rechazar
              </button>
            </div>
          </motion.article>
        ))}
      </AnimatePresence>
    </div>
  )
}
