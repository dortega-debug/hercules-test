import fs from "node:fs";
import path from "node:path";
import { recogerFotos, crearCambiarFotos } from "./fotos.mjs";

const foto = (filename, extra = {}) => ({ fieldtype: "asset", filename, alt: "", ...extra });

const enStoryblok = {
  body: [
    { _uid: "hero-venues", component: "hero",
      image: foto("https://a.storyblok.com/f/1/elegida-portada.jpg", { id: 11, focus: "50%40%" }),
      images: [foto("https://a.storyblok.com/f/1/carrusel-1.jpg", { id: 12 })] },
    { _uid: "venue-jardin", component: "venue_section",
      image: foto("https://a.storyblok.com/f/1/elegida-jardin.jpg", { id: 13 }) },
  ],
};

const delZip = {
  body: [
    { _uid: "venue-jardin", component: "venue_section", image: foto("/fotos/jardin-noche.jpg") },
    { _uid: "hero-venues", component: "hero",
      image: foto("/fotos/edificio.jpg"),
      images: [foto("/fotos/fabrica.jpg")] },
    { _uid: "venue-nuevo", component: "venue_section", image: foto("/fotos/lupulo.jpg") },
  ],
};

let subidas = 0;
const cambiarFotos = crearCambiarFotos({
  subirFoto: async () => { subidas++; return { id: 99, filename: "https://subida" }; },
  subir: false, sitio: null, fs, path,
});

const vivas = recogerFotos(enStoryblok);
const cuenta = await cambiarFotos(delZip, vivas);
const [jardin, hero, nuevo] = delZip.body;

const pruebas = [
  ["no subió ninguna foto", subidas === 0],
  ["jardín conserva su foto aunque el bloque cambió de lugar", jardin.image.filename === "https://a.storyblok.com/f/1/elegida-jardin.jpg"],
  ["portada conserva su foto", hero.image.filename === "https://a.storyblok.com/f/1/elegida-portada.jpg"],
  ["portada conserva el punto de enfoque", hero.image.focus === "50%40%"],
  ["el carrusel conserva su foto", hero.images[0].filename === "https://a.storyblok.com/f/1/carrusel-1.jpg"],
  ["un bloque nuevo deja su foto local sin subir", nuevo.image.filename === "/fotos/lupulo.jpg" && nuevo.image.id === null],
  ["cuenta 3 conservadas", cuenta.conservadas === 3],
  ["cuenta 1 sin subir", cuenta.sinSubir === 1],
];

// Con --con-fotos sí debe subir
subidas = 0;
const conFotos = crearCambiarFotos({
  subirFoto: async () => { subidas++; return { id: 99, filename: "https://subida" }; },
  subir: true, sitio: null, fs, path,
});
await conFotos({ body: [{ _uid: "x", image: foto("/fotos/lupulo.jpg") }] }, new Map());
pruebas.push(["con --con-fotos sí sube", subidas === 1]);

let fallos = 0;
for (const [nombre, ok] of pruebas) { console.log(`  ${ok ? "✓" : "✗"} ${nombre}`); if (!ok) fallos++; }
console.log(fallos ? `\n${fallos} fallaron` : "\n todo bien");
process.exit(fallos ? 1 : 0);
