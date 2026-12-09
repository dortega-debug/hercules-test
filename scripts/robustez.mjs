// Prueba de que el diseño aguante que marketing quite cosas en Storyblok.
//
// No comprueba que se vea bonito: comprueba que no se rompa. Va página por
// página arrancando lo que se puede borrar desde el panel —títulos, textos,
// fotos, botones— y después mide tres cosas que delatan un diseño roto:
//
//   1. que nada se desborde a lo ancho (la barra horizontal del navegador)
//   2. que ninguna sección quede con alto cero teniendo contenido dentro
//   3. que ninguna sección se quede en un hilito, de menos de 40 px
//
// Se corre con: npm run robustez   (el sitio tiene que estar levantado)
import pw from "/opt/npm-tools/node_modules/playwright/index.js";
const { chromium } = pw;

const BASE = process.env.BASE || "http://localhost:3100";
const PAGINAS = ["/es", "/es/cerveceria", "/es/venues", "/es/cartelera", "/es/historia", "/es/contacto"];
const MEDIDAS = [["celular", 390, 844], ["laptop", 1440, 1000]];

// Qué se le quita a la página en cada pasada
const MODOS = {
  completo: () => {},
  "sin titulos": () => document.querySelectorAll("h1,h2,h3,h4").forEach((e) => e.remove()),
  "sin textos": () => document.querySelectorAll("section p, section dd, section li > span").forEach((e) => e.remove()),
  "sin fotos": () => document.querySelectorAll("img, picture, source").forEach((e) => e.remove()),
  "sin botones": () => document.querySelectorAll(".boton, .boton-secundario, .boton-red").forEach((e) => e.remove()),
  pelado: () =>
    document
      .querySelectorAll("h1,h2,h3,h4, section p, section dd, img, picture, .boton, .boton-secundario, .boton-red")
      .forEach((e) => e.remove()),
};

const navegador = await chromium.launch();
let fallas = 0;

for (const [medida, w, h] of MEDIDAS) {
  for (const ruta of PAGINAS) {
    for (const [modo, arrancar] of Object.entries(MODOS)) {
      const p = await navegador.newPage({ viewport: { width: w, height: h } });
      await p.goto(BASE + ruta, { waitUntil: "networkidle" });
      await p.evaluate(arrancar);
      await p.waitForTimeout(250);

      const r = await p.evaluate(() => {
        const desborde = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const rotas = [];
        for (const s of document.querySelectorAll("main section")) {
          const alto = Math.round(s.getBoundingClientRect().height);
          const conContenido = s.textContent.trim().length > 0 || s.querySelector("img, svg");
          if (conContenido && alto < 40) rotas.push({ alto, texto: s.textContent.trim().slice(0, 28) });
        }
        return { desborde: Math.max(0, desborde), rotas };
      });

      const mal = r.desborde > 1 || r.rotas.length > 0;
      if (mal) {
        fallas++;
        console.log(`✗ ${medida.padEnd(8)} ${ruta.padEnd(16)} ${modo.padEnd(13)} desborde=${r.desborde}px secciones aplastadas=${r.rotas.length}`);
        for (const x of r.rotas) console.log(`      "${x.texto}" -> ${x.alto}px`);
      }
      await p.close();
    }
  }
}

await navegador.close();
if (fallas) {
  console.log(`\n${fallas} combinación(es) con problemas.`);
  process.exitCode = 1;
} else {
  console.log(`Nada se rompe: ${PAGINAS.length} páginas × ${Object.keys(MODOS).length} formas de vaciarlas × ${MEDIDAS.length} medidas.`);
}
