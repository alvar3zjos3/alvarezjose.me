import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { previewPort } from "./local.js";

const dist = new URL("../dist/", import.meta.url);
const host = "localhost";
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

function resource(url) {
  const [path] = url.split("?", 1);
  if (path === "/") return "index.html";
  if (!/^\/[\w-]+(?:\/[\w-]+)*(?:\.[\w-]+)*$/.test(path)) return null;
  const extension = extname(path);
  if (extension && !Object.hasOwn(types, extension)) return null;
  return path.slice(1) + (extension ? "" : ".html");
}

async function respond(request, response, notFound) {
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  const file = resource(request.url);
  try {
    if (file) {
      const data = await readFile(new URL(file, dist));
      response.writeHead(200, {
        "Content-Type": types[extname(file)],
        "X-Content-Type-Options": "nosniff",
      });
      response.end(data);
      return;
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      response.writeHead(500).end();
      return;
    }
  }
  response.writeHead(404, { "Content-Type": types[".html"] });
  response.end(notFound);
}

export async function startPreview(port = 0) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError("El puerto de desarrollo no es válido.");
  }
  const notFound = await readFile(new URL("404.html", dist));
  const server = createServer((req, res) => respond(req, res, notFound));
  server.listen(port, host);
  await once(server, "listening");
  return { server, url: `http://${host}:${server.address().port}` };
}

if (import.meta.main) await startPreview(previewPort);
