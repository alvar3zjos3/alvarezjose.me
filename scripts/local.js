import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const file = new URL("../.env", import.meta.url);
const local = existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};

export const previewPort = Number(process.env.PORT ?? local.PORT ?? 4173);
export const testBrowser = process.env.BROWSER ?? local.BROWSER ?? "chromium";
