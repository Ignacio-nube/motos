-- Seed default scraping sources (idempotent)

INSERT INTO scraping_sources (nombre, url, tipo_parser)
SELECT 'Castillo', 'https://www.castillo.com.ar/rodados/motos', 'castillo'
WHERE NOT EXISTS (
  SELECT 1 FROM scraping_sources WHERE nombre = 'Castillo'
);

INSERT INTO scraping_sources (nombre, url, tipo_parser)
SELECT 'Mercado Libre Motos', 'https://api.mercadolibre.com/sites/MLA/search?category=MLA1763', 'mercadolibre'
WHERE NOT EXISTS (
  SELECT 1 FROM scraping_sources WHERE nombre = 'Mercado Libre Motos'
);
