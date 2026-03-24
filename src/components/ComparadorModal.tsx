import { motion } from 'framer-motion'
import { X, CheckCircle, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useComparador } from '../context/ComparadorContext'

interface Props {
  onClose: () => void
}

function formatPrice(p: number) {
  if (!p) return 'Consultar'
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(p)
}

const FIELDS: { key: string; label: string }[] = [
  { key: 'precio', label: 'Precio' },
  { key: 'anio', label: 'Año' },
  { key: 'kilometraje', label: 'Kilometraje' },
  { key: 'cilindrada', label: 'Cilindrada' },
  { key: 'tipo_moto', label: 'Tipo' },
  { key: 'marca', label: 'Marca' },
  { key: 'fuente', label: 'Fuente' },
]

function getCellValue(moto: any, key: string) {
  const v = moto[key]
  if (v === undefined || v === null || v === '') return '—'
  if (key === 'precio') return formatPrice(v)
  if (key === 'kilometraje') return v === 0 ? '0 km' : `${v.toLocaleString('es-AR')} km`
  return String(v)
}

export default function ComparadorModal({ onClose }: Props) {
  const { comparando } = useComparador()

  // For price: lowest = green, highest = red
  const prices = comparando.map((m) => m.precio).filter(Boolean)
  const minPrice = Math.min(...prices)
  const maxPrice = Math.max(...prices)

  function priceClass(moto: any) {
    if (!moto.precio) return ''
    if (moto.precio === minPrice && prices.length > 1) return 'text-primary font-bold'
    if (moto.precio === maxPrice && prices.length > 1) return 'text-red-400 font-bold'
    return ''
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Comparador de motos"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-4xl max-h-[90vh] overflow-auto rounded-2xl relative"
        style={{ background: '#141720', border: '1px solid #1E2330' }}
      >
        {/* Header */}
        <div className="sticky top-0 flex items-center justify-between px-6 py-4 border-b z-10" style={{ borderColor: '#1E2330', background: '#141720' }}>
          <h2 className="font-display font-bold text-xl text-text">Comparar motos</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 transition-colors" aria-label="Cerrar">
            <X className="w-5 h-5 text-muted" />
          </button>
        </div>

        <div className="p-6 overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr>
                <th className="text-left pb-4 w-32 text-muted font-medium text-xs uppercase tracking-wider">Campo</th>
                {comparando.map((moto) => (
                  <th key={moto.id} className="pb-4 px-3 text-left">
                    <Link to={`/motos/${moto.id}`} onClick={onClose} className="group block">
                      <div
                        className="aspect-[4/3] rounded-xl overflow-hidden mb-2"
                        style={{ background: '#0D0F14' }}
                      >
                        {moto.imagen_url ? (
                          <img
                            src={moto.imagen_url}
                            alt={moto.titulo}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted text-xs">Sin imagen</div>
                        )}
                      </div>
                      <p className="font-bold text-text group-hover:text-primary transition-colors text-sm leading-tight line-clamp-2">
                        {moto.titulo}
                      </p>
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FIELDS.map((field) => (
                <tr key={field.key} className="border-t" style={{ borderColor: '#1E2330' }}>
                  <td className="py-3 pr-3 text-xs font-semibold uppercase tracking-wider text-muted">
                    {field.label}
                  </td>
                  {comparando.map((moto) => {
                    const val = getCellValue(moto, field.key)
                    const cls = field.key === 'precio' ? priceClass(moto) : 'text-text'
                    return (
                      <td key={moto.id} className={`py-3 px-3 ${cls}`}>
                        {val}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Price legend */}
          {prices.length > 1 && (
            <div className="flex items-center gap-4 mt-4 pt-4 border-t text-xs text-muted" style={{ borderColor: '#1E2330' }}>
              <span className="flex items-center gap-1.5 text-primary font-bold">
                <CheckCircle className="w-3.5 h-3.5" /> Mejor precio
              </span>
              <span className="flex items-center gap-1.5 text-red-400 font-bold">
                <XCircle className="w-3.5 h-3.5" /> Precio más alto
              </span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
