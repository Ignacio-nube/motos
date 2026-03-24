import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import type { Moto } from '../types'
import { SlidersHorizontal, AlertCircle, Search, List, Map as MapIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import HeroSection from '../components/HeroSection'
import MotoCard, { cardVariants } from '../components/MotoCard'
import Pagination from '../components/Pagination'
import FilterDrawer from '../components/FilterDrawer'
import FilterPanel from '../components/FilterPanel'
import ActiveFilters from '../components/ActiveFilters'
import InfiniteScrollLoader from '../components/InfiniteScrollLoader'
import MapView from '../components/MapView'

// ─── Constants ────────────────────────────────────────────────────────────────
const ITEMS_PER_PAGE = 12
const PRECIO_MIN = 500_000
const PRECIO_MAX_DEFAULT = 20_000_000

function formatPrice(price: number): string {
  if (!price || price === 0) return 'Consultar precio'
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price)
}

// Shimmer skeleton card
function SkeletonCard() {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: '#141720', border: '1px solid #1E2330' }}
      aria-hidden="true"
    >
      {/* Image placeholder */}
      <div className="relative h-52 overflow-hidden" style={{ background: '#1E2330' }}>
        <div className="absolute inset-0 shimmer-skeleton" />
      </div>
      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <div className="rounded-lg h-5 w-3/4 overflow-hidden" style={{ background: '#1E2330' }}>
          <div className="h-full shimmer-skeleton" />
        </div>
        {/* Price */}
        <div className="rounded-lg h-7 w-1/2 overflow-hidden" style={{ background: '#1E2330' }}>
          <div className="h-full shimmer-skeleton" />
        </div>
        {/* Meta row */}
        <div className="flex gap-2">
          <div className="rounded-lg h-4 w-16 overflow-hidden" style={{ background: '#1E2330' }}>
            <div className="h-full shimmer-skeleton" />
          </div>
          <div className="rounded-lg h-4 w-20 overflow-hidden" style={{ background: '#1E2330' }}>
            <div className="h-full shimmer-skeleton" />
          </div>
          <div className="rounded-lg h-4 w-14 overflow-hidden" style={{ background: '#1E2330' }}>
            <div className="h-full shimmer-skeleton" />
          </div>
        </div>
        {/* Bottom row */}
        <div className="flex justify-between items-center pt-1">
          <div className="rounded-lg h-8 w-24 overflow-hidden" style={{ background: '#1E2330' }}>
            <div className="h-full shimmer-skeleton" />
          </div>
          <div className="rounded-full h-8 w-8 overflow-hidden" style={{ background: '#1E2330' }}>
            <div className="h-full shimmer-skeleton" />
          </div>
        </div>
      </div>
    </div>
  )
}

// Grid stagger container variants
const gridVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams()

  // URL-synced state
  const searchTerm = searchParams.get('q') ?? ''
  const marcaFiltro = searchParams.get('marca') ?? ''
  const precioMin = Number(searchParams.get('precio_min') ?? PRECIO_MIN)
  const precioMax = Number(searchParams.get('precio') ?? PRECIO_MAX_DEFAULT)
  const anioMin = Number(searchParams.get('anio') ?? 0)
  const kmMax = Number(searchParams.get('km') ?? 0)
  const uso = (searchParams.get('uso') ?? '') as '' | '0km' | 'usada'
  const orden = (searchParams.get('orden') ?? 'recientes') as 'recientes' | 'menor_precio' | 'mayor_precio'
  const paginaActual = Number(searchParams.get('page') ?? 1)

  // View mode: paginated | infinite | map
  const [viewMode, setViewMode] = useState<'paginated' | 'infinite' | 'map'>('paginated')

  // Data
  const [motos, setMotos] = useState<Moto[]>([])
  const [totalMotos, setTotalMotos] = useState(0)
  const [marcasUnicas, setMarcasUnicas] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [infiniteMotos, setInfiniteMotos] = useState<Moto[]>([])
  const [infiniteOffset, setInfiniteOffset] = useState(0)
  const [infiniteHasMore, setInfiniteHasMore] = useState(true)
  const [infiniteLoading, setInfiniteLoading] = useState(false)

  // gridKey forces AnimatePresence to remount the grid on filter change
  const [gridKey, setGridKey] = useState(0)

  // UI
  const [drawerOpen, setDrawerOpen] = useState(false)
  const resultadosRef = useRef<HTMLDivElement>(null)

  // ── URL param helpers ──────────────────────────────────────────────────────
  const setParam = useCallback(
    (key: string, value: string | null, resetPage = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (!value || value === String(PRECIO_MAX_DEFAULT)) {
            next.delete(key)
          } else {
            next.set(key, value)
          }
          if (resetPage) next.delete('page')
          return next
        },
        { replace: false }
      )
    },
    [setSearchParams]
  )

  const limpiarFiltros = useCallback(() => {
    setSearchParams({}, { replace: false })
  }, [setSearchParams])

  const cambiarPagina = useCallback(
    (pagina: number) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          pagina === 1 ? next.delete('page') : next.set('page', String(pagina))
          return next
        },
        { replace: false }
      )
      resultadosRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    [setSearchParams]
  )

  // ── Build Supabase query ───────────────────────────────────────────────────
  function buildQuery() {
    let q = supabase
      .from('motos')
      .select('*', { count: 'exact' })
      .eq('estado', 'Aprobada')

    if (searchTerm) {
      q = q.or(`titulo.ilike.%${searchTerm}%,marca.ilike.%${searchTerm}%`)
    }
    if (marcaFiltro) q = q.ilike('marca', marcaFiltro)
    if (precioMax < PRECIO_MAX_DEFAULT) q = q.lte('precio', precioMax)
    if (precioMin > PRECIO_MIN) q = q.gte('precio', precioMin)
    if (anioMin > 0) q = q.gte('anio', anioMin)
    if (kmMax > 0) q = q.lte('kilometraje', kmMax)

    // uso filter
    if (uso === '0km') q = q.lte('kilometraje', 100)
    if (uso === 'usada') q = q.gt('kilometraje', 100)

    if (orden === 'menor_precio') {
      q = q.order('precio', { ascending: true })
    } else if (orden === 'mayor_precio') {
      q = q.order('precio', { ascending: false })
    } else {
      q = q.order('destacada', { ascending: false }).order('fecha_creacion', { ascending: false })
    }

    return q
  }

  // ── Paginated fetch ────────────────────────────────────────────────────────
  useEffect(() => {
    if (viewMode !== 'paginated') return
    let cancelled = false

    async function fetchMotos() {
      setLoading(true)
      setError(null)
      const offset = (paginaActual - 1) * ITEMS_PER_PAGE
      const { data, error, count } = await buildQuery().range(offset, offset + ITEMS_PER_PAGE - 1)
      if (cancelled) return
      if (error) {
        setError('No pudimos cargar las motos. Intentá de nuevo.')
      } else if (data) {
        setMotos(data as Moto[])
        setTotalMotos(count ?? 0)
        setGridKey((k) => k + 1)
      }
      setLoading(false)
    }

    fetchMotos()
    return () => { cancelled = true }
  }, [searchTerm, marcaFiltro, precioMin, precioMax, anioMin, kmMax, uso, orden, paginaActual, viewMode])

  // ── Infinite scroll fetch ──────────────────────────────────────────────────
  useEffect(() => {
    if (viewMode !== 'infinite') return
    setInfiniteMotos([])
    setInfiniteOffset(0)
    setInfiniteHasMore(true)
  }, [searchTerm, marcaFiltro, precioMin, precioMax, anioMin, kmMax, uso, orden, viewMode])

  const loadMoreInfinite = useCallback(async () => {
    if (infiniteLoading || !infiniteHasMore) return
    setInfiniteLoading(true)
    const { data, count } = await buildQuery().range(infiniteOffset, infiniteOffset + ITEMS_PER_PAGE - 1)
    if (data) {
      setInfiniteMotos((prev) => [...prev, ...(data as Moto[])])
      setInfiniteOffset((prev) => prev + ITEMS_PER_PAGE)
      setTotalMotos(count ?? 0)
      if (data.length < ITEMS_PER_PAGE) setInfiniteHasMore(false)
    }
    setInfiniteLoading(false)
  }, [infiniteOffset, infiniteLoading, infiniteHasMore])

  // Initial infinite load
  useEffect(() => {
    if (viewMode === 'infinite' && infiniteOffset === 0 && infiniteMotos.length === 0 && infiniteHasMore) {
      loadMoreInfinite()
    }
  }, [viewMode, infiniteOffset, infiniteMotos.length, infiniteHasMore, loadMoreInfinite])

  // ── Brands fetch (once) ────────────────────────────────────────────────────
  useEffect(() => {
    supabase
      .from('motos')
      .select('marca')
      .eq('estado', 'Aprobada')
      .not('marca', 'is', null)
      .then(({ data }) => {
        if (!data) return
        const set = new Set(data.map((m) => (m.marca as string).toLowerCase()).filter(Boolean))
        setMarcasUnicas([...set].sort())
      })
  }, [])

  // ── Price averages by brand ────────────────────────────────────────────────
  const promediosPorMarca = useMemo(() => {
    const src = viewMode === 'infinite' ? infiniteMotos : motos
    const map: Record<string, { total: number; count: number }> = {}
    src.forEach((m) => {
      if (m.precio > 0 && m.marca) {
        const k = m.marca.toLowerCase()
        if (!map[k]) map[k] = { total: 0, count: 0 }
        map[k].total += m.precio
        map[k].count += 1
      }
    })
    return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.total / v.count]))
  }, [motos, infiniteMotos, viewMode])

  const totalPaginas = Math.ceil(totalMotos / ITEMS_PER_PAGE)

  // ── Active filter chips ────────────────────────────────────────────────────
  const activeChips = useMemo(() => {
    const chips = []
    if (searchTerm) chips.push({ key: 'q', label: `"${searchTerm}"`, onRemove: () => setParam('q', null) })
    if (uso === '0km') chips.push({ key: 'uso', label: '0 km', onRemove: () => setParam('uso', null) })
    if (uso === 'usada') chips.push({ key: 'uso', label: 'Usadas', onRemove: () => setParam('uso', null) })
    if (marcaFiltro) chips.push({ key: 'marca', label: marcaFiltro.charAt(0).toUpperCase() + marcaFiltro.slice(1), onRemove: () => setParam('marca', null) })
    if (precioMax < PRECIO_MAX_DEFAULT) chips.push({ key: 'precio', label: `Hasta ${formatPrice(precioMax)}`, onRemove: () => setParam('precio', null) })
    if (precioMin > PRECIO_MIN) chips.push({ key: 'precio_min', label: `Desde ${formatPrice(precioMin)}`, onRemove: () => setParam('precio_min', null) })
    if (anioMin > 0) chips.push({ key: 'anio', label: `Desde ${anioMin}`, onRemove: () => setParam('anio', null) })
    if (kmMax > 0) chips.push({ key: 'km', label: `Hasta ${kmMax.toLocaleString('es-AR')} km`, onRemove: () => setParam('km', null) })
    if (orden !== 'recientes') chips.push({ key: 'orden', label: orden === 'menor_precio' ? 'Menor precio' : 'Mayor precio', onRemove: () => setParam('orden', null) })
    return chips
  }, [searchTerm, uso, marcaFiltro, precioMin, precioMax, anioMin, kmMax, orden, setParam])

  const displayMotos = viewMode === 'infinite' ? infiniteMotos : motos

  return (
    <div className="space-y-6 pb-20">
      {/* Hero (includes search bar + uso chips) */}
      <HeroSection
        total={totalMotos}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={(v) => setParam('q', v || null)}
        onSearchSubmit={() => resultadosRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        uso={uso}
        onUsoChange={(v) => setParam('uso', v || null)}
      />

      {/* Main layout */}
      <div className="flex flex-col lg:flex-row gap-6">

        {/* Sidebar filters (desktop) */}
        <aside aria-label="Filtros" className="hidden lg:block w-72 shrink-0">
          <div
            className="rounded-2xl p-5 sticky top-24"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <div
              className="flex items-center gap-2 font-bold text-base mb-5 pb-4"
              style={{ borderBottom: '1px solid #1E2330', color: '#F0F2F7' }}
            >
              <SlidersHorizontal className="w-4 h-4 text-primary" />
              Filtros
              {activeChips.length > 0 && (
                <span
                  className="ml-auto inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold"
                  style={{ background: '#00FF88', color: '#0D0F14' }}
                >
                  {activeChips.length}
                </span>
              )}
            </div>
            <FilterPanel marcasUnicas={marcasUnicas} />
          </div>
        </aside>

        {/* Results area */}
        <div className="flex-1 min-w-0">
          {/* Top bar */}
          <div
            ref={resultadosRef}
            className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3 scroll-mt-24"
          >
            <div>
              <h2 className="text-xl font-bold text-text">Resultados</h2>
              <p className="text-sm" style={{ color: '#8892A4' }}>
                {loading && viewMode === 'paginated'
                  ? 'Cargando…'
                  : `${totalMotos.toLocaleString('es-AR')} moto${totalMotos !== 1 ? 's' : ''} encontrada${totalMotos !== 1 ? 's' : ''}`}
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Mobile filter button */}
              <button
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                style={{ background: '#141720', border: '1px solid #1E2330', color: '#F0F2F7' }}
                aria-label={`Filtros${activeChips.length > 0 ? ` (${activeChips.length})` : ''}`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filtros
                {activeChips.length > 0 && (
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold" style={{ background: '#00FF88', color: '#0D0F14' }}>
                    {activeChips.length}
                  </span>
                )}
              </button>

              {/* View mode toggle */}
              <div
                className="flex items-center rounded-xl overflow-hidden"
                style={{ background: '#141720', border: '1px solid #1E2330' }}
              >
                {([
                  { mode: 'paginated', icon: <List className="w-4 h-4" />, label: 'Lista' },
                  { mode: 'infinite', icon: <span className="text-xs font-bold">∞</span>, label: 'Continuo' },
                  { mode: 'map', icon: <MapIcon className="w-4 h-4" />, label: 'Mapa' },
                ] as const).map(({ mode, icon, label }) => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    title={label}
                    className="px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    style={{
                      color: viewMode === mode ? '#00FF88' : '#8892A4',
                      background: viewMode === mode ? 'rgba(0,255,136,0.1)' : 'transparent',
                    }}
                  >
                    {icon}
                  </button>
                ))}
              </div>

              {/* Sort */}
              <div
                className="flex items-center gap-2 rounded-xl px-3 py-1 flex-1 sm:flex-none"
                style={{ background: '#141720', border: '1px solid #1E2330' }}
              >
                <label htmlFor="select-orden" className="text-xs text-muted whitespace-nowrap">Orden:</label>
                <select
                  id="select-orden"
                  value={orden}
                  onChange={(e) => setParam('orden', e.target.value)}
                  className="bg-transparent text-sm font-medium py-2 focus:outline-none appearance-none pr-4 flex-1"
                  style={{ color: '#F0F2F7' }}
                >
                  <option value="recientes" style={{ background: '#141720' }}>Recientes</option>
                  <option value="menor_precio" style={{ background: '#141720' }}>Menor precio</option>
                  <option value="mayor_precio" style={{ background: '#141720' }}>Mayor precio</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active filter chips */}
          {activeChips.length > 0 && (
            <div className="mb-4">
              <ActiveFilters chips={activeChips} onClearAll={limpiarFiltros} />
            </div>
          )}

          {/* Map view */}
          {viewMode === 'map' ? (
            <MapView height="600px" />
          ) : loading && viewMode === 'paginated' ? (
            /* Shimmer skeletons */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" role="status" aria-label="Cargando">
              {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
              <span className="sr-only">Cargando…</span>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="text-center py-24 rounded-3xl"
              style={{ background: '#141720', border: '1px solid #1E2330' }}
            >
              <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-text mb-2">Ocurrió un error</h3>
              <p className="text-muted">{error}</p>
              <button onClick={() => window.location.reload()} className="mt-6 text-primary font-bold hover:underline">
                Reintentar
              </button>
            </div>
          ) : displayMotos.length === 0 ? (
            <div className="text-center py-24 rounded-3xl" style={{ background: '#141720', border: '1px solid #1E2330' }}>
              <Search className="w-16 h-16 text-muted mx-auto mb-4" />
              <h3 className="text-xl font-bold text-text mb-2">No encontramos coincidencias</h3>
              <p className="text-muted">
                {searchTerm ? `No hay motos que coincidan con "${searchTerm}".` : 'Probá cambiando los filtros.'}
              </p>
              <button onClick={limpiarFiltros} className="mt-6 text-primary font-bold hover:underline">
                Limpiar filtros
              </button>
            </div>
          ) : (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={gridKey}
                  className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
                  variants={gridVariants}
                  initial="hidden"
                  animate="visible"
                >
                  {displayMotos.map((moto, idx) => {
                    const promedio = moto.marca ? promediosPorMarca[moto.marca.toLowerCase()] : 0
                    return (
                      <motion.div key={moto.id} variants={cardVariants}>
                        <MotoCard moto={moto} index={idx} promedioMarca={promedio} />
                      </motion.div>
                    )
                  })}
                </motion.div>
              </AnimatePresence>

              {/* Infinite scroll loader */}
              {viewMode === 'infinite' && (
                <InfiniteScrollLoader
                  onLoadMore={loadMoreInfinite}
                  hasMore={infiniteHasMore}
                  loading={infiniteLoading}
                />
              )}

              {/* Pagination */}
              {viewMode === 'paginated' && !loading && totalPaginas > 1 && (
                <Pagination
                  paginaActual={paginaActual}
                  totalPaginas={totalPaginas}
                  onCambiarPagina={cambiarPagina}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeCount={activeChips.length}
        onClearAll={limpiarFiltros}
      >
        <FilterPanel marcasUnicas={marcasUnicas} onAfterApply={() => setDrawerOpen(false)} />
      </FilterDrawer>
    </div>
  )
}
