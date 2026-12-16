import { proporcionDe } from "@/lib/formato";
import { storyblokEditable } from "@storyblok/react/rsc";
import { foto, srcSet, encuadre } from "@/lib/utilidades";

export default function Gallery({ blok }) {
  const fotos = blok.images?.filter((f) => f?.filename) || [];
  if (!fotos.length) return null;
  return (
    <section {...storyblokEditable(blok)} className="seccion">
      <div className="contenedor">
        {/* Las columnas se acomodan solas al ancho disponible: así la última
            fila nunca deja una celda vacía (que se veía como un bloque gris).
            La línea de arriba y la de abajo las pone la sección; aquí solo
            van las líneas finas de entre fotos. */}
        <div className="a-rieles grid grid-cols-[repeat(auto-fit,minmax(min(16rem,100%),1fr))] gap-px bg-linea">
          {fotos.map((img, i) => (
            <div key={img.id ?? i} className="celda-tarjeta bg-crema">
              <img
                src={foto(img, 1000)}
                srcSet={srcSet(img, [480, 1000, 1400])}
                sizes="(min-width: 768px) 30vw, 50vw"
                alt={img.alt || ""}
                style={{ objectPosition: encuadre(img) }}
                loading="lazy"
                className={`pieza ${proporcionDe(blok.ratio, "aspect-[4/3]")} w-full object-cover`}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
