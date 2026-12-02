import { revalidateTag } from "next/cache";
import { ETIQUETA } from "@/lib/storyblok-datos";

// El aviso de Storyblok cuando marketing publica algo.
//
// El contenido publicado se guarda una hora para que el sitio sea rápido y
// no dependa de que Storyblok conteste en cada visita. Esta ruta es la que
// hace que ese guardado no retrase a nadie: al publicar, Storyblok avisa
// aquí y el contenido se refresca al instante.
//
// Cómo se conecta, una sola vez:
//   1. En Vercel, agrega la variable STORYBLOK_WEBHOOK_SECRET con una
//      palabra larga e inventada (sirve cualquier cosa difícil de adivinar).
//   2. En Storyblok: Settings > Webhooks > New webhook.
//      Endpoint: https://TU-SITIO/api/revalidate?secreto=LA-MISMA-PALABRA
//      Eventos: Story published y Story unpublished.
//   3. Guarda y publica cualquier página para probarlo.
//
// El secreto es para que nadie de fuera pueda estar tirando el guardado a
// cada rato. Si no se configura, la ruta queda apagada: el sitio sigue
// funcionando y se refresca solo cada hora.
export async function POST(request) {
  const esperado = process.env.STORYBLOK_WEBHOOK_SECRET;
  if (!esperado) {
    return Response.json(
      { ok: false, error: "Falta STORYBLOK_WEBHOOK_SECRET en las variables de entorno." },
      { status: 501 },
    );
  }

  const { searchParams } = new URL(request.url);
  const recibido = searchParams.get("secreto") || request.headers.get("x-secreto");
  if (recibido !== esperado) {
    return Response.json({ ok: false, error: "Secreto incorrecto." }, { status: 401 });
  }

  // Storyblok manda qué historia cambió. Si lo dice, se refresca solo esa y
  // además la lista de rutas (por si la página es nueva y hay que meterla al
  // sitemap y al menú). Si no, se refresca todo.
  let aviso = null;
  try {
    aviso = await request.json();
  } catch {
    aviso = null;
  }

  const slug = typeof aviso?.full_slug === "string" ? aviso.full_slug : null;
  const refrescadas = [];

  if (slug) {
    revalidateTag(`storyblok:${slug}`);
    revalidateTag("storyblok:links");
    refrescadas.push(slug, "links");
  } else {
    revalidateTag(ETIQUETA);
    refrescadas.push("todo");
  }

  // La configuración (menú y pie de página) sale en todas las páginas, así
  // que se refresca siempre: si lo que cambió fue el menú, se tiene que ver
  // de inmediato en el sitio entero.
  revalidateTag("storyblok:configuracion");

  return Response.json({ ok: true, refrescadas, cuando: new Date().toISOString() });
}

// Para poder probar desde el navegador que la ruta existe
export async function GET() {
  return Response.json({
    ok: true,
    listo: Boolean(process.env.STORYBLOK_WEBHOOK_SECRET),
    nota: "Storyblok debe llamar esta ruta con POST y el secreto en ?secreto=",
  });
}
