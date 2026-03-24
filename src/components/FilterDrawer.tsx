import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, SlidersHorizontal } from 'lucide-react'

interface FilterDrawerProps {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  activeCount: number
  onClearAll: () => void
}

export default function FilterDrawer({
  open,
  onClose,
  children,
  activeCount,
  onClearAll,
}: FilterDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  useEffect(() => {
    if (open) drawerRef.current?.focus()
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Overlay */}
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 40 }}
            className="lg:hidden"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer */}
          <motion.div
            key="drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filtros de búsqueda"
            tabIndex={-1}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="lg:hidden"
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              zIndex: 50,
              background: '#141720',
              borderTop: '1px solid #1E2330',
              borderRadius: '24px 24px 0 0',
              boxShadow: '0 -8px 40px rgba(0,0,0,0.6)',
              maxHeight: '85dvh',
              display: 'flex',
              flexDirection: 'column',
              overscrollBehavior: 'contain',
              outline: 'none',
            }}
          >
            {/* Drag handle bar */}
            <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
              <div style={{ width: 40, height: 4, borderRadius: 2, background: '#1E2330' }} />
            </div>

            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '20px 24px 16px',
                borderBottom: '1px solid #1E2330',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 18, color: '#F0F2F7', fontFamily: 'Syne, sans-serif' }}>
                <SlidersHorizontal style={{ width: 20, height: 20, color: '#00FF88' }} aria-hidden="true" />
                Filtros
                {activeCount > 0 && (
                  <span
                    style={{
                      marginLeft: 4,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: '#00FF88',
                      color: '#0D0F14',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {activeCount}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {activeCount > 0 && (
                  <button
                    onClick={onClearAll}
                    style={{
                      fontSize: 13,
                      color: '#00FF88',
                      fontWeight: 600,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      touchAction: 'manipulation',
                    }}
                  >
                    Limpiar todo
                  </button>
                )}
                <button
                  onClick={onClose}
                  aria-label="Cerrar filtros"
                  style={{
                    padding: 8,
                    borderRadius: 10,
                    background: '#1E2330',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#8892A4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    touchAction: 'manipulation',
                  }}
                >
                  <X style={{ width: 16, height: 16 }} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scrollable content */}
            <div style={{ overflowY: 'auto', flex: 1, padding: '20px 24px' }}>
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
