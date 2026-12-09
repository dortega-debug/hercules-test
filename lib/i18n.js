export const idiomas = ["es", "en"];
export const idiomaBase = "es";

export const esIdioma = (x) => idiomas.includes(x);

// Textos fijos de la interfaz (lo demás se edita en Storyblok)
export const textos = {
  es: {
    menu: "Menú",
    cerrar: "Cerrar",
    inicio: "Inicio, Compañía Cervecera Hércules",
    idioma: "Idioma",
    secciones: "Secciones",
    construccionTitulo: "Esta página todavía no existe en Storyblok.",
    construccionTexto:
      "Para crearla, agrega una historia con la ruta “{slug}” y ármala con los bloques del sitio.",
    volver: "Volver al inicio",
    configTitulo: "Configuración del sitio",
    configTexto:
      "Esta historia controla el menú, el pie de página y las redes. Guarda los cambios y recarga para verlos arriba y abajo.",
    visitanos: "Visítanos",
    comoLlegar: "Cómo llegar",
    contacto: "Contacto",
    siguenos: "Síguenos",
    aviso: "Política de privacidad",
    terminos: "Términos y condiciones",
    faq: "Preguntas frecuentes",
    facturacion: "Facturación",
    ayuda: "Ayuda",
    instagram: "Síguenos en Instagram",
    verPerfil: "Ver perfil",
    saltarAlContenido: "Saltar al contenido",
    volverArriba: "Volver arriba",

    // Boletín
    suscribirme: "Suscribirme",
    enviando: "Enviando…",
    boletinGracias: "Listo, te escribiremos cuando haya algo nuevo.",
    boletinCorreoMal: "Revisa el correo, parece que tiene un dedazo.",
    boletinFallo: "No pudimos suscribirte ahora. Inténtalo en un momento, por favor.",
    boletinAviso: "Usamos tu correo solo para el boletín. Puedes darte de baja cuando quieras. Consulta la",
    boletinSinServicio: "Escríbenos y te avisamos de lo que viene.",
    boletinAsunto: "Quiero recibir el boletín de Hércules",

    // Páginas de error
    noEncontradoTitulo: "Esta página no existe.",
    noEncontradoTexto:
      "Puede que el enlace esté mal escrito o que la página haya cambiado de nombre. Desde el inicio puedes llegar a todo.",
    errorTitulo: "Algo salió mal de nuestro lado.",
    errorTexto:
      "No pudimos cargar esta parte del sitio. Vuelve a intentarlo; si sigue igual, escríbenos y lo revisamos.",
    reintentar: "Volver a intentar",
    cargando: "Cargando…",
  },
  en: {
    menu: "Menu",
    cerrar: "Close",
    inicio: "Home, Compañía Cervecera Hércules",
    idioma: "Language",
    secciones: "Sections",
    construccionTitulo: "This page doesn't exist in Storyblok yet.",
    construccionTexto: "To create it, add a story with the slug “{slug}” and build it with the site's blocks.",
    volver: "Back to home",
    configTitulo: "Site settings",
    configTexto:
      "This story controls the menu, footer and social links. Save and reload to see the changes.",
    visitanos: "Visit us",
    comoLlegar: "Get directions",
    contacto: "Contact",
    siguenos: "Follow us",
    aviso: "Privacy policy",
    terminos: "Terms and conditions",
    faq: "FAQ",
    facturacion: "Billing",
    ayuda: "Help",
    instagram: "Follow us on Instagram",
    verPerfil: "View profile",
    saltarAlContenido: "Skip to content",
    volverArriba: "Back to top",

    // Newsletter
    suscribirme: "Subscribe",
    enviando: "Sending…",
    boletinGracias: "You're in. We'll write when there's something new.",
    boletinCorreoMal: "Check the address — it looks like there's a typo.",
    boletinFallo: "We couldn't subscribe you just now. Please try again in a moment.",
    boletinAviso: "We use your address for the newsletter only. You can unsubscribe any time. See our",
    boletinSinServicio: "Write to us and we'll keep you posted.",
    boletinAsunto: "I'd like to receive the Hércules newsletter",

    // Error pages
    noEncontradoTitulo: "This page doesn't exist.",
    noEncontradoTexto:
      "The link may be misspelled, or the page may have been renamed. You can reach everything from the home page.",
    errorTitulo: "Something went wrong on our end.",
    errorTexto:
      "We couldn't load this part of the site. Please try again; if it keeps happening, write to us and we'll look into it.",
    reintentar: "Try again",
    cargando: "Loading…",
  },
};

// Modo demo: Storyblok guarda cada traducción como "campo__i18n__en".
// Esta función deja el contenido local igual a como lo entrega la API.
export function traducirLocal(nodo, lang) {
  if (Array.isArray(nodo)) return nodo.map((n) => traducirLocal(n, lang));
  if (!nodo || typeof nodo !== "object") return nodo;
  const salida = {};
  for (const [clave, valor] of Object.entries(nodo)) {
    if (clave.includes("__i18n__")) continue;
    const traducido = nodo[`${clave}__i18n__${lang}`];
    const usar = lang !== idiomaBase && traducido !== undefined && traducido !== "" ? traducido : valor;
    salida[clave] = traducirLocal(usar, lang);
  }
  return salida;
}
