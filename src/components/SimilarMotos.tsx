import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Moto } from '../types'
import { supabase } from '../lib/supabase'
import { Calendar, Gauge } from 'lucide-react'

interface Props {
  currentId: string
  marca?: string
}

function formatPrice(p: number) {
  if (!p) return 'Consultar'
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(p)
}

export default function SimilarMotos({ currentId, marca }: Props) {
  const [motos, setMotos] = useState<Moto[]>([])

  useEffect(() => {
    if (!marca) return
    supabase
      .from('motos')
      .select('*')
      .eq('estado', 'Aprobada')
      .ilike('marca', marca)
      .neq('id', currentId)
      .order('fecha_creacion', { ascending: false })
      .limit(6)
      .then(({ data }) => {
        if (data) setMotos(data as Moto[])
      })
  }, [currentId, marca])

  if (motos.length === 0) return null

  return (
    <section>
      <h3 className="font-display font-bold text-xl text-text mb-4">
        Más motos <span className="text-primary capitalize">{marca}</span>
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {motos.map((moto) => (
          <Link
            key={moto.id}
            to={`/motos/${moto.id}`}
            className="group block rounded-xl overflow-hidden border transition-all hover:border-primary/40 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            style={{ background: '#141720', borderColor: '#1E2330' }}
          >
            <div className="aspect-[4/3] overflow-hidden" style={{ background: '#0D0F14' }}>
              {moto.imagen_url ? (
                <img
                  src={moto.imagen_url}
                  alt={moto.titulo}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted text-xs">Sin imagen</div>
              )}
            </div>
            <div className="p-3">
              <p className="font-bold text-sm text-text line-clamp-2 leading-tight mb-2 group-hover:text-primary transition-colors">
                {moto.titulo}
              </p>
              <div className="flex items-center justify-between text-xs text-muted">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> {moto.anio ?? '—'}
                </span>
                <span className="flex items-center gap-1">
                  <Gauge className="w-3 h-3" /> {moto.kilometraje === 0 ? '0km' : moto.kilometraje ? `${moto.kilometraje.toLocaleString('es-AR')}km` : '—'}
                </span>
              </div>
              <p className="text-primary font-black text-base mt-2">{formatPrice(moto.precio)}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
