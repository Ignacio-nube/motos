import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, Phone, ExternalLink, MessageCircle, ChevronDown,
  Star, Clock, Bike, Sparkles, Search, SlidersHorizontal,
} from 'lucide-react'
import MapView, { AGENCIES, type Agency } from '../components/MapView'

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatPrice(p: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency', currency: 'ARS', maximumFractionDigits: 0,
  }).format(p)
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className="w-3.5 h-3.5"
          style={{
            fill: i < Math.floor(rating) ? '#FFB800' : 'transparent',
            color: i < Math.floor(rating) ? '#FFB800' : '#2E3444',
          }}
        />
      ))}
      <span className="ml-1 text-xs" style={{ color: '#8892A4' }}>{rating.toFixed(1)}</span>
    </div>
  )
}

// ─── Sort options ──────────────────────────────────────────────────────────────
type SortOption = 'rating' | 'motos' | 'new' | 'alpha'

function sortAgencies(agencies: Agency[], sort: SortOption): Agency[] {
  return [...agencies].sort((a, b) => {
    switch (sort) {
      case 'rating': return (b.rating ?? 0) - (a.rating ?? 0)
      case 'motos': return (b.motosCount ?? 0) - (a.motosCount ?? 0)
      case 'new': return (b.newMotosToday ?? 0) - (a.newMotosToday ?? 0)
      case 'alpha': return a.name.localeCompare(b.name)
    }
  })
}

// ─── Agency expandable card ────────────────────────────────────────────────────
function AgencyCard({
  agency,
  isExpanded,
  onToggle,
  cardRef,
}: {
  agency: Agency
  isExpanded: boolean
  onToggle: () => void
  cardRef: (el: HTMLDivElement | null) => void
}) {
  return (
    <motion.div
      ref={cardRef}
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#141720', border: `1px solid ${isExpanded ? 'rgba(0,255,136,0.3)' : '#1E2330'}` }}
    >
      {/* Header — always visible */}
      <button
        onClick={onToggle}
        className="w-full text-left p-5 flex items-start gap-4 transition-colors hover:bg-white/[0.02]"
      >
        {/* Pin icon */}
        <div
          className="mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: isExpanded ? 'rgba(0,255,136,0.12)' : 'rgba(255,255,255,0.04)', border: `1px solid ${isExpanded ? 'rgba(0,255,136,0.25)' : '#1E2330'}` }}
        >
          <MapPin className="w-4 h-4" style={{ color: isExpanded ? '#00FF88' : '#8892A4' }} />
        </div>

        <div className="flex-1 min-w-0">
          {/* Name + badges */}
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h3 className="font-bold text-base leading-tight" style={{ color: '#F0F2F7' }}>
              {agency.name}
            </h3>
            {agency.isNew && (
              <span
                className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(0,255,136,0.12)', color: '#00FF88', border: '1px solid rgba(0,255,136,0.25)' }}
              >
                NUEVO
              </span>
            )}
            {agency.newMotosToday !== undefined && agency.newMotosToday > 0 && (
              <span
                className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(255,184,0,0.1)', color: '#FFB800', border: '1px solid rgba(255,184,0,0.25)' }}
              >
                +{agency.newMotosToday} hoy
              </span>
            )}
          </div>

          {/* Rating */}
          {agency.rating !== undefined && <StarRating rating={agency.rating} />}

          {/* Address */}
          <p className="text-xs mt-1.5 truncate" style={{ color: '#8892A4' }}>{agency.address}</p>

          {/* Quick stats */}
          <div className="flex items-center gap-3 mt-2">
            {agency.motosCount !== undefined && (
              <span className="flex items-center gap-1 text-xs" style={{ color: '#8892A4' }}>
                <Bike className="w-3.5 h-3.5" style={{ color: '#00FF88' }} />
                {agency.motosCount} motos
              </span>
            )}
            {agency.hours && (
              <span className="flex items-center gap-1 text-xs truncate" style={{ color: '#8892A4' }}>
                <Clock className="w-3.5 h-3.5" />
                {agency.hours.split('·')[0].trim()}
              </span>
            )}
          </div>
        </div>

        {/* Chevron */}
        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.25 }}
          className="shrink-0 mt-1"
        >
          <ChevronDown className="w-4 h-4" style={{ color: '#8892A4' }} />
        </motion.div>
      </button>

      {/* Expandable content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-5 pb-5 space-y-4" style={{ borderTop: '1px solid #1E2330' }}>
              {/* Full hours */}
              {agency.hours && (
                <div className="pt-4 flex items-start gap-2 text-sm" style={{ color: '#8892A4' }}>
                  <Clock className="w-4 h-4 mt-0.5 shrink-0" style={{ color: '#00FF88' }} />
                  <span>{agency.hours}</span>
                </div>
              )}

              {/* Recent motos */}
              {agency.recentMotos && agency.recentMotos.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: '#8892A4' }}>
                    Motos recientes
                  </p>
                  <div className="space-y-2">
                    {agency.recentMotos.map((m, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-xl px-3 py-2"
                        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #1E2330' }}
                      >
                        <span className="text-sm font-medium truncate mr-2" style={{ color: '#F0F2F7' }}>
                          {m.title}
                        </span>
                        <span className="text-sm font-bold shrink-0" style={{ color: '#00FF88' }}>
                          {formatPrice(m.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Contact buttons */}
              <div className="flex flex-wrap gap-2 pt-1">
                {agency.phone && (
                  <a
                    href={`tel:${agency.phone}`}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:opacity-90"
                    style={{ background: 'rgba(0,255,136,0.1)', color: '#00FF88', border: '1px solid rgba(0,255,136,0.2)' }}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {agency.phone}
                  </a>
                )}
                {agency.whatsapp && (
                  <a
                    href={`https://wa.me/${agency.whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:opacity-90"
                    style={{ background: 'rgba(37,211,102,0.1)', color: '#25D366', border: '1px solid rgba(37,211,102,0.2)' }}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                )}
                {agency.url && (
                  <a
                    href={agency.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:opacity-90"
                    style={{ background: 'rgba(255,255,255,0.04)', color: '#8892A4', border: '1px solid #1E2330' }}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Sitio web
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function Agencias() {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('rating')
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // Filter + sort
  const filtered = sortAgencies(
    AGENCIES.filter((a) =>
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.address.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    sortBy
  )

  // Map pin → scroll & expand card
  const handleMapAgencyClick = useCallback((agency: Agency) => {
    setExpandedId(agency.id)
    setHighlightedId(agency.id)
    setTimeout(() => {
      cardRefs.current[agency.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 80)
  }, [])

  const toggleCard = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id))
    setHighlightedId(id)
  }

  // Summary stats
  const totalMotos = AGENCIES.reduce((s, a) => s + (a.motosCount ?? 0), 0)
  const totalNew = AGENCIES.reduce((s, a) => s + (a.newMotosToday ?? 0), 0)

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-1">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.2)' }}
          >
            <MapPin className="w-5 h-5" style={{ color: '#00FF88' }} />
          </div>
          <h1 className="font-display font-black text-3xl" style={{ color: '#F0F2F7' }}>
            Agencias en Tucumán
          </h1>
        </div>
        <p className="text-sm ml-13 pt-1" style={{ color: '#8892A4' }}>
          Mapa de concesionarias y agencias de motos en San Miguel de Tucumán.
        </p>
      </motion.div>

      {/* Quick stats */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-3 gap-4"
      >
        {[
          { label: 'Agencias', value: String(AGENCIES.length), color: '#00FF88', Icon: MapPin },
          { label: 'Motos en stock', value: String(totalMotos), color: '#FFB800', Icon: Bike },
          { label: 'Nuevas hoy', value: `+${totalNew}`, color: '#4080FF', Icon: Sparkles },
        ].map(({ label, value, color, Icon }) => (
          <div
            key={label}
            className="rounded-2xl p-4 text-center"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <Icon className="w-5 h-5 mx-auto mb-1.5" style={{ color }} />
            <div className="text-2xl font-black font-display" style={{ color: '#F0F2F7' }}>{value}</div>
            <div className="text-xs mt-0.5" style={{ color: '#8892A4' }}>{label}</div>
          </div>
        ))}
      </motion.div>

      {/* Map */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <MapView
          height="480px"
          onAgencyClick={handleMapAgencyClick}
          highlightedId={highlightedId ?? undefined}
        />
        <p className="text-xs mt-2 text-center" style={{ color: '#8892A4' }}>
          Hacé clic en un marcador para ver los detalles de la agencia
        </p>
      </motion.div>

      {/* Directory header + search + sort */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
      >
        <h2 className="font-display font-bold text-xl" style={{ color: '#F0F2F7' }}>
          Directorio de agencias
          <span className="ml-2 text-sm font-normal" style={{ color: '#8892A4' }}>
            ({filtered.length})
          </span>
        </h2>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Search */}
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl flex-1 sm:w-52"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: '#8892A4' }} />
            <input
              type="text"
              placeholder="Buscar agencia…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-sm flex-1 focus:outline-none placeholder:text-muted"
              style={{ color: '#F0F2F7' }}
            />
          </div>

          {/* Sort */}
          <div
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" style={{ color: '#8892A4' }} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent text-sm focus:outline-none appearance-none"
              style={{ color: '#F0F2F7' }}
            >
              <option value="rating" style={{ background: '#141720' }}>Mejor rating</option>
              <option value="motos" style={{ background: '#141720' }}>Más motos</option>
              <option value="new" style={{ background: '#141720' }}>Nuevas hoy</option>
              <option value="alpha" style={{ background: '#141720' }}>A–Z</option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* Cards grid */}
      <AnimatePresence>
        {filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center py-16 rounded-2xl"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <Search className="w-10 h-10 mx-auto mb-3" style={{ color: '#8892A4' }} />
            <p className="font-semibold" style={{ color: '#F0F2F7' }}>Sin resultados</p>
            <p className="text-sm mt-1" style={{ color: '#8892A4' }}>Probá con otro término de búsqueda.</p>
          </motion.div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            <AnimatePresence>
              {filtered.map((agency) => (
                <AgencyCard
                  key={agency.id}
                  agency={agency}
                  isExpanded={expandedId === agency.id}
                  onToggle={() => toggleCard(agency.id)}
                  cardRef={(el) => { cardRefs.current[agency.id] = el }}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
