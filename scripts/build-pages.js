"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist");
const staticFiles = [
  "index.html",
  "styles.css",
  "app.js",
  "subscription-config.js",
  "sw.js",
  "manifest.json",
  "favicon.svg",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png",
  "og-image.png",
  "robots.txt",
  "sitemap.xml",
  "404.html",
  "routes.json",
  "_headers",
  "_redirects",
];

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const file of staticFiles) {
  const source = path.join(root, file);
  if (!fs.existsSync(source) || !fs.statSync(source).isFile()) {
    throw new Error(`Required static asset is missing: ${file}`);
  }
  fs.copyFileSync(source, path.join(output, file));
}

if (
  fs.existsSync(path.join(output, "api")) ||
  fs.existsSync(path.join(output, "node_modules"))
) {
  throw new Error(
    "Server-only source or dependencies must not be published to Cloudflare Pages.",
  );
}

console.log(
  `Cloudflare Pages output ready: ${staticFiles.length} static files in dist/`,
);
