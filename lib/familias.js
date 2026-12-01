// Las familias de cerveza y su color.
//
// Cada familia se identifica con un color de la paleta de la marca: el
// mismo color pinta la pleca de su sección, el punto en el menú de familias
// y los detalles de sus fichas. Así el visitante sabe dónde está sin tener
// que leer el título otra vez.
//
// Las claves son las que se guardan en el campo "línea" de cada cerveza.
export const FAMILIAS = {
  linea: { nombre: "Estilos de línea", nombreEn: "Core styles", color: "var(--color-ambar)" },
  temporada: { nombre: "Estilos de temporada", nombreEn: "Seasonal styles", color: "var(--color-coral)" },
  lager: { nombre: "Lager Apparatus", nombreEn: "Lager Apparatus", color: "var(--color-olivo)" },
  hefe: { nombre: "Hefe-Techniques", nombreEn: "Hefe-Techniques", color: "var(--color-malta)" },
  salvajes: { nombre: "Cervezas salvajes", nombreEn: "Wild ales", color: "var(--color-ladrillo)" },
};

export const clavesFamilia = Object.keys(FAMILIAS);

// El color de una familia; si la clave no existe, el carbón de siempre.
export function colorFamilia(clave) {
  return FAMILIAS[clave]?.color || "var(--color-carbon)";
}

// El nombre que escribió marketing, o el de la familia como respaldo.
export function nombreFamilia(clave, lang = "es", escrito) {
  if (escrito) return escrito;
  const f = FAMILIAS[clave];
  if (!f) return "";
  return lang === "en" ? f.nombreEn : f.nombre;
}

// Un ancla segura para la URL: /es/cerveceria#lager
export function anclaFamilia(blok) {
  const base = blok.anchor?.trim() || blok.family || "";
  return base
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
