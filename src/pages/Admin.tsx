import { useState, useEffect, useId, useCallback, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  AlertTriangle, CheckCircle2, Info, X, Bike
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Moto, Mensaje, ScrapingSource, ParserType } from '../types'

// ── New component imports ─────────────────────────────────────────────────────
import AdminSidebar from '../components/admin/AdminSidebar'
import type { AdminSection } from '../components/admin/AdminSidebar'
import CommandPalette from '../components/admin/CommandPalette'
import NotificationBell from '../components/admin/NotificationBell'
import Dashboard from '../components/admin/sections/Dashboard'
import Revision from '../components/admin/sections/Revision'
import Inventario from '../components/admin/sections/Inventario'
import Scraping, { detectParser } from '../components/admin/sections/Scraping'
import type { ScrapeProgress } from '../components/admin/sections/Scraping'
import Mensajes from '../components/admin/sections/Mensajes'
import { ErrorBoundary } from '../components/admin/ErrorBoundary'

// ── Scraping helpers (kept here so Admin owns all async logic) ────────────────

const PROXY = 'https://api.codetabs.com/v1/proxy/?quest='

function getVtexConfig(catalogUrl: string): { base: string; categoryId: string } {
  if (catalogUrl.includes('maxihogar.com.ar')) return { base: 'https://www.maxihogar.com.ar', categoryId: '1000177' }
  if (catalogUrl.includes('cycles.com.ar') || catalogUrl.includes('cyclemotorshopar')) return { base: 'https://www.cycles.com.ar', categoryId: '80' }
  try { const u = new URL(catalogUrl); return { base: u.origin, categoryId: '1' } }
  catch { return { base: catalogUrl, categoryId: '1' } }
}

async function collectWooCommerceLinks(catalogUrl: string, onStatus: (s: string) => void): Promise<string[]> {
  const seen = new Set<string>()
  const base = catalogUrl.replace(/\/$/, '')
  let page = 1
  while (page <= 30) {
    const pageUrl = page === 1 ? catalogUrl : `${base}/page/${page}/`
    onStatus(`Explorando catálogo página ${page}…`)
    try {
      const res = await fetch(`${PROXY}${encodeURIComponent(pageUrl)}`)
      if (!res.ok) break
      const html = await res.text()
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const links = [...new Set(
        Array.from(doc.querySelectorAll('.product a, ul.products li a'))
          .map(a => a.getAttribute('href') || '')
          .filter(h => h.includes('/producto/'))
      )]
      if (links.length === 0) break
      const prev = seen.size
      links.forEach(l => seen.add(l))
      if (seen.size === prev) break
      // Stop if WooCommerce reports no next page
      const hasNext = !!doc.querySelector('a.next.page-numbers, a[rel="next"]')
      if (!hasNext) break
      page++
      await new Promise(r => setTimeout(r, 400))
    } catch { break }
  }
  return [...seen]
}

async function collectBelviLinks(catalogUrl: string, onStatus: (s: string) => void): Promise<string[]> {
  const seen = new Set<string>()
  let page = 1
  while (page <= 30) {
    const pageUrl = page === 1 ? catalogUrl : `${catalogUrl}?mpage=${page}`
    onStatus(`Explorando catálogo página ${page}…`)
    try {
      const res = await fetch(`${PROXY}${encodeURIComponent(pageUrl)}`)
      if (!res.ok) break
      const html = await res.text()
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const links = [...new Set(
        Array.from(doc.querySelectorAll('.js-item-product a'))
          .map(a => a.getAttribute('href') || '')
          .filter(h => h.startsWith('http') && h.includes('/productos/'))
      )]
      if (links.length === 0) break
      const prev = seen.size
      links.forEach(l => seen.add(l))
      if (seen.size === prev) break
      page++
      await new Promise(r => setTimeout(r, 400))
    } catch { break }
  }
  return [...seen]
}

function parseTiendanubeProduct(html: string, link: string, fuente: string): Partial<Moto> | null {
  const nameMatch = html.match(/LS\.product\s*=\s*\{[\s\S]*?name\s*:\s*'([\s\S]*?)'/)
  const rawName = nameMatch?.[1] || ''
  const titulo = rawName
    ? rawName.replace(/\\u([0-9a-fA-F]{4})/g, (_, c) => String.fromCharCode(parseInt(c, 16))).replace(/\\\s/g, ' ').trim()
    : new DOMParser().parseFromString(html, 'text/html').querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() || ''
  if (!titulo) return null
  const brandMatch = html.match(/brand:\s*'([^']+)'/)
  const marca = brandMatch?.[1]?.trim() || titulo.replace(/^MOTOCICLETA\s+/i, '').split(' ')[0] || 'Desconocida'
  let precio = 0
  const variantsMatch = html.match(/LS\.variants\s*=\s*(\[[\s\S]*?\]);/)
  if (variantsMatch) { try { const v = JSON.parse(variantsMatch[1]); if (v[0]?.price_number_raw) precio = parseFloat(v[0].price_number_raw) } catch { /**/ } }
  let imagen_url = ''
  const imgMatch = html.match(/"image_url"\s*:\s*"([^"]+)"/)
  if (imgMatch) imagen_url = imgMatch[1].startsWith('//') ? `https:${imgMatch[1]}` : imgMatch[1]
  if (!imagen_url) {
    const pDoc = new DOMParser().parseFromString(html, 'text/html')
    const ogImg = pDoc.querySelector('meta[property="og:image"]')?.getAttribute('content') || ''
    if (ogImg) imagen_url = ogImg.startsWith('//') ? `https:${ogImg}` : ogImg
    else { const ds = pDoc.querySelector('.js-product-slide-img')?.getAttribute('data-src') || pDoc.querySelector('.js-product-slide-img')?.getAttribute('src') || ''; imagen_url = ds.startsWith('//') ? `https:${ds}` : ds }
  }
  const pDoc2 = new DOMParser().parseFromString(html, 'text/html')
  let descripcion = pDoc2.querySelector('.product-description')?.textContent?.trim() || ''
  if (!descripcion || descripcion === '-' || /descripci[oó]n\s*\n?\s*-/i.test(descripcion)) descripcion = ''
  if (descripcion.toLowerCase().includes('comprá online') && descripcion.includes('$0')) descripcion = ''
  const ccNums = titulo.match(/\b(50|80|100|110|125|150|160|190|200|250|300|350|400|450|500|600|650|750|1000)\b/g)
  const cilindrada = ccNums ? `${ccNums[ccNums.length - 1]} cc` : ''
  const anioMatch = (titulo + ' ' + descripcion).match(/20[1-3][0-9]/)
  return { titulo, marca, precio, imagen_url, fuente, url_original: link, estado: 'Aprobada', destacada: false, descripcion, cilindrada, anio: anioMatch ? parseInt(anioMatch[0]) : undefined, kilometraje: 0 }
}

async function scrapeVtex(catalogUrl: string, fuente: string, onProgress: (p: Partial<ScrapeProgress>) => void): Promise<Array<Partial<Moto>>> {
  const { base: BASE, categoryId: CATEGORY_ID } = getVtexConfig(catalogUrl)
  const results: Array<Partial<Moto>> = []
  let offset = 0
  onProgress({ status: `Consultando API VTEX de ${fuente}…`, current: 0, total: 0 })
  while (true) {
    const apiUrl = `${BASE}/api/catalog_system/pub/products/search?fq=C:${CATEGORY_ID}&_from=${offset}&_to=${offset + 49}`
    onProgress({ status: `Cargando productos ${offset + 1}–${offset + 50}…` })
    try {
      const res = await fetch(`${PROXY}${encodeURIComponent(apiUrl)}`)
      if (!res.ok) break
      const text = await res.text()
      let batch: any[]; try { batch = JSON.parse(text) } catch { break }
      if (!Array.isArray(batch) || batch.length === 0) break
      onProgress({ total: results.length + batch.length })
      for (const p of batch) {
        const item = p.items?.[0]; const offer = item?.sellers?.[0]?.commertialOffer
        const precio = offer?.Price ?? 0
        const imagen_url = item?.images?.[0]?.imageUrl?.replace(/-\d+-\d+\//, '-600-600/') || ''
        const titulo: string = p.productName || ''; const marca: string = p.brand || titulo.split(' ')[0] || 'Desconocida'
        const ccNums = titulo.match(/\b(50|80|100|110|125|150|160|190|200|250|300|350|400|450|500|600|650|750|1000)\b/g)
        results.push({ titulo, marca, precio, imagen_url, fuente, url_original: p.link || '', estado: 'Aprobada', destacada: false, descripcion: p.description || '', cilindrada: ccNums ? `${ccNums[ccNums.length - 1]} cc` : '', kilometraje: 0 })
        onProgress({ current: results.length })
      }
      if (batch.length < 50) break; offset += 50; await new Promise(r => setTimeout(r, 300))
    } catch { break }
  }
  return results
}

async function scrapeCastillo(fuente: string, onProgress: (p: Partial<ScrapeProgress>) => void): Promise<Array<Partial<Moto>>> {
  const BASE = 'https://www.castillo.com.ar'
  const CATALOG_PATH = '/rodados/motos'
  const results: Array<Partial<Moto>> = []

  onProgress({ status: 'Obteniendo catálogo de Castillo…', current: 0, total: 0 })

  let page = 1
  while (true) {
    const pageUrl = page === 1 ? `${BASE}${CATALOG_PATH}` : `${BASE}${CATALOG_PATH}?page=${page}`
    onProgress({ status: `Explorando página ${page} de Castillo…` })

    let html: string
    try {
      const res = await fetch(`${PROXY}${encodeURIComponent(pageUrl)}`)
      if (!res.ok) {
        onProgress({ status: `Error HTTP ${res.status} al obtener página ${page} de Castillo` })
        break
      }
      html = await res.text()
    } catch (e) {
      onProgress({ status: `Error de red en Castillo: ${e instanceof Error ? e.message : 'Fallo'}` })
      break
    }

    // Extract __STATE__ JSON from the page script block.
    // VTEX IO stores the Apollo cache as: __STATE__ = { ... } (no window. prefix, no semicolon)
    // Use string-slice approach to avoid regex issues on a 1.69MB blob.
    let state: Record<string, any>
    try {
      const stateIdx = html.indexOf('__STATE__ = ')
      if (stateIdx === -1) {
        onProgress({ status: `No se encontró __STATE__ en la página ${page} — Castillo puede haber cambiado su estructura` })
        break
      }
      const jsonStart = html.indexOf('{', stateIdx)
      // The script block ends with "}}</script>" (no semicolon) — find the </script> tag that closes this block
      const scriptEnd = html.indexOf('</script>', jsonStart)
      if (jsonStart === -1 || scriptEnd === -1) {
        onProgress({ status: `No se pudo delimitar __STATE__ en página ${page}` })
        break
      }
      // Trim trailing whitespace between JSON and </script>
      const jsonStr = html.substring(jsonStart, scriptEnd).trimEnd()
      state = JSON.parse(jsonStr)
    } catch {
      onProgress({ status: `Error al parsear __STATE__ en página ${page}` })
      break
    }

    // Filter keys that represent top-level product entries: "Product:sp-XXXX" with productName
    const productKeys = Object.keys(state).filter(k => /^Product:sp-/.test(k) && state[k]?.productId && state[k]?.productName)
    if (productKeys.length === 0) break  // No products on this page — done

    onProgress({ total: results.length + productKeys.length })

    for (const key of productKeys) {
      const p = state[key]
      const titulo: string = p.productName ?? ''
      if (!titulo) continue

      const marca: string = p.brand ?? titulo.split(' ')[0] ?? 'Desconocida'
      const linkText: string = p.linkText ?? ''
      const url_original = linkText ? `${BASE}/${linkText}/p` : p.link ? `${BASE}${p.link}` : ''
      const rawDesc: string = p.description ?? ''
      const descripcion = rawDesc ? new DOMParser().parseFromString(rawDesc, 'text/html').body.textContent?.trim() || '' : ''

      // Price: VTEX __STATE__ stores the commertialOffer under the dollar-prefixed key:
      // "$Product:sp-XXXX.items({"filter":"ALL"}).0.sellers.0.commertialOffer"
      let precio = 0
      const offerKey = `$${key}.items({"filter":"ALL"}).0.sellers.0.commertialOffer`
      const offer = state[offerKey]
      if (offer?.Price) {
        precio = offer.Price
      } else {
        // Fallback: try priceRange.sellingPrice
        const priceRangeKey = `$${key}.priceRange.sellingPrice`
        const priceRange = state[priceRangeKey]
        if (priceRange?.lowPrice) precio = priceRange.lowPrice
        else if (priceRange?.highPrice) precio = priceRange.highPrice
      }

      // Image: VTEX stores images as "Image:NNNNNN" top-level keys.
      // The product's first SKU item has an "images" array with ref objects pointing to those keys.
      // We look in Product:sp-XXXX.items({"filter":"ALL"}).0 for an images array.
      let imagen_url = ''
      const itemsKey = `${key}.items({"filter":"ALL"}).0`
      const itemEntry = state[itemsKey]
      // itemEntry.images is an array of { type: 'id', id: 'Image:NNNNNN', ... }
      if (Array.isArray(itemEntry?.images) && itemEntry.images.length > 0) {
        const firstImgRef = itemEntry.images[0]
        const imgId: string = firstImgRef?.id ?? firstImgRef?.['__ref'] ?? ''
        if (imgId && state[imgId]?.imageUrl) {
          imagen_url = state[imgId].imageUrl
        }
      }
      // Fallback: scan for any Image: key containing this product's cacheId slug
      if (!imagen_url) {
        const slug = p.cacheId ?? key.replace('Product:', '')
        const anyImgKey = Object.keys(state).find(k =>
          /^Image:/.test(k) && state[k]?.imageUrl && (state[k].imageUrl as string).includes(slug)
        )
        if (anyImgKey) imagen_url = state[anyImgKey].imageUrl
      }

      const ccFromDesc = descripcion.match(/\b(\d{2,4})\s*cc\b/i)
      const ccFromTitle = titulo.match(/\b(50|80|100|110|125|150|160|190|200|250|300|350|400|450|500|600|650|750|1000)\b/g)
      const cilindrada = ccFromDesc
        ? `${ccFromDesc[1]} cc`
        : ccFromTitle ? `${ccFromTitle[ccFromTitle.length - 1]} cc` : ''

      results.push({
        titulo, marca, precio, imagen_url, fuente,
        url_original, estado: 'Aprobada', destacada: false,
        descripcion, cilindrada, kilometraje: 0,
      } as Partial<Moto>)
      onProgress({ current: results.length })
    }

    // VTEX IO shows 12 products/page; if we got fewer than 12, this is the last page
    if (productKeys.length < 12) break
    page++
    await new Promise(r => setTimeout(r, 600))
  }

  return results
}

async function scrapeMercadoLibre(catalogUrl: string, fuente: string, onProgress: (p: Partial<ScrapeProgress>) => void): Promise<Array<Partial<Moto>>> {
  const results: Array<Partial<Moto>> = []
  const LIMIT = 50
  const MAX_RESULTS = 1000
  const ML_TOKEN: string = import.meta.env.VITE_ML_ACCESS_TOKEN || ''

  // Build base ML API URL from the stored catalog URL
  let mlBaseUrl: URL
  try {
    const stored = new URL(catalogUrl)
    if (stored.hostname === 'api.mercadolibre.com' && stored.pathname.includes('/search')) {
      mlBaseUrl = stored
    } else {
      const catMatch = catalogUrl.match(/[_/](MLA\d+)/)
      const category = catMatch ? catMatch[1] : 'MLA1784'
      mlBaseUrl = new URL(`https://api.mercadolibre.com/sites/MLA/search?category=${category}`)
    }
  } catch {
    mlBaseUrl = new URL('https://api.mercadolibre.com/sites/MLA/search?category=MLA1784')
  }

  // Always inject access_token as a query param — avoids the CORS preflight
  // triggered by the Authorization header. The codetabs proxy makes a
  // server-side request so there is no CORS restriction at all.
  if (ML_TOKEN) mlBaseUrl.searchParams.set('access_token', ML_TOKEN)

  onProgress({ status: 'Conectando con la API de Mercado Libre…', current: 0, total: 0 })
  let offset = 0

  while (true) {
    const reqUrl = new URL(mlBaseUrl.toString())
    reqUrl.searchParams.set('offset', String(offset))
    reqUrl.searchParams.set('limit', String(LIMIT))
    onProgress({ status: `Cargando productos ${offset + 1}–${offset + LIMIT}…` })
    try {
      const proxied = `${PROXY}${encodeURIComponent(reqUrl.toString())}`
      const res = await fetch(proxied)
      if (!res.ok) {
        onProgress({ status: `Error HTTP ${res.status}${res.status === 401 ? ' — revisá VITE_ML_ACCESS_TOKEN en .env' : ''}` })
        break
      }
      const text = await res.text()
      let data: any
      try { data = JSON.parse(text) } catch {
        onProgress({ status: 'Error: respuesta no es JSON válido' }); break
      }
      if (offset === 0) {
        const total = Math.min(data.paging?.total ?? 0, MAX_RESULTS)
        onProgress({ total })
      }
      const items: any[] = data.results ?? []
      if (items.length === 0) break
      for (const item of items) {
        const titulo: string = item.title || ''
        const getAttr = (id: string): string => item.attributes?.find((a: any) => a.id === id)?.value_name ?? ''
        const marca: string = getAttr('BRAND') || titulo.split(' ')[0] || 'Desconocida'
        const precio: number = item.price ?? 0
        const rawThumb: string = item.thumbnail || ''
        const imagen_url = rawThumb ? rawThumb.replace(/^http:/, 'https:').replace(/-[A-Z]\.jpg/, '-O.jpg') : ''
        const url_original: string = item.permalink || ''
        const cilindradaAttr = getAttr('ENGINE_DISPLACEMENT')
        const ccNums = titulo.match(/\b(50|80|100|110|125|150|160|190|200|250|300|350|400|450|500|600|650|750|1000)\b/g)
        const cilindrada = cilindradaAttr || (ccNums ? `${ccNums[ccNums.length - 1]} cc` : '')
        const anioAttr = getAttr('VEHICLE_YEAR')
        const anioMatch = titulo.match(/20[1-3][0-9]/)
        const anio = anioAttr ? parseInt(anioAttr) : (anioMatch ? parseInt(anioMatch[0]) : undefined)
        const modeloAttr = getAttr('MODEL')
        const esNuevo = item.condition === 'new'
        let kilometraje = 0
        if (!esNuevo) {
          const kmAttr = getAttr('KILOMETERS')
          if (kmAttr) kilometraje = parseInt(kmAttr.replace(/\D/g, '')) || 0
          if (!kilometraje) { const kmMatch = titulo.match(/(\d[\d.]*)\s*km/i); if (kmMatch) kilometraje = parseInt(kmMatch[1].replace(/\./g, '')) }
        }
        results.push({ titulo, marca, precio, imagen_url, fuente, url_original, estado: 'Aprobada', destacada: false, descripcion: '', cilindrada, anio, kilometraje, modelo: modeloAttr || undefined })
        onProgress({ current: results.length })
      }
      offset += LIMIT
      if (offset >= MAX_RESULTS || items.length < LIMIT) break
      await new Promise(r => setTimeout(r, 300))
    } catch (e) {
      onProgress({ status: `Error: ${e instanceof Error ? e.message : 'Fallo de red'}` })
      break
    }
  }
  return results
}

// ── Toast ─────────────────────────────────────────────────────────────────────

type ToastVariant = 'success' | 'error' | 'info'
interface ToastItem { id: string; message: string; variant: ToastVariant }

function ToastContainer({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: string) => void }) {
  const prefersReduced = useReducedMotion()
  const icons: Record<ToastVariant, React.ReactNode> = {
    success: <CheckCircle2 className="w-4 h-4 shrink-0 text-primary" />,
    error:   <AlertTriangle className="w-4 h-4 shrink-0 text-danger" />,
    info:    <Info className="w-4 h-4 shrink-0 text-blue-400" />,
  }
  return (
    <div role="status" aria-live="polite" aria-atomic="false" className="fixed bottom-6 right-6 z-[60] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 shadow-2xl max-w-sm text-sm border border-white/[0.08] bg-card"
            style={{ color: 'rgba(255,255,255,0.8)' }}
          >
            {icons[t.variant]}
            <span className="flex-1 min-w-0">{t.message}</span>
            <button onClick={() => onDismiss(t.id)} aria-label="Cerrar" className="text-white/20 hover:text-white transition-colors shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

// ── Confirm modal ─────────────────────────────────────────────────────────────

type ConfirmState = { open: false } | { open: true; title: string; description: string; onConfirm: () => void }

function ConfirmModal({ state, onCancel }: { state: ConfirmState; onCancel: () => void }) {
  if (!state.open) return null
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="relative rounded-2xl p-6 shadow-2xl w-full max-w-sm border border-white/[0.08] bg-card"
      >
        <div className="w-12 h-12 bg-danger/10 text-danger rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 id="confirm-title" className="text-lg font-bold text-center text-white mb-2">{state.title}</h3>
        <p className="text-sm text-white/40 text-center mb-6">{state.description}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-sm font-semibold text-white/50 hover:text-white hover:border-white/20 transition-colors">Cancelar</button>
          <button onClick={state.onConfirm} className="flex-1 px-4 py-2.5 rounded-xl bg-danger hover:brightness-110 text-white text-sm font-bold transition-all shadow-lg shadow-danger/20">Eliminar</button>
        </div>
      </motion.div>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function Admin() {
  const location = useLocation()
  const navigate = useNavigate()
  const pinId = useId()

  // ── Auth ──────────────────────────────────────────────────────────────────
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [pin, setPin] = useState('')

  // ── Section routing ───────────────────────────────────────────────────────
  const getSectionFromUrl = (): AdminSection => {
    const t = new URLSearchParams(location.search).get('tab') as AdminSection
    return ['dashboard', 'revision', 'inventario', 'fuentes', 'mensajes'].includes(t) ? t : 'dashboard'
  }
  const [activeSection, setActiveSectionState] = useState<AdminSection>(getSectionFromUrl)
  const setActiveSection = useCallback((s: AdminSection) => {
    setActiveSectionState(s)
    const params = new URLSearchParams(location.search)
    params.set('tab', s)
    navigate({ search: params.toString() }, { replace: true })
  }, [navigate, location.search])

  useEffect(() => {
    const t = new URLSearchParams(location.search).get('tab') as AdminSection
    if (t && t !== activeSection) setActiveSectionState(t)
  }, [location.search])

  // ── Sidebar collapse ──────────────────────────────────────────────────────
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    localStorage.getItem('admin_sidebar_collapsed') === 'true'
  )

  // ── Data ──────────────────────────────────────────────────────────────────
  const [motos, setMotos] = useState<Moto[]>([])
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [fuentes, setFuentes] = useState<ScrapingSource[]>([])
  const [loading, setLoading] = useState(false)
  const [lastSync, setLastSync] = useState<Date | null>(null)

  // ── Notifications ─────────────────────────────────────────────────────────
  const [notifications, setNotifications] = useState<import('../components/admin/NotificationBell').AdminNotification[]>([])
  const dismissNotification = (id: string) => setNotifications(prev => prev.filter(n => n.id !== id))
  const markAllNotificationsRead = () => setNotifications(prev => prev.map(n => ({ ...n, read: true })))

  // ── Scraping progress ─────────────────────────────────────────────────────
  const [scrapeProgress, setScrapeProgress] = useState<Record<string, ScrapeProgress>>({})
  const lastProgressTime = useRef<Record<string, number>>({})
  const pendingProgress = useRef<Record<string, Partial<ScrapeProgress>>>({})

  // ── Toast ─────────────────────────────────────────────────────────────────
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setToasts(prev => [...prev, { id, message, variant }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500)
  }, [])
  const dismissToast = useCallback((id: string) => setToasts(prev => prev.filter(t => t.id !== id)), [])

  // ── Confirm ───────────────────────────────────────────────────────────────
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false })
  const showConfirm = (title: string, description: string, onConfirm: () => void) =>
    setConfirmState({ open: true, title, description, onConfirm })
  const closeConfirm = () => setConfirmState({ open: false })

  // ── Command palette ───────────────────────────────────────────────────────
  const [cmdOpen, setCmdOpen] = useState(false)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setCmdOpen(v => !v) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // ── Load data ─────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true)
    const [{ data: motosData }, { data: mensajesData }, { data: fuentesData }] = await Promise.all([
      supabase.from('motos').select('*').order('fecha_creacion', { ascending: false }),
      supabase.from('mensajes').select('*').order('fecha_envio', { ascending: false }),
      supabase.from('scraping_sources').select('*').order('nombre'),
    ])
    if (motosData) setMotos(motosData as Moto[])
    if (mensajesData) setMensajes(mensajesData as Mensaje[])
    if (fuentesData) setFuentes(fuentesData as ScrapingSource[])
    setLastSync(new Date())
    setLoading(false)
  }, [])

  useEffect(() => { if (isAuthenticated) loadData() }, [isAuthenticated])

  // ── Derived state ─────────────────────────────────────────────────────────
  const pendingMotos = motos.filter(m => m.estado === 'Pendiente')
  const approvedMotos = motos.filter(m => m.estado === 'Aprobada')
  const unreadMessages = mensajes.filter(m => !m.estado_lectura).length
  const anyRunning = Object.values(scrapeProgress).some(p => p.running)
  const sourceStats = motos.reduce((acc, m) => {
    const k = m.fuente || 'Usuario Local'; acc[k] = (acc[k] || 0) + 1; return acc
  }, {} as Record<string, number>)
  const fuentesEnInventario = [...new Set(approvedMotos.map(m => m.fuente).filter(Boolean))] as string[]

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleApprove = async (id: string) => {
    await supabase.from('motos').update({ estado: 'Aprobada' }).eq('id', id)
    loadData()
  }
  const handleReject = (id: string, nombre: string) => {
    showConfirm('Eliminar publicación', `¿Eliminar "${nombre}"? Esta acción no se puede deshacer.`, async () => {
      closeConfirm()
      await supabase.from('motos').delete().eq('id', id)
      loadData(); showToast('Publicación eliminada', 'success')
    })
  }
  const handleToggleDestacar = async (moto: Moto) => {
    await supabase.from('motos').update({ destacada: !moto.destacada }).eq('id', moto.id)
    loadData()
  }
  const handlePriceUpdate = async (id: string, precio: number) => {
    await supabase.from('motos').update({ precio }).eq('id', id)
    setMotos(prev => prev.map(m => m.id === id ? { ...m, precio } : m))
  }
  const handleMarkRead = async (id: string) => {
    await supabase.from('mensajes').update({ estado_lectura: true }).eq('id', id)
    setMensajes(prev => prev.map(m => m.id === id ? { ...m, estado_lectura: true } : m))
  }

  // ── Fuentes CRUD ──────────────────────────────────────────────────────────
  const handleAddFuente = async (nombre: string, url: string) => {
    const { error } = await supabase.from('scraping_sources').insert([{ nombre, url, tipo_parser: detectParser(url) as ParserType }])
    if (error) { showToast(`Error: ${error.message}`, 'error'); throw error }
    showToast(`Fuente "${nombre}" agregada`, 'success')
    loadData()
  }
  const handleDeleteFuente = (fuente: ScrapingSource) => {
    showConfirm('Eliminar fuente', `¿Eliminar "${fuente.nombre}"?`, async () => {
      closeConfirm()
      const { error } = await supabase.from('scraping_sources').delete().eq('id', fuente.id)
      if (error) showToast(`Error: ${error.message}`, 'error')
      else { showToast(`Fuente "${fuente.nombre}" eliminada`, 'success'); loadData() }
    })
  }

  // ── Scraping ──────────────────────────────────────────────────────────────
  const setProgress = (id: string, patch: Partial<ScrapeProgress>) => {
    const now = Date.now()
    const prev = pendingProgress.current[id] ?? {}
    const mergedLog = [...(prev.log || []), ...(patch.log || [])].slice(-8)
    pendingProgress.current[id] = { ...prev, ...patch, log: mergedLog }
    if (!lastProgressTime.current[id] || now - lastProgressTime.current[id] > 200) {
      lastProgressTime.current[id] = now
      const merged = pendingProgress.current[id]; pendingProgress.current[id] = {}
      setScrapeProgress(existing => {
        const defaults: ScrapeProgress = { current: 0, total: 0, status: '', running: true, log: [] }
        const base = { ...defaults, ...(existing[id] ?? {}) }
        return { ...existing, [id]: { ...base, ...merged, log: [...(base.log || []), ...(merged.log || [])].slice(-8) } }
      })
    }
  }
  const flushProgress = (id: string) => {
    const pending = pendingProgress.current[id]
    if (pending && Object.keys(pending).length > 0) {
      pendingProgress.current[id] = {}
      setScrapeProgress(prev => ({ ...prev, [id]: { ...prev[id], ...pending } }))
    }
  }

  const runScrapeSource = async (fuente: ScrapingSource) => {
    const fid = fuente.id
    setProgress(fid, { current: 0, total: 0, status: 'Iniciando…', running: true, log: [] })
    const parser = detectParser(fuente.url)
    try {
      const { data: existing } = await supabase.from('motos').select('titulo, url_original')
      const existingTitles = new Set(existing?.map(m => m.titulo) || [])
      const existingUrls = new Set(existing?.map(m => m.url_original).filter(Boolean) || [])
      let agregadas = 0; let saltadas = 0

      const upsertBatch = async (products: Array<Partial<Moto>>) => {
        setProgress(fid, { total: products.length, status: 'Guardando en base de datos…' })
        for (let i = 0; i < products.length; i++) {
          const p = products[i]
          setProgress(fid, { current: i + 1, status: `Guardando: ${p.titulo?.substring(0, 40)}…` })
          if (!p.titulo || existingTitles.has(p.titulo) || (p.url_original && existingUrls.has(p.url_original))) { saltadas++; continue }
          const { error } = await supabase.from('motos').insert([p])
          if (!error) { agregadas++; existingTitles.add(p.titulo!); if (p.url_original) existingUrls.add(p.url_original) }
        }
      }

      if (parser === 'mercadolibre') { await upsertBatch(await scrapeMercadoLibre(fuente.url, fuente.nombre, patch => setProgress(fid, patch))) }
      else if (parser === 'vtex')    { await upsertBatch(await scrapeVtex(fuente.url, fuente.nombre, patch => setProgress(fid, patch))) }
      else if (parser === 'castillo') { await upsertBatch(await scrapeCastillo(fuente.nombre, patch => setProgress(fid, patch))) }
      else if (parser === 'tiendanube') {
        const links = await collectBelviLinks(fuente.url, s => setProgress(fid, { status: s }))
        if (links.length === 0) throw new Error('No se encontraron productos en el catálogo')
        setProgress(fid, { total: links.length, status: `${links.length} productos encontrados` })
        for (let i = 0; i < links.length; i++) {
          const link = links[i]; const slug = link.split('/').filter(Boolean).pop() || ''
          setProgress(fid, { current: i + 1, status: `Extrayendo: ${slug}` })
          if (existingUrls.has(link)) { saltadas++; continue }
          try {
            const res = await fetch(`${PROXY}${encodeURIComponent(link)}`); if (!res.ok) continue
            const html = await res.text(); const moto = parseTiendanubeProduct(html, link, fuente.nombre)
            if (!moto?.titulo || existingTitles.has(moto.titulo)) { saltadas++; continue }
            const { error } = await supabase.from('motos').insert([moto])
            if (!error) { agregadas++; existingTitles.add(moto.titulo!); existingUrls.add(link) }
            await new Promise(r => setTimeout(r, 350))
          } catch { /* skip */ }
        }
      } else {
        // Generic WooCommerce — paginate through /page/N/ until no "next" link
        const links = await collectWooCommerceLinks(fuente.url, s => setProgress(fid, { status: s }))
        if (links.length === 0) throw new Error('No se encontraron productos')
        setProgress(fid, { total: links.length, status: `${links.length} productos encontrados — iniciando deep scraping…` })
        for (let i = 0; i < links.length; i++) {
          const link = links[i]; setProgress(fid, { current: i + 1, status: `Extrayendo: ${link.split('/').slice(-2, -1)[0]}` })
          if (existingUrls.has(link)) { saltadas++; continue }
          try {
            const prodRes = await fetch(`${PROXY}${encodeURIComponent(link)}`); if (!prodRes.ok) continue
            const prodHtml = await prodRes.text(); const pDoc = new DOMParser().parseFromString(prodHtml, 'text/html')
            const titulo = pDoc.querySelector('h1')?.textContent?.trim(); if (!titulo || existingTitles.has(titulo)) { saltadas++; continue }
            const precioText = pDoc.querySelector('.price .amount bdi, .price ins .amount bdi, .price .woocommerce-Price-amount')?.textContent?.trim()
            const precio = precioText ? parseFloat(precioText.replace(/[^\d,]/g, '').replace(',', '.')) || 0 : 0
            const imagen_url = pDoc.querySelector('.woocommerce-product-gallery__image img')?.getAttribute('src') || ''
            const descripcion = pDoc.querySelector('.woocommerce-product-details__short-description, .product_description')?.textContent?.trim() || ''
            const ccMatch = descripcion.match(/(\d{2,4})\s*cc/i) || titulo.match(/\b(50|80|100|110|125|150|160|190|200|250|300|350|400|450|500|600|650|750|1000)\b/)
            const anioMatch = (titulo + ' ' + descripcion).match(/20[1-3][0-9]/)
            const moto: Partial<Moto> = { titulo, marca: titulo.split(' ')[0], precio, imagen_url, fuente: fuente.nombre, url_original: link, estado: 'Aprobada', destacada: false, descripcion, cilindrada: ccMatch ? `${ccMatch[1]} cc` : '', anio: anioMatch ? parseInt(anioMatch[0]) : undefined, kilometraje: 0 }
            const { error } = await supabase.from('motos').insert([moto])
            if (!error) { agregadas++; existingTitles.add(titulo); existingUrls.add(link) }
            await new Promise(r => setTimeout(r, 300))
          } catch { /* skip */ }
        }
      }

      await supabase.from('scraping_sources').update({ ultimo_scraping: new Date().toISOString() }).eq('id', fid)
      flushProgress(fid)
      setFuentes(prev => prev.map(f => f.id === fid ? { ...f, ultimo_scraping: new Date().toISOString() } : f))
      showToast(`${fuente.nombre}: ${agregadas} nuevas, ${saltadas} ya existían`, 'success')
    } catch (err) {
      showToast(`Error en ${fuente.nombre}: ${err instanceof Error ? err.message : 'Fallo'}`, 'error')
    } finally {
      setScrapeProgress(prev => {
        const next = { ...prev }
        if (next[fid]) next[fid] = { ...next[fid], running: false }
        return next
      })
      // Remove from map after the UI has had a moment to reflect completion
      setTimeout(() => setScrapeProgress(prev => {
        const next = { ...prev }; delete next[fid]; return next
      }), 1500)
    }
  }

  const handleSyncAll = async () => {
    const activas = fuentes.filter(f => !scrapeProgress[f.id]?.running)
    if (activas.length === 0) return
    showToast(`Sincronizando ${activas.length} fuentes…`, 'info')
    for (const f of activas) await runScrapeSource(f)
    loadData()
  }

  // ── PIN screen ────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-bg">
        <form
          onSubmit={e => { e.preventDefault(); pin === '1234' ? setIsAuthenticated(true) : showToast('PIN incorrecto', 'error') }}
          className="rounded-3xl p-8 w-full max-w-sm text-center border border-white/[0.08] shadow-2xl bg-card"
          noValidate
        >
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 text-primary">
            <Bike className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-display font-bold mb-2 text-white">Panel de Control</h1>
          <p className="text-sm text-white/30 mb-8">Ingresa tu PIN de administrador</p>
          <label htmlFor={pinId} className="sr-only">PIN de administrador</label>
          <input
            id={pinId} type="password" placeholder="••••" value={pin}
            onChange={e => setPin(e.target.value)} autoComplete="current-password" name="pin" maxLength={4}
            className="w-full text-center tracking-[1em] font-mono text-3xl px-4 py-4 rounded-xl border-2 border-white/10 bg-white/5 text-white focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/30 mb-6 transition-colors"
          />
          <button type="submit" className="w-full bg-primary text-black font-bold py-4 rounded-xl hover:brightness-110 focus:ring-2 focus:ring-primary/50 focus:outline-none transition-all shadow-lg shadow-primary/30">
            Ingresar
          </button>
        </form>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    )
  }

  // ── Authenticated layout ──────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen bg-bg" style={{ forcedColorAdjust: 'none' } as React.CSSProperties}>
      <AdminSidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        pendingCount={pendingMotos.length}
        unreadCount={unreadMessages}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(v => !v)}
        onLogout={() => setIsAuthenticated(false)}
      />

      <main className="flex-1 overflow-y-auto min-w-0">
        {/* Top bar */}
        <div className="sticky top-0 z-30 flex items-center justify-end gap-2 px-6 py-3 border-b border-white/[0.06]" style={{ background: 'rgba(13,15,20,0.9)', backdropFilter: 'blur(12px)' }}>
          <button
            onClick={() => setCmdOpen(true)}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 text-white/25 hover:text-white/50 hover:border-white/20 transition-colors text-xs"
          >
            <span>Buscar…</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] font-mono">⌘K</kbd>
          </button>
          <NotificationBell
            notifications={notifications}
            onDismiss={dismissNotification}
            onMarkAllRead={markAllNotificationsRead}
          />
        </div>

        {/* Section content */}
        <div className="p-6 lg:p-8">
          <ErrorBoundary>
            <AnimatePresence mode="wait">
              {activeSection === 'dashboard' && (
                <motion.div key="dashboard" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Dashboard
                    motos={motos} mensajes={mensajes} fuentes={fuentes}
                    loading={loading} lastSync={lastSync} anyRunning={anyRunning}
                    onNavigate={setActiveSection} onSyncAll={handleSyncAll}
                  />
                </motion.div>
              )}
              {activeSection === 'revision' && (
                <motion.div key="revision" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Revision motos={pendingMotos} onApprove={handleApprove} onReject={handleReject} loading={loading} />
                </motion.div>
              )}
              {activeSection === 'inventario' && (
                <motion.div key="inventario" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Inventario
                    motos={approvedMotos} fuentes={fuentesEnInventario} loading={loading}
                    onToggleDestacar={handleToggleDestacar} onDelete={handleReject}
                    onPriceUpdate={handlePriceUpdate} showToast={showToast}
                  />
                </motion.div>
              )}
              {activeSection === 'fuentes' && (
                <motion.div key="fuentes" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Scraping
                    fuentes={fuentes} scrapeProgress={scrapeProgress} sourceStats={sourceStats}
                    anyRunning={anyRunning} onScrapeSource={runScrapeSource} onSyncAll={handleSyncAll}
                    onAddFuente={handleAddFuente} onDeleteFuente={handleDeleteFuente}
                  />
                </motion.div>
              )}
              {activeSection === 'mensajes' && (
                <motion.div key="mensajes" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Mensajes mensajes={mensajes} onMarkRead={handleMarkRead} />
                </motion.div>
              )}
            </AnimatePresence>
          </ErrorBoundary>
        </div>
      </main>

      {/* Global overlays */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <AnimatePresence>
        {confirmState.open && <ConfirmModal state={confirmState} onCancel={closeConfirm} />}
        {cmdOpen && (
          <CommandPalette
            open={cmdOpen}
            motos={motos}
            onClose={() => setCmdOpen(false)} onNavigate={(s) => { setActiveSection(s); setCmdOpen(false) }}
            onSyncAll={() => { handleSyncAll(); setCmdOpen(false) }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
