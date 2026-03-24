import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export interface Agency {
  id: string
  name: string
  lat: number
  lng: number
  address: string
  phone?: string
  whatsapp?: string
  url?: string
  hours?: string
  rating?: number
  motosCount?: number
  newMotosToday?: number
  recentMotos?: { title: string; price: number; image?: string }[]
  isNew?: boolean
}

// Hardcoded Tucumán agencies with enriched data
export const AGENCIES: Agency[] = [
  {
    id: 'cycles',
    name: 'Cycles Motoshop',
    lat: -26.8230,
    lng: -65.2226,
    address: 'Av. Salta 1200, San Miguel de Tucumán',
    phone: '+54 381 422-1234',
    whatsapp: '5493814221234',
    hours: 'Lun–Vie 9–19 · Sáb 9–14',
    rating: 4.7,
    motosCount: 38,
    newMotosToday: 3,
    recentMotos: [
      { title: 'Honda CB 190R 2023', price: 2_150_000 },
      { title: 'Yamaha FZ-S 2022', price: 1_980_000 },
    ],
  },
  {
    id: 'maxihogar',
    name: 'MaxiHogar Motos',
    lat: -26.8241,
    lng: -65.2051,
    address: 'Av. Mitre 850, San Miguel de Tucumán',
    phone: '+54 381 435-5678',
    whatsapp: '5493814355678',
    hours: 'Lun–Sáb 8–20',
    rating: 4.3,
    motosCount: 54,
    newMotosToday: 5,
    recentMotos: [
      { title: 'Bajaj Pulsar NS200 2023', price: 1_850_000 },
      { title: 'Honda Wave 110 2024', price: 980_000 },
    ],
    isNew: true,
  },
  {
    id: 'aspen',
    name: 'Aspen Motos',
    lat: -26.8173,
    lng: -65.2130,
    address: 'Laprida 380, San Miguel de Tucumán',
    phone: '+54 381 430-9012',
    whatsapp: '5493814309012',
    hours: 'Lun–Vie 9–18 · Sáb 9–13',
    rating: 4.5,
    motosCount: 29,
    newMotosToday: 1,
    recentMotos: [
      { title: 'Beta RR 390 2023', price: 3_200_000 },
    ],
  },
  {
    id: 'belvi',
    name: 'Belvi Motos',
    lat: -26.8312,
    lng: -65.2080,
    address: 'San Martín 1450, San Miguel de Tucumán',
    phone: '+54 381 450-3456',
    whatsapp: '5493814503456',
    hours: 'Lun–Vie 9–18',
    rating: 4.1,
    motosCount: 21,
    newMotosToday: 0,
    recentMotos: [
      { title: 'Zanella RX 150 2022', price: 750_000 },
      { title: 'Corven Terrain 250 2023', price: 1_100_000 },
    ],
  },
  {
    id: 'motolandia',
    name: 'Motolandia',
    lat: -26.8280,
    lng: -65.2195,
    address: '24 de Septiembre 650, San Miguel de Tucumán',
    phone: '+54 381 440-7890',
    whatsapp: '5493814407890',
    hours: 'Lun–Sáb 8–19',
    rating: 4.6,
    motosCount: 47,
    newMotosToday: 4,
    recentMotos: [
      { title: 'Yamaha MT-03 2023', price: 4_500_000 },
      { title: 'Honda CB 300R 2022', price: 3_800_000 },
    ],
    isNew: true,
  },
  {
    id: 'honda',
    name: 'Honda Tucumán',
    lat: -26.8200,
    lng: -65.2100,
    address: 'Córdoba 740, San Miguel de Tucumán',
    phone: '+54 381 422-0001',
    whatsapp: '5493814220001',
    url: 'https://honda.com.ar',
    hours: 'Lun–Vie 8:30–18:30 · Sáb 9–13',
    rating: 4.8,
    motosCount: 62,
    newMotosToday: 7,
    recentMotos: [
      { title: 'Honda CB 500F 2024', price: 6_200_000 },
      { title: 'Honda XR 150L 2024', price: 1_750_000 },
    ],
  },
  {
    id: 'yamaha',
    name: 'Yamaha Store Tucumán',
    lat: -26.8150,
    lng: -65.2250,
    address: 'Buenos Aires 1100, San Miguel de Tucumán',
    phone: '+54 381 423-4455',
    whatsapp: '5493814234455',
    url: 'https://yamaha-motor.com.ar',
    hours: 'Lun–Vie 9–18 · Sáb 9–14',
    rating: 4.9,
    motosCount: 71,
    newMotosToday: 6,
    recentMotos: [
      { title: 'Yamaha MT-07 2024', price: 9_800_000 },
      { title: 'Yamaha NMAX 155 2024', price: 3_400_000 },
    ],
  },
]

// Custom SVG marker
function createAgencyIcon(highlight = false) {
  const color = highlight ? '#FFB800' : '#00FF88'
  const innerColor = highlight ? '#0D0F14' : '#0D0F14'
  return L.divIcon({
    className: '',
    iconSize: [32, 40],
    iconAnchor: [16, 40],
    popupAnchor: [0, -40],
    html: `<svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 0C7.163 0 0 7.163 0 16c0 12 16 24 16 24S32 28 32 16C32 7.163 24.837 0 16 0z" fill="${color}"/>
      <circle cx="16" cy="16" r="6" fill="${innerColor}"/>
    </svg>`,
  })
}

function renderStars(rating: number) {
  return Array.from({ length: 5 }, (_, i) => {
    const filled = i < Math.floor(rating)
    return `<span style="color:${filled ? '#FFB800' : '#2E3444'}">★</span>`
  }).join('')
}

// Helper to fly to an agency marker on the map
function FlyToAgency({ target }: { target: Agency | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) {
      map.flyTo([target.lat, target.lng], 16, { duration: 0.8 })
    }
  }, [target, map])
  return null
}

interface Props {
  agencies?: Agency[]
  height?: string
  onAgencyClick?: (agency: Agency) => void
  highlightedId?: string
}

export default function MapView({
  agencies = AGENCIES,
  height = '400px',
  onAgencyClick,
  highlightedId,
}: Props) {
  const center: [number, number] = [-26.825, -65.210]
  const highlighted = agencies.find((a) => a.id === highlightedId) ?? null

  return (
    <div style={{ height, borderRadius: '16px', overflow: 'hidden', border: '1px solid #1E2330' }}>
      <MapContainer
        center={center}
        zoom={13}
        style={{ height: '100%', width: '100%', background: '#0D0F14' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        <FlyToAgency target={highlighted} />
        {agencies.map((agency) => {
          const isHighlighted = agency.id === highlightedId
          const icon = createAgencyIcon(isHighlighted)
          return (
            <Marker
              key={agency.id}
              position={[agency.lat, agency.lng]}
              icon={icon}
              eventHandlers={{
                click: () => onAgencyClick?.(agency),
              }}
            >
              <Popup>
                <div style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', minWidth: '200px', color: '#F0F2F7' }}>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '8px' }}>
                    <p style={{ fontWeight: 700, fontSize: '14px', color: '#F0F2F7', margin: 0 }}>
                      {agency.name}
                    </p>
                    {agency.isNew && (
                      <span style={{ fontSize: '9px', fontWeight: 800, background: '#00FF8820', color: '#00FF88', border: '1px solid #00FF8840', borderRadius: '4px', padding: '1px 5px', whiteSpace: 'nowrap' }}>
                        NUEVO
                      </span>
                    )}
                  </div>

                  {/* Rating */}
                  {agency.rating !== undefined && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
                      <span dangerouslySetInnerHTML={{ __html: renderStars(agency.rating) }} style={{ fontSize: '12px' }} />
                      <span style={{ fontSize: '11px', color: '#8892A4' }}>{agency.rating.toFixed(1)}</span>
                    </div>
                  )}

                  {/* Address */}
                  <p style={{ fontSize: '12px', color: '#8892A4', marginBottom: '4px' }}>{agency.address}</p>

                  {/* Hours */}
                  {agency.hours && (
                    <p style={{ fontSize: '11px', color: '#8892A4', marginBottom: '6px' }}>🕐 {agency.hours}</p>
                  )}

                  {/* Stats row */}
                  {agency.motosCount !== undefined && (
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ fontSize: '11px', background: 'rgba(0,255,136,0.1)', color: '#00FF88', padding: '2px 6px', borderRadius: '4px' }}>
                        {agency.motosCount} motos
                      </span>
                      {agency.newMotosToday !== undefined && agency.newMotosToday > 0 && (
                        <span style={{ fontSize: '11px', background: 'rgba(255,184,0,0.1)', color: '#FFB800', padding: '2px 6px', borderRadius: '4px' }}>
                          +{agency.newMotosToday} hoy
                        </span>
                      )}
                    </div>
                  )}

                  {/* Contact links */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {agency.phone && (
                      <a href={`tel:${agency.phone}`} style={{ fontSize: '11px', color: '#00FF88', textDecoration: 'none', display: 'block' }}>
                        📞 Llamar
                      </a>
                    )}
                    {agency.whatsapp && (
                      <a
                        href={`https://wa.me/${agency.whatsapp}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: '11px', color: '#25D366', textDecoration: 'none' }}
                      >
                        💬 WhatsApp
                      </a>
                    )}
                    {agency.url && (
                      <a
                        href={agency.url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: '11px', color: '#8892A4', textDecoration: 'none' }}
                      >
                        🌐 Web
                      </a>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}
