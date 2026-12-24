// language: JavaScript (ESM), file: serve.mjs, runtime: Node 18+, target: local preview
// Zero-dependency static server. The page uses ES modules + fetch() for the GLB,
// so it must be opened over http:// — double-clicking index.html (file://) will not work.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(".");
const port = Number(process.env.PORT || 5173);
const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".glb": "model/gltf-binary",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
};

createServer(async (req, res) => {
    try {
        const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
        let filePath = normalize(join(root, pathname));
        if (!filePath.startsWith(root)) {
            res.writeHead(403).end("Forbidden");
            return;
        }
        const info = await stat(filePath).catch(() => null);
        if (info?.isDirectory()) filePath = join(filePath, "index.html");
        const body = await readFile(filePath);
        res.writeHead(200, {
            "Content-Type": types[extname(filePath).toLowerCase()] ?? "application/octet-stream",
            "Content-Length": body.length,
        });
        res.end(body);
    } catch {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
    }
}).listen(port, "127.0.0.1", () => {
    console.log(`Serving ${root} at http://localhost:${port}`);
});
