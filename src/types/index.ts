export interface Moto {
  id: string
  titulo: string
  marca?: string
  modelo?: string
  tipo_moto?: string // scooter, naked, enduro, etc.
  precio: number
  imagen_url: string
  fuente: string
  url_original?: string
  estado: 'Aprobada' | 'Pendiente' | 'Rechazada' | 'Vendida'
  contacto_vendedor?: string
  
  // Nativos
  anio?: number
  kilometraje?: number
  cilindrada?: string
  descripcion?: string
  vistas?: number
  
  destacada?: boolean
  promocionada?: boolean
  fecha_creacion: string
}

export interface Mensaje {
  id: string
  moto_id: string
  nombre_interesado: string
  contacto_interesado: string
  mensaje: string
  fecha_envio: string
  estado_lectura: boolean
}

export type ParserType = 'tiendanube' | 'vtex' | 'castillo' | 'mercadolibre' | 'generic'

export interface ScrapingSource {
  id: string
  nombre: string
  url: string
  ultimo_scraping?: string
  tipo_parser?: ParserType
}
