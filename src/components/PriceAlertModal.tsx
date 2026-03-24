import { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Bell, CheckCircle } from 'lucide-react'

interface Props {
  motoTitulo: string
  precioActual: number
  onClose: () => void
}

function formatPrice(p: number) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(p)
}

export default function PriceAlertModal({ motoTitulo, precioActual, onClose }: Props) {
  const [email, setEmail] = useState('')
  const [targetPrice, setTargetPrice] = useState(Math.round(precioActual * 0.9))
  const [sent, setSent] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    // Simulated — no real backend
    setSent(true)
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Alerta de precio"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="w-full max-w-md rounded-2xl p-6 relative"
        style={{ background: '#141720', border: '1px solid #1E2330' }}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-white/5 transition-colors"
          aria-label="Cerrar"
        >
          <X className="w-5 h-5 text-muted" />
        </button>

        {sent ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-6"
          >
            <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
            <h3 className="font-display font-bold text-xl text-text mb-2">Alerta creada</h3>
            <p className="text-muted text-sm">
              Te avisaremos por email cuando el precio baje de {formatPrice(targetPrice)}.
            </p>
            <button
              onClick={onClose}
              className="mt-6 px-6 py-2.5 rounded-xl font-bold text-sm transition-colors"
              style={{ background: '#00FF88', color: '#0D0F14' }}
            >
              Entendido
            </button>
          </motion.div>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.2)' }}>
                <Bell className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-text">Alerta de precio</h3>
                <p className="text-xs text-muted line-clamp-1">{motoTitulo}</p>
              </div>
            </div>

            <p className="text-sm text-muted mb-4">
              Precio actual: <span className="text-text font-bold">{formatPrice(precioActual)}</span>
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-1.5">Avisame cuando baje de</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(Number(e.target.value))}
                    min={100_000}
                    step={100_000}
                    className="flex-1 px-4 py-2.5 rounded-xl text-text focus:outline-none focus:border-primary transition-colors"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid #1E2330' }}
                  />
                  <span className="text-xs text-muted">ARS</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-1.5">Tu email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vos@email.com"
                  className="w-full px-4 py-2.5 rounded-xl text-text placeholder-muted focus:outline-none focus:border-primary transition-colors"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid #1E2330' }}
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl font-bold transition-all hover:opacity-90 hover:-translate-y-0.5"
                style={{ background: '#00FF88', color: '#0D0F14' }}
              >
                Activar alerta
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  )
}
