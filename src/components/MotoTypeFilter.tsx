interface TipoMoto {
  value: string
  label: string
  icon: string
}

const TIPOS: TipoMoto[] = [
  { value: '', label: 'Todas', icon: '🏍️' },
  { value: 'naked', label: 'Naked', icon: '⚡' },
  { value: 'scooter', label: 'Scooter', icon: '🛵' },
  { value: 'enduro', label: 'Enduro', icon: '🌵' },
  { value: 'cross', label: 'Cross', icon: '🏁' },
  { value: 'sport', label: 'Sport', icon: '🏆' },
  { value: 'custom', label: 'Custom', icon: '✨' },
  { value: 'trail', label: 'Trail', icon: '🗺️' },
]

interface Props {
  value: string
  onChange: (tipo: string) => void
}

export default function MotoTypeFilter({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de moto">
      {TIPOS.map((tipo) => {
        const active = value === tipo.value
        return (
          <button
            key={tipo.value}
            type="button"
            onClick={() => onChange(tipo.value)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              active
                ? 'border-primary text-primary bg-primary/10'
                : 'border-border text-muted hover:border-primary/50 hover:text-text bg-surface'
            }`}
            aria-pressed={active}
          >
            <span aria-hidden="true">{tipo.icon}</span>
            {tipo.label}
          </button>
        )
      })}
    </div>
  )
}
