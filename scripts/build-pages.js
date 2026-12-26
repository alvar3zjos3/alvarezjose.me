import {
  cpSync,
  mkdirSync,
  rmSync,
  readFileSync,
  writeFileSync,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { origin, projectPath, projects } from "./content.js";
import { brand, page, homeBody, missingBody, projectBody } from "./pages.js";
import { cover } from "./covers.js";

const dist = new URL("../dist/", import.meta.url);
const write = (file, content) => writeFileSync(new URL(file, dist), content);
rmSync(dist, { recursive: true, force: true });
cpSync(new URL("../public/", import.meta.url), dist, { recursive: true });
mkdirSync(new URL("proyectos/", dist));
write("index.html", page({ body: homeBody }));
write("404.html", page({ body: missingBody, missing: true }));
write(
  "favicon.svg",
  brand
    .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ')
    .replace('fill="currentColor"', 'fill="#fff"')
    .replace(
      'viewBox="0 0 66 40">',
      'viewBox="-6 -19 78 78"><rect x="-6" y="-19" width="78" height="78" rx="14" fill="#090909"/>',
    ),
);

projects.forEach((project, i) => {
  write(
    projectPath(project).slice(1) + ".html",
    page({ project, body: projectBody(project, i) }),
  );
  write("arte/" + project.slug + ".svg", cover(project.slug));
});
const routes = ["/", ...projects.map(projectPath)];
write(
  "robots.txt",
  `User-agent: *
Allow: /
Sitemap: ${origin}/sitemap.xml
`,
);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((path) => `  <url><loc>${origin}${path}</loc></url>`).join("\n")}
</urlset>
`,
);
// IndexNow requiere una clave pública accesible en la raíz del mismo dominio.
const key = "75772f4d5aad4b12bdfd307027ffb7f7";
write(key + ".txt", key);
const hash = createHash("sha256");
for (const file of readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.parentPath + "/" + entry.name)
  .sort()) {
  hash.update(readFileSync(file));
}
const worker = readFileSync(new URL("sw.js", import.meta.url), "utf8");
write(
  "sw.js",
  worker
    .replace("__BUILD__", hash.digest("hex").slice(0, 16))
    .replace(
      "__COVERS__",
      JSON.stringify(projects.map((p) => "/arte/" + p.slug + ".svg")),
    ),
);
console.log(`Sitio generado con ${routes.length} páginas públicas en dist/.`);
