import { createServer } from "node:http";
import { extname } from "node:path";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const dist = new URL("../dist/", import.meta.url);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
export function serve() {
  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname;
      if (
        !/^\/[a-zA-Z0-9._/-]*$/.test(path) ||
        path.includes("..") ||
        path.includes("//")
      )
        throw Error();
      const file =
        path === "/"
          ? "index.html"
          : path.slice(1) + (extname(path) ? "" : ".html");
      const data = await readFile(new URL(file, dist));
      res.writeHead(200, {
        "Content-Type": types[extname(file)] || "application/octet-stream",
      });
      res.end(data);
    } catch {
      res.writeHead(404, { "Content-Type": types[".html"] });
      res.end(
        await readFile(new URL("404.html", dist)).catch(
          () => "Ejecuta primero la compilación.",
        ),
      );
    }
  });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 4173);
  serve().listen(port, "127.0.0.1", () =>
    console.log(`Portafolio en http://127.0.0.1:${port}`),
  );
}
