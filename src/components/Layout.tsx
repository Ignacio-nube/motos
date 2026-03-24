import { useEffect, useState } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useMotionTemplate,
} from 'framer-motion'
import { Heart, PlusCircle, BarChart2, MapPin } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useComparador } from '../context/ComparadorContext'
import ComparadorBar from './ComparadorBar'

export default function Layout() {
  const [nuevasHoy, setNuevasHoy] = useState(0)
  const { comparando } = useComparador()
  const location = useLocation()

  // ── Scroll-driven navbar ────────────────────────────────────────────────
  const { scrollY } = useScroll()

  // Background opacity: 0 → 0.88 over first 80px
  const bgOpacity = useTransform(scrollY, [0, 80], [0, 0.88])
  const navBg = useMotionTemplate`rgba(13,15,20,${bgOpacity})`

  // Border bottom opacity: 0 → 1
  const borderOpacity = useTransform(scrollY, [0, 80], [0, 1])
  const navBorder = useMotionTemplate`rgba(30,35,48,${borderOpacity})`

  // Blur: 0px → 20px
  const blurAmount = useTransform(scrollY, [0, 80], [0, 20])
  const backdropBlur = useMotionTemplate`blur(${blurAmount}px)`

  // Badge "N nuevas hoy"
  useEffect(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    supabase
      .from('motos')
      .select('id', { count: 'exact', head: true })
      .eq('estado', 'Aprobada')
      .gte('fecha_creacion', today.toISOString())
      .then(({ count }) => setNuevasHoy(count ?? 0))
  }, [])

  const navLinks = [
    { to: '/agencias', label: 'Agencias', icon: <MapPin className="w-4 h-4" /> },
    { to: '/tendencias', label: 'Tendencias', icon: <BarChart2 className="w-4 h-4" /> },
    { to: '/favoritos', label: 'Favoritos', icon: <Heart className="w-4 h-4" /> },
  ]

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0D0F14', color: '#F0F2F7' }}>

      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <motion.header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: navBg,
          backdropFilter: backdropBlur,
          WebkitBackdropFilter: backdropBlur as any,
          borderBottom: `1px solid`,
          borderColor: navBorder as any,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg">
              <div className="relative">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-primary/10 border border-primary/30 group-hover:bg-primary/20 transition-colors overflow-hidden">
                  <img src="/logo.svg" className="w-9 h-9" alt="" aria-hidden="true" />
                </div>
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
              </div>
              <div className="flex flex-col">
                <span className="font-display font-bold text-lg leading-none tracking-tight text-text">
                  Ignacio <span className="text-primary">Motos</span>
                </span>
                <span className="text-[10px] text-muted uppercase tracking-widest font-medium hidden sm:block">
                  Tucumán
                </span>
              </div>
            </Link>

            {/* Center nav (desktop) */}
            <nav className="hidden md:flex items-center gap-1" aria-label="Navegación principal">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    location.pathname === link.to
                      ? 'text-primary bg-primary/10'
                      : 'text-muted hover:text-text hover:bg-white/5'
                  }`}
                >
                  {link.icon}
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              <AnimatePresence>
                {nuevasHoy > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    {nuevasHoy} nuevas hoy
                  </motion.div>
                )}
              </AnimatePresence>

              <Link
                to="/favoritos"
                className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-text hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label="Favoritos"
              >
                <Heart className="w-5 h-5" />
              </Link>

              <Link
                to="/vender"
                className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all hover:shadow-lg hover:shadow-primary/25 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                style={{ background: '#00FF88', color: '#0D0F14' }}
              >
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Publicar</span>
              </Link>
            </div>
          </div>

          {/* Mobile bottom nav row */}
          <nav className="md:hidden flex items-center gap-1 pb-2 overflow-x-auto" aria-label="Navegación móvil">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  location.pathname === link.to
                    ? 'text-primary bg-primary/10'
                    : 'text-muted hover:text-text'
                }`}
              >
                {link.icon}
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </motion.header>

      {/* ── Main content with page transitions ─────────────────────────────── */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Comparador floating bar ──────────────────────────────────────────── */}
      <AnimatePresence>
        {comparando.length > 0 && <ComparadorBar />}
      </AnimatePresence>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="border-t py-10 mt-12" style={{ borderColor: '#1E2330' }}>
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-primary/10 border border-primary/30 overflow-hidden">
              <img src="/logo.svg" className="w-7 h-7" alt="" aria-hidden="true" />
            </div>
            <span className="font-display font-bold text-base">
              Ignacio <span className="text-primary">Motos</span>
            </span>
          </div>
          <p className="text-muted text-sm max-w-md mx-auto mb-4">
            El buscador inteligente de motocicletas en Tucumán.
          </p>
          <div className="flex items-center justify-center gap-4 text-xs text-muted mb-4">
            <Link to="/agencias" className="hover:text-primary transition-colors">Agencias</Link>
            <Link to="/tendencias" className="hover:text-primary transition-colors">Tendencias</Link>
            <Link to="/favoritos" className="hover:text-primary transition-colors">Favoritos</Link>
            <Link to="/vender" className="hover:text-primary transition-colors">Publicar</Link>
          </div>
          <p className="text-xs text-muted/50">© {new Date().getFullYear()} Ignacio Motos. Todos los derechos reservados.</p>
        </div>
      </footer>
    </div>
  )
}
