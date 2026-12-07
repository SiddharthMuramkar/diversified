// Throwaway prototype (#42). Bundles the prototype into one HTML file with the
// site stylesheet, the prototype stylesheet and Geist Mono inlined.
// Usage from the repo root:
//   node 'app/topics/[topicSlug]/[lessonSlug]/_pane-prototype/export-standalone.mjs' /tmp/pane-prototype/index.html
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (relative) => fileURLToPath(new URL(relative, import.meta.url));
// The folder sits five levels below the repo root. The override exists only so
// the sources can be bundled from a copy kept outside the repo.
const root = process.env.PANE_PROTOTYPE_REPO_ROOT ?? here("../../../../../");
const { build } = createRequire(join(root, "package.json"))("esbuild");
const fonts = join(root, "node_modules/@fontsource-variable/geist-mono/files");

const [siteCss, prototypeCss, latin, latinExt] = await Promise.all([
  readFile(join(root, "app/globals.css"), "utf8"),
  readFile(here("prototype.css"), "utf8"),
  readFile(join(fonts, "geist-mono-latin-wght-normal.woff2"), "base64"),
  readFile(join(fonts, "geist-mono-latin-ext-wght-normal.woff2"), "base64"),
]);

const face = (data, range) =>
  `@font-face{font-family:"Geist Mono Variable";font-style:normal;font-display:swap;font-weight:100 900;src:url(data:font/woff2;base64,${data}) format("woff2-variations");unicode-range:${range}}`;
const fontCss = [
  face(latin, "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"),
  face(latinExt, "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"),
].join("\n");

const bundle = await build({
  entryPoints: [here("standalone.tsx")],
  bundle: true, jsx: "automatic", format: "iife", minify: true, write: false,
  define: { "process.env.NODE_ENV": '"production"' },
  alias: { "@": root },
  nodePaths: [join(root, "node_modules")],
});
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const output = process.argv[2] ?? "/tmp/diversify-pane-prototype.html";

await writeFile(output, `<!doctype html>
<html lang="en-IN" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>Diversified · Widget panes prototype (#42)</title>
<script>if(new URLSearchParams(location.search).get("theme")==="light")document.documentElement.dataset.theme="light"</script>
<style>
${fontCss}
${siteCss}
${prototypeCss}
#prototype-root{display:contents}
</style>
</head>
<body><div id="prototype-root"></div><script>${script}</script></body></html>\n`);
console.log(`Wrote ${output}`);
