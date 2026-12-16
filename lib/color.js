// El color de cada venue.
//
// En Storyblok se captura a mano, así que aquí se asume lo peor: que venga
// con almohadilla o sin ella, en mayúsculas, de tres dígitos, con espacios,
// o mal escrito. Lo que no se entiende se descarta y la sección se queda con
// el carbón de siempre — nunca con un color roto ni con la sección en blanco.
//
// La segunda parte es la importante: con el color del lugar ya no decide
// nadie si el texto encima va claro u oscuro, lo decide el contraste. Así
// "fabfb6" (rosa pálido) sale con letra negra y "395443" (verde oscuro) con
// letra hueso, sin que marketing tenga que acordarse de nada al dar de alta
// un venue nuevo.

const CARBON = "#1a1a18";
const CREMA = "#faf9f6";

// "DD5842", "#dd5842", "dd5" -> "#dd5842". Cualquier otra cosa -> null.
export function colorHex(valor) {
  if (!valor) return null;
  const limpio = String(valor).trim().replace(/^#/, "");
  const seis =
    limpio.length === 3
      ? limpio
          .split("")
          .map((c) => c + c)
          .join("")
      : limpio;
  return /^[0-9a-f]{6}$/i.test(seis) ? `#${seis.toLowerCase()}` : null;
}

function canales(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Luminancia relativa según WCAG: cuánta luz emite el color, no qué tan
// "claro" se ve. Por eso el amarillo pesa mucho más que el azul.
function luminancia(hex) {
  const [r, g, b] = canales(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Cuántas veces más luz tiene uno que otro. WCAG pide 4.5 para texto normal
// y 3 para texto grande; los títulos de los venues son grandes.
export function contraste(a, b) {
  const la = luminancia(a);
  const lb = luminancia(b);
  const [alto, bajo] = la > lb ? [la, lb] : [lb, la];
  return (alto + 0.05) / (bajo + 0.05);
}

// La tinta que va encima de un color: la que se lea mejor de las dos del
// sitio. No inventa colores nuevos, elige entre el carbón y el hueso.
export function tintaSobre(hex) {
  if (!hex) return CREMA;
  return contraste(hex, CARBON) >= contraste(hex, CREMA) ? CARBON : CREMA;
}

// Para el LOGO la regla es otra, y a propósito.
//
// tintaSobre() elige el máximo contraste porque la usan las etiquetas de
// los botones, que son texto de tamaño normal y necesitan 4.5:1.
//
// Un logo dentro del banner no es eso: es un gráfico grande, y ahí basta
// con 3:1. La diferencia importa. Sobre el rojo de Jardín (#dd5842) el
// negro da 4.60 y el blanco 3.45, así que el máximo elegía negro — y
// marketing subía su logo en blanco y lo veía salir negro. Pero 3.45
// cumple de sobra para un gráfico, y el blanco sobre el color de marca es
// justo como debe verse.
//
// Así que aquí se prefiere el blanco siempre que alcance, y solo se cae al
// negro cuando el fondo es tan claro que el blanco desaparecería, como el
// rosa pálido de Taberna (1.45): ahí no es cuestión de gusto, es que no se
// vería.
const MINIMO_GRAFICO = 3;

export function tintaDeLogoSobre(hex) {
  if (!hex) return CREMA;
  return contraste(hex, CREMA) >= MINIMO_GRAFICO ? CREMA : CARBON;
}

// Las variables que se le cuelgan a una sección de venue. Sin color válido
// devuelve undefined: el CSS ya trae el carbón como respaldo, así que no
// hace falta ensuciar el HTML con un style que repite el valor por omisión.
// Cómo se aplana el logo, cuando marketing lo elige a mano.
// "original" no toca el archivo: sirve para logos a todo color.
const FILTROS = {
  blanco: "brightness(0) invert(1)",
  negro: "brightness(0)",
  original: "none",
};

export const OPCIONES_LOGO_COLOR = [
  { name: "Automático (según el color del venue)", value: "" },
  { name: "Siempre blanco", value: "blanco" },
  { name: "Siempre negro", value: "negro" },
  { name: "Tal cual se subió", value: "original" },
];

export function variablesDeColor(valor, logoColor) {
  const hex = colorHex(valor);
  const elegido = FILTROS[String(logoColor || "").trim()];

  // Sin color de venue y sin preferencia de logo no hay nada que declarar:
  // el CSS ya trae sus valores por omisión.
  if (!hex) return elegido ? { "--venue-filtro": elegido } : undefined;

  const tinta = tintaSobre(hex);
  return {
    "--venue": hex,
    "--venue-tinta": tinta,
    // Con qué filtro se aplana el logo para que se lea sobre el color.
    // Los archivos de los venues son color hueso, hechos para ir sobre una
    // foto: sobre un banner claro desaparecen. "brightness(0)" los deja
    // negros y, con "invert(1)" encima, blancos; la transparencia se
    // conserva en los dos casos. Cuál toca lo decide el mismo contraste que
    // eligió la tinta, así que el logo y el texto nunca se contradicen.
    //
    // Marketing puede imponerlo con el campo "color del logo" cuando sube
    // un logo que ya viene en el color correcto, o uno a todo color que no
    // se debe aplanar. Si no elige nada, manda el contraste.
    "--venue-filtro":
      elegido ||
      (tintaDeLogoSobre(hex) === CARBON ? "brightness(0)" : "brightness(0) invert(1)"),
  };
}
