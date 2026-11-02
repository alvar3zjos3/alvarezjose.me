/*
 * La landing estática en Cloudflare Pages llama a la función desplegada en Vercel.
 * Si usas el dominio asignado por Vercel, sustituye esta URL antes de desplegar Pages.
 */
window.SITE_CONFIG = Object.freeze({
  subscriptionEndpoint: "https://api.alvarezjose.me/api/subscribe",
});
