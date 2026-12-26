import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  origin,
  github,
  instagram,
  projectPath,
  projects,
  source,
} from "../scripts/content.js";
const text = (path) => readFileSync("dist/" + path, "utf8");
const urls = ["/", ...projects.map(projectPath)];
const doc = (url) => text(url === "/" ? "index.html" : url.slice(1) + ".html");

test("El mapa solo incluye las cinco páginas públicas y coincide con robots.txt", () => {
  assert.equal(new Set(urls).size, 5);
  assert.deepEqual(
    [...text("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]),
    urls.map((u) => origin + u),
  );
  assert.ok(text("robots.txt").includes("Sitemap: " + origin + "/sitemap.xml"));
  assert.match(text("404.html"), /name="robots" content="noindex"/);
  assert.doesNotMatch(text("404.html"), /rel="canonical"/);
  const keys = readdirSync("dist").filter((n) => /^[a-f0-9]{32}\.txt$/.test(n));
  assert.equal(keys.length, 1);
  assert.equal(text(keys[0]) + ".txt", keys[0]);
});

test("Toda página tiene metadatos españoles, contenido estático y una entidad estructurada", () => {
  const titles = new Set();
  for (const [i, url] of urls.entries()) {
    const html = doc(url);
    assert.match(html, /<html lang="es"/);
    assert.equal(html.match(/<h1\b/g).length, 1);
    assert.ok(html.includes('rel="canonical" href="' + origin + url + '"'));
    assert.ok(
      html.includes('property="og:url" content="' + origin + url + '"'),
    );
    const schema = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
    );
    titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
    assert.equal(schema.url, origin + url);
    if (i === 0) {
      assert.equal(schema["@type"], "ProfilePage");
      assert.deepEqual(schema.mainEntity.sameAs, [github, instagram]);
    } else {
      assert.equal(schema.mainEntity.codeRepository, source(projects[i - 1]));
      assert.ok(doc("/").includes('href="' + url + '"'));
    }
    assert.ok(html.includes('href="' + github + '"'));
    assert.ok(html.includes('href="' + instagram + '"'));
    assert.doesNotMatch(
      html,
      /Próximamente|mailto:|correo@|subscribe|SMTP|<form\b/i,
    );
  }
  assert.equal(titles.size, urls.length);
});

test("Los recursos, las rutas y los fragmentos se resuelven sin salir del sitio", () => {
  for (const path of [...urls, "/404"]) {
    for (const [, value] of doc(path).matchAll(/(?:href|src)="(.*?)"/g)) {
      const u = new URL(value, origin + path);
      assert.equal(u.protocol, "https:");
      if (u.origin !== origin) continue;
      if (u.pathname.includes("."))
        assert.ok(readFileSync("dist" + u.pathname).length > 0);
      else {
        const html = doc(u.pathname);
        if (u.hash)
          assert.ok(html.includes('id="' + u.hash.slice(1) + '"'), value);
      }
    }
  }
  for (const item of JSON.parse(text("manifest.json")).icons)
    assert.ok(readFileSync("dist" + item.src).length);
  assert.doesNotMatch(text("sw.js"), /__(BUILD|COVERS)__/);
  assert.equal(
    readdirSync("dist", { recursive: true }).some((name) =>
      /(^|\/)(api|node_modules|\.env|tests|scripts)(\/|$)/.test(name),
    ),
    false,
  );
});
