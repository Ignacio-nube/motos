CREATE TABLE IF NOT EXISTS public.motos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo text NOT NULL,
  marca text,
  precio numeric,
  imagen_url text,
  fuente text,
  url_original text UNIQUE,
  estado text DEFAULT 'Pendiente',
  contacto_vendedor text,
  destacada boolean DEFAULT false,
  promocionada boolean DEFAULT false,
  detalles_extra jsonb,
  fecha_creacion timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.mensajes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  moto_id uuid REFERENCES public.motos(id) ON DELETE CASCADE,
  nombre_interesado text NOT NULL,
  contacto_interesado text NOT NULL,
  mensaje text NOT NULL,
  estado_lectura boolean DEFAULT false,
  fecha_envio timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.scraping_sources (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre text UNIQUE NOT NULL,
  url text NOT NULL,
  ultimo_scraping timestamp with time zone
);

INSERT INTO public.scraping_sources (nombre, url) VALUES ('Aspen Motos', 'https://aspenmotos.com/categoria-producto/motos/') ON CONFLICT (nombre) DO NOTHING;

-- Enable RLS
ALTER TABLE public.motos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensajes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scraping_sources ENABLE ROW LEVEL SECURITY;

-- Create Policies (Simplified for development, allowing anon read/insert)
CREATE POLICY "Enable read access for all users" ON public.motos FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.motos FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.motos FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.motos FOR DELETE USING (true);

CREATE POLICY "Enable read access for all users" ON public.mensajes FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.mensajes FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.mensajes FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.mensajes FOR DELETE USING (true);

CREATE POLICY "Enable read access for all users" ON public.scraping_sources FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.scraping_sources FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON public.scraping_sources FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON public.scraping_sources FOR DELETE USING (true);
