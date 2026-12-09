// Revisa que ningún botón del sitio lleve a una página o a un ancla que no
// existe. Se corre con: npm run enlaces
//
// Un enlace roto no truena el sitio, solo deja al visitante donde no quería
// estar, así que no sale en ningún error: hay que salir a buscarlo. En la
// primera pasada encontró diez.
//
// Ojo: revisa el contenido de storyblok/paginas. Lo que ya está cargado en
// Storyblok se revisa publicando y probando, o volviendo a sembrar.

import fs from "node:fs";
import path from "node:path";

const dir = "storyblok/paginas";
const paginas = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
const slugs = new Set(paginas.map((f) => f.replace(/\.json$/, "")));
slugs.add("home");

// Las anclas que existe en cada página (campo "anchor" de los bloques)
const anclasDe = {};
const recoge = (nodo, set) => {
  if (Array.isArray(nodo)) return nodo.forEach((n) => recoge(n, set));
  if (!nodo || typeof nodo !== "object") return;
  if (typeof nodo.anchor === "string" && nodo.anchor.trim()) set.add(nodo.anchor.trim());
  Object.values(nodo).forEach((v) => recoge(v, set));
};

const contenidos = {};
for (const f of paginas) {
  const slug = f.replace(/\.json$/, "");
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  contenidos[slug] = d.content || d;
  const set = new Set();
  recoge(contenidos[slug], set);
  anclasDe[slug] = set;
}

// Todos los enlaces internos del contenido
const rotos = [];
const revisa = (nodo, pagina) => {
  if (Array.isArray(nodo)) return nodo.forEach((n) => revisa(n, pagina));
  if (!nodo || typeof nodo !== "object") return;
  const u = nodo.url ?? nodo.cached_url;
  if (typeof u === "string" && u && nodo.linktype === "url" && !u.startsWith("http") && !u.startsWith("mailto") && !u.startsWith("tel")) {
    const [ruta, ancla] = u.split("#");
    const destino = ruta.replace(/^\//, "").replace(/\/$/, "") || "home";
    if (ruta && !slugs.has(destino)) rotos.push({ pagina, enlace: u, por: `no existe la página "${destino}"` });
    else if (ancla) {
      const donde = ruta ? destino : pagina;
      if (!anclasDe[donde]?.has(ancla)) rotos.push({ pagina, enlace: u, por: `"${donde}" no tiene el ancla "${ancla}"` });
    }
  }
  Object.values(nodo).forEach((v) => revisa(v, pagina));
};
for (const [slug, c] of Object.entries(contenidos)) revisa(c, slug);

if (!rotos.length) console.log("Ningún enlace roto.");
else {
  console.log(`${rotos.length} enlace(s) que no llevan a ningún lado:\n`);
  for (const r of rotos) console.log(`  ${r.pagina.padEnd(26)} ${r.enlace.padEnd(32)} ${r.por}`);
  process.exitCode = 1;
}
