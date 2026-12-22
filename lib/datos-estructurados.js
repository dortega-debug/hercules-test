import { sitio } from "@/lib/sitio";

// Datos estructurados (JSON-LD): la ficha de identidad del sitio, escrita
// en el formato que Google lee.
//
// Para qué sirve. Cuando alguien busca "compañía cervecera hércules", Google
// tiene que decidir cuál de todos los resultados es la casa oficial de la
// marca: este sitio, el almacén, la página de tours, la de facturación, el
// Facebook, el Instagram, TripAdvisor. Nada en el HTML normal se lo dice. Este
// bloque sí: declara el nombre, la dirección, el teléfono y —lo más
// importante— la lista de perfiles oficiales en "sameAs". Esa lista es la que
// amarra las redes sociales con este dominio y le permite a Google juntar todo
// en una sola entidad, que es lo que termina saliendo como panel a la derecha
// de los resultados.
//
// De dónde salen los datos. Todos de Storyblok, de la historia "config", la
// misma que llena el pie de página. Nada escrito a mano aquí: si marketing
// corrige el teléfono o agrega el TikTok, esto se corrige solo. Por eso
// tampoco hay que tocar código cuando cambien algo.
//
// Qué NO se incluye, a propósito:
//
//  - Los horarios. El campo "hours" de Storyblok es texto libre ("Lunes a
//    domingo de 12 a 11"), y openingHours pide un formato rígido
//    ("Mo-Su 12:00-23:00"). Adivinar la traducción saldría mal tarde o
//    temprano, y un dato estructurado mal formado es peor que no ponerlo:
//    Google lo marca como error en Search Console. Los horarios van en el
//    perfil de Google Business, que es donde de verdad se usan.
//
//  - La ciudad y el estado por separado. La dirección también es texto libre,
//    y partirla en calle / colonia / código postal con expresiones regulares
//    falla con cualquier dirección que no venga escrita como uno espera.
//    Se manda completa como streetAddress, que es válido.
//
// Se omite cualquier campo vacío: una ficha con "telephone": "" es peor que
// una sin teléfono.

const LIMPIO = (v) => (typeof v === "string" ? v.trim() : "");

// Ojo: cargarConfig() traduce los nombres de campo de Storyblok al español
// (address -> direccion, phone -> telefono...). Aquí se usan los traducidos,
// que son los que llegan al layout.

// Storyblok guarda los enlaces de redes a veces como texto pelón
// ("instagram.com/cchercules") y a veces completos. sameAs necesita
// direcciones absolutas o Google las ignora.
function absoluta(url) {
  const u = LIMPIO(url);
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  if (u.startsWith("//")) return `https:${u}`;
  return `https://${u.replace(/^\/+/, "")}`;
}

export function grafoDe(config = {}, lang = "es") {
  const base = sitio().replace(/\/$/, "");
  const nombre = "Compañía Cervecera Hércules";

  // Los perfiles oficiales. Este es el campo que más pesa para que Google
  // entienda que el Instagram y el Facebook son de esta misma marca.
  const perfiles = [config.instagram, config.facebook, config.tiktok]
    .map(absoluta)
    .filter(Boolean);

  const direccion = LIMPIO(config.direccion);
  const telefono = LIMPIO(config.telefono);
  const correo = LIMPIO(config.correo);
  const mapa = absoluta(config.mapa?.url || config.mapa?.cached_url);

  // Brewery es un tipo propio de schema.org y desciende de LocalBusiness, así
  // que sirve igual para la parte de negocio local y para la de organización.
  const cerveceria = {
    "@type": "Brewery",
    "@id": `${base}/#cerveceria`,
    name: nombre,
    url: base,
    logo: `${base}/logo.svg`,
    image: `${base}/logo.svg`,
    description:
      lang === "en"
        ? "Brewery, beer garden and hotel inside an 1846 textile factory in Querétaro, Mexico."
        : "Cervecería, jardín de cerveza y hotel en una fábrica textil de 1846 en Querétaro.",
  };

  if (direccion) {
    cerveceria.address = {
      "@type": "PostalAddress",
      streetAddress: direccion.replace(/\s*\n\s*/g, ", "),
      addressCountry: "MX",
    };
  }
  if (telefono) cerveceria.telephone = telefono;
  if (correo) cerveceria.email = correo;
  if (mapa) cerveceria.hasMap = mapa;
  if (perfiles.length) cerveceria.sameAs = perfiles;

  const web = {
    "@type": "WebSite",
    "@id": `${base}/#sitio`,
    url: base,
    name: nombre,
    inLanguage: lang === "en" ? "en-US" : "es-MX",
    publisher: { "@id": `${base}/#cerveceria` },
  };

  return { "@context": "https://schema.org", "@graph": [cerveceria, web] };
}

// JSON.stringify ya escapa casi todo, pero no "</", que dentro de un <script>
// cerraría la etiqueta antes de tiempo si algún texto de Storyblok lo trae.
export function comoTexto(grafo) {
  return JSON.stringify(grafo).replace(/</g, "\\u003c");
}
