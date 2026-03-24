import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  paginaActual: number
  totalPaginas: number
  onCambiarPagina: (pagina: number) => void
}

export default function Pagination({ paginaActual, totalPaginas, onCambiarPagina }: PaginationProps) {
  if (totalPaginas <= 1) return null

  const getPages = (): (number | '...')[] => {
    if (totalPaginas <= 7) {
      return Array.from({ length: totalPaginas }, (_, i) => i + 1)
    }
    const pages: (number | '...')[] = [1]
    if (paginaActual > 3) pages.push('...')
    const start = Math.max(2, paginaActual - 1)
    const end = Math.min(totalPaginas - 1, paginaActual + 1)
    for (let i = start; i <= end; i++) pages.push(i)
    if (paginaActual < totalPaginas - 2) pages.push('...')
    pages.push(totalPaginas)
    return pages
  }

  const pages = getPages()

  const btnBase: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    borderRadius: 12,
    border: '1px solid #1E2330',
    background: '#141720',
    color: '#8892A4',
    cursor: 'pointer',
    transition: 'border-color 0.15s, color 0.15s, background 0.15s',
    touchAction: 'manipulation',
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 14,
    fontWeight: 600,
  }

  const btnActive: React.CSSProperties = {
    ...btnBase,
    background: '#00FF88',
    borderColor: '#00FF88',
    color: '#0D0F14',
  }

  return (
    <nav
      aria-label="Paginación de resultados"
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 40 }}
    >
      <button
        onClick={() => onCambiarPagina(paginaActual - 1)}
        disabled={paginaActual === 1}
        aria-label="Página anterior"
        style={{
          ...btnBase,
          opacity: paginaActual === 1 ? 0.4 : 1,
          cursor: paginaActual === 1 ? 'not-allowed' : 'pointer',
        }}
      >
        <ChevronLeft style={{ width: 16, height: 16 }} aria-hidden="true" />
      </button>

      {pages.map((page, idx) =>
        page === '...' ? (
          <span
            key={`ellipsis-${idx}`}
            style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8892A4', fontSize: 14, userSelect: 'none' }}
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <button
            key={page}
            onClick={() => onCambiarPagina(page as number)}
            aria-label={`Ir a la página ${page}`}
            aria-current={paginaActual === page ? 'page' : undefined}
            style={paginaActual === page ? btnActive : btnBase}
          >
            {page}
          </button>
        )
      )}

      <button
        onClick={() => onCambiarPagina(paginaActual + 1)}
        disabled={paginaActual === totalPaginas}
        aria-label="Página siguiente"
        style={{
          ...btnBase,
          opacity: paginaActual === totalPaginas ? 0.4 : 1,
          cursor: paginaActual === totalPaginas ? 'not-allowed' : 'pointer',
        }}
      >
        <ChevronRight style={{ width: 16, height: 16 }} aria-hidden="true" />
      </button>
    </nav>
  )
}
