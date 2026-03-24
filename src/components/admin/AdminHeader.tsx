import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import type { AdminSection } from './AdminSidebar'

const SECTION_META: Record<AdminSection, { label: string; description: string }> = {
  dashboard:  { label: 'Dashboard',  description: 'Vista general del panel de control' },
  revision:   { label: 'Revisión',   description: 'Aprobá o rechazá publicaciones pendientes' },
  inventario: { label: 'Inventario', description: 'Gestioná todas las motos publicadas' },
  fuentes:    { label: 'Scraping',   description: 'Administrá las fuentes de sincronización' },
  mensajes:   { label: 'Mensajes',   description: 'Bandeja de entrada de consultas' },
}

interface AdminHeaderProps {
  section: AdminSection
  actions?: React.ReactNode
}

export default function AdminHeader({ section, actions }: AdminHeaderProps) {
  const meta = SECTION_META[section]

  return (
    <header className="flex items-start justify-between gap-4 mb-8">
      <div>
        {/* Breadcrumb */}
        <motion.div
          key={section}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="flex items-center gap-1.5 text-xs text-white/30 mb-2 font-medium"
        >
          <span>Panel</span>
          <ChevronRight className="w-3 h-3" aria-hidden="true" />
          <span className="text-white/50">{meta.label}</span>
        </motion.div>

        {/* Title + description */}
        <motion.div
          key={`title-${section}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
        >
          <h1 className="font-display text-2xl font-semibold text-white leading-tight">
            {meta.label}
          </h1>
          <p className="text-sm text-white/40 mt-0.5">{meta.description}</p>
        </motion.div>
      </div>

      {/* Contextual actions slot */}
      {actions && (
        <motion.div
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2, delay: 0.1 }}
          className="flex items-center gap-2 shrink-0 pt-6"
        >
          {actions}
        </motion.div>
      )}
    </header>
  )
}
