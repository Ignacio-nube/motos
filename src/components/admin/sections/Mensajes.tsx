import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageSquare, Mail, Archive, Check, Link as LinkIcon,
  ChevronRight, Send,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Mensaje } from '../../../types'

// ── Types ─────────────────────────────────────────────────────────────────────

type FilterTab = 'todos' | 'noleidos' | 'archivados'

interface MensajesProps {
  mensajes: Mensaje[]
  onMarkRead: (id: string) => Promise<void>
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
  return (
    <div className="w-9 h-9 rounded-full bg-primary/15 border border-primary/20 flex items-center justify-center shrink-0 text-primary font-display font-bold text-xs">
      {initials}
    </div>
  )
}

function formatDate(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60_000)
  const diffHours = Math.floor(diffMs / 3_600_000)
  const diffDays = Math.floor(diffMs / 86_400_000)
  if (diffMins < 60) return `${diffMins}m`
  if (diffHours < 24) return `${diffHours}h`
  if (diffDays < 7) return `${diffDays}d`
  return new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit' }).format(d)
}

const QUICK_REPLIES = [
  '¡Hola! El precio sigue vigente.',
  'La moto ya fue vendida, disculpá.',
  'Te respondo a la brevedad.',
  'Podemos coordinar para verla.',
]

// ── Conversation detail ───────────────────────────────────────────────────────

interface DetailPanelProps {
  msg: Mensaje | null
  onMarkRead: (id: string) => Promise<void>
  onClose: () => void
}

function DetailPanel({ msg, onMarkRead, onClose }: DetailPanelProps) {
  if (!msg) {
    return (
      <div className="hidden md:flex flex-1 items-center justify-center bg-bg">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-3">
            <MessageSquare className="w-7 h-7 text-white/15" />
          </div>
          <p className="text-white/25 text-sm font-medium">Seleccioná un mensaje</p>
          <p className="text-white/15 text-xs mt-1">para ver los detalles</p>
        </div>
      </div>
    )
  }

  return (
    <motion.div
      key={msg.id}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.18 }}
      className="flex-1 flex flex-col min-h-0 bg-bg"
    >
      {/* Panel header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-white/[0.06] shrink-0">
        <button
          onClick={onClose}
          className="md:hidden p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-colors mr-1"
          aria-label="Volver"
        >
          <ChevronRight className="w-4 h-4 rotate-180" />
        </button>
        <Avatar name={msg.nombre_interesado} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm truncate">{msg.nombre_interesado}</p>
          <a
            href={`mailto:${msg.contacto_interesado}`}
            className="text-xs text-white/30 hover:text-primary transition-colors truncate block"
          >
            {msg.contacto_interesado}
          </a>
        </div>
        {!msg.estado_lectura && (
          <button
            onClick={() => onMarkRead(msg.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold hover:bg-primary hover:text-black transition-all"
          >
            <Check className="w-3.5 h-3.5" /> Marcar leído
          </button>
        )}
      </div>

      {/* Message body */}
      <div className="flex-1 px-6 py-6 overflow-y-auto">
        <div className="mb-4">
          <time className="text-xs text-white/25 block mb-3">
            {new Intl.DateTimeFormat('es-AR', { dateStyle: 'full', timeStyle: 'short' }).format(new Date(msg.fecha_envio))}
          </time>
          <blockquote className="border-l-2 border-primary/30 pl-4 py-1">
            <p className="text-white/70 text-sm leading-relaxed">{msg.mensaje}</p>
          </blockquote>
        </div>

        <Link
          to={`/motos/${msg.moto_id}`}
          className="inline-flex items-center gap-1.5 text-xs text-white/30 hover:text-primary transition-colors mt-2"
        >
          <LinkIcon className="w-3.5 h-3.5" /> Ver moto relacionada
        </Link>
      </div>

      {/* Quick replies */}
      <div className="px-6 py-4 border-t border-white/[0.06] shrink-0">
        <p className="text-xs text-white/25 uppercase tracking-wide font-semibold mb-2.5">Respuestas rápidas</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_REPLIES.map((reply, i) => (
            <a
              key={i}
              href={`mailto:${msg.contacto_interesado}?subject=Re: consulta sobre moto&body=${encodeURIComponent(reply)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 text-xs text-white/50 hover:text-white hover:border-white/20 hover:bg-white/5 transition-all"
            >
              <Send className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[150px]">{reply}</span>
            </a>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Mensajes({ mensajes, onMarkRead }: MensajesProps) {
  const [filter, setFilter] = useState<FilterTab>('todos')
  const [selected, setSelected] = useState<Mensaje | null>(null)

  const filtered = mensajes.filter(m => {
    if (filter === 'noleidos') return !m.estado_lectura
    if (filter === 'archivados') return m.estado_lectura
    return true
  })

  const unreadCount = mensajes.filter(m => !m.estado_lectura).length

  const tabs: { key: FilterTab; label: string; count?: number }[] = [
    { key: 'todos',      label: 'Todos',     count: mensajes.length },
    { key: 'noleidos',   label: 'No leídos', count: unreadCount },
    { key: 'archivados', label: 'Leídos' },
  ]

  return (
    <div className="max-w-6xl mx-auto">
      <header className="mb-6">
        <h2 className="font-display text-2xl font-bold text-white">Bandeja de Entrada</h2>
        <p className="text-white/40 text-sm mt-1">
          {unreadCount > 0 ? `${unreadCount} mensaje${unreadCount !== 1 ? 's' : ''} sin leer` : 'Todos los mensajes leídos'}
        </p>
      </header>

      {/* Split layout */}
      <div
        className="rounded-2xl border border-white/[0.06] overflow-hidden flex bg-card"
        style={{ minHeight: 560 }}
      >
        {/* Left: list panel */}
        <div
          className={`w-full md:w-80 shrink-0 flex flex-col border-r border-white/[0.06] ${selected ? 'hidden md:flex' : 'flex'}`}
        >
          {/* Filter tabs */}
          <div className="flex gap-1 p-3 border-b border-white/[0.06]">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filter === tab.key
                    ? 'bg-primary/10 text-primary'
                    : 'text-white/30 hover:text-white/60 hover:bg-white/5'
                }`}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className={`text-[10px] font-bold min-w-[16px] h-4 rounded-full flex items-center justify-center px-1 ${
                    filter === tab.key ? 'bg-primary text-black' : 'bg-white/10 text-white/40'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Message list */}
          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.04]">
            {filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-3">
                  {filter === 'noleidos' ? (
                    <Mail className="w-6 h-6 text-white/15" />
                  ) : (
                    <Archive className="w-6 h-6 text-white/15" />
                  )}
                </div>
                <p className="text-white/25 text-sm font-medium">Sin mensajes</p>
              </div>
            )}
            <AnimatePresence initial={false}>
              {filtered.map(msg => (
                <motion.button
                  key={msg.id}
                  layout
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setSelected(msg)}
                  aria-current={selected?.id === msg.id ? 'true' : undefined}
                  className={`w-full text-left px-4 py-3.5 transition-colors hover:bg-white/[0.04] ${
                    selected?.id === msg.id ? 'bg-primary/5 border-l-2 border-primary' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={msg.nombre_interesado} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className={`text-sm font-semibold truncate ${!msg.estado_lectura ? 'text-white' : 'text-white/50'}`}>
                          {msg.nombre_interesado}
                        </span>
                        <span className="text-xs text-white/25 shrink-0">{formatDate(msg.fecha_envio)}</span>
                      </div>
                      <p className={`text-xs truncate ${!msg.estado_lectura ? 'text-white/50' : 'text-white/25'}`}>
                        {msg.mensaje}
                      </p>
                    </div>
                    {!msg.estado_lectura && (
                      <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" aria-label="No leído" />
                    )}
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: detail panel */}
        <DetailPanel
          msg={selected}
          onMarkRead={async (id) => {
            await onMarkRead(id)
            // optimistically clear the unread dot
            setSelected(prev => prev && prev.id === id ? { ...prev, estado_lectura: true } : prev)
          }}
          onClose={() => setSelected(null)}
        />
      </div>
    </div>
  )
}
