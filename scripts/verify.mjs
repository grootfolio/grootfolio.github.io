// language: JavaScript (ESM), file: scripts/verify.mjs, runtime: Node 18+, target: CI build check
// Zero-dependency pre-deploy check: required files exist, JS parses as it will in the browser,
// and every ./ asset referenced by the page resolves. Exit code 1 = build fails.
import { existsSync, readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";

let failed = 0;
const ok = (msg) => console.log(`ok    ${msg}`);
const fail = (msg) => { console.error(`FAIL  ${msg}`); failed++; };

// 1. Files the site cannot work without
const REQUIRED = ["index.html", "style.css", "main.js", "serve.mjs", "public/portfolio_room.glb"];
for (const file of REQUIRED) {
    if (!existsSync(file) || statSync(file).size === 0) fail(`missing or empty: ${file}`);
    else ok(file);
}

// 2. Syntax: main.js is an ES module loaded by <script type="module">, serve.mjs runs on Node
try {
    execFileSync(process.execPath, ["--input-type=module", "--check"], { input: readFileSync("main.js") });
    ok("main.js syntax (ES module)");
} catch (error) {
    fail(`main.js syntax error:\n${error.stderr?.toString() || error.message}`);
}
try {
    execFileSync(process.execPath, ["--check", "serve.mjs"]);
    ok("serve.mjs syntax");
} catch (error) {
    fail(`serve.mjs syntax error:\n${error.stderr?.toString() || error.message}`);
}

// 3. Every ./ asset referenced in real markup (HTML comments stripped — the comment holds an example template)
const html = readFileSync("index.html", "utf8").replace(/<!--[\s\S]*?-->/g, "");
const refs = [...new Set([...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((match) => match[1]))];
for (const ref of refs) {
    if (existsSync(ref)) ok(`index.html -> ./${ref}`);
    else fail(`index.html references a missing asset: ./${ref}`);
}

// 4. The 3D room model loaded by main.js
const model = readFileSync("main.js", "utf8").match(/loader\.load\(\s*["']\.\/([^"']+)["']/);
if (!model || !existsSync(model[1])) fail("main.js loader.load() target is missing");
else ok(`main.js -> ./${model[1]}`);

if (failed) {
    console.error(`\n${failed} check(s) failed — build aborted`);
    process.exit(1);
}
console.log("\nall static build checks passed");
