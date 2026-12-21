// Por qué el sitio no ve las páginas.
//
// El diagnóstico normal arma la petición a mano. Este no: importa el MISMO
// módulo que usa el sitio (lib/storyblok-datos.mjs) y le pide las páginas
// igual que se las pide la página de verdad. Si el diagnóstico dice que
// todo está bien y el sitio no las ve, la diferencia está aquí en medio, y
// esto la enseña.
//
// Uso:  npm run porque

import { pedir, version, enBorrador } from "../lib/storyblok-datos.mjs";

const PAGINAS = ["home", "venues", "cerveceria", "configuracion"];

console.log("Lo que el módulo del sitio ve de su entorno");
console.log(`  token    ${process.env.STORYBLOK_PREVIEW_TOKEN
  ? `presente (${process.env.STORYBLOK_PREVIEW_TOKEN.slice(0, 6)}…, ${process.env.STORYBLOK_PREVIEW_TOKEN.length} caracteres)`
  : "FALTA ← el sitio creería que no hay Storyblok"}`);
console.log(`  región   ${process.env.STORYBLOK_REGION || "(sin definir → eu)"}`);
console.log(`  versión  ${version()}${enBorrador() ? "  (modo borrador)" : ""}`);
console.log("");

// La dirección exacta que arma el sitio, con el token tapado.
console.log("Pidiendo con el módulo del sitio:");

let fallos = 0;
for (const slug of PAGINAS) {
  const { datos, estado } = await pedir(`cdn/stories/${slug}`, {}, [`storyblok:${slug}`]);
  const story = datos?.story;
  if (story) {
    const bloques = Array.isArray(story.content?.body) ? story.content.body.length : 0;
    console.log(`  ✓ ${slug.padEnd(14)} ${bloques} bloque(s)`);
  } else {
    fallos++;
    console.log(`  ✗ ${slug.padEnd(14)} HTTP ${estado}${estado === 404 ? "  (Storyblok dice que ahí no hay nada)" : ""}`);
  }
}

console.log("");
if (fallos === 0) {
  console.log("El módulo del sitio SÍ lee las páginas.");
  console.log("Entonces el problema no es la conexión: está más adentro, en el");
  console.log("código que arma la página. Mándame esta salida tal cual.");
} else {
  console.log("Aquí está la falla: el módulo del sitio NO puede leer lo que el");
  console.log("diagnóstico sí lee. Mándame esta salida tal cual.");
}
