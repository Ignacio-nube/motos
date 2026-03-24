import { motion, AnimatePresence } from 'framer-motion'
import { Star, Trash2, Download, X } from 'lucide-react'

interface BulkActionBarProps {
  count: number
  onHighlight: () => void
  onDelete: () => void
  onExportCSV: () => void
  onClear: () => void
}

export default function BulkActionBar({
  count, onHighlight, onDelete, onExportCSV, onClear,
}: BulkActionBarProps) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-5 py-3 rounded-2xl border border-white/10 shadow-2xl shadow-black/50"
          style={{ background: '#161B24', backdropFilter: 'blur(20px)' }}
        >
          <span className="text-sm font-semibold text-white/60 pr-2 border-r border-white/10">
            <span className="text-white font-bold">{count}</span> seleccionada{count !== 1 ? 's' : ''}
          </span>

          <button
            onClick={onHighlight}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-warning/10 text-warning text-sm font-semibold hover:bg-warning/20 transition-colors"
          >
            <Star className="w-3.5 h-3.5" aria-hidden="true" />
            Destacar
          </button>

          <button
            onClick={onExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 text-white/70 text-sm font-semibold hover:bg-white/10 transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar CSV
          </button>

          <button
            onClick={onDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-danger/10 text-danger text-sm font-semibold hover:bg-danger/20 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Eliminar
          </button>

          <button
            onClick={onClear}
            aria-label="Limpiar selección"
            className="p-1.5 rounded-lg text-white/30 hover:text-white/60 hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
