import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, LayoutDashboard, Bike, Database, Globe, MessageSquare, RefreshCw, Command } from 'lucide-react'
import type { AdminSection } from './AdminSidebar'
import type { Moto } from '../../types'

interface Command {
  id: string
  icon: React.ElementType
  label: string
  description?: string
  category: 'nav' | 'action' | 'moto'
  action: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onNavigate: (s: AdminSection) => void
  onSyncAll: () => void
  motos: Moto[]
}


export default function CommandPalette({ open, onClose, onNavigate, onSyncAll, motos }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  const buildCommands = useCallback((): Command[] => {
    const navCmds: Command[] = [
      { id: 'go-dashboard',  icon: LayoutDashboard, label: 'Ir al Dashboard',  category: 'nav', action: () => { onNavigate('dashboard'); onClose() } },
      { id: 'go-revision',   icon: Bike,            label: 'Ir a Revisión',    description: 'Ver motos pendientes', category: 'nav', action: () => { onNavigate('revision'); onClose() } },
      { id: 'go-inventario', icon: Database,        label: 'Ir a Inventario',  description: 'Gestionar motos', category: 'nav', action: () => { onNavigate('inventario'); onClose() } },
      { id: 'go-fuentes',    icon: Globe,           label: 'Ir a Scraping',    description: 'Administrar fuentes', category: 'nav', action: () => { onNavigate('fuentes'); onClose() } },
      { id: 'go-mensajes',   icon: MessageSquare,   label: 'Ir a Mensajes',    description: 'Ver consultas', category: 'nav', action: () => { onNavigate('mensajes'); onClose() } },
    ]
    const actionCmds: Command[] = [
      { id: 'sync-all', icon: RefreshCw, label: 'Sincronizar todas las fuentes', description: 'Lanzar sync en todas las fuentes activas', category: 'action', action: () => { onSyncAll(); onClose() } },
    ]
    return [...navCmds, ...actionCmds]
  }, [onNavigate, onSyncAll, onClose])

  const allCommands = buildCommands()

  const q = query.toLowerCase().trim()
  const filtered = q
    ? allCommands.filter(c =>
        c.label.toLowerCase().includes(q) || (c.description ?? '').toLowerCase().includes(q)
      )
    : allCommands

  // Moto search results
  const motoResults = q.length >= 2
    ? motos.filter(m =>
        m.titulo.toLowerCase().includes(q) ||
        (m.marca ?? '').toLowerCase().includes(q)
      ).slice(0, 5)
    : []

  const grouped: { cat: string; items: Command[] }[] = []
  const navItems  = filtered.filter(c => c.category === 'nav')
  const actionItems = filtered.filter(c => c.category === 'action')
  if (navItems.length)    grouped.push({ cat: 'Navegación', items: navItems })
  if (actionItems.length) grouped.push({ cat: 'Acciones',   items: actionItems })

  const [selectedIdx, setSelectedIdx] = useState(0)
  const flatItems = grouped.flatMap(g => g.items)
  const totalItems = flatItems.length + motoResults.length

  useEffect(() => { setSelectedIdx(0) }, [query])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx(i => (i + 1) % totalItems) }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setSelectedIdx(i => (i - 1 + totalItems) % totalItems) }
    if (e.key === 'Enter') {
      if (selectedIdx < flatItems.length) flatItems[selectedIdx]?.action()
      // moto results just navigate to inventario
      else { onNavigate('inventario'); onClose() }
    }
    if (e.key === 'Escape') onClose()
  }

  let runningIdx = 0

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0"
            style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }}
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Panel */}
          <motion.div
            initial={{ y: -20, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -12, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="relative w-full max-w-lg rounded-2xl border border-white/10 shadow-2xl overflow-hidden bg-card"
            role="dialog"
            aria-label="Paleta de comandos"
            onKeyDown={handleKeyDown}
          >
            {/* Search input */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06]">
              <Search className="w-4 h-4 text-white/30 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Buscar comando, moto, sección…"
                className="flex-1 bg-transparent text-sm text-white placeholder-white/25 focus:outline-none"
                aria-label="Buscar comando"
              />
              <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border border-white/10 text-white/20 text-xs">
                <span className="text-[10px]">ESC</span>
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-[50vh] overflow-y-auto py-2">
              {totalItems === 0 && (
                <p className="text-center text-white/30 text-sm py-8">Sin resultados</p>
              )}

              {grouped.map(({ cat, items }) => (
                <div key={cat}>
                  <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/25">{cat}</p>
                  {items.map(cmd => {
                    const idx = runningIdx++
                    return (
                      <button
                        key={cmd.id}
                        onClick={cmd.action}
                        onMouseEnter={() => setSelectedIdx(idx)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                          idx === selectedIdx ? 'bg-primary/10 text-white' : 'text-white/60 hover:bg-white/[0.04]'
                        }`}
                      >
                        <cmd.icon className="w-4 h-4 shrink-0 text-white/40" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{cmd.label}</p>
                          {cmd.description && (
                            <p className="text-xs text-white/30 truncate">{cmd.description}</p>
                          )}
                        </div>
                        {idx === selectedIdx && (
                          <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-white/10 text-white/30">↵</kbd>
                        )}
                      </button>
                    )
                  })}
                </div>
              ))}

              {motoResults.length > 0 && (
                <div>
                  <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/25">Motos</p>
                  {motoResults.map(moto => {
                    const idx = runningIdx++
                    return (
                      <button
                        key={moto.id}
                        onClick={() => { onNavigate('inventario'); onClose() }}
                        onMouseEnter={() => setSelectedIdx(idx)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                          idx === selectedIdx ? 'bg-primary/10 text-white' : 'text-white/60 hover:bg-white/[0.04]'
                        }`}
                      >
                        {moto.imagen_url
                          ? <img src={moto.imagen_url} alt="" referrerPolicy="no-referrer" className="w-8 h-6 object-cover rounded shrink-0" />
                          : <div className="w-8 h-6 rounded shrink-0 bg-white/5" />
                        }
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{moto.titulo}</p>
                          <p className="text-xs text-white/30 truncate">
                            {moto.fuente} {moto.precio ? `· $${moto.precio.toLocaleString('es-AR')}` : ''}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Footer hint */}
            <div className="px-4 py-2 border-t border-white/[0.06] flex items-center gap-4 text-[10px] text-white/20">
              <span className="flex items-center gap-1"><Command className="w-3 h-3" />K para abrir</span>
              <span>↑↓ navegar</span>
              <span>↵ seleccionar</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
