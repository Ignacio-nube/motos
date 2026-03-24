import { useEffect, useRef } from 'react'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'
import {
  Bike, MessageSquare, Globe, Database,
  LayoutDashboard, ChevronLeft, ChevronRight, X
} from 'lucide-react'

export type AdminSection = 'dashboard' | 'revision' | 'inventario' | 'fuentes' | 'mensajes'

interface AdminSidebarProps {
  activeSection: AdminSection
  onNavigate: (s: AdminSection) => void
  pendingCount: number
  unreadCount: number
  collapsed: boolean
  onToggleCollapse: () => void
  onLogout: () => void
}

const NAV_ITEMS: {
  key: AdminSection
  icon: React.ElementType
  label: string
  badgeKey?: 'pending' | 'unread'
}[] = [
  { key: 'dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { key: 'revision',    icon: Bike,            label: 'Revisión',   badgeKey: 'pending' },
  { key: 'inventario',  icon: Database,        label: 'Inventario' },
  { key: 'fuentes',     icon: Globe,           label: 'Scraping' },
  { key: 'mensajes',    icon: MessageSquare,   label: 'Mensajes',   badgeKey: 'unread' },
]

export default function AdminSidebar({
  activeSection, onNavigate, pendingCount, unreadCount,
  collapsed, onToggleCollapse, onLogout,
}: AdminSidebarProps) {
  const badgeFor = (key?: 'pending' | 'unread') => {
    if (key === 'pending') return pendingCount
    if (key === 'unread')  return unreadCount
    return 0
  }

  // Persist collapsed state
  const initialised = useRef(false)
  useEffect(() => {
    if (!initialised.current) { initialised.current = true; return }
    localStorage.setItem('admin_sidebar_collapsed', String(collapsed))
  }, [collapsed])

  return (
    <motion.aside
      animate={{ width: collapsed ? 68 : 240 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="relative shrink-0 h-screen sticky top-0 flex flex-col overflow-hidden bg-sidebar border-r border-white/[0.06]"
    >
      {/* ── Logo area ── */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/[0.06]">
        <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center shrink-0 overflow-hidden">
          <img src="/logo.svg" className="w-5 h-5" alt="" aria-hidden="true" />
        </div>
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
              className="min-w-0"
            >
              <p className="font-display font-semibold text-sm text-white leading-tight truncate">
                Ignacio Motos
              </p>
              <p className="text-xs text-white/30 truncate">Panel Admin</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Avatar ── */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/[0.06]">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary font-display font-bold text-sm">
          I
        </div>
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
              className="min-w-0"
            >
              <p className="text-sm font-semibold text-white truncate">Ignacio</p>
              <p className="text-xs text-white/30 truncate">Administrador</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Nav ── */}
      <nav className="flex-1 px-2 py-3 space-y-0.5" aria-label="Navegación admin">
        <LayoutGroup id="admin-sidebar-nav">
          {NAV_ITEMS.map(({ key, icon: Icon, label, badgeKey }) => {
            const badge = badgeFor(badgeKey)
            const isActive = activeSection === key
            return (
              <div key={key} className="relative">
                {/* Active pill indicator */}
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute inset-0 rounded-xl"
                    style={{ background: 'rgba(0,255,136,0.08)' }}
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  />
                )}
                {/* Left accent line */}
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-line"
                    className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r-full bg-primary"
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  />
                )}

                <button
                  onClick={() => onNavigate(key)}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                  className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    isActive ? 'text-primary' : 'text-white/40 hover:text-white/80 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-[22px] h-[22px] shrink-0" aria-hidden="true" />
                  <AnimatePresence initial={false}>
                    {!collapsed && (
                      <motion.span
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -8 }}
                        transition={{ duration: 0.15 }}
                        className="text-sm font-medium truncate flex-1 text-left font-display"
                      >
                        {label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {badge > 0 && (
                    <motion.span
                      key={badge}
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`shrink-0 text-xs font-bold min-w-[20px] h-5 rounded-full flex items-center justify-center px-1.5 ${
                        isActive
                          ? 'bg-primary text-black'
                          : 'bg-danger/20 text-danger'
                      } ${collapsed ? 'absolute -top-1 -right-1 min-w-[18px] h-[18px] text-[10px]' : 'ml-auto'}`}
                    >
                      {badge > 99 ? '99+' : badge}
                    </motion.span>
                  )}
                </button>
              </div>
            )
          })}
        </LayoutGroup>
      </nav>

      {/* ── Bottom actions ── */}
      <div className="px-2 pb-4 space-y-0.5 border-t border-white/[0.06] pt-3">
        <button
          onClick={onLogout}
          title={collapsed ? 'Cerrar sesión' : undefined}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/30 hover:text-danger hover:bg-danger/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
        >
          <X className="w-[22px] h-[22px] shrink-0" aria-hidden="true" />
          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.15 }}
                className="text-sm font-medium"
              >
                Cerrar sesión
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* ── Collapse toggle ── */}
      <button
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Expandir sidebar' : 'Colapsar sidebar'}
        className="absolute -right-3 top-[76px] w-6 h-6 rounded-full border border-white/10 bg-sidebar flex items-center justify-center text-white/40 hover:text-white hover:border-primary/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 z-10"
      >
        {collapsed
          ? <ChevronRight className="w-3 h-3" aria-hidden="true" />
          : <ChevronLeft  className="w-3 h-3" aria-hidden="true" />
        }
      </button>
    </motion.aside>
  )
}
