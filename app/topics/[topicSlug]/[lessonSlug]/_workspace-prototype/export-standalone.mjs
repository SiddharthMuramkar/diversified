// Usage from the repo root: node 'app/topics/[topicSlug]/[lessonSlug]/_workspace-prototype/export-standalone.mjs' /tmp/diversify-pilot-widget-visuals.html
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const fromHere = (relative) => new URL(relative, import.meta.url);
const [siteCss, prototypeCss, widgetCss, geist, newsreader, newsreaderItalic] = await Promise.all([
  readFile(fromHere("../../../../globals.css"), "utf8"),
  readFile(fromHere("prototype.css"), "utf8"),
  readFile(fromHere("widget-visuals.css"), "utf8"),
  readFile("node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"),
  readFile("node_modules/@fontsource-variable/newsreader/files/newsreader-latin-standard-normal.woff2"),
  readFile("node_modules/@fontsource-variable/newsreader/files/newsreader-latin-standard-italic.woff2"),
]);

const bundle = await build({
  entryPoints: [fileURLToPath(fromHere("standalone.tsx"))],
  bundle: true, jsx: "automatic", format: "iife", minify: true, write: false,
  define: { "process.env.NODE_ENV": '"production"' },
});
const embedded = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

await writeFile(process.argv[2] ?? "/tmp/diversify-pilot-widget-visuals.html", `<!doctype html>
<html lang="en-IN" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>Diversify · Pilot Widget design prototype</title>
<script>if(new URLSearchParams(location.search).get("theme")==="light")document.documentElement.dataset.theme="light"</script>
<style>
@font-face{font-family:"Geist Variable";font-weight:100 900;src:url(data:font/woff2;base64,${geist.toString("base64")}) format("woff2")}
@font-face{font-family:"Newsreader Variable";font-weight:200 800;src:url(data:font/woff2;base64,${newsreader.toString("base64")}) format("woff2")}
@font-face{font-family:"Newsreader Variable";font-style:italic;font-weight:200 800;src:url(data:font/woff2;base64,${newsreaderItalic.toString("base64")}) format("woff2")}
${siteCss}
${prototypeCss}
${widgetCss}
#prototype-root{display:contents}
</style>
</head>
<body><div id="prototype-root"></div><script>${embedded}</script></body></html>\n`);
