import { motion, AnimatePresence } from 'framer-motion'
import { X, GitCompare } from 'lucide-react'
import { useState } from 'react'
import { useComparador } from '../context/ComparadorContext'
import ComparadorModal from './ComparadorModal'

function formatPrice(p: number) {
  if (!p) return 'Consultar'
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(p)
}

export default function ComparadorBar() {
  const { comparando, quitar, limpiar } = useComparador()
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', damping: 22, stiffness: 260 }}
        className="fixed bottom-0 left-0 right-0 z-[100] px-4 pb-4"
      >
        <div
          className="max-w-3xl mx-auto rounded-2xl px-4 py-3 flex items-center gap-3 shadow-2xl"
          style={{ background: '#141720', border: '1px solid #1E2330', boxShadow: '0 -4px 40px rgba(0,0,0,0.6)' }}
        >
          {/* Items */}
          <div className="flex items-center gap-2 flex-1 min-w-0 overflow-x-auto">
            <GitCompare className="w-5 h-5 shrink-0 text-primary" />
            <span className="text-xs font-bold text-muted shrink-0">Comparar:</span>
            {comparando.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-2 px-2 py-1 rounded-lg shrink-0"
                style={{ background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.2)' }}
              >
                {/* Mini photo */}
                {m.imagen_url ? (
                  <img
                    src={m.imagen_url}
                    alt={m.titulo}
                    className="w-8 h-8 rounded-md object-cover shrink-0"
                    style={{ border: '1px solid rgba(0,255,136,0.15)' }}
                  />
                ) : (
                  <div
                    className="w-8 h-8 rounded-md shrink-0 flex items-center justify-center text-[10px] font-bold"
                    style={{ background: '#1E2330', color: '#8892A4' }}
                  >
                    {m.marca?.slice(0, 2).toUpperCase() ?? '??'}
                  </div>
                )}
                <div className="min-w-0">
                  <span className="text-xs font-medium text-text truncate block max-w-[90px]">{m.titulo}</span>
                  <span className="text-[10px] text-primary font-bold">{formatPrice(m.precio)}</span>
                </div>
                <button
                  onClick={() => quitar(m.id)}
                  className="ml-0.5 hover:text-red-400 transition-colors shrink-0"
                  aria-label={`Quitar ${m.titulo} del comparador`}
                >
                  <X className="w-3.5 h-3.5 text-muted" />
                </button>
              </div>
            ))}
            {/* Empty slots */}
            {Array.from({ length: 3 - comparando.length }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-center w-24 h-7 rounded-lg border-2 border-dashed text-xs text-muted shrink-0"
                style={{ borderColor: '#1E2330' }}
              >
                + moto
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={limpiar}
              className="text-xs text-muted hover:text-text transition-colors font-medium px-2"
            >
              Limpiar
            </button>
            <button
              onClick={() => setModalOpen(true)}
              disabled={comparando.length < 2}
              className="px-4 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
              style={{ background: '#00FF88', color: '#0D0F14' }}
            >
              Comparar ({comparando.length})
            </button>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {modalOpen && <ComparadorModal onClose={() => setModalOpen(false)} />}
      </AnimatePresence>
    </>
  )
}
