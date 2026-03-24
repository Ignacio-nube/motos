import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface KpiCardProps {
  icon: React.ElementType
  label: string
  value: number
  trend?: number      // percentage vs yesterday, e.g. 12.5 or -3.2
  loading?: boolean
  delay?: number
  iconColor?: string
  iconBg?: string
  format?: (n: number) => string
}

function useCountUp(target: number, duration = 700, delay = 0) {
  const [current, setCurrent] = useState(0)
  const rafRef = useRef<number>(0)

  useEffect(() => {
    if (target === 0) { setCurrent(0); return }
    const timeout = setTimeout(() => {
      const start = performance.now()
      const tick = (now: number) => {
        const elapsed = now - start
        const progress = Math.min(elapsed / duration, 1)
        // ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3)
        setCurrent(Math.round(eased * target))
        if (progress < 1) rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    }, delay)

    return () => {
      clearTimeout(timeout)
      cancelAnimationFrame(rafRef.current)
    }
  }, [target, duration, delay])

  return current
}

export default function KpiCard({
  icon: Icon, label, value, trend, loading, delay = 0,
  iconColor = 'text-primary', iconBg = 'bg-primary/10',
  format = (n) => n.toLocaleString('es-AR'),
}: KpiCardProps) {
  const displayed = useCountUp(loading ? 0 : value, 700, delay * 100)

  const TrendIcon = trend === undefined || trend === 0 ? Minus : trend > 0 ? TrendingUp : TrendingDown
  const trendColor = trend === undefined || trend === 0
    ? 'text-white/30'
    : trend > 0 ? 'text-primary' : 'text-danger'

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: delay * 0.08 }}
      className="rounded-2xl p-5 flex flex-col gap-4 border border-white/[0.06] bg-card"
    >
      {/* Icon + trend row */}
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
          <Icon className={`w-5 h-5 ${iconColor}`} aria-hidden="true" />
        </div>
        {trend !== undefined && !loading && (
          <div className={`flex items-center gap-1 text-xs font-semibold ${trendColor}`}>
            <TrendIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{trend > 0 ? '+' : ''}{trend.toFixed(1)}%</span>
          </div>
        )}
      </div>

      {/* Value */}
      <div>
        {loading ? (
          <div className="h-8 w-20 rounded-lg shimmer-skeleton mb-1" />
        ) : (
          <motion.p
            key={value}
            className="text-[2rem] font-display font-bold leading-none tabular-nums"
            style={{ color: '#00FF88' }}
          >
            {format(displayed)}
          </motion.p>
        )}
        <p className="text-xs text-white/40 mt-1.5 font-medium">{label}</p>
        {trend !== undefined && !loading && (
          <p className={`text-xs mt-0.5 ${trendColor}`}>
            {trend > 0 ? '+' : ''}{trend.toFixed(1)}% vs ayer
          </p>
        )}
      </div>
    </motion.div>
  )
}
