import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Bike, MessageSquare, AlertTriangle, X } from 'lucide-react'

export interface AdminNotification {
  id: string
  type: 'new_moto' | 'sync_error' | 'new_message' | 'sync_ok'
  title: string
  body: string
  time: Date
  read: boolean
}

interface NotificationBellProps {
  notifications: AdminNotification[]
  onDismiss: (id: string) => void
  onMarkAllRead: () => void
}

const TYPE_ICON: Record<AdminNotification['type'], { icon: React.ElementType; color: string; bg: string }> = {
  new_moto:    { icon: Bike,          color: 'text-primary',  bg: 'bg-primary/10' },
  sync_error:  { icon: AlertTriangle, color: 'text-danger',   bg: 'bg-danger/10' },
  new_message: { icon: MessageSquare, color: 'text-blue-400', bg: 'bg-blue-400/10' },
  sync_ok:     { icon: Bike,          color: 'text-primary',  bg: 'bg-primary/10' },
}

function formatRelative(d: Date) {
  const diff = (Date.now() - d.getTime()) / 1000
  if (diff < 60) return 'Ahora'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return `${Math.floor(diff / 86400)}d`
}

export default function NotificationBell({ notifications, onDismiss, onMarkAllRead }: NotificationBellProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const unread = notifications.filter(n => !n.read).length

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        aria-label={`Notificaciones${unread > 0 ? ` (${unread} sin leer)` : ''}`}
        className="relative w-9 h-9 rounded-xl flex items-center justify-center text-white/40 hover:text-white/80 hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-danger rounded-full text-[9px] font-bold text-white flex items-center justify-center"
            >
              {unread > 9 ? '9+' : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 w-80 rounded-2xl border border-white/10 shadow-2xl z-50 overflow-hidden bg-card"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
              <p className="text-sm font-semibold text-white font-display">Notificaciones</p>
              {unread > 0 && (
                <button
                  onClick={onMarkAllRead}
                  className="text-xs text-primary hover:text-primary/70 font-medium transition-colors"
                >
                  Marcar todo como leído
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="py-8 text-center">
                  <Bell className="w-8 h-8 text-white/10 mx-auto mb-2" aria-hidden="true" />
                  <p className="text-sm text-white/30">Sin notificaciones</p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {notifications.map(n => {
                    const { icon: Icon, color, bg } = TYPE_ICON[n.type]
                    return (
                      <motion.div
                        key={n.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.15 }}
                        className={`flex items-start gap-3 px-4 py-3 border-b border-white/[0.04] group ${!n.read ? 'bg-white/[0.02]' : ''}`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${bg}`}>
                          <Icon className={`w-4 h-4 ${color}`} aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-semibold leading-tight ${n.read ? 'text-white/50' : 'text-white'}`}>
                            {n.title}
                          </p>
                          <p className="text-xs text-white/30 mt-0.5 truncate">{n.body}</p>
                          <p className="text-[10px] text-white/20 mt-1">{formatRelative(n.time)}</p>
                        </div>
                        <button
                          onClick={() => onDismiss(n.id)}
                          aria-label="Descartar"
                          className="opacity-0 group-hover:opacity-100 p-1 rounded text-white/20 hover:text-white/60 transition-all"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
