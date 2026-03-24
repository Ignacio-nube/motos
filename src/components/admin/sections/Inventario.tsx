import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, LayoutGrid, List, X, Star, Trash2, ExternalLink,
  AlertCircle, Image as ImageIcon, PackageSearch, ChevronUp, ChevronDown, Check
} from 'lucide-react'
import BulkActionBar from '../ui/BulkActionBar'
import StatusBadge from '../ui/StatusBadge'
import { SkeletonTable } from '../ui/SkeletonLoader'
import type { Moto } from '../../../types'

interface InventarioProps {
  motos: Moto[]
  fuentes: string[]
  loading: boolean
  onToggleDestacar: (moto: Moto) => Promise<void>
  onDelete: (id: string, title: string) => void
  onPriceUpdate: (id: string, precio: number) => Promise<void>
  showToast: (msg: string, v?: 'success' | 'error' | 'info') => void
}

type ViewMode = 'table' | 'grid'
type SortKey = 'titulo' | 'precio' | 'fuente' | 'fecha_creacion'
type SortDir = 'asc' | 'desc'

function MotoImg({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) {
    return (
      <div className={`flex items-center justify-center bg-white/5 text-white/20 ${className ?? ''}`}>
        <ImageIcon className="w-5 h-5" aria-hidden="true" />
      </div>
    )
  }
  return (
    <img src={src} alt={alt} referrerPolicy="no-referrer" loading="lazy"
      onError={() => setBroken(true)}
      className={`w-full h-full object-cover ${className ?? ''}`}
    />
  )
}

function ImageTooltip({ src, alt }: { src: string; alt: string }) {
  const [visible, setVisible] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })

  return (
    <div
      className="relative"
      onMouseEnter={e => { setVisible(true); setPos({ x: e.clientX, y: e.clientY }) }}
      onMouseLeave={() => setVisible(false)}
    >
      <div className="w-12 h-8 rounded overflow-hidden bg-white/5">
        <MotoImg src={src} alt={alt} />
      </div>
      <AnimatePresence>
        {visible && src && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.12 }}
            className="fixed z-50 pointer-events-none rounded-xl overflow-hidden border border-white/10 shadow-2xl"
            style={{ left: pos.x + 12, top: pos.y - 60, width: 220, height: 140 }}
          >
            <img src={src} alt={alt} referrerPolicy="no-referrer"
              className="w-full h-full object-cover" />
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 px-2 py-1">
              <p className="text-[10px] text-white/70 truncate">{alt}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function InlinePriceEditor({
  moto, onSave, showToast,
}: { moto: Moto; onSave: (id: string, p: number) => Promise<void>; showToast: (m: string, v?: 'success'|'error'|'info') => void }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(moto.precio?.toString() ?? '0')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleClick = () => {
    setEditing(true)
    setVal(moto.precio?.toString() ?? '0')
    setTimeout(() => inputRef.current?.select(), 50)
  }

  const handleSave = async () => {
    const parsed = parseFloat(val.replace(/[^0-9.]/g, ''))
    if (!isNaN(parsed) && parsed !== moto.precio) {
      await onSave(moto.id, parsed)
      showToast('Precio actualizado', 'success')
    }
    setEditing(false)
  }

  if (!moto.precio || moto.precio === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-warning bg-warning/10 px-2 py-0.5 rounded-md cursor-pointer hover:bg-warning/20 transition-colors"
        onClick={handleClick}
        title="Click para editar precio"
      >
        <AlertCircle className="w-3 h-3" aria-hidden="true" />
        Consultar
      </span>
    )
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="number"
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={handleSave}
        onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false) }}
        className="w-28 px-2 py-1 rounded-lg border border-primary/40 bg-primary/5 text-sm text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-primary/60"
        aria-label="Editar precio"
      />
    )
  }

  return (
    <button
      onClick={handleClick}
      className="font-semibold tabular-nums text-white text-sm hover:text-primary transition-colors cursor-pointer"
      title="Click para editar precio"
    >
      ${moto.precio.toLocaleString('es-AR')}
    </button>
  )
}

function SortHeader({ label, sortKey, currentKey, dir, onSort }: {
  label: string; sortKey: SortKey; currentKey: SortKey; dir: SortDir; onSort: (k: SortKey) => void
}) {
  const active = currentKey === sortKey
  return (
    <button
      onClick={() => onSort(sortKey)}
      className="flex items-center gap-1 text-xs font-semibold text-white/30 uppercase tracking-wide hover:text-white/60 transition-colors group outline-none"
    >
      {label}
      <span className={`transition-colors ${active ? 'text-primary' : 'text-white/10 group-hover:text-white/30'}`}>
        {active && dir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </span>
    </button>
  )
}

/* ── Filter pill ──────────────────────────────────────────────────────────── */

type ActiveFilter = { key: string; label: string; value: string }

export default function Inventario({
  motos, fuentes, loading, onToggleDestacar, onDelete, onPriceUpdate, showToast,
}: InventarioProps) {
  const [view, setView]           = useState<ViewMode>('table')
  const [search, setSearch]       = useState('')
  const [filterFuente, setFuente] = useState('')
  const [filterStatus, setStatus] = useState('')
  const [sortKey, setSortKey]     = useState<SortKey>('fecha_creacion')
  const [sortDir, setSortDir]     = useState<SortDir>('desc')
  const [selected, setSelected]   = useState<Set<string>>(new Set())

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  const toggleSelect = useCallback((id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const selectAll = () => setSelected(new Set(filtered.map(m => m.id)))
  const clearAll  = () => setSelected(new Set())

  /* ── Active filters ── */
  const activeFilters: ActiveFilter[] = [
    ...(filterFuente ? [{ key: 'fuente', label: 'Fuente', value: filterFuente }] : []),
    ...(filterStatus ? [{ key: 'status', label: 'Estado', value: filterStatus }] : []),
  ]

  const removeFilter = (key: string) => {
    if (key === 'fuente') setFuente('')
    if (key === 'status') setStatus('')
  }

  /* ── Filtering ── */
  const filtered = motos.filter(m => {
    const q = search.toLowerCase()
    const matchSearch = !q || m.titulo.toLowerCase().includes(q)
      || (m.fuente?.toLowerCase().includes(q) ?? false)
      || (m.marca?.toLowerCase().includes(q) ?? false)
    const matchFuente = !filterFuente || m.fuente === filterFuente
    const matchStatus = !filterStatus
      || (filterStatus === 'sin-precio' && (!m.precio || m.precio === 0))
      || (filterStatus === 'destacado'  && m.destacada)
      || (filterStatus === 'con-precio' && m.precio && m.precio > 0)
    return matchSearch && matchFuente && matchStatus
  }).sort((a, b) => {
    let cmp = 0
    if (sortKey === 'titulo') cmp = a.titulo.localeCompare(b.titulo)
    else if (sortKey === 'precio') cmp = (a.precio ?? 0) - (b.precio ?? 0)
    else if (sortKey === 'fuente') cmp = (a.fuente ?? '').localeCompare(b.fuente ?? '')
    else cmp = new Date(a.fecha_creacion ?? 0).getTime() - new Date(b.fecha_creacion ?? 0).getTime()
    return sortDir === 'asc' ? cmp : -cmp
  })

  /* ── Bulk actions ── */
  const handleBulkHighlight = async () => {
    const ids = [...selected]
    await Promise.all(ids.map(id => {
      const m = motos.find(x => x.id === id)
      if (m && !m.destacada) return onToggleDestacar(m)
      return Promise.resolve()
    }))
    showToast(`${ids.length} motos destacadas`, 'success')
    clearAll()
  }

  const handleBulkDelete = () => {
    if (selected.size === 0) return
    // Delete first selected (calling parent's confirm)
    const [first] = [...selected]
    const m = motos.find(x => x.id === first)
    if (m) onDelete(m.id, m.titulo)
    // Note: In production, chain deletions after confirmation
  }

  const handleExportCSV = () => {
    const ids = [...selected]
    const rows = filtered.filter(m => ids.includes(m.id))
    const header = 'titulo,marca,precio,fuente,cilindrada,estado\n'
    const csv = header + rows.map(m =>
      [m.titulo, m.marca, m.precio, m.fuente, m.cilindrada, m.estado]
        .map(v => `"${v ?? ''}"`)
        .join(',')
    ).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = 'inventario.csv'; a.click()
    showToast('CSV exportado', 'success')
    clearAll()
  }

  const sinPrecioCount = filtered.filter(m => !m.precio || m.precio === 0).length

  if (loading) return <SkeletonTable rows={8} />

  return (
    <>
      {/* ── Toolbar ── */}
      <div className="flex flex-col gap-3 mb-4">
        {/* Row 1: search + view toggle */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25" aria-hidden="true" />
            <label htmlFor="inv-search" className="sr-only">Buscar moto</label>
            <input
              id="inv-search" type="search" autoComplete="off"
              placeholder="Buscar título, marca, fuente…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] text-sm text-white placeholder-white/25 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-colors"
            />
          </div>
          <div className="flex items-center gap-1 ml-auto p-1 rounded-xl border border-white/[0.06] bg-card">
            {(['table', 'grid'] as const).map(v => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-label={v === 'table' ? 'Vista tabla' : 'Vista cuadrícula'}
                className={`p-2 rounded-lg transition-colors ${view === v ? 'bg-primary/10 text-primary' : 'text-white/30 hover:text-white/60'}`}
              >
                {v === 'table' ? <List className="w-4 h-4" aria-hidden="true" /> : <LayoutGrid className="w-4 h-4" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: pill filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Fuente pills */}
          {fuentes.map(f => (
            <button
              key={f}
              onClick={() => setFuente(filterFuente === f ? '' : f)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors border ${
                filterFuente === f
                  ? 'bg-primary/10 text-primary border-primary/30'
                  : 'text-white/40 border-white/[0.08] hover:text-white/70 hover:border-white/20'
              }`}
            >
              {f}
            </button>
          ))}
          {/* Status pills */}
          {[
            { key: 'con-precio', label: 'Con precio' },
            { key: 'sin-precio', label: `Sin precio${sinPrecioCount > 0 ? ` (${sinPrecioCount})` : ''}` },
            { key: 'destacado',  label: 'Destacados' },
          ].map(s => (
            <button
              key={s.key}
              onClick={() => setStatus(filterStatus === s.key ? '' : s.key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors border ${
                filterStatus === s.key
                  ? 'bg-primary/10 text-primary border-primary/30'
                  : 'text-white/40 border-white/[0.08] hover:text-white/70 hover:border-white/20'
              }`}
            >
              {s.label}
            </button>
          ))}
          {/* Remove active filters */}
          <AnimatePresence>
            {activeFilters.map(f => (
              <motion.button
                key={f.key}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => removeFilter(f.key)}
                className="flex items-center gap-1 pl-2 pr-1 py-1 rounded-full text-xs font-semibold bg-white/5 text-white/60 hover:bg-danger/10 hover:text-danger transition-colors border border-white/[0.08]"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </motion.button>
            ))}
          </AnimatePresence>
          {/* Summary */}
          <span className="text-xs text-white/25 ml-auto tabular-nums">
            {filtered.length} / {motos.length}
          </span>
        </div>
      </div>

      {/* ── Table or Grid ── */}
      <AnimatePresence mode="wait">
        {view === 'table' ? (
          <motion.div
            key="table"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="rounded-2xl border border-white/[0.06] overflow-hidden bg-card"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.06]">
                    <th className="px-4 py-3 w-8">
                      <input
                        type="checkbox"
                        checked={selected.size === filtered.length && filtered.length > 0}
                        onChange={e => e.target.checked ? selectAll() : clearAll()}
                        className="w-4 h-4 accent-primary rounded"
                        aria-label="Seleccionar todas"
                      />
                    </th>
                    <th className="px-4 py-3 text-left">
                      <SortHeader label="Vehículo" sortKey="titulo" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                    </th>
                    <th className="px-4 py-3 text-left hidden md:table-cell">
                      <SortHeader label="Precio" sortKey="precio" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                    </th>
                    <th className="px-4 py-3 text-left hidden lg:table-cell">
                      <SortHeader label="Fuente" sortKey="fuente" currentKey={sortKey} dir={sortDir} onSort={handleSort} />
                    </th>
                    <th className="px-4 py-3 text-left hidden lg:table-cell">
                      <span className="text-xs font-semibold text-white/30 uppercase tracking-wide">Estado</span>
                    </th>
                    <th className="px-4 py-3 text-right">
                      <span className="text-xs font-semibold text-white/30 uppercase tracking-wide">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-16 text-center">
                        <PackageSearch className="w-10 h-10 text-white/10 mx-auto mb-3" aria-hidden="true" />
                        <p className="text-white/40 font-medium">Sin resultados</p>
                        <p className="text-white/20 text-xs mt-1">Probá con otros filtros</p>
                      </td>
                    </tr>
                  )}
                  <AnimatePresence initial={false}>
                    {filtered.map(moto => (
                      <motion.tr
                        key={moto.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`group transition-colors ${
                          selected.has(moto.id)
                            ? 'bg-primary/[0.04]'
                            : 'hover:bg-white/[0.02]'
                        }`}
                        style={selected.has(moto.id) ? {} : undefined}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selected.has(moto.id)}
                            onChange={() => toggleSelect(moto.id)}
                            className="w-4 h-4 accent-primary rounded"
                            aria-label={`Seleccionar ${moto.titulo}`}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <ImageTooltip src={moto.imagen_url} alt={moto.titulo} />
                              {moto.destacada && (
                                <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-warning rounded-full flex items-center justify-center">
                                  <Star className="w-2 h-2 fill-white text-white" aria-hidden="true" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-white truncate max-w-[200px]">{moto.titulo}</p>
                              <p className="text-xs text-white/30 truncate">
                                {moto.marca}{moto.cilindrada ? ` · ${moto.cilindrada}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <InlinePriceEditor moto={moto} onSave={onPriceUpdate} showToast={showToast} />
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          {moto.url_original
                            ? <a href={moto.url_original} target="_blank" rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-xs text-white/50 hover:text-white/80 transition-colors">
                                {moto.fuente} <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              </a>
                            : <span className="text-xs text-white/30">{moto.fuente ?? 'Local'}</span>
                          }
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <StatusBadge
                            status={
                              !moto.precio || moto.precio === 0 ? 'no-price' :
                              moto.estado === 'Pendiente' ? 'pending' : 'published'
                            }
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => onToggleDestacar(moto)}
                              aria-label={moto.destacada ? 'Quitar destacado' : 'Destacar'}
                              aria-pressed={moto.destacada}
                              className={`p-2 rounded-lg transition-colors ${
                                moto.destacada
                                  ? 'bg-warning/10 text-warning hover:bg-warning/20'
                                  : 'bg-white/[0.04] text-white/30 hover:bg-warning/10 hover:text-warning'
                              }`}
                            >
                              <Star className={`w-4 h-4 ${moto.destacada ? 'fill-current' : ''}`} aria-hidden="true" />
                            </button>
                            <button
                              onClick={() => onDelete(moto.id, moto.titulo)}
                              aria-label={`Eliminar ${moto.titulo}`}
                              className="p-2 rounded-lg bg-white/[0.04] text-white/30 hover:bg-danger/10 hover:text-danger transition-colors"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            {filtered.length > 0 && (
              <div className="px-4 py-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs text-white/25">
                <span>
                  {selected.size > 0
                    ? <><span className="text-primary font-semibold">{selected.size}</span> seleccionadas</>
                    : `${filtered.length} resultados`
                  }
                </span>
                {selected.size > 0 && (
                  <button onClick={clearAll} className="text-white/30 hover:text-white/60 transition-colors flex items-center gap-1">
                    <X className="w-3 h-3" /> Limpiar selección
                  </button>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          /* ── Grid View ── */
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {filtered.length === 0 && (
              <div className="col-span-full py-16 text-center">
                <PackageSearch className="w-10 h-10 text-white/10 mx-auto mb-3" aria-hidden="true" />
                <p className="text-white/40 font-medium">Sin resultados</p>
              </div>
            )}
            <AnimatePresence>
              {filtered.map(moto => (
                <motion.div
                  key={moto.id}
                  layout
                  layoutId={moto.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className={`rounded-2xl overflow-hidden border transition-colors cursor-pointer bg-card ${
                    selected.has(moto.id)
                      ? 'border-primary/40'
                      : 'border-white/[0.06] hover:border-white/[0.12]'
                  }`}
                  onClick={() => toggleSelect(moto.id)}
                >
                  {/* Checkbox overlay */}
                  <div className="relative">
                    <div className="aspect-[16/10] bg-white/5 overflow-hidden">
                      <MotoImg src={moto.imagen_url} alt={moto.titulo} />
                    </div>
                    {/* Check overlay */}
                    <AnimatePresence>
                      {selected.has(moto.id) && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-primary/10 flex items-center justify-center"
                        >
                          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                            <Check className="w-4 h-4 text-black" aria-hidden="true" />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {moto.destacada && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-warning flex items-center justify-center">
                        <Star className="w-3 h-3 fill-white text-white" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-medium text-white truncate">{moto.titulo}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <StatusBadge status={!moto.precio || moto.precio === 0 ? 'no-price' : 'published'} size="sm" />
                      <span className="text-xs font-semibold text-primary tabular-nums">
                        {moto.precio ? `$${moto.precio.toLocaleString('es-AR')}` : '—'}
                      </span>
                    </div>
                    <p className="text-[10px] text-white/25 mt-1 truncate">{moto.fuente}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Bulk action bar ── */}
      <BulkActionBar
        count={selected.size}
        onHighlight={handleBulkHighlight}
        onDelete={handleBulkDelete}
        onExportCSV={handleExportCSV}
        onClear={clearAll}
      />
    </>
  )
}
