# José Álvarez

[Portafolio](https://alvarezjose.me/) · [GitHub](https://github.com/alvar3zjos3) · [Instagram](https://www.instagram.com/alvarez_jos3/)

[![José Álvarez. Desarrollo web, Linux y automatización](public/portafolio.png)](https://alvarezjose.me/)

Este sitio reúne mis proyectos de desarrollo web, visualización y automatización. Cada ficha explica el problema, la solución y cómo probarla.

- [Dev Readme Contributions](https://alvarezjose.me/proyectos/dev-readme-contributions) permite componer tarjetas y calendarios de actividad.
- [Dev Readme Stats](https://alvarezjose.me/proyectos/dev-readme-stats) sirve estadísticas de GitHub y WakaTime como imágenes SVG.
- [Dev Readme Stats Action](https://alvarezjose.me/proyectos/dev-readme-stats-action) genera las imágenes en GitHub Actions.
- [Gestor de Me gusta](https://alvarezjose.me/proyectos/likes-de-tiktok) permite revisar y retirar Me gusta en TikTok desde Chrome.

## Desarrollo

El generador produce HTML estático con Node.js. El sitio funciona sin dependencias de ejecución, formularios, servicios de analítica ni variables privadas. El navegador descarga la tipografía y los recursos visuales del propio dominio. El área de contacto enlaza únicamente a GitHub e Instagram.

Con Node.js 24 y pnpm 11.25.0, ejecuta estos comandos desde la raíz.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Abre [localhost:4173](http://127.0.0.1:4173/). Vuelve a ejecutar `pnpm build` cuando edites el contenido. Las fichas se definen en `scripts/content.js`, las plantillas en `scripts/pages.js` y las ilustraciones de cada proyecto en `scripts/covers.js`. Las ilustraciones son decorativas. Las esculturas se sirven en WebP.

## Comprobaciones

```sh
pnpm audit --audit-level moderate
pnpm test
pnpm exec playwright install --with-deps chromium firefox webkit
pnpm test:browser
BROWSER=firefox pnpm test:browser
BROWSER=webkit pnpm test:browser
```

GitHub Actions ejecuta estas pruebas en las solicitudes de cambios y al actualizar `main`. Comprueba los enlaces internos, el mapa del sitio, los metadatos, la navegación con teclado, la accesibilidad con axe y el diseño de 320 a 1440 píxeles. La prueba de caché y desconexión se ejecuta en Chromium.

## Despliegue e indexación

Vercel genera `dist/` con `pnpm build:pages` y sirve las fichas sin extensión. El dominio canónico es [alvarezjose.me](https://alvarezjose.me/). El trabajador de servicio consulta primero la red y conserva copias locales para leer páginas visitadas cuando se pierde la conexión. La antigua suscripción por correo se ha retirado.

- [robots.txt](https://alvarezjose.me/robots.txt) anuncia el [mapa del sitio](https://alvarezjose.me/sitemap.xml). Las fichas tienen URL canónica, datos estructurados y metadatos para compartir. La página de error queda fuera del índice.
- En [Google Search Console](https://search.google.com/search-console/) conserva el registro TXT de verificación del dominio y envía el mapa si todavía no figura en **Sitemaps**.
- En [Bing Webmaster Tools](https://www.bing.com/webmasters/) importa la propiedad de Google y comprueba el mapa en **Sitemaps**.
- Tras publicar cambios en las páginas, `node scripts/indexnow.js` compara la compilación local con producción y notifica a IndexNow. El archivo de validación de IndexNow es público por diseño. El envío no garantiza la inclusión en los resultados de búsqueda.

## Licencias

El contenido original se rige por la [licencia del repositorio](LICENSE). La tipografía local [Inter](public/fuentes/OFL.txt) se distribuye bajo la licencia SIL Open Font License 1.1.
