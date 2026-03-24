-- Add tipo_parser column to scraping_sources so the detected parser type is
-- persisted alongside each source, avoiding re-detection on every page load.
ALTER TABLE public.scraping_sources
  ADD COLUMN IF NOT EXISTS tipo_parser text
    CHECK (tipo_parser IN ('tiendanube', 'vtex', 'mercadolibre', 'castillo', 'generic'));

-- Back-fill existing rows based on URL patterns that match detectParser() logic.
UPDATE public.scraping_sources SET tipo_parser = 'mercadolibre'
  WHERE url ILIKE '%mercadolibre.com%' OR url ILIKE '%api.mercadolibre%';

UPDATE public.scraping_sources SET tipo_parser = 'tiendanube'
  WHERE tipo_parser IS NULL
    AND (url ILIKE '%belvi.com.ar%' OR url ILIKE '%mitiendanube.com%');

UPDATE public.scraping_sources SET tipo_parser = 'vtex'
  WHERE tipo_parser IS NULL
    AND (
      url ILIKE '%maxihogar.com.ar%' OR
      url ILIKE '%cycles.com.ar%'    OR
      url ILIKE '%cyclemotorshopar%' OR
      url ILIKE '%vteximg%'          OR
      url ILIKE '%vtexassets%'
    );

UPDATE public.scraping_sources SET tipo_parser = 'generic'
  WHERE tipo_parser IS NULL;
