// Cómo saber si el boletín tiene a dónde mandar los correos.
//
// Vive aparte de la ruta porque lo usan los dos: la ruta que recibe el
// correo y el bloque que decide si enseña el formulario o no. Las
// instrucciones para conectarlo están en app/api/newsletter/route.js.
export const servicioBoletin = () => (process.env.NEWSLETTER_SERVICIO || "").trim().toLowerCase();

export function boletinActivo() {
  const s = servicioBoletin();
  if (s === "brevo") return Boolean(process.env.BREVO_API_KEY && process.env.BREVO_LISTA_ID);
  if (s === "mailchimp") {
    // La llave trae el servidor pegado al final ("...-us21"). Sin esa
    // parte no se sabe a qué host pedir, así que una llave sin guion no
    // sirve y más vale no enseñar el formulario.
    const llave = process.env.MAILCHIMP_API_KEY || "";
    return Boolean(llave.includes("-") && process.env.MAILCHIMP_LISTA_ID);
  }
  if (s === "enganche") return Boolean(process.env.NEWSLETTER_URL);
  return false;
}
