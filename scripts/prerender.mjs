// Runs after "vite build": writes the finished home page into index.html, so people see it
// before any script has loaded, and lets the app page fetch its code in one go.
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = `${root}public/`;
const temp = `${root}node_modules/.prerender/`;
const read = (file) => readFileSync(out + file, "utf8");
const manifest = JSON.parse(read(".vite/manifest.json"));

await build({
  configFile: `${root}vite.config.ts`,
  logLevel: "warn",
  build: { ssr: "src/prerender.tsx", outDir: temp, emptyOutDir: true, copyPublicDir: false, manifest: false, rollupOptions: { input: `${root}src/prerender.tsx` } },
});
const { render } = await import(pathToFileURL(`${temp}prerender.js`));
const page = render();
if (page.length < 10_000) throw new Error("The home page came out empty");
const home = read("index.html");
if (!home.includes("<!--page-->")) throw new Error("index.html has no place for the page");
writeFileSync(`${out}index.html`, home.replace("<!--page-->", () => page));

// The app's first screen is in separate files. Name them in the page, so the browser
// fetches them together instead of one after the other.
const files = new Set();
const styles = new Set();
const add = (key) => {
  const c = manifest[key];
  if (!c || files.has(c.file)) return;
  files.add(c.file);
  c.css?.forEach((f) => styles.add(f));
  c.imports?.forEach(add);
};
["src/app/AppLayout.tsx", "src/app/ChecksPage.tsx"].forEach((k) => {
  if (!manifest[k]) throw new Error(`${k} is not in the build`);
  add(k);
});
const app = read("app.html");
const links = [
  ...[...files].filter((f) => !app.includes(f)).map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`),
  ...[...styles].filter((f) => !app.includes(f)).map((f) => `<link rel="stylesheet" crossorigin href="/${f}">`),
];
writeFileSync(`${out}app.html`, app.replace("</head>", `  ${links.join("\n    ")}\n  </head>`));

// The security rules in vercel.json name the one small script inside the pages by its
// fingerprint. Stop the build if the script changed and the rule did not.
const rules = readFileSync(`${root}vercel.json`, "utf8");
for (const file of ["index.html", "app.html"]) {
  for (const [, code] of read(file).matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    const mark = `sha256-${createHash("sha256").update(code).digest("base64")}`;
    if (!rules.includes(mark)) throw new Error(`${file}: add '${mark}' to script-src in vercel.json`);
  }
}
rmSync(temp, { recursive: true, force: true });
rmSync(`${out}.vite`, { recursive: true, force: true });
console.log(`Home page written (${Math.round(page.length / 1024)} KB of HTML), app page has ${links.length} early links.`);
