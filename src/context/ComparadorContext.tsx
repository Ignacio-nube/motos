import { createContext, useContext, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import type { Moto } from '../types'

const MAX_COMPARE = 3

interface ComparadorContextType {
  comparando: Moto[]
  agregar: (moto: Moto) => void
  quitar: (id: string) => void
  limpiar: () => void
  estaComparando: (id: string) => boolean
  puedeAgregar: boolean
}

const ComparadorContext = createContext<ComparadorContextType | null>(null)

export function ComparadorProvider({ children }: { children: ReactNode }) {
  const [comparando, setComparando] = useState<Moto[]>([])

  const agregar = useCallback((moto: Moto) => {
    setComparando((prev) => {
      if (prev.find((m) => m.id === moto.id)) return prev
      if (prev.length >= MAX_COMPARE) return prev
      return [...prev, moto]
    })
  }, [])

  const quitar = useCallback((id: string) => {
    setComparando((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const limpiar = useCallback(() => setComparando([]), [])

  const estaComparando = useCallback(
    (id: string) => comparando.some((m) => m.id === id),
    [comparando]
  )

  const puedeAgregar = comparando.length < MAX_COMPARE

  return (
    <ComparadorContext.Provider
      value={{ comparando, agregar, quitar, limpiar, estaComparando, puedeAgregar }}
    >
      {children}
    </ComparadorContext.Provider>
  )
}

export function useComparador() {
  const ctx = useContext(ComparadorContext)
  if (!ctx) throw new Error('useComparador must be used inside ComparadorProvider')
  return ctx
}
