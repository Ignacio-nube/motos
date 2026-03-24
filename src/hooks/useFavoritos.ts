import { useState, useEffect } from 'react'

export function useFavoritos() {
  const [favoritos, setFavoritos] = useState<string[]>([])

  useEffect(() => {
    const saved = localStorage.getItem('info_motos_favoritos')
    if (saved) {
      try {
        setFavoritos(JSON.parse(saved))
      } catch (e) {
        console.error('Error parsing favoritos')
      }
    }
  }, [])

  const toggleFavorito = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    
    setFavoritos(prev => {
      const newFavs = prev.includes(id) 
        ? prev.filter(favId => favId !== id)
        : [...prev, id]
      
      localStorage.setItem('info_motos_favoritos', JSON.stringify(newFavs))
      return newFavs
    })
  }

  const isFavorito = (id: string) => favoritos.includes(id)

  return { favoritos, toggleFavorito, isFavorito }
}
