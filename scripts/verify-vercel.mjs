import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";

const output = new URL("../.vercel/output/", import.meta.url);
const config = JSON.parse(await readFile(new URL("config.json", output), "utf8"));
const runtime = JSON.parse(
  await readFile(new URL("functions/__server.func/.vc-config.json", output), "utf8"),
);
assert.equal(config.version, 3);
assert.equal(runtime.runtime, "nodejs24.x");
assert.ok(config.routes.some((route) => route.dest === "/__server"));

for (const resolution of [512, 1024]) {
  for (const name of [
    "earth",
    "earth-night",
    "earth-clouds",
    "mercury",
    "venus",
    "mars",
    "jupiter",
    "saturn",
    "uranus",
    "neptune",
    "moon",
  ]) {
    assert.ok(
      (await stat(new URL(`static/textures/${resolution}/${name}.webp`, output))).size > 100,
    );
  }
}
const { default: app } = await import(new URL("functions/__server.func/index.mjs", output));
const response = await app.fetch(new Request("https://observatory.test/"));
assert.equal(response.status, 200);
assert.match(response.headers.get("content-type"), /text\/html/);
const html = await response.text();
assert.match(html, /Cosmic Observatory/);
assert.match(html, /<script/);
const notFound = await app.fetch(new Request("https://observatory.test/unknown-test-route"));
assert.equal(notFound.status, 404);
await notFound.text();
console.log("Vercel output verified: Node 24, 22 textures, SSR 200, and missing-route 404.");
