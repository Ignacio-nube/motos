type StatusType = 'published' | 'no-price' | 'pending' | 'rejected' | 'ok' | 'warning' | 'error' | 'idle' | 'syncing'

const STATUS_CONFIG: Record<StatusType, { dot: string; text: string; label: string }> = {
  published: { dot: 'bg-primary',    text: 'text-primary',    label: 'Publicado' },
  'no-price': { dot: 'bg-warning',   text: 'text-warning',    label: 'Sin precio' },
  pending:   { dot: 'bg-warning',    text: 'text-warning',    label: 'Pendiente' },
  rejected:  { dot: 'bg-danger',     text: 'text-danger',     label: 'Rechazado' },
  ok:        { dot: 'bg-primary',    text: 'text-primary',    label: 'OK' },
  warning:   { dot: 'bg-warning',    text: 'text-warning',    label: 'Advertencia' },
  error:     { dot: 'bg-danger animate-pulse-dot', text: 'text-danger', label: 'Error' },
  idle:      { dot: 'bg-white/20',   text: 'text-white/40',   label: 'Inactivo' },
  syncing:   { dot: 'bg-blue-400 animate-pulse', text: 'text-blue-400', label: 'Sincronizando' },
}

interface StatusBadgeProps {
  status: StatusType
  showLabel?: boolean
  size?: 'sm' | 'md'
}

export default function StatusBadge({ status, showLabel = true, size = 'sm' }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status]
  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2'
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm'

  return (
    <span className={`inline-flex items-center gap-1.5 ${textSize} font-medium ${cfg.text}`}>
      <span className={`${dotSize} rounded-full ${cfg.dot} shrink-0`} aria-hidden="true" />
      {showLabel && cfg.label}
    </span>
  )
}
