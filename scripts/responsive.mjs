// Prueba de que el sitio aguante cualquier ancho de pantalla.
//
// "robustez" comprueba que no se rompa cuando marketing vacía cosas; esta
// comprueba que no se rompa cuando cambia el tamaño de la ventana. Son doce
// anchos, del celular más angosto que se sigue usando (320) al monitor
// grande (1920), pasando por los dobleces donde el diseño cambia de forma.
//
// Qué mira en cada página y cada ancho:
//
//   1. que nada se salga a lo ancho (y si algo se sale, quién fue)
//   2. que ninguna sección quede aplastada teniendo contenido dentro
//   3. que los botones sean cómodos de tocar en pantallas táctiles
//
// Lo tercero necesita un detalle: el sitio sube los botones a 44 px solo
// cuando la pantalla no tiene mouse. Un navegador de escritorio encogido a
// 320 px sigue diciendo que tiene mouse, así que de 768 para abajo se emula
// un celular de verdad. Sin eso la prueba marca botones chicos que en el
// teléfono están bien.
//
// Los puntitos de las galerías se miden aparte: son controles chicos a
// propósito y su mínimo son 24 px, no 44.
//
// Se corre con: npm run responsive   (el sitio tiene que estar levantado)
import pw from "/opt/npm-tools/node_modules/playwright/index.js";
const { chromium } = pw;

const BASE = process.env.BASE || "http://localhost:3100";
const ANCHOS = [320, 360, 390, 414, 480, 640, 768, 820, 1024, 1280, 1440, 1920];
const PAGINAS = ["/es", "/es/cerveceria", "/es/venues", "/es/cartelera", "/es/historia", "/es/contacto"];

// De aquí para abajo se emula pantalla táctil
const TACTIL = 768;
const MINIMO_BOTON = 44;
const MINIMO_PUNTO = 24;

const navegador = await chromium.launch();
let fallas = 0;

for (const ancho of ANCHOS) {
  const tactil = ancho < TACTIL;
  const ctx = await navegador.newContext({
    viewport: { width: ancho, height: 900 },
    hasTouch: tactil,
    isMobile: tactil,
  });
  const p = await ctx.newPage();
  const malas = [];

  for (const ruta of PAGINAS) {
    await p.goto(BASE + ruta, { waitUntil: "networkidle" });
    // se recorre entera para que carguen las fotos diferidas
    await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 40));
      }
    });
    await p.waitForTimeout(250);

    const r = await p.evaluate(
      ({ minBoton, minPunto, tactil }) => {
        const ancho = document.documentElement.clientWidth;
        const desborde = document.documentElement.scrollWidth > ancho + 1;

        let culpable = null;
        if (desborde) {
          for (const el of document.querySelectorAll("body *")) {
            const c = el.getBoundingClientRect();
            if (c.width === 0 || getComputedStyle(el).position === "fixed") continue;
            if (c.right > ancho + 1 || c.left < -1) {
              const clase = (el.className || "").toString().split(" ")[0];
              culpable = `${el.tagName.toLowerCase()}${clase ? "." + clase : ""} (${Math.round(c.left)}→${Math.round(c.right)})`;
              break;
            }
          }
        }

        const aplastadas = [...document.querySelectorAll("section")].filter(
          (s) => s.textContent.trim().length > 20 && s.getBoundingClientRect().height < 40,
        ).length;

        const alto = (b) => b.getBoundingClientRect().height;
        const todos = [...document.querySelectorAll("a.boton, a.boton-secundario, button")].filter((b) => alto(b) > 0);
        const esPunto = (b) => b.className.toString().includes("punto");
        const chicos = tactil
          ? todos.filter((b) => alto(b) < (esPunto(b) ? minPunto : minBoton)).length
          : 0;

        return { desborde, culpable, aplastadas, chicos };
      },
      { minBoton: MINIMO_BOTON, minPunto: MINIMO_PUNTO, tactil },
    );

    if (r.desborde) malas.push(`${ruta}: se sale ${r.culpable || "(no se encontró el culpable)"}`);
    if (r.aplastadas) malas.push(`${ruta}: ${r.aplastadas} sección(es) aplastadas`);
    if (r.chicos) malas.push(`${ruta}: ${r.chicos} control(es) demasiado chicos para el dedo`);
  }

  if (malas.length) {
    fallas += malas.length;
    console.log(`✗ ${ancho}px${tactil ? " (táctil)" : ""}`);
    malas.forEach((m) => console.log("   " + m));
  } else {
    console.log(`✓ ${ancho}px${tactil ? " (táctil)" : ""}`);
  }

  await ctx.close();
}

await navegador.close();

if (fallas) {
  console.error(`\n${fallas} problema(s) de tamaño.`);
  process.exit(1);
}
console.log(`\nTodo cuadra: ${PAGINAS.length} páginas × ${ANCHOS.length} anchos, de ${ANCHOS[0]} a ${ANCHOS.at(-1)} px.`);
