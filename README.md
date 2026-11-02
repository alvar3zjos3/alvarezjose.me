# José Álvarez — alvarezjose.me

Landing de “Próximamente” en HTML, CSS y JavaScript nativos. La página pública se sirve como archivos estáticos desde Cloudflare Pages. Las solicitudes de aviso se envían, por separado, a una Vercel Function Node que entrega un correo a través del SMTP autenticado de Mailcow. No se usa una base de datos ni un servicio de listas de marketing.

## Arquitectura y archivos principales

- `index.html`, `styles.css`, `app.js` y `subscription-config.js`: interfaz adaptable y accesible, validación en vivo, consentimiento, animaciones respetuosas con movimiento reducido y URL de envío configurable.
- `api/subscribe.js`: Vercel Function `POST /api/subscribe`, con validación de datos/consentimiento, comprobación de origen, honeypot, límite básico por IP y envío SMTP seguro.
- `scripts/build-pages.js`: copia a `dist/` una lista explícita de archivos públicos. Excluye `/api`, dependencias, archivos de trabajo y la plantilla de entorno.
- `sw.js`, `manifest.json`, iconos y `og-image.png`: instalación PWA, app shell offline y vista previa social.
- `robots.txt`, `sitemap.xml`, `404.html`, `_headers`, `_redirects`, `wrangler.toml`, `netlify.toml` y `vercel.json`: SEO y configuración de publicación estática.
- `.env.example`: nombres y valores públicos predeterminados para Vercel; no contiene la contraseña SMTP.

## Flujo de aviso por correo

Al aceptar la casilla y enviar, el navegador hace `POST` JSON a la Vercel Function. Esta autentica contra `mail.alvarezjose.me` y envía una notificación desde `noreply@alvarezjose.me` a `correo@alvarezjose.me`; el correo de la persona se usa como `Reply-To`. Solo la respuesta 2xx de la función, posterior a la aceptación de Mailcow, confirma la solicitud en la interfaz.

No se envía una confirmación automática al visitante y su dirección no se incorpora a una newsletter: el aviso queda como correo recibido en el buzón destinatario. Para una lista de contactos, confirmación de suscripción o bajas automáticas, habrá que añadir un proveedor de mailing o una base de datos/CRM.

El hostname SMTP configurado es `mail.alvarezjose.me`, no una URL HTTPS. Se usa el puerto 587 con STARTTLS forzado y certificado validado, o 465 con TLS implícito; el handler rechaza otros puertos. Si `noreply@alvarezjose.me` es un alias y no una cuenta SMTP autenticable, configura `SMTP_USER` con la cuenta permitida para autenticarse y confirma que Mailcow autorice el remitente `SMTP_FROM`.

## Variables de entorno de Vercel

Añádelas en **Vercel → Project → Settings → Environment Variables**, para Preview y Production según necesites:

| Variable          | Valor sugerido                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| `SMTP_HOST`       | `mail.alvarezjose.me`                                                                           |
| `SMTP_PORT`       | `587` (STARTTLS) o `465` (TLS implícito); no uses el puerto 25                                  |
| `SMTP_USER`       | `general@alvarezjose.me` o el login SMTP autorizado por Mailcow                                 |
| `SMTP_PASSWORD`   | Contraseña de la cuenta SMTP; introdúcela únicamente en el panel de Vercel, nunca en chat o Git |
| `SMTP_FROM`       | `noreply@alvarezjose.me`                                                                        |
| `NOTIFY_TO`       | `correo@alvarezjose.me`                                                                         |
| `ALLOWED_ORIGINS` | `https://alvarezjose.me,https://www.alvarezjose.me`                                             |

El handler trae defaults para host, puerto, usuario, remitente, destinatario y orígenes; declarar los valores en Vercel facilita la auditoría. `SMTP_PASSWORD` es obligatorio y no tiene default. Regenera el deployment después de cambiar variables. No uses una API key de Mailcow: SMTP requiere la contraseña de una cuenta autorizada.

## Vercel: función y estáticos

Importa el repositorio en Vercel con root directory `/` y Node.js 22 o superior. Vercel detecta pnpm desde el lockfile/package manager, ejecuta `pnpm build:pages` y publica solo `dist/`, tal como especifica `vercel.json`. El directorio raíz `api/` se detecta aparte como función `POST /api/subscribe`; las pruebas, el README, la plantilla de entorno y el código de servidor no se publican como archivos estáticos. Nodemailer está fijado en `package.json` y `pnpm-lock.yaml`.

Asocia en Vercel el dominio `api.alvarezjose.me` a la función y configura el registro DNS que Vercel indique en Cloudflare; también se puede usar el hostname `*.vercel.app`. Cuando esté desplegada, prueba la función desde el origen de la landing con las variables SMTP configuradas.

## Cloudflare Pages: landing estática

Configura el proyecto Pages así:

- Root directory: `/`
- Build command: `pnpm build:pages`
- Build output directory: `dist`
- Node.js: 22 o superior, si el entorno permite fijarlo

El script publica exclusivamente los estáticos y no incluye `/api`, dependencias ni variables de entorno. Añade `alvarezjose.me` como custom domain en Pages y configura allí DNS/HTTPS.

Cloudflare Pages `_redirects` **no admite redirecciones por dominio/host**. Para `www.alvarezjose.me` → `alvarezjose.me`, añade también `www` como custom domain y crea en Cloudflare una regla de redirección por hostname que conserve el path. `vercel.json` ya incluye una redirección equivalente si se sirve la página desde Vercel. El `_redirects` del repo solo normaliza `/index.html` a `/`.

Para publicar con Wrangler, desde la raíz del repositorio ejecuta:

```bash
pnpm install --frozen-lockfile
pnpm build:pages
npx wrangler pages deploy dist --project-name alvarezjose-me
```

`netlify.toml` se incluye como alternativa de **publicación estática**; el endpoint de correo sigue siendo la función alojada en Vercel.

## Conectar la landing con la función

`subscription-config.js` ya apunta al hostname recomendado. Cuando Vercel tenga asociado `api.alvarezjose.me`, la URL de la interfaz será `https://api.alvarezjose.me/api/subscribe`. Si se usa el hostname de Vercel, sustituye el endpoint en ese archivo y despliega otra vez Pages. `ALLOWED_ORIGINS` debe enumerar el origen HTTPS exacto de la landing; el navegador nunca recibe credenciales SMTP. La función responde `OPTIONS` para CORS y `POST` en JSON.

## Privacidad, resiliencia y límites

Sin conexión, la solicitud queda pendiente en el almacenamiento local de ese navegador por un máximo de 30 días y se reintenta al reconectarse o volver a abrir el sitio. No se envía a Mailcow hasta que la función acepte la petición; la interfaz permite eliminar la cola. No se sincroniza entre dispositivos.

Cloudflare Pages sirve la landing sin depender de Vercel, Mailcow ni de una base de datos: un fallo de correo afecta los avisos, no el HTML. El handler incluye un honeypot y un límite básico en memoria por instancia; para protegerlo frente a abuso sostenido, añade una regla de rate limiting/WAF en la capa de la API. No hay persistencia fuera de la bandeja de entrada ni reintento del correo saliente si Mailcow lo rechaza. Revisa Spam, reputación de dominio y registros SPF/DKIM/DMARC antes del lanzamiento.

## Prueba local

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm build:pages
python3 -m http.server 3000 --directory dist
```

Las pruebas de `api/subscribe.js` sustituyen Nodemailer por un mock: no envían mensajes ni contactan a Mailcow. El Service Worker requiere HTTPS o `localhost`; después de la primera carga completa, se puede verificar la navegación offline desde el navegador.

## Referencias oficiales

- [Cloudflare Pages: Redirects](https://developers.cloudflare.com/pages/configuration/redirects/) — `_redirects` maneja rutas, no reglas por hostname; para el redirect `www` debe usarse una regla de Cloudflare.
- [Vercel: Configuring a Build](https://vercel.com/docs/builds/configure-a-build) — comportamiento del directorio de salida estático.
- [Vercel: `vercel.json`](https://vercel.com/docs/project-configuration/vercel-json) — propiedad `outputDirectory` y detección de funciones en `/api`.
- [Mailcow: configuración de cliente](https://docs.mailcow.email/client/client-outlook/) — hostname y puertos de envío autenticado.
- [Vercel: funciones y SMTP](https://vercel.com/kb/guide/serverless-functions-and-smtp) — consideraciones de SMTP saliente en funciones.
