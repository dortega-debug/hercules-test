// Proporción de foto y alineación de texto, elegidas desde Storyblok.
//
// Las dos viven aquí y no sueltas en cada componente por la misma razón: son
// decisiones que el cliente toma bloque por bloque, y si cada componente
// tradujera la opción a su manera, "vertical" acabaría significando 3:4 en
// un sitio y 4:5 en otro.

// Lo que se ofrece en el desplegable. Vacío = lo que ya hacía ese bloque,
// para que nada cambie solo por existir el campo.
export const PROPORCIONES = {
  vertical: "aspect-[3/4]",
  // Un paso más alta que la vertical. Es la de los pósters de concierto y
  // la que usan las redes, así que una imagen hecha para Instagram entra
  // aquí sin recorte.
  alta: "aspect-[4/5]",
  horizontal: "aspect-[3/2]",
  cuadrada: "aspect-square",
  panoramica: "aspect-[21/9]",
};

// La clase de proporción de un bloque. "porDefecto" es lo que ese bloque
// usaba antes de que el campo existiera.
export function proporcionDe(valor, porDefecto) {
  return PROPORCIONES[String(valor || "").trim()] || porDefecto;
}

// Las opciones, tal cual van al esquema de Storyblok. Están aquí para que el
// script que crea los bloques y el que los dibuja no se desincronicen.
export const OPCIONES_PROPORCION = [
  { name: "La de siempre en este bloque", value: "" },
  { name: "Vertical (3:4)", value: "vertical" },
  { name: "Vertical alta (4:5)", value: "alta" },
  { name: "Horizontal (3:2)", value: "horizontal" },
  { name: "Cuadrada (1:1)", value: "cuadrada" },
  { name: "Panorámica (21:9)", value: "panoramica" },
];

// ---- Alineación de las bajadas ----
//
// Las bajadas son campos de texto simple, sin barra de herramientas: así
// nadie puede pegar formato roto desde Word. Para darle control al cliente
// sin abrir esa puerta, la alineación es una opción del bloque.
export function alineacionDe(valor) {
  const v = String(valor || "").trim();
  if (v === "justificado") return "text-justify";
  if (v === "izquierda") return "text-left";
  return "";
}

export const OPCIONES_ALINEACION = [
  { name: "La de siempre (justificada en pantalla ancha)", value: "" },
  { name: "Siempre justificada", value: "justificado" },
  { name: "Siempre a la izquierda", value: "izquierda" },
];
