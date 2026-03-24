import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import * as cheerio from "https://esm.sh/cheerio@1.0.0-rc.12";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase variables");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // 1. Obtener la fuente de scraping de la DB
    const { data: sources, error: sourceError } = await supabase
      .from('scraping_sources')
      .select('*')
      .eq('nombre', 'Aspen Motos')
      .single();

    if (sourceError || !sources) {
      throw new Error("No se encontró la fuente Aspen Motos en la DB");
    }

    const url = sources.url;

    // 2. Fetch the HTML
    const response = await fetch(url);
    const html = await response.text();
    const $ = cheerio.load(html);

    const motos = [];

    // Parse logic for Aspen Motos
    // Usually WooCommerce class .product
    $('.product').each((i, el) => {
      const titulo = $(el).find('.woocommerce-loop-product__title').text().trim() || $(el).find('h2').text().trim();
      
      // Price extraction
      let precioText = $(el).find('.price .amount bdi').first().text().trim();
      if (!precioText) {
        precioText = $(el).find('.price .amount').first().text().trim();
      }
      
      let precio = 0;
      if (precioText) {
        // Remove currency symbols and dots/commas
        const cleaned = precioText.replace(/[^0-9,]/g, '').replace(',', '.');
        precio = parseFloat(cleaned) || 0;
      }

      // If price is missing or 0 but title exists, maybe skip or set 0
      if (!titulo) return;

      const imagen_url = $(el).find('img').attr('src') || $(el).find('img').attr('data-src') || '';
      const url_original = $(el).find('a').first().attr('href') || url;

      // Extract basic brand (first word usually)
      const marca = titulo.split(' ')[0] || 'Desconocida';

      motos.push({
        titulo,
        marca,
        precio,
        imagen_url,
        fuente: 'Aspen Motos',
        url_original,
        estado: 'Aprobada', // Publish directly or 'Pendiente'
        destacada: false,
      });
    });

    console.log(`Encontradas ${motos.length} motos`);

    // 3. Upsert into DB
    let inserted = 0;
    for (const moto of motos) {
      const { error: insertError } = await supabase
        .from('motos')
        .upsert(moto, { onConflict: 'url_original' });
        
      if (!insertError) inserted++;
    }

    // 4. Update last scraped time
    await supabase
      .from('scraping_sources')
      .update({ ultimo_scraping: new Date().toISOString() })
      .eq('id', sources.id);

    return new Response(
      JSON.stringify({ 
        message: "Scraping completado", 
        motos_encontradas: motos.length,
        motos_insertadas: inserted 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    console.error(error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});