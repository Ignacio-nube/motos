import { useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line, Bar } from 'react-chartjs-2'
import { TrendingUp, TrendingDown, BarChart3, Activity, Info } from 'lucide-react'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

// ── Simulated data ──────────────────────────────────────────────────────────

const MONTHS = ['Ago', 'Sep', 'Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar']

const PRICE_HISTORY: Record<string, number[]> = {
  'Honda CB 190': [1_850_000, 1_900_000, 1_950_000, 1_980_000, 2_050_000, 2_100_000, 2_080_000, 2_150_000],
  'Yamaha FZ': [2_100_000, 2_150_000, 2_200_000, 2_180_000, 2_250_000, 2_300_000, 2_320_000, 2_380_000],
  'Bajaj Pulsar NS': [1_600_000, 1_650_000, 1_680_000, 1_700_000, 1_750_000, 1_780_000, 1_800_000, 1_850_000],
  'Beta Motard': [2_400_000, 2_380_000, 2_420_000, 2_460_000, 2_500_000, 2_550_000, 2_520_000, 2_600_000],
}

const VOLUME_BY_MARCA = {
  labels: ['Honda', 'Yamaha', 'Bajaj', 'Beta', 'Kawasaki', 'Zanella', 'Corven'],
  data: [142, 98, 87, 54, 41, 63, 38],
}

const TIPO_DISTRIBUTION = {
  labels: ['Naked', 'Scooter', 'Enduro', 'Cross', 'Sport', 'Custom', 'Trail'],
  data: [35, 22, 18, 12, 7, 4, 2],
}

const STATS = [
  { label: 'Precio promedio', value: '$2.050.000', change: +8.3, icon: Activity },
  { label: 'Publicaciones activas', value: '523', change: +12.1, icon: BarChart3 },
  { label: 'Más buscada', value: 'Honda CB 190', change: null, icon: TrendingUp },
  { label: 'Caída de precio', value: 'Yamaha YBR', change: -3.2, icon: TrendingDown },
]

// ── Chart defaults ──────────────────────────────────────────────────────────

const CHART_COLORS = ['#00FF88', '#FFB800', '#4080FF', '#FF4560']

const commonChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        color: '#8892A4',
        font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 },
        boxWidth: 12,
        padding: 20,
      },
    },
    tooltip: {
      backgroundColor: '#141720',
      borderColor: '#1E2330',
      borderWidth: 1,
      titleColor: '#F0F2F7',
      bodyColor: '#8892A4',
      padding: 12,
      callbacks: {
        label: (ctx: any) => ` $${Number(ctx.raw).toLocaleString('es-AR')}`,
      },
    },
  },
  scales: {
    x: {
      grid: { color: '#1E2330' },
      ticks: { color: '#8892A4', font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 } },
    },
    y: {
      grid: { color: '#1E2330' },
      ticks: {
        color: '#8892A4',
        font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 },
        callback: (v: any) => `$${(v / 1_000_000).toFixed(1)}M`,
      },
    },
  },
}

const barCountOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#141720',
      borderColor: '#1E2330',
      borderWidth: 1,
      titleColor: '#F0F2F7',
      bodyColor: '#8892A4',
      padding: 12,
    },
  },
  scales: {
    x: {
      grid: { color: '#1E2330' },
      ticks: { color: '#8892A4', font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 } },
    },
    y: {
      grid: { color: '#1E2330' },
      ticks: { color: '#8892A4', font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 } },
    },
  },
}

// ── Component ───────────────────────────────────────────────────────────────

export default function Tendencias() {
  const [activeModels, setActiveModels] = useState<string[]>(Object.keys(PRICE_HISTORY))

  const toggleModel = (model: string) => {
    setActiveModels((prev) =>
      prev.includes(model)
        ? prev.length > 1 ? prev.filter((m) => m !== model) : prev
        : [...prev, model]
    )
  }

  const lineData = {
    labels: MONTHS,
    datasets: Object.keys(PRICE_HISTORY)
      .filter((m) => activeModels.includes(m))
      .map((model, i) => ({
        label: model,
        data: PRICE_HISTORY[model],
        borderColor: CHART_COLORS[i % CHART_COLORS.length],
        backgroundColor: CHART_COLORS[i % CHART_COLORS.length] + '18',
        borderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.4,
        fill: false,
      })),
  }

  const barMarcaData = {
    labels: VOLUME_BY_MARCA.labels,
    datasets: [
      {
        label: 'Publicaciones',
        data: VOLUME_BY_MARCA.data,
        backgroundColor: VOLUME_BY_MARCA.data.map((_, i) =>
          i === 0 ? '#00FF8866' : '#1E2330'
        ),
        borderColor: VOLUME_BY_MARCA.data.map((_, i) =>
          i === 0 ? '#00FF88' : '#2E3444'
        ),
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  }

  const barTipoData = {
    labels: TIPO_DISTRIBUTION.labels,
    datasets: [
      {
        label: '% del mercado',
        data: TIPO_DISTRIBUTION.data,
        backgroundColor: CHART_COLORS.map((c) => c + '44'),
        borderColor: CHART_COLORS.map((c) => c),
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  }

  const barTipoOptions = {
    ...barCountOptions,
    plugins: {
      ...barCountOptions.plugins,
      legend: { display: false },
      tooltip: {
        ...barCountOptions.plugins.tooltip,
        callbacks: {
          label: (ctx: any) => ` ${ctx.raw}% del mercado`,
        },
      },
    },
  }

  return (
    <div className="min-h-screen" style={{ background: '#0D0F14' }}>
        <div className="max-w-7xl mx-auto px-4 py-10 space-y-10">

          {/* Header */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className="text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full"
                style={{ background: '#00FF8820', color: '#00FF88' }}
              >
                Datos simulados
              </span>
            </div>
            <h1 className="text-3xl font-bold" style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}>
              Tendencias del mercado
            </h1>
            <p className="mt-1 text-sm" style={{ color: '#8892A4' }}>
              Evolución de precios y volumen en Tucumán · Últimos 8 meses
            </p>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {STATS.map((stat) => {
              const Icon = stat.icon
              const isPositive = stat.change !== null && stat.change > 0
              const isNegative = stat.change !== null && stat.change < 0
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl p-5 border"
                  style={{ background: '#141720', borderColor: '#1E2330' }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#8892A4' }}>
                      {stat.label}
                    </span>
                    <Icon className="w-4 h-4" style={{ color: '#8892A4' }} />
                  </div>
                  <div className="text-xl font-bold" style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}>
                    {stat.value}
                  </div>
                  {stat.change !== null && (
                    <div
                      className="mt-1 text-xs font-semibold flex items-center gap-1"
                      style={{ color: isPositive ? '#00FF88' : isNegative ? '#FF4560' : '#8892A4' }}
                    >
                      {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {isPositive ? '+' : ''}{stat.change}% vs mes anterior
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Line chart: price history */}
          <div
            className="rounded-2xl border p-6"
            style={{ background: '#141720', borderColor: '#1E2330' }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold" style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}>
                  Evolución de precios
                </h2>
                <p className="text-xs mt-0.5" style={{ color: '#8892A4' }}>Precio de publicación promedio por modelo</p>
              </div>
              {/* Model toggles */}
              <div className="flex flex-wrap gap-2">
                {Object.keys(PRICE_HISTORY).map((model, i) => {
                  const active = activeModels.includes(model)
                  return (
                    <button
                      key={model}
                      onClick={() => toggleModel(model)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-full border transition-all"
                      style={{
                        borderColor: active ? CHART_COLORS[i % CHART_COLORS.length] : '#1E2330',
                        background: active ? CHART_COLORS[i % CHART_COLORS.length] + '20' : 'transparent',
                        color: active ? CHART_COLORS[i % CHART_COLORS.length] : '#8892A4',
                      }}
                    >
                      {model}
                    </button>
                  )
                })}
              </div>
            </div>
            <div style={{ height: 300 }}>
              <Line data={lineData} options={commonChartOptions as any} />
            </div>
          </div>

          {/* Bar charts row */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Volume by marca */}
            <div
              className="rounded-2xl border p-6"
              style={{ background: '#141720', borderColor: '#1E2330' }}
            >
              <h2 className="text-lg font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}>
                Publicaciones por marca
              </h2>
              <p className="text-xs mb-6" style={{ color: '#8892A4' }}>Total de unidades en venta actualmente</p>
              <div style={{ height: 260 }}>
                <Bar data={barMarcaData} options={barCountOptions as any} />
              </div>
            </div>

            {/* Distribution by tipo */}
            <div
              className="rounded-2xl border p-6"
              style={{ background: '#141720', borderColor: '#1E2330' }}
            >
              <h2 className="text-lg font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}>
                Distribución por tipo
              </h2>
              <p className="text-xs mb-6" style={{ color: '#8892A4' }}>Porcentaje del mercado por categoría</p>
              <div style={{ height: 260 }}>
                <Bar data={barTipoData} options={barTipoOptions as any} />
              </div>
            </div>
          </div>

          {/* Insights */}
          <div
            className="rounded-2xl border p-6"
            style={{ background: '#141720', borderColor: '#1E2330' }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-5 h-5" style={{ color: '#00FF88' }} />
              <h2 className="text-lg font-bold" style={{ fontFamily: 'Syne, sans-serif', color: '#F0F2F7' }}>
                Insights del mercado
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  title: 'Honda domina el mercado',
                  body: 'Con 142 unidades activas, Honda representa el 27% del total de publicaciones en Tucumán.',
                  color: '#00FF88',
                },
                {
                  title: 'Precios en alza sostenida',
                  body: 'El precio promedio subió 8.3% en los últimos 4 meses, impulsado principalmente por la demanda de motos naked.',
                  color: '#FFB800',
                },
                {
                  title: 'Las naked lideran el segmento',
                  body: '35% de las publicaciones son motos naked, siendo la categoría más popular seguida por scooters (22%).',
                  color: '#4080FF',
                },
              ].map((insight) => (
                <div
                  key={insight.title}
                  className="rounded-xl p-4 border"
                  style={{ background: '#0D0F14', borderColor: '#1E2330' }}
                >
                  <div
                    className="text-xs font-bold uppercase tracking-wider mb-2"
                    style={{ color: insight.color }}
                  >
                    {insight.title}
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: '#8892A4' }}>
                    {insight.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Disclaimer */}
          <p className="text-center text-xs pb-4" style={{ color: '#8892A4' }}>
            Los datos mostrados son simulados con fines ilustrativos y no representan información real del mercado.
          </p>
        </div>
      </div>
  )
}
