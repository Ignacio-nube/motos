import { useState, useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Camera, X, CheckCircle, AlertCircle, Upload,
  Tag, Gauge, Phone, FileText, Loader2, Home,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'

// ─── Config ────────────────────────────────────────────────────────────────────
const CURRENT_YEAR = new Date().getFullYear()
const YEAR_OPTIONS = Array.from({ length: CURRENT_YEAR - 1994 + 1 }, (_, i) => CURRENT_YEAR - i)

const TIPOS_MOTO = [
  'Naked', 'Scooter', 'Enduro / Trail', 'Sport', 'Cruiser',
  'Touring', 'Motocross', 'Quad / ATV', 'Street', 'Otro',
]

const MARCAS = [
  'Honda', 'Yamaha', 'Suzuki', 'Kawasaki', 'KTM',
  'Bajaj', 'Hero', 'TVS', 'Benelli', 'Royal Enfield',
  'Zanella', 'Motomel', 'Corven', 'Gilera', 'Kymco',
  'Keeway', 'Voge', 'CFMoto', 'Mondial', 'Otra',
]

const MAX_IMAGES = 5
const MAX_SIZE = 5 * 1024 * 1024 // 5 MB

// ─── Types ─────────────────────────────────────────────────────────────────────
interface FormState {
  titulo: string
  marca: string
  modelo: string
  tipo_moto: string
  anio: string
  kilometraje: string
  cilindrada: string
  descripcion: string
  precio: string
  contacto_vendedor: string
}

type FormErrors = Partial<Record<keyof FormState | 'images', string>>

const EMPTY: FormState = {
  titulo: '', marca: '', modelo: '', tipo_moto: '',
  anio: '', kilometraje: '', cilindrada: '',
  descripcion: '', precio: '', contacto_vendedor: '',
}

// ─── Image upload helpers ──────────────────────────────────────────────────────
async function uploadImages(files: File[]): Promise<string[]> {
  const urls: string[] = []
  for (const file of files) {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
    const uniqueName = `motos/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const { data, error } = await supabase.storage
      .from('moto-images')
      .upload(uniqueName, file, { contentType: file.type, cacheControl: '3600', upsert: false })
    if (error) throw new Error(`No se pudo subir la imagen: ${error.message}`)
    const { data: urlData } = supabase.storage.from('moto-images').getPublicUrl(data.path)
    urls.push(urlData.publicUrl)
  }
  return urls
}

// ─── Shared styled primitives ──────────────────────────────────────────────────
const inputCls = 'w-full px-4 py-3 rounded-xl text-sm transition-all focus:outline-none'
const inputSt: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid #1E2330',
  color: '#F0F2F7',
}
const inputFocusSt: React.CSSProperties = {
  border: '1px solid rgba(0,255,136,0.5)',
  boxShadow: '0 0 0 3px rgba(0,255,136,0.08)',
}
const inputErrSt: React.CSSProperties = {
  border: '1px solid rgba(239,68,68,0.6)',
}

function Field({
  label, required, hint, error, children,
}: {
  label: string
  required?: boolean
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-2" style={{ color: '#F0F2F7' }}>
        {label}
        {required && <span style={{ color: '#00FF88', marginLeft: 3 }}>*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-xs flex items-center gap-1" style={{ color: '#f87171' }}>
          <AlertCircle className="w-3 h-3 shrink-0" /> {error}
        </p>
      )}
      {!error && hint && (
        <p className="mt-1.5 text-xs" style={{ color: '#8892A4' }}>{hint}</p>
      )}
    </div>
  )
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div
      className="flex items-center gap-2 mb-5 pb-3"
      style={{ borderBottom: '1px solid #1E2330' }}
    >
      <span style={{ color: '#00FF88' }}>{icon}</span>
      <h3
        className="font-bold text-base"
        style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}
      >
        {title}
      </h3>
    </div>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────
export default function SellMoto() {
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<FormErrors>({})
  const [images, setImages] = useState<{ file: File; preview: string }[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [submitStep, setSubmitStep] = useState<'idle' | 'uploading' | 'saving' | 'done' | 'error'>('idle')
  const [serverError, setServerError] = useState<string | null>(null)
  // track which inputs have been focused (for blur validation)
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({})

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => images.forEach((img) => URL.revokeObjectURL(img.preview))
  }, [])

  // ── Field change ─────────────────────────────────────────────────────────────
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    // Clear error on change
    if (errors[name as keyof FormState]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  const handleBlur = (name: keyof FormState) => {
    setTouched((prev) => ({ ...prev, [name]: true }))
    const err = validateField(name, form[name])
    setErrors((prev) => ({ ...prev, [name]: err }))
  }

  // ── Validation ───────────────────────────────────────────────────────────────
  function validateField(name: keyof FormState, value: string): string | undefined {
    switch (name) {
      case 'titulo':
        if (!value.trim()) return 'El título es obligatorio'
        if (value.trim().length < 8) return 'Debe tener al menos 8 caracteres'
        break
      case 'precio':
        if (!value) return 'El precio es obligatorio'
        if (Number(value) <= 0) return 'Ingresá un precio válido'
        break
      case 'contacto_vendedor':
        if (!value.trim()) return 'El número de WhatsApp es obligatorio'
        if (!/[\d\s+\-()]{7,}/.test(value.trim())) return 'Ingresá un número válido'
        break
    }
    return undefined
  }

  function validateAll(): FormErrors {
    const errs: FormErrors = {}
    ;(['titulo', 'precio', 'contacto_vendedor'] as (keyof FormState)[]).forEach((k) => {
      const e = validateField(k, form[k])
      if (e) errs[k] = e
    })
    return errs
  }

  // ── Image handling ────────────────────────────────────────────────────────────
  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList)
      const accepted: { file: File; preview: string }[] = []
      let errMsg = ''

      for (const file of files) {
        if (images.length + accepted.length >= MAX_IMAGES) {
          errMsg = `Máximo ${MAX_IMAGES} imágenes`
          break
        }
        if (!file.type.startsWith('image/')) {
          errMsg = 'Solo se aceptan imágenes (JPG, PNG, WebP)'
          continue
        }
        if (file.size > MAX_SIZE) {
          errMsg = `"${file.name}" supera los 5 MB`
          continue
        }
        accepted.push({ file, preview: URL.createObjectURL(file) })
      }

      if (accepted.length) {
        setImages((prev) => [...prev, ...accepted])
        setErrors((prev) => ({ ...prev, images: undefined }))
      }
      if (errMsg) setErrors((prev) => ({ ...prev, images: errMsg }))
    },
    [images.length]
  )

  const removeImage = (idx: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[idx].preview)
      return prev.filter((_, i) => i !== idx)
    })
  }

  // Drag events
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); setIsDragging(true) }
  const handleDragLeave = () => setIsDragging(false)
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    addFiles(e.dataTransfer.files)
  }

  // ── Submit ────────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError(null)

    const errs = validateAll()
    if (Object.keys(errs).length) {
      setErrors(errs)
      // Touch all required fields so errors show
      setTouched({ titulo: true, precio: true, contacto_vendedor: true })
      return
    }

    try {
      // 1. Upload images
      let imageUrls: string[] = []
      if (images.length > 0) {
        setSubmitStep('uploading')
        imageUrls = await uploadImages(images.map((i) => i.file))
      }

      // 2. Save to DB
      setSubmitStep('saving')
      const payload = {
        titulo: form.titulo.trim(),
        marca: form.marca.trim() || null,
        modelo: form.modelo.trim() || null,
        tipo_moto: form.tipo_moto || null,
        anio: form.anio ? Number(form.anio) : null,
        kilometraje: form.kilometraje ? Number(form.kilometraje) : null,
        cilindrada: form.cilindrada.trim() || null,
        descripcion: form.descripcion.trim() || null,
        precio: Number(form.precio),
        contacto_vendedor: form.contacto_vendedor.trim(),
        imagen_url: imageUrls[0] ?? '',
        estado: 'Pendiente',
        fuente: 'Usuario',
        url_original: null,
        detalles_extra: imageUrls.length > 1 ? { fotos: imageUrls } : null,
      }

      const { error } = await supabase.from('motos').insert([payload])
      if (error) throw new Error(error.message)

      setSubmitStep('done')
    } catch (err) {
      console.error(err)
      setServerError(err instanceof Error ? err.message : 'Error desconocido')
      setSubmitStep('error')
    }
  }

  const resetForm = () => {
    images.forEach((img) => URL.revokeObjectURL(img.preview))
    setForm(EMPTY)
    setErrors({})
    setTouched({})
    setImages([])
    setSubmitStep('idle')
    setServerError(null)
  }

  const isSubmitting = submitStep === 'uploading' || submitStep === 'saving'

  // ── Success screen ────────────────────────────────────────────────────────────
  if (submitStep === 'done') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md mx-auto text-center py-20 px-4"
      >
        <div
          className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6"
          style={{ background: 'rgba(0,255,136,0.12)', border: '2px solid rgba(0,255,136,0.35)' }}
        >
          <CheckCircle className="w-12 h-12" style={{ color: '#00FF88' }} />
        </div>
        <h2
          className="text-3xl font-bold mb-3"
          style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}
        >
          ¡Publicación enviada!
        </h2>
        <p className="mb-8 leading-relaxed" style={{ color: '#8892A4' }}>
          Tu moto fue enviada a revisión. Una vez aprobada por el equipo de{' '}
          <strong style={{ color: '#F0F2F7' }}>Ignacio Motos</strong>, aparecerá en el catálogo.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={resetForm}
            className="w-full py-3 rounded-2xl font-bold text-sm transition-all"
            style={{
              background: '#00FF88',
              color: '#0D0F14',
              boxShadow: '0 0 20px rgba(0,255,136,0.3)',
              fontFamily: 'Syne, sans-serif',
            }}
          >
            Publicar otra moto
          </button>
          <Link
            to="/"
            className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold transition-colors"
            style={{ color: '#8892A4', border: '1px solid #1E2330' }}
          >
            <Home className="w-4 h-4" /> Volver al catálogo
          </Link>
        </div>
      </motion.div>
    )
  }

  // ── Form ──────────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      {/* Page header */}
      <div className="mb-8">
        <h1
          className="text-3xl font-bold mb-2"
          style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}
        >
          Publicar mi moto
        </h1>
        <p style={{ color: '#8892A4' }}>
          Completá los datos y el equipo revisará tu publicación antes de que aparezca en el catálogo.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-6">

          {/* ── FOTOS ──────────────────────────────────────────────────────────── */}
          <section
            className="rounded-2xl p-6"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <SectionTitle icon={<Camera className="w-4 h-4" />} title="Fotos de la moto" />

            {/* Drop zone — only shown when under max */}
            {images.length < MAX_IMAGES && (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl p-8 text-center cursor-pointer transition-all mb-4"
                style={{
                  border: `2px dashed ${isDragging ? 'rgba(0,255,136,0.6)' : '#1E2330'}`,
                  background: isDragging ? 'rgba(0,255,136,0.04)' : 'rgba(255,255,255,0.02)',
                }}
              >
                <Upload
                  className="w-8 h-8 mx-auto mb-3 transition-colors"
                  style={{ color: isDragging ? '#00FF88' : '#8892A4' }}
                />
                <p className="font-semibold text-sm mb-1" style={{ color: '#F0F2F7' }}>
                  {isDragging ? 'Soltá las imágenes aquí' : 'Hacé clic o arrastrá fotos aquí'}
                </p>
                <p className="text-xs" style={{ color: '#8892A4' }}>
                  JPG, PNG, WebP · hasta 5 MB · máx {MAX_IMAGES} fotos
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && addFiles(e.target.files)}
            />

            {/* Previews */}
            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
                <AnimatePresence>
                  {images.map((img, idx) => (
                    <motion.div
                      key={img.preview}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      className="relative aspect-square rounded-xl overflow-hidden group"
                      style={{ border: idx === 0 ? '2px solid rgba(0,255,136,0.5)' : '1px solid #1E2330' }}
                    >
                      <img
                        src={img.preview}
                        alt={`foto ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span
                          className="absolute bottom-1 left-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{ background: 'rgba(0,255,136,0.85)', color: '#0D0F14' }}
                        >
                          Principal
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); removeImage(idx) }}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ background: 'rgba(0,0,0,0.75)' }}
                        aria-label="Eliminar imagen"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {/* Add more button */}
                {images.length < MAX_IMAGES && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-semibold transition-colors"
                    style={{
                      border: '1px dashed #1E2330',
                      color: '#8892A4',
                      background: 'rgba(255,255,255,0.02)',
                    }}
                  >
                    <Upload className="w-4 h-4 mb-1" />
                    Agregar
                  </button>
                )}
              </div>
            )}

            {errors.images && (
              <p className="text-xs flex items-center gap-1 mt-1" style={{ color: '#f87171' }}>
                <AlertCircle className="w-3 h-3" /> {errors.images}
              </p>
            )}
            {!errors.images && images.length === 0 && (
              <p className="text-xs" style={{ color: '#8892A4' }}>
                Las fotos no son obligatorias pero aumentan mucho las chances de venta.
              </p>
            )}
          </section>

          {/* ── INFO BÁSICA ────────────────────────────────────────────────────── */}
          <section
            className="rounded-2xl p-6"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <SectionTitle icon={<Tag className="w-4 h-4" />} title="Información básica" />
            <div className="space-y-4">

              {/* Título */}
              <Field label="Título de la publicación" required error={touched.titulo ? errors.titulo : undefined}>
                <input
                  type="text"
                  name="titulo"
                  value={form.titulo}
                  onChange={handleChange}
                  onBlur={() => handleBlur('titulo')}
                  placeholder="Ej: Honda Wave 110 S 2022 Impecable"
                  className={inputCls}
                  style={{
                    ...inputSt,
                    ...(touched.titulo && errors.titulo ? inputErrSt : {}),
                  }}
                  onFocus={(e) => Object.assign(e.target.style, inputFocusSt)}
                  onBlurCapture={(e) => Object.assign(e.target.style, touched.titulo && errors.titulo ? inputErrSt : inputSt)}
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Marca */}
                <Field label="Marca">
                  <div style={{ position: 'relative' }}>
                    <select
                      name="marca"
                      value={form.marca}
                      onChange={handleChange}
                      className={`${inputCls} appearance-none pr-8`}
                      style={{ ...inputSt, cursor: 'pointer' }}
                    >
                      <option value="" style={{ background: '#141720', color: '#8892A4' }}>Seleccioná marca</option>
                      {MARCAS.map((m) => (
                        <option key={m} value={m} style={{ background: '#141720', color: '#F0F2F7' }}>{m}</option>
                      ))}
                    </select>
                    <span
                      aria-hidden="true"
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#8892A4', fontSize: 12, pointerEvents: 'none' }}
                    >▾</span>
                  </div>
                </Field>

                {/* Modelo */}
                <Field label="Modelo">
                  <input
                    type="text"
                    name="modelo"
                    value={form.modelo}
                    onChange={handleChange}
                    placeholder="Ej: Wave 110 S"
                    className={inputCls}
                    style={inputSt}
                    onFocus={(e) => Object.assign(e.target.style, inputFocusSt)}
                    onBlurCapture={(e) => Object.assign(e.target.style, inputSt)}
                  />
                </Field>
              </div>

              {/* Tipo de moto */}
              <Field label="Tipo de moto">
                <div style={{ position: 'relative' }}>
                  <select
                    name="tipo_moto"
                    value={form.tipo_moto}
                    onChange={handleChange}
                    className={`${inputCls} appearance-none pr-8`}
                    style={{ ...inputSt, cursor: 'pointer', color: form.tipo_moto ? '#F0F2F7' : '#8892A4' }}
                  >
                    <option value="" style={{ background: '#141720', color: '#8892A4' }}>Seleccioná tipo</option>
                    {TIPOS_MOTO.map((t) => (
                      <option key={t} value={t} style={{ background: '#141720', color: '#F0F2F7' }}>{t}</option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#8892A4', fontSize: 12, pointerEvents: 'none' }}
                  >▾</span>
                </div>
              </Field>

            </div>
          </section>

          {/* ── ESPECIFICACIONES ───────────────────────────────────────────────── */}
          <section
            className="rounded-2xl p-6"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <SectionTitle icon={<Gauge className="w-4 h-4" />} title="Especificaciones" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              {/* Año */}
              <Field label="Año">
                <div style={{ position: 'relative' }}>
                  <select
                    name="anio"
                    value={form.anio}
                    onChange={handleChange}
                    className={`${inputCls} appearance-none pr-8`}
                    style={{ ...inputSt, cursor: 'pointer', color: form.anio ? '#F0F2F7' : '#8892A4' }}
                  >
                    <option value="" style={{ background: '#141720', color: '#8892A4' }}>Seleccioná año</option>
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y} value={y} style={{ background: '#141720', color: '#F0F2F7' }}>{y}</option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#8892A4', fontSize: 12, pointerEvents: 'none' }}
                  >▾</span>
                </div>
              </Field>

              {/* Kilometraje */}
              <Field label="Kilómetros recorridos">
                <input
                  type="number"
                  name="kilometraje"
                  value={form.kilometraje}
                  onChange={handleChange}
                  placeholder="Ej: 5000"
                  min={0}
                  className={inputCls}
                  style={inputSt}
                  onFocus={(e) => Object.assign(e.target.style, inputFocusSt)}
                  onBlurCapture={(e) => Object.assign(e.target.style, inputSt)}
                />
              </Field>

              {/* Cilindrada */}
              <Field label="Cilindrada" hint="Ej: 150cc, 250cc">
                <input
                  type="text"
                  name="cilindrada"
                  value={form.cilindrada}
                  onChange={handleChange}
                  placeholder="Ej: 150cc"
                  className={inputCls}
                  style={inputSt}
                  onFocus={(e) => Object.assign(e.target.style, inputFocusSt)}
                  onBlurCapture={(e) => Object.assign(e.target.style, inputSt)}
                />
              </Field>

            </div>

            {/* Descripción */}
            <div className="mt-4">
              <Field label="Descripción" hint="Contá el estado de la moto, modificaciones, accesorios, etc.">
                <textarea
                  name="descripcion"
                  value={form.descripcion}
                  onChange={handleChange}
                  placeholder="Ej: Moto en excelente estado, único dueño, mantenimiento al día, con papeles al día..."
                  rows={4}
                  className={`${inputCls} resize-none`}
                  style={inputSt}
                  onFocus={(e) => Object.assign(e.target.style, inputFocusSt)}
                  onBlurCapture={(e) => Object.assign(e.target.style, inputSt)}
                />
              </Field>
            </div>
          </section>

          {/* ── PRECIO Y CONTACTO ─────────────────────────────────────────────── */}
          <section
            className="rounded-2xl p-6"
            style={{ background: '#141720', border: '1px solid #1E2330' }}
          >
            <SectionTitle icon={<Phone className="w-4 h-4" />} title="Precio y contacto" />
            <div className="space-y-4">

              {/* Precio */}
              <Field label="Precio (ARS)" required error={touched.precio ? errors.precio : undefined}>
                <div style={{ position: 'relative' }}>
                  <span
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold select-none"
                    style={{ color: '#8892A4' }}
                  >
                    $
                  </span>
                  <input
                    type="number"
                    name="precio"
                    value={form.precio}
                    onChange={handleChange}
                    onBlur={() => handleBlur('precio')}
                    placeholder="1.500.000"
                    min={1}
                    className={`${inputCls} pl-8`}
                    style={{
                      ...inputSt,
                      ...(touched.precio && errors.precio ? inputErrSt : {}),
                    }}
                    onFocus={(e) => Object.assign(e.target.style, { ...inputSt, ...inputFocusSt, paddingLeft: '2rem' })}
                    onBlurCapture={(e) => Object.assign(e.target.style, { ...inputSt, ...(touched.precio && errors.precio ? inputErrSt : {}), paddingLeft: '2rem' })}
                  />
                </div>
              </Field>

              {/* WhatsApp */}
              <Field
                label="Tu número de WhatsApp"
                required
                error={touched.contacto_vendedor ? errors.contacto_vendedor : undefined}
                hint="Los compradores interesados te contactarán por WhatsApp."
              >
                <input
                  type="tel"
                  name="contacto_vendedor"
                  value={form.contacto_vendedor}
                  onChange={handleChange}
                  onBlur={() => handleBlur('contacto_vendedor')}
                  placeholder="Ej: +54 381 123 4567"
                  className={inputCls}
                  style={{
                    ...inputSt,
                    ...(touched.contacto_vendedor && errors.contacto_vendedor ? inputErrSt : {}),
                  }}
                  onFocus={(e) => Object.assign(e.target.style, inputFocusSt)}
                  onBlurCapture={(e) => Object.assign(e.target.style, touched.contacto_vendedor && errors.contacto_vendedor ? inputErrSt : inputSt)}
                />
              </Field>

            </div>
          </section>

          {/* ── SERVER ERROR ──────────────────────────────────────────────────── */}
          <AnimatePresence>
            {submitStep === 'error' && serverError && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-3 p-4 rounded-2xl"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)' }}
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: '#f87171' }} />
                <div>
                  <p className="font-semibold text-sm" style={{ color: '#f87171' }}>
                    Ocurrió un error al publicar
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: '#8892A4' }}>{serverError}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── DISCLAIMER ────────────────────────────────────────────────────── */}
          <div className="flex items-start gap-2 px-1">
            <FileText className="w-4 h-4 shrink-0 mt-0.5" style={{ color: '#8892A4' }} />
            <p className="text-xs leading-relaxed" style={{ color: '#8892A4' }}>
              Al publicar aceptás que la publicación será revisada por el equipo de Ignacio Motos.
              Nos reservamos el derecho de rechazar publicaciones que no cumplan con las normas del sitio.
            </p>
          </div>

          {/* ── SUBMIT ────────────────────────────────────────────────────────── */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 rounded-2xl font-bold text-sm transition-all"
            style={{
              fontFamily: 'Syne, sans-serif',
              background: isSubmitting ? 'rgba(0,255,136,0.5)' : '#00FF88',
              color: '#0D0F14',
              border: 'none',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              boxShadow: isSubmitting ? 'none' : '0 0 24px rgba(0,255,136,0.3)',
              transition: 'all 200ms ease-out',
            }}
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {submitStep === 'uploading' ? 'Subiendo imágenes…' : 'Guardando publicación…'}
              </span>
            ) : (
              'Publicar moto'
            )}
          </button>

        </div>
      </form>
    </div>
  )
}
