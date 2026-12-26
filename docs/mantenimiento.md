# Mantenimiento del portafolio

El sitio se genera con Node.js y se publica como HTML estático. Las páginas, los enlaces y la navegación funcionan sin JavaScript. La galería interactiva, el reloj y la lectura sin conexión se activan en navegadores compatibles.

## Desarrollo local

Usa Node.js 24 y pnpm 11.25.0. Ejecuta los comandos desde la raíz del repositorio.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Abre `localhost:4173` en el navegador. El servidor de desarrollo solo acepta conexiones locales. Tras cambiar el contenido, vuelve a compilar y reinicia el servidor.

| Para editar | Archivo |
| --- | --- |
| Perfil, proyectos y enlaces | `scripts/content.js` |
| Plantillas, navegación y metadatos | `scripts/pages.js` |
| Ilustraciones de los proyectos | `scripts/covers.js` |
| Tipografía y diseño adaptable | `public/styles.css` |
| Galería y reloj | `public/app.js` |
| Lectura sin conexión | `scripts/sw.js` |

## Configuración privada

El archivo `.env` es opcional y debe permanecer en la raíz local, junto a `package.json`. La compilación no lee las variables de desarrollo.

| Variable | Uso | Valor predeterminado |
| --- | --- | --- |
| `PORT` | Puerto de la vista previa | `4173` |
| `BROWSER` | Motor de Playwright para las pruebas de navegación | `chromium` |

Git, la CLI de Vercel y la compilación excluyen los archivos de entorno. Todo lo que se incorpora al HTML, al JavaScript del navegador o a los recursos de `dist/` es público. Si una futura integración necesita credenciales, debe usarlas una función de servidor y guardarlas en las variables privadas de Vercel.

## Pruebas

```sh
pnpm audit --audit-level moderate
pnpm test
pnpm exec playwright install --with-deps chromium firefox webkit
pnpm test:browser
BROWSER=firefox pnpm test:browser
BROWSER=webkit pnpm test:browser
```

GitHub Actions ejecuta estas comprobaciones en los PR y en `main`. Las pruebas cubren metadatos, recursos, enlaces, teclado, accesibilidad con axe y vistas de 320 a 1440 píxeles. Chromium comprueba la actualización de la caché y el acceso a páginas visitadas sin conexión.

## Publicación

Vercel genera `dist/` con `pnpm build:pages` y sirve las fichas sin extensión. Después de desplegar, revisa [la portada](https://alvarezjose.me/), el [mapa del sitio](https://alvarezjose.me/sitemap.xml) y las [reglas de rastreo](https://alvarezjose.me/robots.txt).

El archivo de validación de IndexNow que se distribuye desde `public/` contiene un identificador público. El nombre del archivo y su contenido deben coincidir. Tras publicar cambios en las páginas, `node scripts/indexnow.js` comprueba que la compilación coincida con producción antes de enviar las URL a IndexNow. Un envío aceptado queda pendiente de la decisión de cada buscador.

El registro de verificación de Google se conserva en el DNS del dominio. La cobertura de las páginas se consulta en [Search Console](https://search.google.com/search-console/) y [Bing Webmaster Tools](https://www.bing.com/webmasters/).
