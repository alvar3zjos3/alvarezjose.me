# José Álvarez — alvarezjose.me

Landing de “Próximamente” hecha con HTML, CSS y JavaScript nativos. Cloudflare Pages sirve la página estática y una función de Vercel gestiona el correo por SMTP de Mailcow. No se usa una base de datos.

El código y los materiales originales están bajo la [licencia propietaria](LICENSE): se reserva su uso al titular, José Álvarez. Las dependencias externas conservan sus licencias respectivas.

## Archivos principales

- `index.html`, `styles.css`, `app.js` y `subscription-config.js`: página, diseño adaptable, accesibilidad, animaciones y dirección pública de la función de correo.
- `api/subscribe.js`: función `POST /api/subscribe`; valida el formulario, notifica al propietario y envía la confirmación al visitante.
- `scripts/build-pages.js`: genera `dist/` con una lista limitada de archivos públicos; excluye el código de API y los archivos de entorno.
- `sw.js`, `manifest.json`, iconos y `og-image.png`: instalación PWA, funcionamiento offline y vista previa al compartir.
- `robots.txt`, `sitemap.xml`, `404.html`, `_headers`, `_redirects`, `wrangler.toml`, `netlify.toml` y `vercel.json`: SEO y configuración de alojamiento.
- `.env.example`: plantilla sin contraseña SMTP. `tests/smtp.test.env` contiene valores ficticios y solo se usa para pruebas simuladas.

## Configuración del correo mediante variables de entorno

El código **no contiene valores predeterminados de conexión SMTP**. Para desarrollo local, copia la plantilla y completa las variables:

```powershell
Copy-Item .env.example .env
```

En macOS o Linux, usa `cp .env.example .env`. El archivo `.env` está excluido de Git; **no lo subas a GitHub ni compartas su contraseña**. La función carga esas variables mediante `dotenv` cuando se ejecuta localmente.

En Vercel, agrega las mismas variables en **Settings → Environment Variables**. Vercel proporciona estas variables al proceso de la función; no se debe publicar un archivo `.env` con secretos. Después de guardarlas, vuelve a desplegar.

| Variable          | Valor o indicación                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `SMTP_HOST`       | `mail.alvarezjose.me`                                                                                       |
| `SMTP_PORT`       | `587` para STARTTLS o `465` para TLS; no uses `25`                                                          |
| `SMTP_USER`       | Usuario real autorizado para iniciar sesión en Mailcow; no presupongas que un alias sirve para autenticarse |
| `SMTP_PASSWORD`   | Contraseña SMTP de esa cuenta. Obligatoria y privada                                                        |
| `SMTP_FROM`       | `noreply@alvarezjose.me`, solo si Mailcow permite enviar como ese alias                                     |
| `NOTIFY_TO`       | `correo@alvarezjose.me`                                                                                     |
| `ALLOWED_ORIGINS` | Orígenes permitidos, separados por coma; por ejemplo `https://alvarezjose.me,https://www.alvarezjose.me`    |

Todas son obligatorias. Si falta una, la función no acepta solicitudes y devuelve un error en español. El alias `noreply@alvarezjose.me` puede ser el remitente, pero `SMTP_USER` debe ser una cuenta que realmente pueda autenticarse. Si es necesario, configura allí el buzón real autorizado y confirma en Mailcow que ese buzón puede enviar usando el alias como remitente.

La dirección del endpoint que usa el navegador está en `subscription-config.js`. Es una URL pública, no una contraseña SMTP; el navegador no puede leer secretos de `.env`.

## Qué ocurre al enviar el formulario

Con el consentimiento del visitante, la función envía primero un aviso desde el remitente configurado a `correo@alvarezjose.me`. Si Mailcow acepta ese aviso, intenta enviar al visitante una confirmación breve indicando que recibió su solicitud, que solo recibirá otro mensaje cuando abra el sitio y que no se le añadirá a una lista de marketing.

La solicitud queda en el buzón; no hay base de datos ni envío masivo automático cuando el sitio abra. El aviso de apertura posterior tendrás que enviarlo manualmente o añadir un servicio de mailing. Si Mailcow acepta el aviso al propietario pero rechaza la confirmación, la página informa que la solicitud sí llegó, pero que no se pudo enviar la confirmación. No reintenta toda la solicitud en ese caso, para evitar duplicar el aviso al propietario.

## Despliegue en Vercel

Importa el repositorio que contiene `api/subscribe.js`, selecciona la carpeta raíz y usa Node.js 22 o posterior. El proyecto ejecuta `pnpm build:pages`, publica los archivos estáticos de `dist/` y Vercel detecta `api/subscribe.js` como función. Agrega allí todas las variables descritas arriba.

En **Settings → Domains**, agrega `api.alvarezjose.me`. Copia exactamente el registro DNS que Vercel te indique y créalo en Cloudflare como **Solo DNS**. No cambies los registros `MX`, SPF, DKIM, DMARC ni el registro `mail`, pues corresponden al correo. La función debe estar desplegada y el DNS del subdominio debe resolver para que el formulario pueda conectarse.

## Despliegue de la página en Cloudflare Pages

Configura el proyecto Pages con la raíz del repositorio, comando `pnpm build:pages` y directorio de salida `dist`. Añade el dominio correspondiente como dominio personalizado en Pages.

Cloudflare Pages `_redirects` maneja rutas, no reglas por dominio. Para dirigir `www.alvarezjose.me` a `alvarezjose.me`, añade `www` como dominio personalizado y crea una regla de redirección de hostname en Cloudflare. El archivo `_redirects` del repositorio solo normaliza `/index.html` a `/`.

También puedes desplegar con Wrangler desde la raíz:

```bash
pnpm install --frozen-lockfile
pnpm build:pages
npx wrangler pages deploy dist --project-name alvarezjose-me
```

`netlify.toml` se conserva como alternativa para publicar la página estática; la función de correo sigue alojada en Vercel.

## Pruebas y funcionamiento sin conexión

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm build:pages
python3 -m http.server 3000 --directory dist
```

Las pruebas cargan `tests/smtp.test.env`, un archivo con valores ficticios separados de la configuración real, y sustituyen Nodemailer por un simulador. No mandan correos ni se conectan a Mailcow. El Service Worker funciona sobre HTTPS o `localhost`. Cuando no hay conexión, la solicitud queda almacenada en ese navegador hasta 30 días, se reintenta al reconectarse y el visitante puede borrarla.

Cloudflare Pages sirve la landing sin depender de Vercel, Mailcow ni de una base de datos. Si falla el servicio de correo, la página sigue disponible. La función incluye una trampa anti-spam y un límite básico por instancia; para frenar abuso sostenido, configura límites en Vercel o en la capa DNS/proxy.
