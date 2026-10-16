import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// Exercise the actual stores without a browser or a separate test dependency.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".ts") && !url.includes("node_modules")) {
      return {
        format: "module",
        shortCircuit: true,
        source: stripTypeScriptTypes(readFileSync(fileURLToPath(url), "utf8")),
      };
    }
    return nextLoad(url, context);
  },
});

const saved = new Map();
globalThis.localStorage = {
  getItem: (key) => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
  removeItem: (key) => saved.delete(key),
};
globalThis.window = {
  localStorage: globalThis.localStorage,
  innerWidth: 1280,
  matchMedia: () => ({ matches: false }),
};
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: { hardwareConcurrency: 8, deviceMemory: 8 },
});
const { useCosmos } = await import("../src/store/cosmos.ts");
const { useQuality } = await import("../src/lib/quality.ts");
const { inspectionFraming } = await import("../src/lib/camera-framing.ts");
const { createSceneReadiness } = await import("../src/lib/scene-readiness.ts");
const { buildStarField } = await import("../src/lib/star-field.ts");

test("lower graphics tiers preserve the positions and colors of remaining stars", () => {
  const full = buildStarField(100, 280);
  const reduced = buildStarField(50, 280);
  assert.deepEqual(reduced.positions, full.positions.slice(0, 150));
  assert.deepEqual(reduced.colors, full.colors.slice(0, 150));
  assert.notDeepEqual(reduced.positions, buildStarField(50, 160).positions);
});

test("scene stays covered until warmed and two drawable frames have completed", () => {
  let revealed = 0;
  const gate = createSceneReadiness(() => revealed++);
  gate.frame();
  gate.frame();
  gate.frame();
  assert.equal(revealed, 0);
  gate.warm();
  gate.frame();
  assert.equal(revealed, 0);
  gate.frame();
  gate.frame();
  assert.equal(revealed, 1);
});

test("unmounted startup cannot reveal an obsolete scene", () => {
  let revealed = false;
  const gate = createSceneReadiness(() => {
    revealed = true;
  });
  gate.warm();
  gate.frame();
  gate.cancel();
  gate.frame();
  assert.equal(revealed, false);
});

test("inspection framing reserves space on desktop and above phone field notes", () => {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [687, 884],
    [1280, 800],
  ]) {
    const framing = inspectionFraming(width, height, 1, false, 55);
    const diameter = height / (framing.distance * Math.tan((55 * Math.PI) / 360));
    assert.ok(framing.distance > 0 && Number.isFinite(framing.distance));
    if (width >= 640) {
      assert.ok(width / 2 - framing.offsetX + diameter / 2 < width - 414);
    } else {
      assert.equal(framing.offsetX, 0);
      assert.ok(height / 2 - framing.offsetY + diameter / 2 < height / 2 - 84);
    }
  }
});

test("ringed planets get enough camera distance for their full ring system", () => {
  const planet = inspectionFraming(1280, 800, 1.5, false, 55);
  const ringed = inspectionFraming(1280, 800, 1.5, true, 55);
  assert.ok(ringed.distance > planet.distance * 2);
});

test("progress survives reload while active simulations and overlays do not", async () => {
  useCosmos.getState().discover("mars");
  useCosmos.getState().launchProbe("mars");
  useCosmos.getState().startSlingshot("jupiter");
  const state = JSON.parse(saved.get("cosmic-observatory")).state;
  assert.ok(state.discovered.includes("mars"));
  assert.equal(state.xp, 220);
  assert.equal("activeProbe" in state, false);
  assert.equal("activeSlingshot" in state, false);
  assert.equal("pending" in state, false);
  // Previous versions saved transient state. Verify those saves still open safely.
  saved.set(
    "cosmic-observatory",
    JSON.stringify({
      state: {
        ...state,
        activeProbe: { targetId: "mars", progress: 0.4 },
        pending: "mars",
        isPaused: true,
      },
    }),
  );
  await useCosmos.persist.rehydrate();
  assert.ok(useCosmos.getState().discovered.includes("mars"));
  assert.equal(useCosmos.getState().activeProbe, null);
  assert.equal(useCosmos.getState().pending, null);
  assert.equal(useCosmos.getState().isPaused, false);
});

test("manual graphics stay fixed and automatic graphics only step downward", async () => {
  useQuality.getState().setManualTier(2);
  useQuality.getState().degradeTier();
  assert.equal(useQuality.getState().tier, 2);
  await useQuality.persist.rehydrate();
  assert.equal(useQuality.getState().manualTier, 2);
  assert.equal(useQuality.getState().config.label, "Balanced");
  useQuality.getState().useAutomatic();
  assert.equal(useQuality.getState().manualTier, null);
  useQuality.getState().degradeTier();
  assert.equal(useQuality.getState().tier, 2);
  useQuality.getState().degradeTier();
  useQuality.getState().degradeTier();
  assert.equal(useQuality.getState().tier, 3);
});

test("invalid saved graphics preferences fall back to automatic", async () => {
  saved.set("cosmic-display", JSON.stringify({ state: { manualTier: 99 } }));
  await useQuality.persist.rehydrate();
  assert.equal(useQuality.getState().manualTier, null);
  assert.equal(useQuality.getState().tier, 1);
});
