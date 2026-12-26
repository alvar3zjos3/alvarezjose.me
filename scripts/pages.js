import {
  origin,
  github,
  instagram,
  projects,
  projectPath,
  source,
  bio,
} from "./content.js";

const paths = {
  arrow: "M5 12h14m-7-7 7 7-7 7",
  upRight: "M5 19 19 5M6 5h13v13",
  down: "M12 4v16m-7-7 7 7 7-7",
  back: "M19 12H5m7-7-7 7 7 7",
  up: "M12 20V4m-7 7 7-7 7 7",
  github:
    "M9 21v-3.8c-3.7 1.1-3.7-1.6-5.3-2M15 21v-3.6a3 3 0 0 0-.8-2.2c2.8-.3 5.8-1.4 5.8-6a4.6 4.6 0 0 0-1.3-3.3c.4-1.1.3-2.4-.2-3.5a7.3 7.3 0 0 0-3.8 1.4 13 13 0 0 0-5.4 0 7.3 7.3 0 0 0-3.8-1.4 5 5 0 0 0-.2 3.5A4.6 4.6 0 0 0 4 9.2c0 4.6 3 5.7 5.8 6a3 3 0 0 0-.8 2.2",
  instagram:
    "M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM17.2 6.8h.1",
  globe:
    "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM3 12h18M12 2.5c-5.5 4-5.5 15 0 19 5.5-4 5.5-15 0-19Z",
};
const icon = (name) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
export const brand = `<svg class="logo" aria-hidden="true" viewBox="0 0 66 40" fill="currentColor"><path d="M5 24h9l-1 3c-1.7 6 6.9 6.2 8.7.2L29 2h10l-8.3 27C26.4 43 0 42 4 27Z"/><path d="M27 38 49 2h10l5.5 36h-10L54 32H41l-3.4 6Zm18-13h8.2l-1.5-12Z" fill-rule="evenodd"/></svg>`;
const num = (i) => String(i + 1).padStart(2, "0");
const social = (url, name) =>
  `<a class="social" href="${url}">${icon(name.toLowerCase())}${name}${icon("upRight")}</a>`;
const header = (
  home,
) => `<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="wrap top">
  <a class="brand" href="/" aria-label="José Álvarez, inicio">${brand}</a>
  <nav aria-label="Principal">
    <a href="/#inicio" ${home ? 'aria-current="page"' : ""}>Inicio</a>
    <a href="/#proyectos" ${home ? "" : 'aria-current="location"'}>Proyectos</a>
    <a href="/#sobre-mi">Sobre mí</a>
  </nav>
  <a href="#contacto" class="pill contact">Contacto ${icon("upRight")}</a>
</header>`;
const footer = `<footer id="contacto" class="wrap">
  <div class="foot">
    <h2>Hablemos<span>.</span></h2>
    <div class="links">${social(github, "GitHub")}${social(instagram, "Instagram")}</div>
  </div>
  <div class="bottom"><small>© ${new Date().getUTCFullYear()} José Álvarez</small><a href="#inicio">Volver arriba ${icon("up")}</a></div>
</footer>`;
const art = `<figure class="art" aria-label="Serie de esculturas digitales">
  <div class="object"><img src="/arte/forma-1.webp" alt="Nudo de metal estriado con tres lóbulos" width="1120" height="1120" fetchpriority="high"></div>
  <figcaption hidden>
    <button type="button" aria-label="Escultura anterior" data-step="-1">${icon("back")}</button>
    <span aria-live="polite" aria-atomic="true"><b>01</b> / 03</span>
    <button type="button" aria-label="Escultura siguiente" data-step="1">${icon("arrow")}</button>
  </figcaption>
</figure>`;
const coverImage = (p, lazy = true) =>
  `<img src="/arte/${p.slug}.svg" alt="" width="900" height="560" ${lazy ? 'loading="lazy"' : ""}>`;
const card = (p, i) => `<article>
  <a class="card" href="${projectPath(p)}">
    <div class="cover">${coverImage(p)}<span aria-hidden="true">${num(i)}</span></div>
    <div class="title"><h3>${p.title}</h3>${icon("arrow")}</div>
    <div class="tech">${p.type} <span>·</span> ${p.stack[0]}</div>
  </a>
  <p>${p.summary}</p>
</article>`;

export const homeBody = `<section class="hero wrap" aria-labelledby="nombre">
  <div class="intro">
    <div class="micro location">${icon("globe")} España <span></span> <time hidden></time></div>
    <h1 id="nombre">José<br>Álvarez<span>.</span></h1>
    <p>${bio}</p>
    <div class="buttons"><a class="pill primary" href="#proyectos">Ver proyectos ${icon("down")}</a>
    <a class="plain" href="${github}">${icon("github")} GitHub ${icon("upRight")}</a></div>
  </div>
  ${art}
</section>
<section id="proyectos" class="wrap section">
  <div class="row"><h2>Proyectos <sup>${num(projects.length - 1)}</sup></h2>
  <a class="plain" href="${github}?tab=repositories">Ver todos <span>en GitHub</span> ${icon("upRight")}</a></div>
  <div class="gallery">${projects.map(card).join("")}</div>
</section>
<section id="sobre-mi" class="wrap section split">
  <h2>Sobre mí</h2>
  <div>
    <p class="lead">Soy José Álvarez, desarrollador web en España. Me interesa todo lo que hay entre la interfaz y el servidor.</p>
    <p>¿Cómo puedo mostrar lo que hago sin editar mi perfil cada semana? En mis proyectos para GitHub abordo esa pregunta desde tres ángulos. La API calcula las estadísticas, el editor les da forma y una automatización se encarga de publicarlas.</p>
    <p>También administro servidores Linux e integro sistemas multimedia. Suelo trabajar con Debian y Ubuntu y usar Docker para desplegar servicios.</p>
    <dl><div><dt>Desarrollo web</dt><dd>TypeScript, JavaScript, React, Node.js</dd></div><div><dt>Sistemas</dt><dd>Linux, Docker, GitHub Actions</dd></div></dl>
  </div>
</section>`;

export function projectBody(p, i) {
  const next = projects[(i + 1) % projects.length];
  return `<article class="wrap project">
    <a class="plain" href="/#proyectos">${icon("back")} Proyectos</a>
    <header class="split">
      <div><p class="micro">${num(i)} / ${p.type}</p><h1>${p.title}</h1></div>
      <div><p class="lead">${p.summary}</p>
      <div class="buttons">
        ${p.url ? `<a href="${p.url.replaceAll("&", "&amp;")}" class="pill primary">${p.link} ${icon("upRight")}</a>` : ""}
        <a class="${p.url ? "plain" : "pill primary"}" href="${source(p)}">${icon("github")} Ver código ${icon("upRight")}</a>
      </div></div>
    </header>
    <div class="split story">
      <div>${coverImage(p, false)}<p class="tech">${p.stack.join(" · ")}</p></div>
      <div>
        <h2>El reto</h2><p>${p.challenge}</p>
        <h2>Cómo funciona</h2><p>${p.solution}</p><p>${p.detail}</p>
        <h2>Por dónde empezar</h2><p>${p.example}</p>
      </div>
    </div>
    <a class="next" href="${projectPath(next)}"><span class="micro">Siguiente proyecto</span><strong>${next.title} ${icon("arrow")}</strong></a>
  </article>`;
}

const person = {
  "@type": "Person",
  "@id": origin + "/#jose-alvarez",
  name: "José Álvarez",
  url: origin + "/",
  jobTitle: "Desarrollador web",
  sameAs: [github, instagram],
  knowsAbout: [
    "Desarrollo web",
    "Administración de servidores Linux",
    "Automatización",
    "GitHub Actions",
  ],
};
export function page({ project, missing = false, body }) {
  const home = !project && !missing;
  const url = origin + (project ? projectPath(project) : "/");
  const title = missing
    ? "Página no encontrada | José Álvarez"
    : project
      ? project.title + " | José Álvarez"
      : "José Álvarez | Desarrollo web, Linux y automatización";
  const description = missing
    ? "Vuelve al portafolio de José Álvarez."
    : (project?.summary ??
      "Portafolio de José Álvarez, desarrollador web en España. Proyectos de visualización de datos, automatización con GitHub Actions y sistemas Linux.");
  const structured = {
    "@context": "https://schema.org",
    "@type": home ? "ProfilePage" : "WebPage",
    name: title,
    description,
    url,
    inLanguage: "es",
    mainEntity: home
      ? person
      : project
        ? {
            "@type": "SoftwareSourceCode",
            name: project.title,
            codeRepository: source(project),
            description,
            author: person,
            url,
            programmingLanguage:
              project.slug === "dev-readme-contributions"
                ? "TypeScript"
                : "JavaScript",
          }
        : undefined,
  };
  return `<!doctype html>
<html lang="es" id="inicio">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="author" content="José Álvarez">
  <meta name="theme-color" content="#090909">
  <meta name="color-scheme" content="dark">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.json">
  <link rel="preload" href="/fuentes/inter.woff2" as="font" type="font/woff2" crossorigin>
  ${
    missing
      ? '<meta name="robots" content="noindex">'
      : `<link rel="canonical" href="${url}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="${home ? "profile" : "website"}">
  <meta property="og:locale" content="es_ES">
  <meta property="og:site_name" content="José Álvarez">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${origin}/portafolio.png">
  <meta property="og:image:alt" content="José Álvarez. Desarrollo web, Linux y automatización">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(structured).replaceAll("<", "\\u003c")}</script>`
  }
  <link rel="stylesheet" href="/styles.css">
  <script defer src="/app.js"></script>
</head>
<body>
  ${header(home)}
  <main id="contenido">${body}</main>
  ${footer}
</body>
</html>
`;
}
export const missingBody = `<section class="wrap missing"><p class="micro">Error 404</p><h1>Página no encontrada</h1><a class="pill primary" href="/">${icon("back")} Volver al inicio</a></section>`;
