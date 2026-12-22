import HeroFotos from "./HeroFotos";

// Un grupo de fotos que se funden una en otra, dentro de su marco.
//
// Existe para que no haya dos versiones de lo mismo: lo usan la galería de
// Cervecería y Venues, y la foto de cada venue. Las tres se comportan
// igual porque son el mismo componente, no tres copias parecidas.
//
// El motor es el de la portada (HeroFotos): mismo fundido de 1.2 s, mismos
// puntos, misma pausa al pasar el cursor o poner el dedo encima, mismo
// deslizar. Solo cambia la espera, más corta aquí que en la portada porque
// la foto es más chica y se lee más rápido.
export default function FotosEnMarco({
  fotos,
  t,
  proporcion = "aspect-[16/9]",
  sizes = "100vw",
  espera = 3000,
  desfase = 0,
  soloEnFoco = false,
}) {
  if (!fotos?.length) return null;

  return (
    // "touch-pan-y" deja que la página siga bajando con el dedo aunque el
    // gesto empiece encima de la foto.
    <div
      className={`pieza relative w-full touch-pan-y overflow-hidden bg-arena ${proporcion}`}
    >
      <HeroFotos
        fotos={fotos}
        t={t}
        marco
        espera={espera}
        desfase={desfase}
        soloEnFoco={soloEnFoco}
        sizes={sizes}
      />

      {/* Una sombra muy suave abajo: los puntos son color crema y sobre una
          foto clara desaparecían. Solo cubre el quinto de abajo, así que la
          foto queda limpia. Con una sola foto no hay puntos y sobra. */}
      {fotos.length > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/5 bg-gradient-to-t from-carbon/45 to-transparent"
        />
      )}
    </div>
  );
}
