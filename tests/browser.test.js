import { test, after } from "node:test";
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
import axe from "axe-core";
import { testBrowser as engine } from "../scripts/local.js";
import { startPreview } from "../scripts/serve.js";
import { projects, projectPath } from "../scripts/content.js";

const browsers = { chromium, firefox, webkit };
assert.ok(
  Object.hasOwn(browsers, engine),
  "BROWSER debe ser chromium, firefox o webkit.",
);
const browser = await browsers[engine].launch();
const { server, url } = await startPreview();
after(async () => {
  await browser.close();
  server.close();
});

test("Las páginas se adaptan desde móvil hasta escritorio y pasan las comprobaciones de accesibilidad", async (t) => {
  const page = await browser.newPage({ serviceWorkers: "block" });
  t.after(() => page.close());
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (response) => {
    if (response.status() >= 400 && !response.url().endsWith("/no-existe"))
      errors.push(response.url());
  });
  for (const path of ["/", ...projects.map(projectPath), "/no-existe"]) {
    const response = await page.goto(url + path);
    assert.equal(response.status(), path === "/no-existe" ? 404 : 200);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((img) => {
          img.loading = "eager";
          return img.decode();
        }),
      );
    });
    await page.addScriptTag({ content: axe.source });
    for (const width of [320, 390, 760, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 840 });
      const fits = await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      );
      assert.ok(fits, path + " desborda a " + width);
      if (width === 390 || width === 1440) {
        const issues = await page.evaluate(async () =>
          (
            await window.axe.run(document, {
              runOnly: {
                type: "tag",
                values: [
                  "wcag2a",
                  "wcag2aa",
                  "wcag21a",
                  "wcag21aa",
                  "wcag22aa",
                ],
              },
            })
          ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        );
        assert.deepEqual(
          issues,
          [],
          path + " a " + width + " px " + JSON.stringify(issues),
        );
      }
    }
  }
  assert.deepEqual(errors, []);
});

test("Teclado, galería circular, navegación y movimiento reducido", async (t) => {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  t.after(() => page.close());
  await page.goto(url);
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").getAttribute("href"), "#contenido");
  assert.equal(
    await page
      .locator("html")
      .evaluate((e) => getComputedStyle(e).scrollBehavior),
    "auto",
  );
  for (const [button, n] of [
    ["anterior", 3],
    ["anterior", 2],
    ["siguiente", 3],
    ["siguiente", 1],
  ]) {
    await page
      .getByRole("button", { name: "Escultura " + button })
      .press("Enter");
    await page.waitForSelector('.art img[src$="/arte/forma-' + n + '.webp"]', {
      timeout: 5000,
    });
  }
  await page.getByRole("link", { name: "Ver proyectos", exact: true }).click();
  assert.ok(page.url().endsWith("#proyectos"));
  await page.locator(".card").first().click();
  await page.waitForURL(url + projectPath(projects[0]));
  assert.equal(
    await page
      .getByRole("link", { name: "Abrir el editor" })
      .getAttribute("href"),
    "https://dev-readme-contributions.vercel.app/generador",
  );
  await page.locator(".next").click();
  await page.waitForURL(url + projectPath(projects[1]));
  await page.locator(".contact").click();
  assert.ok(page.url().endsWith("#contacto"));
});

test("Sin JavaScript siguen disponibles las páginas y los enlaces sociales", async (t) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  t.after(() => page.close());
  await page.goto(url);
  assert.equal(await page.locator(".art button").first().isVisible(), false);
  assert.equal(await page.locator(".card").count(), 4);
  assert.equal(await page.locator(".social").count(), 2);
});

test(
  "La instalación sustituye la antigua caché y recupera páginas visitadas sin red",
  { skip: engine !== "chromium" },
  async (t) => {
    const page = await browser.newPage();
    t.after(() => page.close());
    await page.goto(url + "/robots.txt");
    await page.evaluate(() =>
      caches.open("alvarezjose-shell-v2").then(() => true),
    );
    await page.goto(url);
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
      null,
      { timeout: 10000 },
    );
    assert.equal(
      await page.evaluate(() => caches.has("alvarezjose-shell-v2")),
      false,
    );
    await page.goto(url + projectPath(projects[0]));
    await page.context().setOffline(true);
    await page.goto(url);
    assert.equal(await page.locator(".card").count(), 4);
    await page.getByRole("button", { name: "Escultura siguiente" }).click();
    await page.getByText("Sin conexión").waitFor({ timeout: 5000 });
    assert.equal(
      await page.locator(".art img").getAttribute("src"),
      "/arte/forma-1.webp",
    );
    await page.goto(url + projectPath(projects[0]));
    assert.equal(await page.locator("h1").textContent(), projects[0].title);
  },
);
