import { storyblokEditable } from "@storyblok/react/rsc";

// La leyenda de los iconos: ale, lager, salvaje, cask ale.
//
// Va una sola vez, arriba de las familias, y explica los iconos que luego
// aparecen en la vista rápida de cada cerveza. Sin ella los iconos son
// adornos; con ella, información.
//
// Los iconos se dibujan en un solo tono, igual que en la vista rápida y
// que el muro de logos, para que se vean como un conjunto suba quien suba
// los archivos.
export default function Leyenda({ blok }) {
  const items = (blok?.items || []).filter(
    (i) => i?.label || i?.icon?.filename,
  );
  if (!items.length) return null;

  return (
    <ul
      {...(blok?._uid ? storyblokEditable(blok) : {})}
      className="flex flex-wrap items-center gap-x-7 gap-y-4"
    >
      {items.map((item) => (
        <li key={item._uid || item.label} className="flex items-center gap-2.5">
          {item.icon?.filename && (
            <img
              src={item.icon.filename}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="h-[var(--logo-icono)] w-auto max-w-[var(--logo-icono)] shrink-0 object-contain opacity-70 [filter:brightness(0)]"
            />
          )}
          <span className="etiqueta text-tenue">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
