import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Globe, Plus, Play, RefreshCw, Trash2, ExternalLink,
  ShoppingBag, Zap, Check, X, ChevronDown, ChevronRight,
  AlertTriangle, Loader2, BarChart3, CheckCircle2, Clock,
} from 'lucide-react'
import type { ScrapingSource, ParserType } from '../../../types'

// ── Types ────────────────────────────────────────────────────────────────────

export interface ScrapeProgress {
  current: number
  total: number
  status: string
  running: boolean
  log: string[]
}

interface ScrapingProps {
  fuentes: ScrapingSource[]
  scrapeProgress: Record<string, ScrapeProgress>
  sourceStats: Record<string, number>
  anyRunning: boolean
  onScrapeSource: (fuente: ScrapingSource) => void
  onSyncAll: () => void
  onAddFuente: (nombre: string, url: string) => Promise<void>
  onDeleteFuente: (fuente: ScrapingSource) => void
}

// ── Parser helpers ────────────────────────────────────────────────────────────

export function detectParser(url: string): ParserType {
  if (url.includes('mercadolibre.com') || url.includes('api.mercadolibre')) return 'mercadolibre'
  if (url.includes('belvi.com.ar') || url.includes('mitiendanube.com')) return 'tiendanube'
  if (url.includes('castillo.com.ar')) return 'castillo'
  if (
    url.includes('maxihogar.com.ar') ||
    url.includes('cycles.com.ar') ||
    url.includes('cyclemotorshopar') ||
    url.includes('vteximg') ||
    url.includes('vtexassets')
  ) return 'vtex'
  return 'generic'
}

const PARSER_META: Record<ParserType, { label: string; color: string; bg: string }> = {
  mercadolibre: { label: 'Mercado Libre', color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  tiendanube:   { label: 'Tiendanube',    color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  vtex:         { label: 'VTEX API',      color: 'text-blue-400',   bg: 'bg-blue-400/10'   },
  castillo:     { label: 'Castillo',      color: 'text-purple-400', bg: 'bg-purple-400/10' },
  generic:      { label: 'Genérico',      color: 'text-white/40',   bg: 'bg-white/5'       },
}

function ParserBadge({ url }: { url: string }) {
  const t = detectParser(url)
  const m = PARSER_META[t]
  return (
    <span className={`text-xs px-2 py-0.5 rounded-md font-semibold ${m.bg} ${m.color}`}>
      {m.label}
    </span>
  )
}

function SourceIcon({ parser }: { parser: ParserType }) {
  const m = PARSER_META[parser]
  const Icon = parser === 'mercadolibre'
    ? ShoppingBag
    : parser === 'vtex' || parser === 'castillo'
    ? Zap
    : Globe
  return (
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${m.bg}`}>
      <Icon className={`w-5 h-5 ${m.color}`} aria-hidden="true" />
    </div>
  )
}

// Status chip
function StatusChip({ running, lastSync }: { running: boolean; lastSync?: string }) {
  if (running) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
        <Loader2 className="w-3 h-3 animate-spin" /> Sincronizando
      </span>
    )
  }
  if (!lastSync) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 text-white/30 text-xs font-semibold">
        <Clock className="w-3 h-3" /> Sin sincronizar
      </span>
    )
  }
  const ago = Date.now() - new Date(lastSync).getTime()
  const hours = ago / 3_600_000
  if (hours > 6) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning/10 text-warning text-xs font-semibold">
        <AlertTriangle className="w-3 h-3" /> Desactualizada
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
      <CheckCircle2 className="w-3 h-3" /> OK
    </span>
  )
}

// ── Add source wizard (3-step) ────────────────────────────────────────────────

interface WizardProps {
  onClose: () => void
  onSubmit: (nombre: string, url: string) => Promise<void>
}

function AddSourceWizard({ onClose, onSubmit }: WizardProps) {
  const [step, setStep] = useState(0)
  const [nombre, setNombre] = useState('')
  const [url, setUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const parser = url ? detectParser(url) : null

  const steps = ['Nombre', 'URL', 'Confirmar']

  const handleSubmit = async () => {
    setSaving(true)
    try {
      await onSubmit(nombre.trim(), url.trim())
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" aria-hidden="true" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.18 }}
        className="relative w-full max-w-md rounded-2xl border border-white/[0.08] overflow-hidden shadow-2xl bg-card"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
          <h2 id="wizard-title" className="font-display font-semibold text-white text-sm">Nueva fuente de scraping</h2>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step indicators */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-white/[0.06]">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                i < step ? 'bg-primary text-black' :
                i === step ? 'bg-primary/20 text-primary border border-primary/40' :
                'bg-white/5 text-white/20'
              }`}>
                {i < step ? <Check className="w-3 h-3" /> : i + 1}
              </div>
              <span className={`text-xs font-medium ${i === step ? 'text-white' : 'text-white/30'}`}>{s}</span>
              {i < steps.length - 1 && <div className="w-8 h-px bg-white/10" />}
            </div>
          ))}
        </div>

        {/* Step content */}
        <div className="px-6 py-6 min-h-[140px]">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.15 }}
              >
                <label className="block text-xs font-semibold text-white/40 uppercase tracking-wide mb-2">
                  Nombre de la fuente
                </label>
                <input
                  type="text"
                  autoFocus
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && nombre.trim() && setStep(1)}
                  placeholder="Ej: Belvi Motos…"
                  className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-colors"
                />
              </motion.div>
            )}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.15 }}
              >
                <label className="block text-xs font-semibold text-white/40 uppercase tracking-wide mb-2">
                  URL del catálogo
                </label>
                <input
                  type="url"
                  autoFocus
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && url.trim() && setStep(2)}
                  placeholder="https://…"
                  className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-colors"
                />
                {url && (
                  <div className="flex items-center gap-2 mt-3">
                    <span className="text-xs text-white/30">Parser detectado:</span>
                    <ParserBadge url={url} />
                  </div>
                )}
              </motion.div>
            )}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.15 }}
                className="space-y-3"
              >
                <p className="text-xs text-white/40 uppercase tracking-wide font-semibold mb-3">Resumen</p>
                <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                  <span className="text-xs text-white/40">Nombre</span>
                  <span className="text-sm font-semibold text-white">{nombre}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                  <span className="text-xs text-white/40">URL</span>
                  <span className="text-xs text-white/60 truncate max-w-[200px]">{url}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-xs text-white/40">Parser</span>
                  {parser && <ParserBadge url={url} />}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={() => step > 0 ? setStep(s => s - 1) : onClose()}
            className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-sm font-semibold text-white/50 hover:text-white hover:border-white/20 transition-colors"
          >
            {step === 0 ? 'Cancelar' : 'Atrás'}
          </button>
          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep(s => s + 1)}
              disabled={step === 0 ? !nombre.trim() : !url.trim()}
              className="flex-1 px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-bold hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              Siguiente
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-bold hover:brightness-110 disabled:opacity-50 transition-all"
            >
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Guardando…</> : <><Check className="w-4 h-4" /> Guardar fuente</>}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  )
}

// ── Source card ───────────────────────────────────────────────────────────────

interface SourceCardProps {
  fuente: ScrapingSource
  progress?: ScrapeProgress
  motoCount: number
  onScrape: () => void
  onDelete: () => void
}

function SourceCard({ fuente, progress, motoCount, onScrape, onDelete }: SourceCardProps) {
  const [expanded, setExpanded] = useState(false)
  const isRunning = progress?.running ?? false
  const parser = detectParser(fuente.url)
  const pct = progress?.total ? Math.round((progress.current / progress.total) * 100) : 0

  return (
    <div
      className="rounded-2xl border border-white/[0.06] overflow-hidden transition-shadow hover:shadow-lg bg-card"
    >
      {/* Main row */}
      <div className="flex items-center gap-4 p-4">
        <SourceIcon parser={parser} />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-semibold text-white text-sm truncate">{fuente.nombre}</h3>
            <ParserBadge url={fuente.url} />
            {motoCount > 0 && (
              <span className="text-xs text-white/30 bg-white/5 px-2 py-0.5 rounded-md tabular-nums">
                {motoCount} motos
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1">
            <a
              href={fuente.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-white/30 hover:text-primary transition-colors flex items-center gap-1 truncate max-w-[220px]"
            >
              <span className="truncate">{fuente.url}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
          <div className="flex items-center gap-3 mt-1.5">
            <StatusChip running={isRunning} lastSync={fuente.ultimo_scraping} />
            {fuente.ultimo_scraping && !isRunning && (
              <span className="text-xs text-white/25 flex items-center gap-1">
                <BarChart3 className="w-3 h-3" />
                {new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(fuente.ultimo_scraping))}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onDelete}
            disabled={isRunning}
            aria-label={`Eliminar ${fuente.nombre}`}
            className="p-2 rounded-lg text-white/20 hover:text-danger hover:bg-danger/10 disabled:opacity-30 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => isRunning ? undefined : onScrape()}
            disabled={isRunning}
            aria-label={isRunning ? 'Sincronizando…' : `Sincronizar ${fuente.nombre}`}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-black text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            {isRunning
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Sync…</>
              : <><RefreshCw className="w-4 h-4" /> Sincronizar</>
            }
          </button>
          {isRunning && (
            <button
              onClick={() => setExpanded(v => !v)}
              aria-label="Ver progreso"
              className="p-2 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-colors"
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Progress panel */}
      <AnimatePresence>
        {isRunning && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-white/[0.06]"
          >
            <div className="px-4 pb-4 pt-3 space-y-2">
              {/* Progress bar */}
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-white/40 truncate max-w-xs">{progress?.status || 'Iniciando…'}</span>
                {(progress?.total ?? 0) > 0 && (
                  <span className="text-white/40 tabular-nums shrink-0 ml-2">
                    {progress!.current}/{progress!.total} <span className="text-primary font-semibold">({pct}%)</span>
                  </span>
                )}
              </div>
              <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                <motion.div
                  className="bg-primary h-full rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: (progress?.total ?? 0) > 0 ? `${pct}%` : '30%' }}
                  transition={{ duration: 0.4 }}
                />
              </div>
              {(progress?.total ?? 0) === 0 && (
                <div className="w-full bg-white/[0.03] rounded-full h-1 overflow-hidden -mt-0.5">
                  <div className="bg-primary/30 h-full w-full animate-pulse rounded-full" />
                </div>
              )}

              {/* Log entries */}
              <AnimatePresence>
                {(progress?.log?.length ?? 0) > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-0.5 mt-1"
                    aria-live="polite"
                  >
                    {progress!.log.slice(-4).map((entry, i) => (
                      <p key={i} className="text-xs text-white/20 truncate flex items-center gap-1">
                        <ChevronRight className="w-3 h-3 shrink-0 text-primary/40" />
                        {entry}
                      </p>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Scraping({
  fuentes, scrapeProgress, sourceStats, anyRunning,
  onScrapeSource, onSyncAll, onAddFuente, onDeleteFuente,
}: ScrapingProps) {
  const [showWizard, setShowWizard] = useState(false)

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="flex-1">
          <h2 className="font-display text-2xl font-bold text-white">Fuentes de Scraping</h2>
          <p className="text-white/40 text-sm mt-1">
            {fuentes.length} fuente{fuentes.length !== 1 ? 's' : ''} configurada{fuentes.length !== 1 ? 's' : ''} — cada una se sincroniza de forma independiente.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {fuentes.length > 1 && (
            <button
              onClick={onSyncAll}
              disabled={anyRunning}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 text-sm font-semibold text-white/60 hover:text-white hover:border-white/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {anyRunning
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Sincronizando…</>
                : <><Play className="w-4 h-4" /> Sync All</>
              }
            </button>
          )}
          <button
            onClick={() => setShowWizard(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-black text-sm font-bold hover:brightness-110 transition-all shadow-lg shadow-primary/20"
          >
            <Plus className="w-4 h-4" /> Agregar fuente
          </button>
        </div>
      </header>

      {/* Stats grid */}
      {Object.keys(sourceStats).length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {Object.entries(sourceStats).map(([src, cnt]) => (
            <div
              key={src}
              className="rounded-2xl border border-white/[0.06] p-4 text-center bg-card"
            >
              <span className="text-2xl font-black text-primary tabular-nums font-display">{cnt}</span>
              <p className="text-xs font-semibold text-white/30 uppercase tracking-wide mt-1 truncate">{src}</p>
            </div>
          ))}
        </div>
      )}

      {/* Sources list */}
      {fuentes.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed border-white/10 p-16 text-center bg-card"
        >
          <Globe className="w-12 h-12 text-white/10 mx-auto mb-3" />
          <p className="font-semibold text-white/60 mb-1">Sin fuentes configuradas</p>
          <p className="text-sm text-white/30 mb-5">Agregá tu primera fuente para importar motos automáticamente.</p>
          <button
            onClick={() => setShowWizard(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-black rounded-xl text-sm font-bold hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4" /> Agregar primera fuente
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {fuentes.map(fuente => (
            <SourceCard
              key={fuente.id}
              fuente={fuente}
              progress={scrapeProgress[fuente.id]}
              motoCount={sourceStats[fuente.nombre] ?? 0}
              onScrape={() => onScrapeSource(fuente)}
              onDelete={() => onDeleteFuente(fuente)}
            />
          ))}
        </div>
      )}

      {/* Add source wizard modal */}
      <AnimatePresence>
        {showWizard && (
          <AddSourceWizard
            onClose={() => setShowWizard(false)}
            onSubmit={onAddFuente}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
