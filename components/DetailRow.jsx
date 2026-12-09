import { storyblokEditable } from "@storyblok/react/rsc";

// La etiqueta va al lado del valor cuando hay espacio, y encima cuando no.
//
// Ese "cuando hay espacio" se mide contra el hueco que le toca al renglón, no
// contra el ancho de la ventana: el mismo dato vive a toda página en Historia
// y en una columna angosta en un venue emparejado, y con la medida de la
// ventana la versión angosta dejaba 49 px para el valor. El contenedor lo
// declara la lista (la clase "@container" del <dl>).
export default function DetailRow({ blok }) {
  return (
    <div
      {...storyblokEditable(blok)}
      className="grid gap-1 border-t border-linea py-4 first:border-t-0 first:pt-0 @[24rem]:grid-cols-[11rem_1fr] @[24rem]:gap-6"
    >
      <dt className="etiqueta pt-0.5 text-tenue">{blok.label}</dt>
      <dd className="whitespace-pre-line">{blok.value}</dd>
    </div>
  );
}
