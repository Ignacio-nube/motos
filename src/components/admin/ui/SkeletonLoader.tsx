/* Skeleton loader components for consistent loading states */

export function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`shimmer-skeleton rounded-lg ${className}`} />
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl p-5 border border-white/[0.06] space-y-4 ${className}`}
      style={{ background: '#161B24' }}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl shimmer-skeleton" />
        <div className="flex-1 space-y-2">
          <SkeletonLine className="h-4 w-3/4" />
          <SkeletonLine className="h-3 w-1/2" />
        </div>
      </div>
      <SkeletonLine className="h-8 w-24" />
      <SkeletonLine className="h-3 w-1/3" />
    </div>
  )
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="rounded-2xl border border-white/[0.06] overflow-hidden"
      style={{ background: '#161B24' }}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/[0.06] flex gap-4">
        <SkeletonLine className="h-3 w-20" />
        <SkeletonLine className="h-3 w-16 ml-auto" />
        <SkeletonLine className="h-3 w-16" />
        <SkeletonLine className="h-3 w-12" />
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-4">
          <div className="w-12 h-8 rounded-lg shimmer-skeleton shrink-0" />
          <div className="flex-1 space-y-1.5">
            <SkeletonLine className="h-3.5 w-3/4" />
            <SkeletonLine className="h-2.5 w-1/3" />
          </div>
          <SkeletonLine className="h-4 w-20 hidden md:block" />
          <SkeletonLine className="h-4 w-16 hidden lg:block" />
          <SkeletonLine className="h-7 w-16" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonKpiGrid() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map(i => (
        <div
          key={i}
          className="rounded-2xl p-5 border border-white/[0.06] space-y-4"
          style={{ background: '#161B24' }}
        >
          <div className="w-10 h-10 rounded-xl shimmer-skeleton" />
          <SkeletonLine className="h-8 w-20" />
          <SkeletonLine className="h-3 w-28" />
        </div>
      ))}
    </div>
  )
}
