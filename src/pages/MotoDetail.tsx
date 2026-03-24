import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, Calendar, Gauge, ArrowLeft, CheckCircle, Heart,
  ExternalLink, Activity, MessageCircle, Bell, Zap
} from 'lucide-react'
import type { Moto } from '../types'
import { supabase } from '../lib/supabase'
import { useFavoritos } from '../hooks/useFavoritos'
import LightboxGallery from '../components/LightboxGallery'
import SimilarMotos from '../components/SimilarMotos'
import PriceAlertModal from '../components/PriceAlertModal'

function formatPrice(price: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(price)
}

export default function MotoDetail() {
  const { id } = useParams()
  const [moto, setMoto] = useState<Moto | null>(null)
  const [loading, setLoading] = useState(true)
  const [msgSent, setMsgSent] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const { isFavorito, toggleFavorito } = useFavoritos()

  const [msgData, setMsgData] = useState({
    nombre: '',
    contacto: '',
    mensaje: 'Hola, me interesa esta moto y me gustaría tener más información.',
  })

  useEffect(() => {
    async function fetchMoto() {
      if (!id) return
      setLoading(true)
      const { data, error } = await supabase.from('motos').select('*').eq('id', id).single()
      if (data) {
        setMoto(data as Moto)
        // Optimistic view increment
        const vistas = data.vistas ?? 0
        supabase.from('motos').update({ vistas: vistas + 1 }).eq('id', id).then(() => {})
      } else {
        console.error(error)
      }
      setLoading(false)
    }
    fetchMoto()
  }, [id])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!moto) return
    const { error } = await supabase.from('mensajes').insert([{
      moto_id: moto.id,
      nombre_interesado: msgData.nombre,
      contacto_interesado: msgData.contacto,
      mensaje: msgData.mensaje,
      estado_lectura: false,
    }])
    if (!error) setMsgSent(true)
    else alert('Hubo un error al enviar el mensaje.')
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-36 rounded-lg animate-pulse" style={{ background: '#141720' }} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="rounded-2xl aspect-[4/3] animate-pulse" style={{ background: '#141720' }} />
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-12 rounded-xl animate-pulse" style={{ background: '#141720' }} />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!moto) {
    return (
      <div className="text-center py-24">
        <h2 className="text-2xl font-bold text-text mb-2">Moto no encontrada</h2>
        <Link to="/" className="text-primary hover:underline">Volver al catálogo</Link>
      </div>
    )
  }

  const isLocalUser = moto.fuente === 'Usuario Local'
  const images = moto.imagen_url ? [moto.imagen_url] : []

  // WhatsApp direct link
  const waPhone = moto.contacto_vendedor?.replace(/\D/g, '')
  const waText = encodeURIComponent(`Hola! Me interesa la moto: ${moto.titulo} — ${moto.precio ? formatPrice(moto.precio) : 'consultar precio'}`)
  const waLink = waPhone ? `https://wa.me/${waPhone}?text=${waText}` : null

  const favorito = isFavorito(moto.id)

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-10 pb-16">
      {/* Back */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-muted hover:text-primary transition-colors font-medium text-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al catálogo
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* ── Left: Gallery + Specs ──────────────────────────────────────── */}
        <div className="space-y-6">
          {/* Gallery */}
          <div className="relative rounded-2xl overflow-hidden" style={{ background: '#141720', border: '1px solid #1E2330' }}>
            {/* Favorito button */}
            <button
              onClick={(e) => toggleFavorito(moto.id, e)}
              className="absolute top-4 right-4 z-20 p-2.5 rounded-full backdrop-blur transition-all hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              style={{ background: 'rgba(13,15,20,0.8)' }}
              aria-label={favorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}
              aria-pressed={favorito}
            >
              <Heart className={`w-5 h-5 transition-colors ${favorito ? 'fill-red-500 text-red-500' : 'text-muted'}`} />
            </button>

            {images.length > 0 ? (
              <LightboxGallery images={images} alt={moto.titulo} />
            ) : (
              <div className="aspect-[4/3] flex items-center justify-center flex-col gap-2 text-muted">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-sm">Sin imagen disponible</span>
              </div>
            )}
          </div>

          {/* Ficha técnica */}
          <div className="rounded-2xl p-6" style={{ background: '#141720', border: '1px solid #1E2330' }}>
            <h3 className="font-display font-bold text-lg text-text mb-5">Ficha Técnica</h3>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: <Calendar className="w-6 h-6 text-primary" />, label: 'Año', value: moto.anio ?? 'N/A' },
                { icon: <Gauge className="w-6 h-6 text-primary" />, label: 'Kilometraje', value: moto.kilometraje === 0 ? '0 km' : moto.kilometraje ? `${moto.kilometraje.toLocaleString('es-AR')} km` : 'N/A' },
                { icon: <Activity className="w-6 h-6 text-primary" />, label: 'Cilindrada', value: moto.cilindrada ?? 'N/A' },
                { icon: <MapPin className="w-6 h-6 text-primary" />, label: 'Ubicación', value: 'Tucumán' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 p-4 rounded-xl"
                  style={{ background: '#0D0F14', border: '1px solid #1E2330' }}
                >
                  {item.icon}
                  <div>
                    <p className="text-xs text-muted">{item.label}</p>
                    <p className="font-bold text-text capitalize">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right: Info + Contact ──────────────────────────────────────── */}
        <div className="flex flex-col gap-6">
          {/* Header info */}
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <span
                className="px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider"
                style={{ background: '#0D0F14', color: '#8892A4', border: '1px solid #1E2330' }}
              >
                {moto.marca ?? 'Marca desconocida'}
              </span>
              {moto.tipo_moto && (
                <span
                  className="px-3 py-1 rounded-lg text-xs font-bold capitalize"
                  style={{ background: 'rgba(0,255,136,0.08)', color: '#00FF88', border: '1px solid rgba(0,255,136,0.2)' }}
                >
                  {moto.tipo_moto}
                </span>
              )}
              {moto.vistas && moto.vistas > 10 && (
                <span className="flex items-center gap-1 text-xs font-bold" style={{ color: '#FFB800' }}>
                  <Activity className="w-3 h-3" />
                  {moto.vistas} vistas
                </span>
              )}
            </div>

            <h1 className="font-display font-black text-3xl md:text-4xl text-text leading-tight mb-4">
              {moto.titulo}
            </h1>

            {/* Price */}
            <div className="flex items-end gap-4 flex-wrap">
              {moto.precio > 0 ? (
                <span className="font-display font-black text-4xl md:text-5xl" style={{ color: '#00FF88' }}>
                  {formatPrice(moto.precio)}
                </span>
              ) : (
                <span className="font-display font-black text-3xl text-muted">Consultar precio</span>
              )}

              {/* Price alert button */}
              {moto.precio > 0 && (
                <button
                  onClick={() => setAlertOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{ background: 'rgba(255,184,0,0.1)', color: '#FFB800', border: '1px solid rgba(255,184,0,0.2)' }}
                >
                  <Bell className="w-3.5 h-3.5" />
                  Alerta de precio
                </button>
              )}
            </div>

            {/* Source */}
            <div className="flex items-center gap-3 mt-4">
              <span className="text-sm text-muted">
                Publicado por: <span className="text-text font-semibold">{moto.fuente}</span>
              </span>
              {!isLocalUser && moto.url_original && (
                <a
                  href={moto.url_original}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors hover:border-primary/50"
                  style={{ background: '#0D0F14', border: '1px solid #1E2330', color: '#8892A4' }}
                >
                  Ver original <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Description */}
          {moto.descripcion && (
            <div className="rounded-2xl p-5" style={{ background: '#141720', border: '1px solid #1E2330' }}>
              <h4 className="font-bold text-text mb-3">Descripción del Vendedor</h4>
              <p className="text-muted text-sm whitespace-pre-line leading-relaxed">{moto.descripcion}</p>
            </div>
          )}

          {/* WhatsApp button */}
          {waLink && (
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm transition-all hover:opacity-90 hover:-translate-y-0.5"
              style={{ background: '#25D366', color: '#fff' }}
            >
              <MessageCircle className="w-5 h-5" />
              Contactar por WhatsApp
            </a>
          )}

          {/* Contact form */}
          <div className="rounded-2xl p-6" style={{ background: '#141720', border: '1px solid #1E2330' }}>
            <h3 className="font-display font-bold text-lg text-text mb-5 flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              ¿Te interesa esta moto?
            </h3>

            {msgSent ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-6"
              >
                <CheckCircle className="w-14 h-14 text-primary mx-auto mb-3" />
                <p className="font-bold text-text">Mensaje enviado</p>
                <p className="text-muted text-sm mt-1">El vendedor se contactará contigo pronto.</p>
              </motion.div>
            ) : (
              <form onSubmit={handleSendMessage} className="space-y-4">
                {[
                  { label: 'Tu nombre', key: 'nombre', type: 'text' },
                  { label: 'Tu WhatsApp o Email', key: 'contacto', type: 'text' },
                ].map(({ label, key, type }) => (
                  <div key={key}>
                    <label className="block text-sm font-medium text-text mb-1.5">{label}</label>
                    <input
                      required
                      type={type}
                      value={msgData[key as keyof typeof msgData]}
                      onChange={(e) => setMsgData({ ...msgData, [key]: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl text-text placeholder-muted focus:outline-none focus:border-primary transition-colors"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid #1E2330' }}
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-medium text-text mb-1.5">Mensaje</label>
                  <textarea
                    required
                    rows={3}
                    value={msgData.mensaje}
                    onChange={(e) => setMsgData({ ...msgData, mensaje: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl text-text placeholder-muted focus:outline-none focus:border-primary transition-colors resize-none"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid #1E2330' }}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl font-bold text-sm transition-all hover:opacity-90 hover:-translate-y-0.5"
                  style={{ background: '#00FF88', color: '#0D0F14' }}
                >
                  Enviar mensaje al vendedor
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Similar motos */}
      <SimilarMotos currentId={moto.id} marca={moto.marca} />

      {/* Price alert modal */}
      <AnimatePresence>
        {alertOpen && (
          <PriceAlertModal
            motoTitulo={moto.titulo}
            precioActual={moto.precio}
            onClose={() => setAlertOpen(false)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}
