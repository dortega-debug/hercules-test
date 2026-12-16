// Aplica SOLO los cambios de estructura nuevos, sin pisar el contenido.
//
// Para qué sirve: "npm run seed:pagina" reemplaza la página entera con la
// copia local, y con ella todos los textos que marketing haya escrito en
// Storyblok. Este script hace lo contrario: toma la página que ya está en
// Storyblok y le cambia únicamente lo que hace falta.
//
// Qué toca, y nada más:
//   Cervecería
//     1. El carrusel de fotos pasa a Galería (las mismas fotos, con fundido)
//     2. "Dónde encontrarnos" pasa de lista de texto a muro de logos
//     3. Les pone el ancla a las cuatro secciones, si está vacía
//     4. Deja Tours antes de Dónde encontrarnos, y el cierre al final
//     5. Le pone a cada familia el tratamiento que pidió el cliente y las
//        ordena; crea Cask Ale si falta, y le da fotos o tarjetas de muestra
//        a toda franja que esté vacía (sin eso, el modo no se ve)
//     6. Convierte "Otras bebidas fermentadas" en Sidra y Súper Tónico
//     7. Renombra los grupos del muro: Nuestros venues / Aliados comerciales
//     8. Pone fotos en la portada, para que se funda como el resto del sitio
//     9. Agrega Tradición cervecera (maqueta con lorem ipsum)
//
//   Cartelera
//    10. Eventos especiales -> flyers con ventana de detalle
//    11. Lo semanal -> agenda fija de los siete días, y delante de los flyers
//
//   Configuración
//    12. Sublinks nuevos de Cervecería y los rótulos en inglés que estaban mal
//
//   Venues
//    13. Agrega una galería después de la portada
//    14. Le pone a cada venue su color y su acomodo, SOLO si están vacíos
//    15. Quita la fila de Capacidad: quedan Horario y Dirección
//
// Qué NO toca: ningún otro bloque, ningún texto, ninguna foto. Las fotos de
// las galerías salen de las que YA están en Storyblok, así que no sube ni
// cambia ninguna.
//
// Se puede correr dos veces sin miedo: lo que ya está hecho lo salta.
//
// Uso:  npm run aplicar            (solo muestra lo que haría)
//       npm run aplicar -- --si    (lo guarda)

import fs from "node:fs";

const TOKEN = process.env.STORYBLOK_PERSONAL_TOKEN;
const ESPACIO = process.env.STORYBLOK_SPACE_ID;
const REGION = (process.env.STORYBLOK_REGION || "eu").toLowerCase();

const HOSTS = {
  eu: "https://mapi.storyblok.com",
  us: "https://api-us.storyblok.com",
  ca: "https://api-ca.storyblok.com",
  ap: "https://api-ap.storyblok.com",
  cn: "https://app.storyblokchina.cn",
};

if (!TOKEN || !ESPACIO) {
  console.error("Falta STORYBLOK_PERSONAL_TOKEN o STORYBLOK_SPACE_ID en .env.local");
  process.exit(1);
}
if (!process.env.STORYBLOK_MANAGEMENT_HOST && !HOSTS[REGION]) {
  console.error(`Región desconocida "${REGION}". Usa: ${Object.keys(HOSTS).join(", ")}`);
  process.exit(1);
}

// El host se puede sobrescribir para poder probar el script contra un
// servidor de mentiras, sin tocar el Storyblok de verdad.
const HOST = process.env.STORYBLOK_MANAGEMENT_HOST || HOSTS[REGION];
const BASE = `${HOST}/v1/spaces/${ESPACIO}`;
const guardar = process.argv.includes("--si");
const uid = () => crypto.randomUUID();

async function api(metodo, ruta, cuerpo) {
  const res = await fetch(BASE + ruta, {
    method: metodo,
    headers: { Authorization: TOKEN, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!res.ok) {
    // El 401 pasó de ser raro a ser lo normal: Storyblok revocó los tokens
    // viejos sin alcances el 7 de diciembre de 2026. Un rastro de pila no le
    // dice eso a nadie, así que aquí se explica y se sale.
    if (res.status === 401 || res.status === 403) {
      console.error("");
      console.error(`  Storyblok rechazó el token (${res.status}).`);
      console.error("");
      console.error("  Casi siempre es esto: los tokens personales viejos, los que no");
      console.error("  empiezan con \"sb_pat_\", se revocaron el 7 de diciembre de 2026.");
      console.error("");
      console.error("  Saca uno nuevo en Storyblok > My account > Personal access tokens,");
      console.error("  con permisos de Spaces (lectura), Stories (escritura) y Components");
      console.error("  (escritura), y pégalo en .env.local.");
      console.error("");
      console.error(`  (El tuyo empieza con "${String(TOKEN).slice(0, 7)}…")`);
      console.error("");
      console.error("  NO se escribió nada en Storyblok.");
      process.exit(1);
    }
    throw new Error(`${metodo} ${ruta} → ${res.status} ${await res.text()}`);
  }
  return res.json();
}

let yaEnseneLaLista = false;

async function traer(slug, callado = false) {
  const { stories = [] } = await api("GET", `/stories/?with_slug=${slug}`);
  if (!stories[0]) {
    // "No existe" a secas no ayuda: casi siempre la página SÍ está, pero con
    // otro nombre corto o dentro de una carpeta. Se enseña lo que hay para
    // que se vea de una.
    if (callado) return null;
    try {
      const { stories: todas = [] } = await api("GET", "/stories/?per_page=100");
      const nombres = todas
        .filter((x) => !x.is_folder)
        .map((x) => x.full_slug)
        .sort();
      if (nombres.length) {
        // La lista entera una sola vez: si faltan cuatro páginas, repetirla
        // cuatro veces solo tapa lo que importa.
        if (!yaEnseneLaLista) {
          console.log(`\n   Páginas que sí hay en el espacio (${nombres.length}):`);
          console.log("     " + nombres.join("  ·  "));
          yaEnseneLaLista = true;
        }
        console.log(`   No hay ninguna con el nombre corto "${slug}".`);
        console.log(`   Si una de las de arriba es esa página, cámbiale el nombre corto`);
        console.log(`   a "${slug}" en Storyblok, o dime cuál es y ajusto el script.`);
      }
    } catch {
      // si ni eso se puede, no pasa nada: se sigue con el aviso de siempre
    }
    return null;
  }
  const { story } = await api("GET", `/stories/${stories[0].id}`);
  return story;
}

const ml = (u) => ({ id: "", url: u, linktype: "url", fieldtype: "multilink", cached_url: u });
const archivo = (ruta, alt = "") => ({
  id: null, alt, name: "", focus: "", title: "", filename: ruta, fieldtype: "asset",
});

// Los logos de Hércules. Se sirven desde el propio sitio, no se suben a
// Storyblok: así no aparecen duplicados en la biblioteca de medios.
const MARCAS = [
  ["Jardín Hércules", "jardin.svg", "/venues#jardin"],
  ["Almacén Hércules", "almacen.svg", "/venues#almacen"],
  ["Taberna Hércules", "taberna.svg", "/venues#taberna"],
  ["Lagerbar", "lagerbar.svg", "/venues#lagerbar"],
  ["Tienda de Cerveza Hércules", "tienda-cerveza.svg", "/venues#tienda-de-cerveza"],
  ["Buenavista", "buenavista.svg", "/venues#buenavista"],
  ["Hotel Hércules", "hotel.svg", "https://hotelhercules.com/queretaro"],
  ["Compañía Cervecera Hércules", "cerveceria.svg", "/cerveceria"],
];

const ANCLAS = {
  "Quiénes somos": "quienes-somos",
  "Nuestras cervezas": "nuestras-cervezas",
  "Dónde encontrarnos": "donde-encontrarnos",
  Tours: "tours",
};

// Saca todas las fotos de un bloque, vengan de donde vengan
function fotosDe(nodo, salida = []) {
  if (Array.isArray(nodo)) nodo.forEach((n) => fotosDe(n, salida));
  else if (nodo && typeof nodo === "object") {
    if (typeof nodo.filename === "string" && nodo.filename) salida.push(nodo);
    else Object.values(nodo).forEach((v) => fotosDe(v, salida));
  }
  return salida;
}

const cambios = [];
const apunta = (txt) => {
  cambios.push(txt);
  console.log("   " + txt);
};

// ───────────────────────────── Cervecería ─────────────────────────────
async function cerveceria() {
  const story = await traer("cerveceria");
  if (!story) return console.log("Cervecería: no existe en Storyblok, se salta.");
  console.log("\nCervecería");
  const body = story.content?.body;
  if (!Array.isArray(body)) return console.log("   (sin cuerpo, se salta)");
  let tocado = false;

  // 1. El carrusel pasa a galería, con sus mismas fotos
  const i = body.findIndex((b) => b.component === "carousel");
  if (i >= 0) {
    const viejo = body[i];
    const fotos = fotosDe(viejo.items || []);
    body[i] = {
      _uid: viejo._uid,
      component: "galeria",
      anchor: viejo.anchor || "",
      title: viejo.title || "",
      intro: viejo.intro || "",
      ratio: "16:9",
      images: fotos,
    };
    for (const k of Object.keys(viejo)) if (k.includes("__i18n__")) body[i][k] = viejo[k];
    apunta(`carrusel "${viejo.title || "(sin título)"}" -> galería, con sus ${fotos.length} fotos`);
    tocado = true;
  } else if (body.some((b) => b.component === "galeria")) {
    console.log("   la galería ya estaba puesta");
  }

  // 2. "Dónde encontrarnos" pasa a muro de logos
  const j = body.findIndex(
    (b) => b.component !== "logos" && (b.anchor === "donde-encontrarnos" || /d[óo]nde encontrarnos|where to find/i.test(b.title || "")),
  );
  if (j >= 0) {
    const viejo = body[j];
    body[j] = {
      _uid: viejo._uid,
      component: "logos",
      anchor: "donde-encontrarnos",
      title: viejo.title || "Dónde encontrarnos",
      text: viejo.intro || viejo.text || "",
      link_label: viejo.link_label || "",
      link: viejo.link || ml(""),
      items: MARCAS.map(([nombre, svg, url]) => ({
        _uid: uid(), component: "logo_item", name: nombre,
        image: archivo(`/logos/${svg}`, nombre), link: ml(url),
      })),
    };
    for (const k of Object.keys(viejo)) if (k.includes("__i18n__")) body[j][k] = viejo[k];
    apunta(`"${viejo.title || "Dónde encontrarnos"}" -> muro con ${MARCAS.length} logos`);
    tocado = true;
  } else if (body.some((b) => b.component === "logos")) {
    console.log("   el muro de logos ya estaba puesto");
  }

  // 3. Las anclas, solo si están vacías
  for (const b of body) {
    const destino = ANCLAS[(b.title || "").trim()];
    if (destino && !b.anchor?.trim()) {
      b.anchor = destino;
      apunta(`ancla "${destino}" en "${b.title}"`);
      tocado = true;
    }
  }

  // 4. Tours antes de Dónde encontrarnos, y el cierre al final
  const pos = (f) => body.findIndex(f);
  const t = pos((b) => b.anchor === "tours");
  const d = pos((b) => b.anchor === "donde-encontrarnos");
  if (t >= 0 && d >= 0 && t > d) {
    const [tours] = body.splice(t, 1);
    body.splice(body.findIndex((b) => b.anchor === "donde-encontrarnos"), 0, tours);
    apunta("Tours movido antes de Dónde encontrarnos");
    tocado = true;
  }
  const c = pos((b) => b.component === "cta");
  if (c >= 0 && c !== body.length - 1) {
    body.push(...body.splice(c, 1));
    apunta("el bloque de cierre movido al final");
    tocado = true;
  }

  if (portadaConFotos(body)) tocado = true;
  if (tradicionCervecera(body)) tocado = true;
  if (familiasConSuTratamiento(body)) tocado = true;
  if (bebidasFermentadas(body)) tocado = true;
  if (franjasConMaterial(body)) tocado = true;
  if (gruposDeLogos(body)) tocado = true;

  if (!tocado) return console.log("   ya estaba todo aplicado, no hay nada que hacer");
  await escribir(story);
}

// Qué va arriba de cada familia, y en qué orden van las familias.
//
//   "fotos"    = franja de fotos sueltas a lo ancho
//   "tarjetas" = fotos con su título y su texto debajo
//
// Esto sí pisa lo que haya: es la lista que dictó el cliente, no un hueco
// que rellenar. El ensayo lo dice renglón por renglón antes de guardar.
const TRATAMIENTO = [
  ["linea", "fotos"],
  ["temporada", "fotos"],
  ["lager", "tarjetas"],
  ["salvajes", "tarjetas"],
  ["hefe", "fotos"],
  ["cask", "tarjetas"],
];

// Reparte las fotos que YA están en la página, sin repetir hasta agotarlas.
// Sirve para que las franjas nuevas tengan con qué dibujarse sin subir nada.
function repartidorDeFotos(body) {
  // Solo fotos de verdad. "fotosDe" recoge cualquier cosa con nombre de
  // archivo, y en esta página eso incluye los logos de los venues y las
  // latas de las cervezas: dibujos con fondo transparente que, estirados en
  // un marco de 4:3, se ven como un error.
  const esFoto = (f) => {
    const n = String(f.filename || "").toLowerCase();
    if (n.endsWith(".svg")) return false;
    return !/\/(logos?|cervezas|redes|iconos?)\//.test(n);
  };

  const pozo = [];
  for (const foto of fotosDe(body)) {
    if (!esFoto(foto)) continue;
    if (!pozo.some((f) => f.filename === foto.filename)) pozo.push(foto);
  }
  let i = 0;
  return {
    hay: pozo.length,
    una: () => (pozo.length ? pozo[i++ % pozo.length] : null),
    varias: (n) => Array.from({ length: n }, () => (pozo.length ? pozo[i++ % pozo.length] : null)).filter(Boolean),
  };
}

// Tarjetas de muestra: rótulos que valen para cualquier familia y textos
// marcados como ejemplo, para que se note que falta escribirlos.
const RANURAS = ["El proceso", "La casa", "En la copa"];

function tarjetasDeMuestra(reparte) {
  return RANURAS.map((etiqueta) => ({
    _uid: uid(),
    component: "tarjeta_foto",
    label: etiqueta,
    label__i18n__en: etiqueta,
    title: "Título de ejemplo",
    title__i18n__en: "Sample title",
    text: "Texto de ejemplo: dos renglones sobre esta parte.",
    text__i18n__en: "Sample text: a couple of lines about this.",
    ...(reparte.hay ? { image: reparte.una() } : {}),
  }));
}

// Que toda franja tenga con qué dibujarse.
//
// Esto es lo que faltaba: decirle a una familia CÓMO presentarse no sirve de
// nada si no tiene CON QUÉ. La franja de arriba solo aparece cuando hay
// tarjetas o fotos de verdad, así que una familia con el modo puesto y los
// campos vacíos se ve exactamente igual que antes — que es justo lo que
// pasó la primera vez.
//
// Recorre TODAS las familias de la página, estén en la sección de cervezas o
// en la de otras bebidas, y rellena solo lo que esté vacío. Una familia a la
// que ya le pusieron sus fotos no se toca.
function franjasConMaterial(body) {
  const familias = [];
  const buscar = (n) => {
    if (Array.isArray(n)) return n.forEach(buscar);
    if (!n || typeof n !== "object") return;
    if (n.component === "beer_family") familias.push(n);
    Object.values(n).forEach(buscar);
  };
  buscar(body);

  const reparte = repartidorDeFotos(body);
  let tocado = false;

  for (const f of familias) {
    const nombre = f.name || f.family || "familia";

    if (f.top === "fotos" && !(f.images || []).filter((x) => x?.filename).length) {
      if (!reparte.hay) {
        console.log(`   ${nombre}: no hay fotos en la página de dónde sacar la franja;`);
        console.log(`      sube fotos al campo "Fotos" de esta familia en Storyblok.`);
      } else {
        f.images = reparte.varias(4);
        apunta(`${nombre}: 4 fotos de muestra, de las que ya están en la página`);
        tocado = true;
      }
    }

    if (f.top === "tarjetas" && !(f.cards || []).filter(Boolean).length) {
      f.cards = tarjetasDeMuestra(reparte);
      apunta(`${nombre}: 3 tarjetas de muestra para que la franja se vea`);
      tocado = true;
    }
  }

  if (!tocado) console.log("   todas las franjas ya tienen con qué dibujarse");
  return tocado;
}

function familiasConSuTratamiento(body) {
  const sec = body.find((b) => b.component === "beer_families" && b.anchor !== "fermentadas");
  if (!sec || !Array.isArray(sec.items)) {
    console.log("   no encontré la sección de familias, se salta");
    return false;
  }

  let tocado = false;
  const porClave = Object.fromEntries(sec.items.map((f) => [f.family, f]));

  // Cask Ale puede no existir todavía
  if (!porClave.cask) {
    porClave.cask = {
      _uid: uid(), component: "beer_family", family: "cask", anchor: "cask",
      name: "Cask Ale", name__i18n__en: "Cask Ale",
      text: "", text__i18n__en: "", link_label: "", link: ml(""),
      top: "", cards: [], images: [],
    };
    sec.items.push(porClave.cask);
    apunta("familia nueva: Cask Ale");
    tocado = true;
  }

  for (const [clave, modo] of TRATAMIENTO) {
    const f = porClave[clave];
    if (!f) continue;

    if (f.top !== modo) {
      apunta(`${f.name || clave}: arriba va "${modo === "fotos" ? "carrusel de fotos" : "tarjetas con pie de info"}"`);
      f.top = modo;
      tocado = true;
    }

  }

  // el orden que dictaron; las familias que no estén en la lista van al final
  const ordenadas = [
    ...TRATAMIENTO.map(([c]) => porClave[c]).filter(Boolean),
    ...sec.items.filter((f) => !TRATAMIENTO.some(([c]) => c === f.family)),
  ];
  if (ordenadas.some((f, i) => f !== sec.items[i])) {
    sec.items = ordenadas;
    apunta("familias reordenadas: " + TRATAMIENTO.map(([c]) => c).join(" → "));
    tocado = true;
  }

  return tocado;
}

// "Otras bebidas fermentadas" pasa de ser un carrusel de tarjetas suelto a
// dos bebidas con el mismo motor que las familias: cada una con su franja de
// arriba, su color y su carrusel de productos.
//
// Las tarjetas que ya estuvieran escritas no se tiran: se reparten a la
// bebida que les toca por su título. Si la sección ya está convertida, no
// hace nada.
function bebidasFermentadas(body) {
  // Si ya está convertida, no hay nada que hacer
  if (body.some((b) => b.component === "beer_families" && b.anchor === "fermentadas")) {
    console.log("   las bebidas fermentadas ya estaban puestas");
    return false;
  }

  // Puede no existir en absoluto —es el caso de un espacio que nunca la tuvo—
  // y entonces se crea de cero, delante de Tours si lo hay. Antes esto se
  // saltaba en silencio y la sección no aparecía nunca.
  const i = body.findIndex((b) => b.component === "tarjetas" && b.anchor === "fermentadas");
  const viejo = i >= 0 ? body[i] : null;
  const tarjetas = ((viejo?.items) || []).filter(Boolean);
  const suyas = (re) => tarjetas.filter((t) => re.test(`${t.title || ""} ${t.label || ""}`));
  const deSidra = suyas(/sidra/i);
  const deTonico = suyas(/t[oó]nico/i);
  // Lo que no se parezca a ninguna de las dos se guarda con la sidra antes
  // que perderse. El Súper Tónico arranca con franja de fotos, así que sus
  // tarjetas no se ven, pero quedan guardadas por si las quieren después.
  const sueltas = tarjetas.filter((t) => !deSidra.includes(t) && !deTonico.includes(t));

  const bebida = (family, anchor, name, top, cards) => ({
    _uid: uid(), component: "beer_family", family, anchor, name, name__i18n__en: name,
    text: "", text__i18n__en: "", link_label: "", link: ml(""), color: "",
    top, cards, images: [],
  });

  const seccion = {
    _uid: uid(), component: "beer_families", anchor: "fermentadas",
    title: viejo?.title || "Otras bebidas fermentadas",
    title__i18n__en: viejo?.title__i18n__en || "Other fermented drinks",
    intro: viejo?.intro || "", intro__i18n__en: viejo?.intro__i18n__en || "",
    button_label: "", button_label__i18n__en: "", button_link: ml(""),
    legend: [],
    items: [
      bebida("sidra", "sidra", "Sidra Maravilla", "tarjetas", [...deSidra, ...sueltas]),
      bebida("tonico", "super-tonico", "Súper Tónico", "fotos", deTonico),
    ],
  };

  if (viejo) {
    body.splice(i, 1, seccion);
    apunta(`bebidas fermentadas -> Sidra y Súper Tónico, conservando las ${tarjetas.length} tarjeta(s) ya escritas`);
  } else {
    // delante de Tours, o al final si no hay
    const tours = body.findIndex((b) => /tour/i.test(b.anchor || b.title || ""));
    body.splice(tours >= 0 ? tours : body.length, 0, seccion);
    apunta("sección nueva: Otras bebidas fermentadas, con Sidra Maravilla y Súper Tónico");
  }
  return true;
}

// Los dos grupos del muro de logos. Solo renombra los que sigan con el
// nombre viejo o estén vacíos: uno que hayan rebautizado ellos se respeta.
const GRUPOS = [
  { nuevo: "Nuestros venues", nuevoEn: "Our venues", viejos: ["", "Querétaro y CDMX"] },
  { nuevo: "Aliados comerciales", nuevoEn: "Retail partners", viejos: ["", "Resto de la república"] },
];

// Los logos de Hércules, para separarlos de los aliados comerciales. Se
// compara sin acentos y en minúsculas, así que da igual cómo los escribieron.
const NUESTROS = ["jardin", "almacen", "taberna", "lagerbar", "tienda", "buenavista", "hotel", "hercules", "salon", "barra"];

function gruposDeLogos(body) {
  const muro = body.find((b) => b.component === "logos");
  if (!muro) {
    console.log("   no hay muro de logos en esta página");
    return false;
  }

  // Si el muro está plano —todos los logos en una sola lista— se parte en
  // los dos grupos. Antes esto se saltaba, y las dos pestañas no iban a
  // existir nunca. Los logos son los mismos, solo se reparten.
  if (!Array.isArray(muro.groups) || !muro.groups.length) {
    const sueltos = (muro.items || []).filter(Boolean);
    if (!sueltos.length) {
      console.log("   el muro de logos está vacío, no hay qué agrupar");
      return false;
    }
    const sinAcento = (x) =>
      String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const esNuestro = (l) => NUESTROS.some((n) => sinAcento(l.name).includes(n));
    const mios = sueltos.filter(esNuestro);
    const otros = sueltos.filter((l) => !esNuestro(l));

    muro.groups = [
      { _uid: uid(), component: "logo_grupo", label: "Nuestros venues", label__i18n__en: "Our venues", items: mios },
      { _uid: uid(), component: "logo_grupo", label: "Aliados comerciales", label__i18n__en: "Retail partners", items: otros },
    ].filter((g) => g.items.length);

    // Los sueltos se dejan quietos: el componente enseña los grupos cuando
    // los hay, así que no se pierde nada y se puede deshacer en Storyblok.
    apunta(`muro de logos repartido: ${mios.length} en "Nuestros venues", ${otros.length} en "Aliados comerciales"`);
    return true;
  }

  let tocado = false;
  muro.groups.forEach((g, i) => {
    const plan = GRUPOS[i];
    if (!plan) return;
    const actual = (g.label || "").trim();
    if (actual === plan.nuevo) return;
    if (!plan.viejos.includes(actual)) {
      console.log(`   grupo ${i + 1} se llama "${actual}", lo dejo como está`);
      return;
    }
    g.label = plan.nuevo;
    g.label__i18n__en = plan.nuevoEn;
    apunta(`grupo ${i + 1} del muro -> "${plan.nuevo}"`);
    tocado = true;
  });
  return tocado;
}

// La portada de la página: con varias fotos se funde sola, como el resto
// del sitio. Solo se las pone si el campo está vacío; la foto que ya estaba
// se queda de primera, así que nadie pierde la que eligió.
function portadaConFotos(body) {
  const hero = body.find((b) => b.component === "hero");
  if (!hero) return false;
  if ((hero.images || []).filter((f) => f?.filename).length) {
    console.log("   la portada ya tiene sus fotos");
    return false;
  }
  if (!hero.image?.filename) {
    console.log("   la portada no tiene ninguna foto todavía, se salta");
    return false;
  }
  // la suya primero; las otras salen de la galería de la misma página
  const galeria = body.find((b) => b.component === "galeria");
  const otras = (galeria?.images || []).filter((f) => f?.filename && f.filename !== hero.image.filename).slice(0, 2);
  if (!otras.length) {
    console.log("   no hay de dónde sacar más fotos para la portada, se queda con una");
    return false;
  }
  hero.images = [hero.image, ...otras];
  apunta(`portada: ${hero.images.length} fotos en fundido (la que ya estaba va primero)`);
  return true;
}

// La sección de Tradición cervecera, antes de Nuestras cervezas. El texto va
// en lorem ipsum a propósito: es una maqueta, y así se nota qué falta
// escribir. Si ya existe, no se toca nada.
const LOREM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.\n\nDuis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.";
const LOREM_CORTO = "Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do eiusmod.";
const LOREM_TARJETA = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

function tradicionCervecera(body) {
  if (body.some((b) => b.anchor === "tradicion")) {
    console.log("   Tradición cervecera ya estaba puesta");
    return false;
  }
  const galeria = body.find((b) => b.component === "galeria");
  const fotos = (galeria?.images || []).filter((f) => f?.filename);
  const tarjeta = (k, label, titulo) => ({
    _uid: uid(), component: "tarjeta_foto",
    label, label__i18n__en: label, title: titulo, title__i18n__en: titulo,
    text: LOREM_TARJETA, text__i18n__en: LOREM_TARJETA,
    ...(fotos[k] ? { image: fotos[k] } : {}),
  });

  const i = body.findIndex((b) => b.component === "beer_families" && b.anchor !== "fermentadas");
  body.splice(i < 0 ? body.length : i, 0, {
    _uid: uid(), component: "tarjetas", anchor: "tradicion",
    title: "Tradición cervecera", title__i18n__en: "Brewing tradition",
    intro: LOREM_CORTO, intro__i18n__en: LOREM_CORTO,
    text: LOREM, text__i18n__en: LOREM,
    items: [tarjeta(0, "El equipo", "Lager Apparatus"), tarjeta(1, "La casa", "CSH"), tarjeta(2, "El barril", "Cask")],
    button_label: "", button_label__i18n__en: "", button_link: ml(""),
    link_label: "", link_label__i18n__en: "", link: ml(""),
  });
  apunta("sección nueva: Tradición cervecera (maqueta con lorem ipsum), antes de Nuestras cervezas");
  return true;
}

// ─────────────────────────────── Cartelera ───────────────────────────────
//
// Dos cambios de forma, sin tocar un solo evento:
//
//   · Los eventos especiales pasan a flyers: manda el cartel y el detalle
//     se abre encima, con su botón de boletos cuando lo haya.
//   · Lo que se repite cada semana deja de ser un carrusel y pasa a ser una
//     agenda fija, con los siete días a la vista.
//
// Los eventos son los mismos de siempre: solo se les marca el día de la
// semana para que la agenda los pueda ordenar sin depender de cómo esté
// escrito, y la sección se queda delante, como pidió el cliente.
const DIA_CLAVE = {
  lunes: "lun", martes: "mar", miercoles: "mie", jueves: "jue",
  viernes: "vie", sabado: "sab", domingo: "dom",
  monday: "lun", tuesday: "mar", wednesday: "mie", thursday: "jue",
  friday: "vie", saturday: "sab", sunday: "dom",
};

const sinAcentos = (s) =>
  String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// ─────────────────────────── Crear la Cartelera ───────────────────────────
//
// En este espacio la Cartelera no existe: el menú la enlaza y el sitio la
// pide, pero no hay historia con el nombre corto "cartelera". Crearla a
// mano en Storyblok deja una página vacía, y armar los siete días y las
// tarjetas de evento bloque por bloque son como diez bloques a dedo.
//
// Así que la crea el script, con la estructura completa y textos de
// ejemplo marcados como tales, para que solo haya que reescribirlos.
//
// Tres cosas que esta función NO hace, a propósito:
//   · No sube ninguna foto. Reparte las que ya están en el espacio, igual
//     que las franjas de las familias.
//   · No toca nada si la página ya existe: ahí manda cartelera() de abajo.
//   · No publica. Queda en borrador para que alguien la revise y le dé
//     Publish, que es lo que pidieron.

const DIAS_MUESTRA = [
  { clave: "lun", es: "Lunes",     en: "Monday" },
  { clave: "mar", es: "Martes",    en: "Tuesday" },
  { clave: "mie", es: "Miércoles", en: "Wednesday" },
  { clave: "jue", es: "Jueves",    en: "Thursday" },
  { clave: "vie", es: "Viernes",   en: "Friday" },
  { clave: "sab", es: "Sábado",    en: "Saturday" },
  { clave: "dom", es: "Domingo",   en: "Sunday" },
];

// El pozo de fotos sale de otra página del espacio, porque la Cartelera
// todavía no tiene ninguna de dónde sacarlas.
async function fotosPrestadas() {
  for (const slug of ["home", "venues", "cerveceria"]) {
    const otra = await traer(slug, true);
    if (!otra?.content?.body) continue;
    const reparte = repartidorDeFotos(otra.content.body);
    if (reparte.hay) return { reparte, de: slug };
  }
  return { reparte: repartidorDeFotos([]), de: null };
}

// ──────────────── Páginas de preguntas, términos y privacidad ────────────────
//
// Marketing pidió poder escribir esto desde Storyblok. Hoy no pueden: en
// Configuración solo hay un campo de enlace para cada una, así que lo único
// que se puede hacer es apuntar a algo de fuera. Lo que falta no es un
// campo: son las páginas, que nunca se crearon en su espacio.
//
// Existen armadas en el repositorio, con su portada y su cuerpo de texto.
// Esto las crea tal cual y luego deja los enlaces de Configuración
// apuntando a ellas, para que el pie de página las encuentre solo.
//
// Como todo en este script: si ya existen, no las toca.

const PAGINAS_SUELTAS = [
  { slug: "preguntas-frecuentes", nombre: "Preguntas frecuentes", campo: "faq_link" },
  { slug: "terminos-y-condiciones", nombre: "Términos y condiciones", campo: "terms_link" },
  { slug: "politica-de-privacidad", nombre: "Aviso de privacidad", campo: "privacy_link" },
  { slug: "facturacion", nombre: "Facturación", campo: "billing_link" },
];

// Cada bloque necesita un identificador propio en el espacio de destino.
// Copiar los del repositorio provocaría choques el día que dos páginas
// compartan uno.
function conUidsNuevos(nodo) {
  if (Array.isArray(nodo)) return nodo.map(conUidsNuevos);
  if (!nodo || typeof nodo !== "object") return nodo;
  const salida = {};
  for (const [clave, valor] of Object.entries(nodo)) {
    salida[clave] = clave === "_uid" ? uid() : conUidsNuevos(valor);
  }
  return salida;
}

// Las fotos del repositorio son rutas locales ("/fotos/algo.jpg") que en
// Storyblok no existen. Se cambian por alguna que YA esté en su espacio, o
// se dejan vacías. Nunca se sube nada: ésa es la regla de siempre.
function sinFotosLocales(nodo, reparte) {
  if (Array.isArray(nodo)) return nodo.map((n) => sinFotosLocales(n, reparte));
  if (!nodo || typeof nodo !== "object") return nodo;

  const local =
    typeof nodo.filename === "string" && nodo.filename.startsWith("/");
  if (local) return reparte.hay ? reparte.una() : { ...nodo, filename: "" };

  const salida = {};
  for (const [clave, valor] of Object.entries(nodo)) {
    salida[clave] = sinFotosLocales(valor, reparte);
  }
  return salida;
}

async function crearPaginasSueltas() {
  const faltan = [];
  for (const pagina of PAGINAS_SUELTAS) {
    if (!(await traer(pagina.slug, true))) faltan.push(pagina);
  }

  if (!faltan.length) {
    console.log("\nPreguntas, términos y privacidad: ya existen, se saltan.");
    return;
  }

  console.log("\nPáginas que faltan en Storyblok y se van a crear:");
  const { reparte } = await fotosPrestadas();

  const creadas = [];
  for (const pagina of faltan) {
    const archivo = `storyblok/paginas/${pagina.slug}.json`;
    if (!fs.existsSync(archivo)) {
      console.log(`   ✗ ${pagina.nombre}: falta ${archivo}, se salta`);
      continue;
    }

    const contenido = sinFotosLocales(
      conUidsNuevos(JSON.parse(fs.readFileSync(archivo, "utf8"))),
      reparte,
    );

    apunta(`${pagina.nombre} (${pagina.slug})`);

    if (!guardar) {
      creadas.push(pagina);
      continue;
    }

    const { story } = await api("POST", "/stories/", {
      story: { name: pagina.nombre, slug: pagina.slug, content: contenido, parent_id: 0 },
      publish: 0,
    });
    console.log(`      creada COMO BORRADOR (id ${story.id})`);
    creadas.push(pagina);
  }

  if (!creadas.length) return;

  // Y que Configuración las enlace, para que salgan en el pie de página.
  // Solo se rellenan los enlaces que estén vacíos: si marketing ya apuntó
  // uno a otro lado, mandan ellos.
  const config = await traer("configuracion", true);
  if (config?.content) {
    const antes = JSON.stringify(config.content);
    for (const pagina of creadas) {
      const actual = config.content[pagina.campo];
      const vacio = !actual || !(actual.cached_url || actual.url);
      if (!vacio) {
        console.log(`      ${pagina.nombre}: su enlace ya apuntaba a algo, se respeta`);
        continue;
      }
      config.content[pagina.campo] = {
        id: "",
        url: `/${pagina.slug}`,
        linktype: "url",
        fieldtype: "multilink",
        cached_url: `/${pagina.slug}`,
      };
      apunta(`enlace de Configuración -> /${pagina.slug}`);
    }
    if (guardar && JSON.stringify(config.content) !== antes) {
      await escribir(config);
    }
  }

  if (!guardar) {
    console.log("   --- no se guardó nada (corre con --si para aplicarlo) ---");
    return;
  }
  console.log("   ⚠ Quedan EN BORRADOR: hay que abrirlas en Storyblok y");
  console.log("     darles Publish para que se vean en el sitio.");
}

// ───────────────────────── La carpeta de Eventos ─────────────────────────
//
// Cada evento pasa a ser una ficha suya dentro de una carpeta, igual que
// las cervezas. Marketing lo captura una vez y sale solo en la portada y
// en la Cartelera, ordenado por fecha y sin los que ya pasaron.
//
// Esto crea la carpeta y deja las dos secciones apuntando a ella. Los
// eventos que ya estén capturados dentro de las páginas se siguen
// mostrando mientras la carpeta esté vacía, así que no hay prisa por
// migrarlos y nada se queda en blanco en el camino.

async function carpetaDeEventos() {
  console.log("\nEventos");

  // 1. La carpeta
  let existe = false;
  try {
    const { stories = [] } = await api("GET", "/stories/?per_page=100");
    existe = stories.some((x) => x.is_folder && x.slug === "eventos");
  } catch {
    console.log("   no se pudo revisar si la carpeta existe, se salta");
    return;
  }

  if (existe) {
    console.log("   la carpeta ya existe");
  } else {
    apunta('carpeta "Eventos" nueva, con Evento como tipo por omisión');
    if (guardar) {
      await api("POST", "/stories/", {
        story: {
          name: "Eventos",
          slug: "eventos",
          is_folder: true,
          parent_id: 0,
          // Así, al crear una ficha dentro, Storyblok ya propone el tipo
          // correcto y nadie tiene que acordarse de elegirlo.
          default_root: "evento",
        },
      });
      console.log("      creada");
    }
  }

  // 2. Que la portada y la Cartelera la lean
  for (const slug of ["home", "cartelera"]) {
    const pagina = await traer(slug, true);
    if (!pagina?.content?.body) continue;

    let tocado = false;
    for (const bloque of pagina.content.body) {
      if (bloque?.component !== "cartelera") continue;
      if (bloque.fuente === "carpeta") continue;
      bloque.fuente = "carpeta";
      // En la portada se enseñan los próximos tres; en la Cartelera, todos.
      if (slug === "home" && !bloque.limite) bloque.limite = 3;
      tocado = true;
      apunta(`${slug}: "${bloque.title || "Cartelera"}" lee de la carpeta Eventos`);
    }

    if (tocado && guardar) await escribir(pagina);
  }

  if (!guardar) {
    console.log("   --- no se guardó nada (corre con --si para aplicarlo) ---");
    return;
  }
  console.log("   Los eventos que ya estén dentro de las páginas se siguen");
  console.log("   viendo hasta que la carpeta tenga su primera ficha.");
}

async function crearCartelera() {
  if (await traer("cartelera", true)) return false;

  console.log("\nCartelera: no existe en Storyblok, se va a crear.");
  const { reparte, de } = await fotosPrestadas();
  if (de) console.log(`   fotos de muestra tomadas de "${de}" (no se sube ninguna)`);
  else console.log("   sin fotos de dónde sacar: las tarjetas quedan sin imagen");

  const semanales = DIAS_MUESTRA.map((d) => ({
    _uid: uid(),
    component: "evento",
    weekday: d.clave,
    day: d.es,
    day__i18n__en: d.en,
    title: "Actividad de ejemplo",
    title__i18n__en: "Sample activity",
    place: "Jardín Hércules",
    time: "18:00 a 23:00",
    text: "Texto de ejemplo: de qué trata y si hay que apartar lugar.",
    text__i18n__en: "Sample text: what it is and whether to book.",
    ...(reparte.hay ? { image: reparte.una() } : {}),
  }));

  const especiales = Array.from({ length: 4 }, (_, i) => ({
    _uid: uid(),
    component: "evento",
    title: `Evento de ejemplo ${i + 1}`,
    title__i18n__en: `Sample event ${i + 1}`,
    date: "",
    place: "Jardín Hércules",
    time: "21:00",
    text: "Texto de ejemplo: de qué va el evento, quién toca y qué incluye.",
    text__i18n__en: "Sample text: what the event is, who plays, what is included.",
    ...(reparte.hay ? { image: reparte.una() } : {}),
  }));

  const content = {
    component: "page",
    seo_title: "Cartelera | Compañía Cervecera Hércules",
    seo_title__i18n__en: "What's on | Compañía Cervecera Hércules",
    seo_description: "Conciertos y actividades semanales en la Compañía Cervecera Hércules.",
    seo_description__i18n__en: "Concerts and weekly activities at Compañía Cervecera Hércules.",
    body: [
      {
        _uid: uid(),
        component: "hero",
        size: "media",
        title: "Cartelera",
        title__i18n__en: "What's on",
        subtitle: "Lo que pasa en la fábrica, semana con semana.",
        subtitle__i18n__en: "What happens at the mill, week by week.",
        ...(reparte.hay ? { image: reparte.una() } : {}),
      },
      {
        _uid: uid(),
        component: "agenda",
        anchor: "agenda",
        title: "Actividades semanales",
        title__i18n__en: "Weekly activities",
        intro: "Texto de ejemplo: una línea sobre lo que hay cada semana.",
        intro__i18n__en: "Sample text: a line about what happens each week.",
        items: semanales,
        note: "",
        note__i18n__en: "",
      },
      {
        _uid: uid(),
        component: "cartelera",
        anchor: "eventos",
        display: "flyers",
        title: "Eventos especiales",
        title__i18n__en: "Special events",
        intro: "Texto de ejemplo: una línea sobre los conciertos y eventos.",
        intro__i18n__en: "Sample text: a line about concerts and events.",
        items: especiales,
      },
    ],
  };

  apunta("página Cartelera nueva: hero, agenda de los siete días y 4 eventos de ejemplo");

  if (!guardar) {
    console.log("   --- no se guardó nada (corre con --si para aplicarlo) ---");
    return true;
  }

  const { story } = await api("POST", "/stories/", {
    story: { name: "Cartelera", slug: "cartelera", content, parent_id: 0 },
    publish: 0,
  });
  console.log(`   creada COMO BORRADOR (id ${story.id})`);
  console.log("   ⚠ El sitio público NO la va a mostrar hasta que alguien");
  console.log('     abra "Cartelera" en Storyblok y le dé Publish.');
  return true;
}

async function cartelera() {
  const story = await traer("cartelera");
  if (!story) return console.log("\nCartelera: no existe en Storyblok, se salta.");
  console.log("\nCartelera");
  const body = story.content?.body;
  if (!Array.isArray(body)) return console.log("   (sin cuerpo, se salta)");

  let tocado = false;

  // Los eventos especiales, como flyers
  const especiales = body.find(
    (b) => b.component === "cartelera" && !/semanal|weekly/i.test(b.title || ""),
  );
  if (especiales && especiales.display !== "flyers") {
    especiales.display = "flyers";
    apunta(`"${especiales.title || "eventos"}" -> flyers con ventana de detalle`);
    tocado = true;
  }

  // Lo semanal, como agenda fija
  const i = body.findIndex(
    (b) => b.component === "cartelera" && /semanal|weekly/i.test(b.title || ""),
  );
  if (i >= 0) {
    const viejo = body[i];
    let marcados = 0;
    for (const ev of viejo.items || []) {
      const clave = DIA_CLAVE[sinAcentos(ev.day)];
      if (clave && ev.weekday !== clave) {
        ev.weekday = clave;
        marcados++;
      }
    }
    body[i] = {
      _uid: uid(), component: "agenda", anchor: viejo.anchor || "agenda",
      title: viejo.title, title__i18n__en: viejo.title__i18n__en,
      intro: viejo.intro, intro__i18n__en: viejo.intro__i18n__en,
      items: viejo.items || [],
      note: "", note__i18n__en: "",
    };
    apunta(`"${viejo.title}" -> agenda fija de los siete días (${marcados} actividad(es) con su día marcado)`);
    tocado = true;
  } else if (!body.some((b) => b.component === "agenda")) {
    console.log("   no encontré la sección semanal para convertirla");
  } else {
    console.log("   la agenda ya estaba puesta");
  }

  // La agenda va antes de los eventos especiales
  const ia = body.findIndex((b) => b.component === "agenda");
  const ie = body.findIndex((b) => b.component === "cartelera");
  if (ia >= 0 && ie >= 0 && ia > ie) {
    body.splice(ie, 0, ...body.splice(ia, 1));
    apunta("la agenda semanal movida delante de los eventos especiales");
    tocado = true;
  }

  if (!tocado) return console.log("   ya estaba todo aplicado, no hay nada que hacer");
  await escribir(story);
}

// ───────────────────────────── Configuración ─────────────────────────────
//
// Los dos sublinks nuevos de Cervecería, y una corrección: seis sublinks
// decían "Tours" en inglés, el mismo texto copiado en todos. Eso no es una
// decisión de contenido, es un error, así que se arregla el que está mal y
// se deja en paz el que ya esté bien.
const SUBLINKS = [
  { despues: "Quiénes somos", label: "Producción", en: "Production", url: "/cerveceria#tradicion" },
  { despues: "Nuestras cervezas", label: "Otras bebidas fermentadas", en: "Other fermented drinks", url: "/cerveceria#fermentadas" },
];

const INGLES = {
  "Quiénes somos": "About us",
  "Nuestras cervezas": "Our beers",
  "Dónde encontrarnos": "Where to find us",
  "Conocer más": "Learn more",
  Reservar: "Book a room",
};

async function configuracion() {
  const story = await traer("configuracion");
  if (!story) return console.log("\nConfiguración: no existe en Storyblok, se salta.");
  console.log("\nConfiguración");
  const menu = story.content?.menu;
  if (!Array.isArray(menu)) return console.log("   (sin menú, se salta)");

  let tocado = false;
  const cerv = menu.find((e) => /cervecer/i.test(e.label || ""));

  if (cerv) {
    cerv.children = cerv.children || [];
    for (const s of SUBLINKS) {
      if (cerv.children.some((h) => h.link?.url === s.url)) continue;
      const k = cerv.children.findIndex((h) => h.label === s.despues);
      cerv.children.splice(k < 0 ? cerv.children.length : k + 1, 0, {
        _uid: uid(), component: "nav_link", label: s.label, label__i18n__en: s.en,
        link: ml(s.url), children: [],
      });
      apunta(`sublink nuevo en Cervecería: ${s.label} -> ${s.url}`);
      tocado = true;
    }
  } else {
    console.log("   no encontré la entrada de Cervecería en el menú");
  }

  for (const e of menu)
    for (const h of e.children || []) {
      const bueno = INGLES[h.label];
      if (bueno && h.label__i18n__en !== bueno) {
        apunta(`inglés: "${h.label}" decía "${h.label__i18n__en}" -> "${bueno}"`);
        h.label__i18n__en = bueno;
        tocado = true;
      }
    }

  if (!tocado) return console.log("   el menú ya estaba al día");
  await escribir(story);
}

// ─────────────────────────────── Venues ───────────────────────────────

// El color de cada lugar, por ancla. Los que no están aquí se quedan sin
// color y su banda sale en negro, que es el respaldo del sitio.
const COLOR_VENUE = {
  jardin: "dd5842",
  almacen: "466084",
  taberna: "fabfb6",
  lagerbar: "395443",
  "tienda-de-cerveza": "0d7e68",
  buenavista: "d7583f",
};

// La galería de arriba, armada con las fotos de los propios venues
function venuesGaleria(body) {
  if (body.some((b) => b.component === "galeria")) {
    console.log("   la galería ya estaba puesta");
    return false;
  }

  const fotos = body
    .filter((b) => b.component === "venue_section")
    .map((b) => b.image)
    .filter((f) => f?.filename)
    .slice(0, 5);

  if (!fotos.length) {
    console.log("   los venues no tienen foto todavía, no hay con qué armarla");
    return false;
  }

  const corte = body.findIndex((b) => b.component === "venue_section");
  body.splice(corte < 0 ? body.length : corte, 0, {
    _uid: uid(), component: "galeria", anchor: "",
    title: "Los espacios", title__i18n__en: "The spaces",
    intro: "", ratio: "16:9", images: fotos,
  });
  apunta(`galería nueva antes del primer venue, con ${fotos.length} fotos de los propios venues`);
  return true;
}

// El color y el acomodo de cada venue.
//
// Solo rellena lo que está vacío: un color escrito a mano en Storyblok gana
// siempre, y correr esto dos veces no deshace nada. El acomodo se alterna de
// dos en dos para que las cuatro combinaciones (lado/ancho × invertido o no)
// aparezcan antes de que se repita ninguna.
function venuesColorYAcomodo(body) {
  let tocado = false;
  let i = 0;

  for (const b of body) {
    if (b.component !== "venue_section") continue;
    const nombre = b.anchor || b.name || `venue ${i + 1}`;

    const color = COLOR_VENUE[b.anchor];
    if (color && !String(b.color || "").trim()) {
      b.color = color;
      apunta(`${nombre}: color ${color}`);
      tocado = true;
    }

    if (!("layout" in b) || b.layout === undefined || b.layout === null) {
      b.layout = i % 4 >= 2 ? "banda" : "";
      apunta(`${nombre}: acomodo "${b.layout || "foto al lado"}"`);
      tocado = true;
    }

    i++;
  }

  if (!tocado) console.log("   los colores y los acomodos ya estaban puestos");
  return tocado;
}

// Quita la fila de Capacidad de cada venue: quedan solo Horario y Dirección.
// Las demás filas no se tocan, así que una que hayan agregado ellos se queda.
function venuesSinCapacidad(body) {
  let quitadas = 0;

  for (const b of body) {
    if (b.component !== "venue_section" || !Array.isArray(b.rows)) continue;
    const antes = b.rows.length;
    b.rows = b.rows.filter(
      (r) => !/^(capacidad|capacity)$/i.test(String(r?.label || "").trim()),
    );
    if (b.rows.length !== antes) {
      quitadas += antes - b.rows.length;
      apunta(`${b.anchor || b.name}: fuera la fila de Capacidad`);
    }
  }

  if (!quitadas) console.log("   ningún venue tiene fila de Capacidad");
  return quitadas > 0;
}

async function venues() {
  const story = await traer("venues");
  if (!story) return console.log("\nVenues: no existe en Storyblok, se salta.");
  console.log("\nVenues");
  const body = story.content?.body;
  if (!Array.isArray(body)) return console.log("   (sin cuerpo, se salta)");

  // Las tres se corren siempre: que la galería ya esté puesta no es razón
  // para no rellenar los colores. Se guarda una sola vez, al final.
  const hechos = [
    venuesGaleria(body),
    venuesColorYAcomodo(body),
    venuesSinCapacidad(body),
  ];
  if (hechos.some(Boolean)) await escribir(story);
}

async function escribir(story) {
  if (!guardar) return console.log("   --- no se guardó nada (corre con --si para aplicarlo) ---");
  await api("PUT", `/stories/${story.id}`, {
    story: { name: story.name, slug: story.slug, content: story.content },
    publish: story.published ? 1 : 0,
  });
  if (story.published) {
    console.log("   guardado y publicado");
    return;
  }
  // Esto se pasaba por alto en una línea, y es lo que hace que alguien mire
  // el sitio y jure que el script no hizo nada: sí lo hizo, pero en el
  // borrador, y el sitio público lee la versión publicada.
  console.log("   guardado COMO BORRADOR (esta página no estaba publicada)");
  console.log("   ⚠ El sitio público NO va a mostrar esto hasta que");
  console.log(`     alguien abra "${story.name}" en Storyblok y le dé Publish.`);
}

console.log(guardar ? "Aplicando cambios en Storyblok…" : "Vista previa: no se va a guardar nada.");
await cerveceria();
// Si la acaba de crear, ya nació con la forma final: no hay nada que convertir.
if (!(await crearCartelera())) await cartelera();
await crearPaginasSueltas();
await carpetaDeEventos();
await venues();
await configuracion();
console.log(
  cambios.length
    ? `\n${cambios.length} cambio(s)${guardar ? " aplicados." : ". Corre otra vez con --si para guardarlos."}`
    : "\nNo había nada que cambiar.",
);
