import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { Moto } from '../types'
import { Heart } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useFavoritos } from '../hooks/useFavoritos'
import MotoCard from '../components/MotoCard'

export default function Favoritos() {
  const [motos, setMotos] = useState<Moto[]>([])
  const [loading, setLoading] = useState(true)
  const { favoritos } = useFavoritos()

  useEffect(() => {
    async function fetchFavoritos() {
      if (favoritos.length === 0) {
        setMotos([])
        setLoading(false)
        return
      }
      setLoading(true)
      const { data, error } = await supabase
        .from('motos')
        .select('*')
        .in('id', favoritos)
        .eq('estado', 'Aprobada')
      if (!error && data) setMotos(data as Moto[])
      setLoading(false)
    }
    fetchFavoritos()
  }, [favoritos])

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4"
      >
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}
        >
          <Heart className="w-7 h-7 fill-red-500 text-red-500" />
        </div>
        <div>
          <h1 className="font-display font-black text-3xl text-text">Mis Favoritos</h1>
          <p className="text-muted text-sm">Motos que guardaste para ver más tarde.</p>
        </div>
      </motion.header>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl h-96 animate-pulse" style={{ background: '#141720', border: '1px solid #1E2330' }} />
          ))}
        </div>
      ) : motos.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-28 rounded-3xl"
          style={{ background: '#141720', border: '1px solid #1E2330' }}
        >
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5"
            style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)' }}
          >
            <Heart className="w-10 h-10 text-red-400" />
          </div>
          <h3 className="font-display font-bold text-2xl text-text mb-2">No tenés favoritos aún</h3>
          <p className="text-muted max-w-md mx-auto mb-8 text-sm leading-relaxed">
            Navegá por el catálogo y tocá el corazón en las motos que más te interesen para guardarlas aquí.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all hover:opacity-90 hover:-translate-y-0.5"
            style={{ background: '#00FF88', color: '#0D0F14' }}
          >
            Explorar motos
          </Link>
        </motion.div>
      ) : (
        <>
          <p className="text-muted text-sm">{motos.length} moto{motos.length !== 1 ? 's' : ''} guardada{motos.length !== 1 ? 's' : ''}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {motos.map((moto, idx) => (
              <MotoCard key={moto.id} moto={moto} index={idx} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
