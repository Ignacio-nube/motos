import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface Chip {
  key: string
  label: string
  onRemove: () => void
}

interface ActiveFiltersProps {
  chips: Chip[]
  onClearAll: () => void
}

export default function ActiveFilters({ chips, onClearAll }: ActiveFiltersProps) {
  if (chips.length === 0) return null

  return (
    <div
      role="group"
      aria-label="Filtros activos"
      style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {chips.map((chip) => (
          <motion.span
            key={chip.key}
            layout
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.15 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              paddingLeft: 12,
              paddingRight: 8,
              paddingTop: 6,
              paddingBottom: 6,
              borderRadius: 999,
              background: 'rgba(0,255,136,0.1)',
              border: '1px solid rgba(0,255,136,0.25)',
              color: '#00FF88',
              fontSize: 13,
              fontWeight: 600,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            {chip.label}
            <button
              onClick={chip.onRemove}
              aria-label={`Quitar filtro: ${chip.label}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 16,
                height: 16,
                borderRadius: '50%',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#00FF88',
                padding: 0,
                touchAction: 'manipulation',
              }}
            >
              <X style={{ width: 12, height: 12 }} aria-hidden="true" />
            </button>
          </motion.span>
        ))}

        {chips.length > 1 && (
          <motion.button
            key="clear-all"
            layout
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.15 }}
            onClick={onClearAll}
            style={{
              fontSize: 13,
              color: '#8892A4',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 500,
              textDecoration: 'underline',
              textUnderlineOffset: 2,
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              touchAction: 'manipulation',
            }}
          >
            Limpiar todo
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
