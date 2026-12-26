import { readdir, readFile } from "node:fs/promises";
import { origin, projectPath, projects } from "./content.js";

// El envío se hace manualmente tras el despliegue. Nunca se anuncian vistas previas.
const keys = (await readdir("dist")).filter((file) =>
  /^[a-f0-9]{32}\.txt$/.test(file),
);
if (keys.length !== 1)
  throw Error("Vuelve a generar el sitio antes de notificar.");
const key = keys[0].slice(0, -4);
const urlList = [origin + "/", ...projects.map((p) => origin + projectPath(p))];
const keyLocation = origin + "/" + keys[0];
for (const url of [keyLocation, origin + "/sitemap.xml", ...urlList]) {
  const path = new URL(url).pathname;
  const file =
    path === "/"
      ? "index.html"
      : path.slice(1) + (path.startsWith("/proyectos/") ? ".html" : "");
  const live = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (
    !live.ok ||
    (await live.text()).trim() !==
      (await readFile("dist/" + file, "utf8")).trim()
  ) {
    throw Error(
      "El contenido de producción aún no coincide con la compilación local en " +
        path,
    );
  }
}
const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(origin).hostname,
    key,
    keyLocation,
    urlList,
  }),
  redirect: "error",
  signal: AbortSignal.timeout(20000),
});
if (!response.ok) throw Error("IndexNow devolvió HTTP " + response.status);
console.log(
  `IndexNow recibió ${urlList.length} URL (HTTP ${response.status}). La indexación depende del buscador.`,
);
