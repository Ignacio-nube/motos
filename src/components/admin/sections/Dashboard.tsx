import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Area, AreaChart
} from 'recharts'
import {
  Bike, DollarSign, Globe, MessageSquare,
  RefreshCw, Database, AlertCircle, CheckCircle2,
  Loader2
} from 'lucide-react'
import KpiCard from '../ui/KpiCard'
import type { Moto, Mensaje, ScrapingSource } from '../../../types'
import type { AdminSection } from '../AdminSidebar'

interface DashboardProps {
  motos: Moto[]
  mensajes: Mensaje[]
  fuentes: ScrapingSource[]
  loading: boolean
  lastSync: Date | null
  anyRunning: boolean
  onNavigate: (s: AdminSection) => void
  onSyncAll: () => void
}

/* ── Mock data generators ───────────────────────────────────────────────── */

function generateChartData(totalMotos: number) {
  const data = []
  const now = new Date()
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const base = Math.max(0, Math.round(totalMotos / 30) + Math.floor(Math.random() * 8 - 2))
    data.push({
      date: d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }),
      motos: base,
    })
  }
  return data
}

const MOCK_ACTIVITY = [
  { id: '1', icon: Bike,          color: 'text-primary', bg: 'bg-primary/10',  text: 'Cycles Motoshop sincronizó 12 motos nuevas',   time: '2m' },
  { id: '2', icon: CheckCircle2,  color: 'text-primary', bg: 'bg-primary/10',  text: 'Moto aprobada: Honda CB 190R 2023',             time: '8m' },
  { id: '3', icon: AlertCircle,   color: 'text-danger',  bg: 'bg-danger/10',   text: 'Error sync Belvi Motos — timeout CORS',         time: '23m' },
  { id: '4', icon: Bike,          color: 'text-blue-400',bg: 'bg-blue-400/10', text: 'MercadoLibre sincronizó 47 motos nuevas',       time: '1h' },
  { id: '5', icon: MessageSquare, color: 'text-warning', bg: 'bg-warning/10',  text: 'Nuevo mensaje: consulta sobre Bajaj NS200',     time: '2h' },
  { id: '6', icon: Database,      color: 'text-white/40',bg: 'bg-white/5',     text: 'Moto eliminada: Zanella ZB 110 (sin precio)',   time: '3h' },
]

/* ── Custom tooltip for line chart ─────────────────────────────────────── */

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-xl px-3 py-2 border border-white/10 shadow-xl text-xs bg-bg"
    >
      <p className="text-white/40 mb-1">{label}</p>
      <p className="text-primary font-bold font-display">
        {payload[0].value} motos
      </p>
    </div>
  )
}

/* ── Greeting ───────────────────────────────────────────────────────────── */

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 18) return 'Buenas tardes'
  return 'Buenas noches'
}

function formatSyncAgo(d: Date | null) {
  if (!d) return 'Nunca sincronizado'
  const diff = Math.floor((Date.now() - d.getTime()) / 60000)
  if (diff < 1)  return 'Hace menos de 1 min'
  if (diff < 60) return `Hace ${diff} min`
  return `Hace ${Math.floor(diff / 60)}h`
}

function formatDate() {
  return new Date().toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })
}

/* ── Source status row ──────────────────────────────────────────────────── */

function SourceStatusRow({ fuente, motoCount }: { fuente: ScrapingSource; motoCount: number }) {
  const lastSync = fuente.ultimo_scraping ? new Date(fuente.ultimo_scraping) : null
  const hoursAgo = lastSync ? (Date.now() - lastSync.getTime()) / 3600000 : Infinity
  const status: 'ok' | 'warning' | 'error' =
    !lastSync    ? 'warning' :
    hoursAgo > 6 ? 'error' :
    hoursAgo > 3 ? 'warning' : 'ok'

  const DOT_CLASSES = {
    ok:      'bg-primary',
    warning: 'bg-warning',
    error:   'bg-danger animate-pulse-dot',
  }

  const LABEL = {
    ok:      { text: 'text-primary/80',  label: 'OK' },
    warning: { text: 'text-warning/80',  label: 'Atención' },
    error:   { text: 'text-danger/80',   label: 'Caída' },
  }

  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-white/[0.04] last:border-0">
      <div className={`w-2 h-2 rounded-full shrink-0 ${DOT_CLASSES[status]}`} aria-hidden="true" />
      <span className="flex-1 text-sm text-white/70 truncate font-medium">{fuente.nombre}</span>
      <span className="text-xs text-white/30 tabular-nums shrink-0">{motoCount} motos</span>
      <span className={`text-xs font-semibold w-16 text-right shrink-0 ${LABEL[status].text}`}>
        {LABEL[status].label}
      </span>
      <span className="text-xs text-white/20 w-20 text-right shrink-0 truncate">
        {lastSync
          ? lastSync.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
          : 'Nunca'
        }
      </span>
    </div>
  )
}

/* ── Main Dashboard ─────────────────────────────────────────────────────── */

export default function Dashboard({
  motos, mensajes, fuentes, loading, lastSync, anyRunning, onNavigate, onSyncAll,
}: DashboardProps) {
  const approvedMotos   = motos.filter(m => m.estado === 'Aprobada')
  const pendingMotos    = motos.filter(m => m.estado === 'Pendiente')
  const sinPrecio       = approvedMotos.filter(m => !m.precio || m.precio === 0).length
  const unreadMessages  = mensajes.filter(m => !m.estado_lectura).length

  const chartData = useMemo(() => generateChartData(approvedMotos.length), [approvedMotos.length])

  const sourceStats = useMemo(() => motos.reduce((acc, m) => {
    const k = m.fuente || 'Local'
    acc[k] = (acc[k] || 0) + 1
    return acc
  }, {} as Record<string, number>), [motos])

  const QUICK_ACTIONS = [
    { icon: RefreshCw, label: 'Sync All', desc: 'Sincronizar todas las fuentes',  color: 'text-primary',  bg: 'bg-primary/10  hover:bg-primary/20',  action: onSyncAll, running: anyRunning },
    { icon: Database,  label: 'Inventario', desc: 'Ver motos publicadas',          color: 'text-blue-400', bg: 'bg-blue-400/10 hover:bg-blue-400/20', action: () => onNavigate('inventario') },
    { icon: Bike,      label: 'Pendientes', desc: `${pendingMotos.length} por revisar`, color: 'text-warning', bg: 'bg-warning/10 hover:bg-warning/20', action: () => onNavigate('revision') },
    { icon: MessageSquare, label: 'Mensajes', desc: `${unreadMessages} sin leer`, color: 'text-purple-400', bg: 'bg-purple-400/10 hover:bg-purple-400/20', action: () => onNavigate('mensajes') },
  ]

  return (
    <div className="space-y-6">
      {/* ── Greeting bar ── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-0 justify-between"
      >
        <div>
          <h1 className="font-display text-xl font-semibold text-white">
            {getGreeting()}, <span className="text-primary">Ignacio</span>
          </h1>
          <p className="text-xs text-white/30 mt-0.5 capitalize">{formatDate()}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-white/30">
          {anyRunning
            ? <><Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />Sincronizando…</>
            : <><div className="w-1.5 h-1.5 rounded-full bg-primary/60" />Último sync: {formatSyncAgo(lastSync)}</>
          }
        </div>
      </motion.div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={Bike} label="Motos publicadas" value={approvedMotos.length}
          trend={3.2} loading={loading} delay={0}
          iconColor="text-primary" iconBg="bg-primary/10"
        />
        <KpiCard
          icon={DollarSign} label="Sin precio" value={sinPrecio}
          trend={sinPrecio > 0 ? -1.5 : 0} loading={loading} delay={1}
          iconColor="text-warning" iconBg="bg-warning/10"
        />
        <KpiCard
          icon={Globe} label="Fuentes activas" value={fuentes.length}
          loading={loading} delay={2}
          iconColor="text-blue-400" iconBg="bg-blue-400/10"
        />
        <KpiCard
          icon={MessageSquare} label="Mensajes sin leer" value={unreadMessages}
          trend={unreadMessages > 0 ? 8.1 : 0} loading={loading} delay={3}
          iconColor="text-purple-400" iconBg="bg-purple-400/10"
        />
      </div>

      {/* ── Chart + Source status ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Line Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          className="lg:col-span-3 rounded-2xl p-5 border border-white/[0.06] bg-card"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-display font-semibold text-sm text-white">Actividad de scraping</p>
              <p className="text-xs text-white/30 mt-0.5">Motos scrapeadas por día — últimos 14 días</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="#00FF88" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#00FF88" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis
                dataKey="date"
                tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.06)' }} />
              <Area
                type="monotone"
                dataKey="motos"
                stroke="#00FF88"
                strokeWidth={2}
                fill="url(#areaGrad)"
                dot={false}
                activeDot={{ r: 4, fill: '#00FF88', strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Source status */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="lg:col-span-2 rounded-2xl p-5 border border-white/[0.06] bg-card"
        >
          <p className="font-display font-semibold text-sm text-white mb-3">Estado de fuentes</p>
          {loading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-8 shimmer-skeleton rounded-lg" />)}
            </div>
          ) : fuentes.length === 0 ? (
            <p className="text-xs text-white/30 py-4 text-center">Sin fuentes configuradas</p>
          ) : (
            fuentes.map(f => (
              <SourceStatusRow key={f.id} fuente={f} motoCount={sourceStats[f.nombre] ?? 0} />
            ))
          )}
        </motion.div>
      </div>

      {/* ── Activity feed + Quick actions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Activity feed */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.25 }}
          className="lg:col-span-3 rounded-2xl p-5 border border-white/[0.06] bg-card"
        >
          <p className="font-display font-semibold text-sm text-white mb-4">Actividad reciente</p>
          <ul className="space-y-0.5">
            {MOCK_ACTIVITY.map((item, i) => (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: 0.3 + i * 0.06 }}
                className="flex items-center gap-3 py-2.5 border-b border-white/[0.04] last:border-0"
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${item.bg}`}>
                  <item.icon className={`w-3.5 h-3.5 ${item.color}`} aria-hidden="true" />
                </div>
                <p className="flex-1 text-xs text-white/60 leading-snug">{item.text}</p>
                <span className="text-[10px] text-white/20 shrink-0 tabular-nums">{item.time}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* Quick actions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.3 }}
          className="lg:col-span-2 rounded-2xl p-5 border border-white/[0.06] bg-card"
        >
          <p className="font-display font-semibold text-sm text-white mb-4">Acciones rápidas</p>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_ACTIONS.map((action, i) => (
              <motion.button
                key={action.label}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, delay: 0.35 + i * 0.05 }}
                onClick={action.action}
                disabled={action.running}
                className={`flex flex-col items-start gap-2 p-4 rounded-xl border border-white/[0.06] ${action.bg} transition-all disabled:opacity-40 disabled:cursor-not-allowed text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40`}
              >
                {action.running
                  ? <Loader2 className={`w-5 h-5 ${action.color} animate-spin`} aria-hidden="true" />
                  : <action.icon className={`w-5 h-5 ${action.color}`} aria-hidden="true" />
                }
                <div>
                  <p className={`text-sm font-display font-semibold ${action.color}`}>{action.label}</p>
                  <p className="text-[10px] text-white/30 leading-tight mt-0.5">{action.desc}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
