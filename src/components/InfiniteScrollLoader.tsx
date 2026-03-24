import { useEffect, useState, useRef } from 'react'
import { Loader2 } from 'lucide-react'

interface Props {
  onLoadMore: () => void
  hasMore: boolean
  loading: boolean
}

export default function InfiniteScrollLoader({ onLoadMore, hasMore, loading }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [triggered, setTriggered] = useState(false)

  useEffect(() => {
    if (!hasMore || loading) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !triggered) {
          setTriggered(true)
          onLoadMore()
        }
      },
      { rootMargin: '200px' }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [hasMore, loading, onLoadMore, triggered])

  // Reset trigger when loading finishes
  useEffect(() => {
    if (!loading) setTriggered(false)
  }, [loading])

  if (!hasMore && !loading) return null

  return (
    <div ref={ref} className="flex items-center justify-center py-10">
      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          Cargando más motos…
        </div>
      )}
    </div>
  )
}
