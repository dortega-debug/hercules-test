import Carril from "./Carril";
import { tokenDeInstagram } from "@/lib/instagram-token";
import { urlDeMedios } from "@/lib/instagram-api";
import { proporcionDe } from "@/lib/formato";

// Las fotos de Instagram en vivo, arriba del pie de página en todo el sitio.
//
// Hay dos formas de conectarlo. Las dos se configuran con variables de
// entorno en Vercel, y la que esté puesta es la que se usa:
//
//   A) Behold (behold.so) — la recomendada
//      INSTAGRAM_FEED_URL=https://feeds.behold.so/XXXXXXXX
//      Behold se encarga del permiso con Instagram y, sobre todo, de
//      renovar el acceso solo. Tiene plan gratis.
//
//   B) La API de Instagram directo
//      INSTAGRAM_TOKEN=...
//      Se saca en developers.facebook.com, con la cuenta de Instagram en
//      modo profesional. Sirven las dos clases de token que da Meta hoy, y
//      cuál es se reconoce solo (ver lib/instagram-api.mjs):
//        · EAA... de Unified login, el de las apps nuevas. NO caduca.
//        · IGQ... de Instagram login, el de las apps viejas. Caduca a los
//          60 días y hay que renovarlo, o el carrusel se vacía sin avisar.
//
// Las fotos se piden una vez por hora, no en cada visita.
//
// Si no hay nada configurado —o si Instagram no contesta— la sección no
// desaparece: se queda el título y el botón para ir al perfil. Un hueco
// donde debía haber fotos parece un sitio roto; un botón, no.

const UNA_HORA = { next: { revalidate: 3600, tags: ["instagram"] } };

// Behold entrega las fotos ya listas y con varios tamaños
async function desdeBehold() {
  const url = process.env.INSTAGRAM_FEED_URL;
  if (!url) return null;
  try {
    const res = await fetch(url, UNA_HORA);
    if (!res.ok) {
      console.error(`[instagram] Behold contestó ${res.status}`);
      return null;
    }
    const feed = await res.json();
    const posts = (feed?.posts || [])
      .map((p) => ({
        id: p.id,
        img: p.sizes?.medium?.mediaUrl || p.sizes?.small?.mediaUrl || p.thumbnailUrl || p.mediaUrl,
        permalink: p.permalink,
        texto: (p.caption || "").split("\n")[0].slice(0, 120),
      }))
      .filter((p) => p.img);
    return { posts, usuario: feed?.username ? `@${feed.username}` : null };
  } catch (error) {
    console.error("[instagram] no se pudo leer el feed de Behold:", error?.message || error);
    return null;
  }
}

// La API de Instagram directo
async function desdeInstagram() {
  // No se lee la variable directo: si la tarea diaria ya renovó el permiso,
  // el bueno es el guardado, no el que se pegó a mano hace dos meses
  const token = await tokenDeInstagram();
  if (!token) return null;
  try {
    // El host y la ruta dependen de qué clase de token sea. Con uno de
    // Unified login además hay que averiguar antes el número de la cuenta,
    // porque ahí "/me" es el usuario de sistema y no la cuenta.
    const destino = await urlDeMedios(token, { opciones: UNA_HORA });
    if (!destino.url) {
      console.error(`[instagram] no se pudo resolver la cuenta: ${destino.motivo}`);
      return null;
    }

    const res = await fetch(destino.url, UNA_HORA);
    if (!res.ok) {
      console.error(
        `[instagram] la API contestó ${res.status}. ` +
          (destino.tipo === "instagram"
            ? "Si es 400 o 401, lo más probable es que el permiso haya caducado. " +
              "Revisa GET /api/instagram/refrescar para ver cuántos días le quedan."
            : "Este token no caduca, así que revisa más bien los permisos de la app " +
              "en el panel de Meta. Corre npm run instagram para el detalle."),
      );
      return null;
    }
    const datos = await res.json();
    const posts = (datos?.data || [])
      .map((p) => ({
        id: p.id,
        // Los videos no traen foto propia: se usa su miniatura
        img: p.media_type === "VIDEO" ? p.thumbnail_url : p.media_url,
        permalink: p.permalink,
        texto: (p.caption || "").split("\n")[0].slice(0, 120),
      }))
      .filter((p) => p.img);
    const usuario = datos?.data?.[0]?.username || destino.usuario;
    return { posts, usuario: usuario ? `@${usuario}` : null };
  } catch (error) {
    console.error("[instagram] no se pudo leer la API:", error?.message || error);
    return null;
  }
}

export default async function Instagram({ lang, perfil, proporcion, t }) {
  const feed = (await desdeBehold()) || (await desdeInstagram());
  const posts = feed?.posts || [];

  // El arroba sale del feed si vino; si no, de la propia dirección del perfil
  const delPerfil = String(perfil || "").match(/instagram\.com\/+([^/?#]+)/i)?.[1];
  const usuario = feed?.usuario || (delPerfil ? `@${delPerfil}` : null);
  const urlPerfil = perfil || (delPerfil ? `https://www.instagram.com/${delPerfil}/` : null);

  // Sin perfil capturado en Storyblok no hay nada que enseñar ni a dónde ir
  if (!posts.length && !urlPerfil) return null;

  const cabecera = (
    <>
      <h2 className="titulo-2">{t.instagram}</h2>
      {urlPerfil && (
        <a href={urlPerfil} target="_blank" rel="noopener noreferrer" className="enlace etiqueta">
          {usuario || t.verPerfil}
        </a>
      )}
    </>
  );

  // Todavía sin fotos: el título y el botón al perfil.
  //
  // Aquí no va el pb-0!: ese sirve cuando hay fotos, porque la pista cierra
  // contra el pie de página. Con solo un botón, sin aire abajo quedaba
  // pegado al pie.
  if (!posts.length) {
    return (
      <section className="seccion pb-10 md:pb-14" lang={lang}>
        <div className="contenedor">
          <div className="cabecera">{cabecera}</div>
          {/* El arroba ya va arriba, en la cabecera: aquí el botón dice qué
              hace, no repite el nombre de la cuenta. */}
          <a href={urlPerfil} target="_blank" rel="noopener noreferrer" className="boton bajo-cabecera">
            {t.verPerfil}
          </a>
        </div>
      </section>
    );
  }

  const flechas = lang === "en" ? ["Previous", "Next"] : ["Anterior", "Siguiente"];

  return (
    <section className="seccion pb-0!" lang={lang}>
      <Carril
        anchos="[&>*+*]:border-l"
        cabecera={cabecera}
        etiqueta={t.instagram}
        anterior={flechas[0]}
        siguiente={flechas[1]}
      >
        {posts.map((p) => (
          <a
            key={p.id}
            href={p.permalink}
            target="_blank"
            rel="noopener noreferrer"
            className="celda-tarjeta group block w-full shrink-0 snap-start sm:w-1/2 lg:w-1/4"
          >
            <img
              src={p.img}
              alt={p.texto || "Publicación de Instagram"}
              loading="lazy"
              // 4:5 por defecto, que es el vertical estándar de Instagram
              // hoy. Antes estaba clavado a cuadrado, y eso recortaba por
              // arriba y por abajo cada publicación vertical, que son casi
              // todas: se perdía parte del cartel o de la lata.
              //
              // No se respeta la proporción real de cada foto porque la
              // API no devuelve sus dimensiones; sin ellas, cada tarjeta
              // mediría distinto y el carrusel quedaría dentado. Una
              // proporción pareja, elegida desde Storyblok, es lo más
              // cercano a "que se vean como en Instagram".
              className={`pieza w-full object-cover transition-opacity duration-300 group-hover:opacity-85 ${proporcionDe(proporcion, "aspect-[4/5]")}`}
            />
          </a>
        ))}
      </Carril>
    </section>
  );
}
