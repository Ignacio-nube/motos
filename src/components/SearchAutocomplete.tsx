import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, Mic, Clock, X } from 'lucide-react'
import { supabase } from '../lib/supabase'

const HISTORY_KEY = 'im_search_history'
const MAX_HISTORY = 5

interface Props {
  value: string
  onChange: (v: string) => void
  onSubmit?: () => void
  placeholder?: string
}

export default function SearchAutocomplete({ value, onChange, onSubmit, placeholder = 'Ej: Honda Tornado…' }: Props) {
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [history, setHistory] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
      setHistory(stored)
    } catch {
      setHistory([])
    }
  }, [])

  // Autocomplete suggestions from Supabase
  useEffect(() => {
    if (!value || value.length < 2) {
      setSuggestions([])
      return
    }
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from('motos')
        .select('marca, modelo')
        .eq('estado', 'Aprobada')
        .or(`titulo.ilike.%${value}%,marca.ilike.%${value}%`)
        .limit(10)

      if (!data) return
      const set = new Set<string>()
      data.forEach((m) => {
        if (m.marca) set.add(m.marca)
        if (m.modelo) set.add(`${m.marca ?? ''} ${m.modelo}`.trim())
      })
      setSuggestions([...set].slice(0, 6))
    }, 250)
    return () => clearTimeout(t)
  }, [value])

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function saveToHistory(term: string) {
    if (!term.trim()) return
    const next = [term, ...history.filter((h) => h !== term)].slice(0, MAX_HISTORY)
    setHistory(next)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
  }

  function handleSelect(term: string) {
    onChange(term)
    saveToHistory(term)
    setOpen(false)
    onSubmit?.()
  }

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault()
    if (value) saveToHistory(value)
    setOpen(false)
    onSubmit?.()
  }

  const startVoice = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) return
    const rec = new SR()
    rec.lang = 'es-AR'
    rec.continuous = false
    rec.interimResults = false
    setListening(true)
    rec.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript
      onChange(transcript)
      setListening(false)
    }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)
    rec.start()
  }, [onChange])

  const showDropdown = open && (suggestions.length > 0 || (history.length > 0 && !value))

  return (
    <div ref={containerRef} className="relative flex-1" role="search">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl border focus-within:border-primary/60 transition-colors"
          style={{ background: 'rgba(255,255,255,0.05)', borderColor: '#1E2330' }}
        >
          <Search className="w-5 h-5 shrink-0" style={{ color: '#8892A4' }} aria-hidden="true" />
          <label htmlFor="main-search" className="sr-only">Buscar motos por modelo o marca</label>
          <input
            ref={inputRef}
            id="main-search"
            type="search"
            name="q"
            placeholder={placeholder}
            value={value}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => { onChange(e.target.value); setOpen(true) }}
            onFocus={() => setOpen(true)}
            className="flex-1 bg-transparent text-text placeholder-muted focus:outline-none text-base"
          />
          {value && (
            <button type="button" onClick={() => { onChange(''); setSuggestions([]) }} aria-label="Limpiar búsqueda" className="p-0.5 rounded-full hover:bg-white/10 transition-colors">
              <X className="w-4 h-4 text-muted" />
            </button>
          )}
          {/* Voice search */}
          {(window as any).SpeechRecognition || (window as any).webkitSpeechRecognition ? (
            <button type="button" onClick={startVoice} aria-label="Búsqueda por voz"
              className={`p-1 rounded-full transition-colors ${listening ? 'text-primary animate-pulse' : 'text-muted hover:text-text'}`}
            >
              <Mic className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </form>

      {/* Dropdown */}
      {showDropdown && (
        <div
          className="absolute top-full left-0 right-0 mt-2 rounded-xl border shadow-2xl overflow-hidden z-50"
          style={{ background: '#141720', borderColor: '#1E2330' }}
        >
          {/* History */}
          {!value && history.length > 0 && (
            <div>
              <div className="px-4 py-2 text-xs font-bold uppercase tracking-wider" style={{ color: '#8892A4' }}>
                Búsquedas recientes
              </div>
              {history.map((h) => (
                <button key={h} type="button" onClick={() => handleSelect(h)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-white/5 transition-colors text-left"
                  style={{ color: '#F0F2F7' }}
                >
                  <Clock className="w-4 h-4 shrink-0" style={{ color: '#8892A4' }} />
                  {h}
                </button>
              ))}
            </div>
          )}
          {/* Suggestions */}
          {suggestions.length > 0 && (
            <div>
              {!value && history.length > 0 && <div className="h-px mx-4" style={{ background: '#1E2330' }} />}
              <div className="px-4 py-2 text-xs font-bold uppercase tracking-wider" style={{ color: '#8892A4' }}>
                Sugerencias
              </div>
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => handleSelect(s)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-white/5 transition-colors text-left"
                  style={{ color: '#F0F2F7' }}
                >
                  <Search className="w-4 h-4 shrink-0" style={{ color: '#00FF88' }} />
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
