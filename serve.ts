// serve.ts — a tiny static server for playing LANTERNBOUND locally.
//   node serve.ts   then open the printed address in desktop Chrome.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const gameRoot = join(fileURLToPath(new URL(".", import.meta.url)), "game");
const mimeTypes = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(
    new URL(request.url, "http://localhost").pathname));
  const file = join(gameRoot, path === "/" ? "index.html" : path);
  if (!file.startsWith(gameRoot)) { response.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    response.writeHead(200, {
      "content-type": mimeTypes[extname(file)] || "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404).end("not found");
  }
}).listen(8080, () => console.log("LANTERNBOUND at http://localhost:8080"));
