// ¿Aguanta el menú lo que Storyblok puede devolver?
// Se prueba la misma lógica que corre en el layout, en TODAS las páginas.
const aRutas = (links, nivel = 0) => {
  if (!Array.isArray(links)) return [];
  return links
    .filter((l) => l && typeof l === "object" && l.label)
    .map((l) => ({ nombre: l.label, link: l.link ?? null, hijos: nivel === 0 ? aRutas(l.children, 1) : [] }));
};
const aMenu = (lista) =>
  lista.map((m) => ({ nombre: m.nombre, ruta: m.link?.url || null, hijos: (m.hijos || []).map((h) => ({ nombre: h.nombre, ruta: h.link?.url || null })) }));

const casos = [
  ["menú ausente", undefined],
  ["menú null", null],
  ["menú vacío", []],
  ["menú que no es lista", "nada"],
  ["entrada null dentro", [null, { label: "Hotel", link: { url: "/hotel" } }]],
  ["entrada sin label", [{ link: { url: "/x" } }]],
  ["entrada sin link", [{ label: "Tienda" }]],
  ["children null", [{ label: "Tienda", children: null }]],
  ["children texto", [{ label: "Tienda", children: "" }]],
  ["children con basura", [{ label: "Tienda", children: [null, 3, { label: "Almacén", link: { url: "/almacen" } }] }]],
  ["anidado de más", [{ label: "A", children: [{ label: "B", children: [{ label: "C" }] }] }]],
];

let fallos = 0;
for (const [nombre, entrada] of casos) {
  try {
    const r = aMenu(aRutas(entrada));
    JSON.stringify(r);
    console.log(`  ✓ ${nombre.padEnd(24)} → ${r.length} entradas`);
  } catch (e) {
    console.log(`  ✗ ${nombre.padEnd(24)} → ${e.constructor.name}: ${e.message}`);
    fallos++;
  }
}
console.log(fallos ? `\n${fallos} tumbarían el sitio entero` : "\nninguna tumba el sitio");
process.exit(fallos ? 1 : 0);
