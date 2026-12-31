// Logic tests. Run with: node --experimental-strip-types test/logic.test.ts
import assert from "node:assert/strict";
import { hexToOklch, oklchToHex, contrast, inGamut, maxChroma, clampChroma } from "../src/color.ts";
import { ANCHOR_CHROMA_REFERENCE, MAX_ADJUSTMENTS, MIN_CHROMA, CHROMA_MULT, buildPalette, STEPS, CONTRAST_PAIRS, pairBackgroundHex, buildHuePalette, closestStep, tableChroma,
  SATURATION_FACTORS, DEFAULT_SATURATION, CHROMA_CEILING, CHROMA_TABLE, SHIFT_NOTICE_DISTANCE, placeAnchor, TARGET_L, RESPACE_FROM_500_TO_400,
  buildNeutralPalette, NEUTRAL_CHROMA, NEUTRAL_FADE, NEUTRAL_GREEN_DIP, neutralGreenFactor, GRAY_HEX, neutralOf, shiftAt, brandCurve } from "../src/palette.ts";
import { validateHex } from "../src/validate.ts";
import { assignPaletteNames, hslHue, hueDistance, paletteRenames } from "../src/naming.ts";
import { readFileSync } from "node:fs";
import { fontPreviewLines } from "../src/font-preview.ts";
import { appearanceRenames, themeRenames, buildPlan, namePalettes, themeModeNames, weightSlotOf } from "../src/foundations.ts";
import type { Inputs, Plan, ThemeInput, Value } from "../src/foundations.ts";
import { buildTables } from "../src/tables.ts";
import type { TableSource } from "../src/tables.ts";
import { ANYTHING, allLayers, alreadyThere, buildComponents, clipsContent, componentNames, figmaName, ICONS, layerVariables, readChoices, propertyOrder, variantName, withWhatIsThere } from "../src/components.ts";
import { buildTextStyles, buildTextStyleTables, findOrphanTextStyles, shortNumber, spacingUnit } from "../src/text-styles.ts";
import { appearancePreviews, brandStar } from "../src/previews.ts";
import { addMissingModes, checkRenames, matchModes, nameModes } from "../src/modes-figma.ts";
import { replaceDrawings } from "../src/shared-figma.ts";
import { findMistakes, fontMistake } from "../src/mistakes.ts";
import { fileHasTokens, inputsToShow, readSavedInputs } from "../src/saved-inputs.ts";
import { clampWindowSize, WINDOW_SIZE } from "../src/window-size.ts";
import { buildColorMaps, MAP_BLOCKS, MAP_HEIGHT, MAP_WIDTH } from "../src/color-maps.ts";
import { chosenPlatforms, skippedCollections, tableSourceAfterWrite } from "../src/selection.ts";
import { appearanceKotlinFiles, buildAppearanceExport, buildColorSchemeExport, exportFiles, exportName, kotlinFiles } from "../src/export.ts";

// 1. Color math round trip: HEX -> OKLCH -> HEX must return the same value.
for (const hex of ["#78449F", "#FFFFFF", "#000000", "#0D0D0D", "#D62828", "#2A9D8F", "#F4A261", "#EAEAEA"]) {
  assert.equal(oklchToHex(hexToOklch(hex)), hex, `round trip failed for ${hex}`);
}

// 2. WCAG contrast: black on white is 21:1.
assert.ok(Math.abs(contrast("#000000", "#FFFFFF") - 21) < 1e-9);

// 3. Palettes: every one must pass its minimums, keep order, and stay in gamut.
const samples: [string, string][] = [
  ["Violet", "#78449F"],
  ["Teal", "#2A9D8F"],
  ["Red", "#D62828"],
  ["Yellow", "#F4C430"],
  ["Blue", "#1D4ED8"],
  ["Green", "#2E7D32"],
];

for (const [name, hex] of samples) {
  const p = buildPalette(name, hex);
  assert.equal(p.errors.length, 0, `${name}: errors ${JSON.stringify(p.errors)}`);

  // Lightness must rise from step 950 to step 50.
  const Ls = STEPS.map((s) => p.steps[s].lch.L);
  for (let i = 1; i < Ls.length; i++) {
    assert.ok(Ls[i] > Ls[i - 1], `${name}: order broken at step ${STEPS[i]}`);
  }

  // Every step must be inside sRGB.
  for (const s of STEPS) {
    assert.ok(inGamut(p.steps[s].lch), `${name}: step ${s} out of gamut`);
  }

  // Every minimum must pass.
  for (const pair of CONTRAST_PAIRS) {
    const ratio = contrast(p.steps[pair.text].hex, pairBackgroundHex(p, pair));
    assert.ok(ratio >= pair.min, `${name}: ${pair.text} vs ${pair.bg} = ${ratio.toFixed(2)}`);
  }

  const targets = CONTRAST_PAIRS.map((pair) => {
    const r = contrast(p.steps[pair.text].hex, pairBackgroundHex(p, pair));
    return `${pair.text}/${pair.bgPalette === "self" ? "own" : ""}${pair.bg}=${r.toFixed(2)} (target ${pair.target})`;
  });
  console.log(`${name} ${hex}: anchor ${p.anchor}, adjustments ${p.adjustments}, warnings ${p.warnings.length}`);
  console.log(`  ${targets.join(", ")}`);
  for (const w of p.warnings) console.log(`  warning ${w.check} step ${w.step}: ${w.message}`);
}

// 4. Input validation.
assert.equal(validateHex("#78449F").length, 0);
assert.equal(validateHex("78449F").length, 1);

// 5. Variable plan (src/foundations.ts).
const spec = JSON.parse(readFileSync(new URL("../spec/tokens.json", import.meta.url), "utf8"));
const themeA: ThemeInput = {
  brand: { hex: "#78449F" },
  success: { hex: "#2E7D32" },
  danger: { hex: "#D62828" },
  warning: { hex: "#F4C430" },
  info: { hex: "#1D4ED8" },
  fontFamily: "Inter",
  // As the Figma layer reports them for Inter (non-italic). The ones that match a weight slot are used.
  availableWeights: ["Thin", "Light", "Regular", "Medium", "Semi Bold", "Bold", "Black"],
};
const checksOf = (inputs: Inputs, s = spec) => buildPlan(s, inputs).report.filter((r) => r.severity === "error").map((r) => r.check);

// 5a. Bad inputs stop generation before anything is built.
assert.deepEqual(checksOf({ numberOfThemes: 27, themes: [themeA] }), ["missing_input"]);
assert.deepEqual(checksOf({ numberOfThemes: 0, themes: [] }), ["missing_input"]);
assert.deepEqual(checksOf({ numberOfThemes: 1.5, themes: [themeA] }), ["missing_input"]);
assert.ok(checksOf({ numberOfThemes: 2, themes: [themeA] }).includes("missing_input"));
assert.ok(checksOf({ numberOfThemes: 3, themes: [themeA, themeA] }).includes("missing_input"));
assert.ok(checksOf({ numberOfThemes: 1, themes: [{ ...themeA, brand: { hex: "78449F" } }] }).includes("invalid_hex"));
assert.ok(checksOf({ numberOfThemes: 1, themes: [{ ...themeA, brand: { hex: "" } }] }).includes("missing_input"));
assert.ok(checksOf({ numberOfThemes: 1, themes: [{ ...themeA, fontFamily: " " }] }).includes("missing_input"));
assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], darkCanvasStep: 800 }).includes("missing_input"));
const failed = buildPlan(spec, { numberOfThemes: 3, themes: [] });
assert.equal(failed.ok, false);
assert.equal(failed.variables.length, 0, "a failed plan must contain no variables");

// 5b. A contrast failure in Appearance stops generation. TEST-ONLY copy of the spec with a
// requirement no palette can meet; spec/tokens.json is not changed.
const strict = structuredClone(spec);
strict.appearance.statusPairings["text"] = 21;
const stopped = buildPlan(strict, { numberOfThemes: 1, themes: [themeA] });
assert.equal(stopped.ok, false);
assert.ok(stopped.report.some((r) => r.check === "status_pairing" && r.severity === "error"));
assert.equal(stopped.variables.length, 0);

// 5c. Build checks with the real spec.
const plan = buildPlan(spec, { numberOfThemes: 1, themes: [themeA] });
assert.equal(plan.ok, true, JSON.stringify(plan.report.filter((r) => r.severity === "error")));
const count = (c: string) => plan.variables.filter((v) => v.collection === c).length;
// Primitives: Black + White, Gray 13, five palettes x 13, 28 sizes, 1 family, 5 slot-matching weights, 15 opacities.
assert.equal(count("Primitives"), 2 + 13 + 5 * 13 + 28 + 1 + 5 + 15);
// Theme: neutral 15, five other roles x 13, alpha 30 + 75, typography 13 (6 for text, 7 for titles), size 11 + 16 + 5.
assert.equal(count("Theme"), 15 + 5 * 13 + 30 + 75 + 13 + 32);
assert.equal(count("Appearance"), Object.keys(spec.appearance.tokens).length);

const find = (c: string, name: string) => plan.variables.find((v) => v.collection === c && v.name === name)!;
assert.deepEqual(find("Theme", "color/brand/500").values, { "Main theme": { alias: "Color/Purple/500" } });
assert.deepEqual(find("Theme", "color/neutral/50").values, { "Main theme": { alias: "Color/Gray/50" } });
assert.deepEqual(find("Theme", "color/danger/alpha/a36").values, { "Main theme": { alias: "Color/Red/500", opacityAlias: "Opacity/36" } });
assert.equal(find("Theme", "color/danger/alpha/a36").alpha, true);
assert.deepEqual(find("Theme", "color/neutral/alpha/white/a16").values, { "Main theme": { alias: "Color/White", opacityAlias: "Opacity/16" } });
// Every alpha token links to an Opacity Primitive whose number matches its name (a04 -> Opacity/4).
for (const v of plan.variables.filter((x) => x.alpha)) {
  const val = v.values["Main theme"] as { alias: string; opacityAlias?: string };
  assert.equal(val.opacityAlias, "Opacity/" + Number(v.name.slice(-2)), v.name);
}
// A missing Opacity Primitive is an unresolved_reference. TEST-ONLY spec copy without Opacity 36.
const noOp36 = structuredClone(spec);
noOp36.primitives.opacities = noOp36.primitives.opacities.filter((o: number) => o !== 36);
const brokenOp = buildPlan(noOp36, { numberOfThemes: 1, themes: [themeA] });
assert.equal(brokenOp.ok, false);
assert.ok(brokenOp.report.some((r) => r.check === "unresolved_reference" && r.expected === "Primitives: Opacity/36"));
assert.deepEqual(find("Theme", "typography/font-family/default").values, { "Main theme": { alias: "Typography/Font-family/Inter" } });
assert.deepEqual(find("Theme", "size/border/sm").values, { "Main theme": { alias: "Size/0-5" } });
assert.deepEqual(find("Theme", "size/border/sm").scopes, ["STROKE_FLOAT"]);
assert.deepEqual(find("Primitives", "Opacity/48").scopes, ["OPACITY"]);
assert.deepEqual(find("Primitives", "Color/Purple/500").scopes, []);
assert.deepEqual(find("Appearance", "color/icon/danger").scopes, ["SHAPE_FILL", "TEXT_FILL"]);
assert.deepEqual(find("Appearance", "color/elevation/shadow/card").scopes, ["EFFECT_COLOR"]);
assert.deepEqual(find("Appearance", "color/bg/base").values.Dark, { alias: "color/neutral/900" }); // the default dark canvas

// Manifest: one entry per variable per mode; alpha tokens carry no resolved HEX.
assert.equal(plan.manifest.length, count("Primitives") + count("Theme") + 2 * count("Appearance") + 2 * count("ColorScheme"));
assert.equal(plan.manifest.find((e) => e.name === "color/bg/disabled")!.resolved_hex, undefined);
assert.equal(plan.manifest.find((e) => e.name === "color/bg/base" && e.mode === "Light")!.resolved_hex, "#FFFFFF");

// 5d. Dark canvas step 900 changes the two Dark canvas tokens only.
const plan900 = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], darkCanvasStep: 900 });
const find900 = (name: string) => plan900.variables.find((v) => v.name === name)!;
assert.deepEqual(find900("color/bg/base").values.Dark, { alias: "color/neutral/900" });
assert.deepEqual(find900("color/elevation/surface/canvas/default").values.Dark, { alias: "color/neutral/900" });
assert.deepEqual(find900("color/border/inverse").values.Dark, { alias: "color/neutral/950" });

// 5d2. Dark backgrounds and surfaces follow the canvas (section 5.1 table, appearance.darkCanvas).
const expectedDark: Record<number, Record<string, number>> = {
  950: { softest: 900, softer: 850, soft: 800, overlay: 900, menu: 850, raised: 850 },
  900: { softest: 850, softer: 800, soft: 700, overlay: 850, menu: 800, raised: 800 },
  850: { softest: 800, softer: 700, soft: 600, overlay: 800, menu: 700, raised: 700 },
};
for (const step of [950, 900, 850]) {
  const p = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], darkCanvasStep: step });
  assert.equal(p.ok, true, `canvas ${step}: ${JSON.stringify(p.report.filter((r) => r.severity === "error"))}`);
  const dark = (name: string) => (p.variables.find((v) => v.collection === "Appearance" && v.name === name)!.values.Dark as { alias: string }).alias;
  const e = expectedDark[step];
  assert.equal(dark("color/elevation/surface/canvas/default"), `color/neutral/${step}`);
  assert.equal(dark("color/bg/base"), `color/neutral/${step}`);
  for (const [roleToken, role] of [["brand", "brand"], ["danger", "danger"], ["info", "info"], ["neutral", "neutral"],
    ["selected", "brand"], ["success", "success"], ["warning", "warning"]]) {
    for (const emph of ["softest", "softer", "soft"]) {
      assert.equal(dark(`color/bg/${roleToken}/${emph}`), `color/${role}/${e[emph]}`, `canvas ${step} ${roleToken}/${emph}`);
    }
  }
  for (const s of ["overlay", "menu", "raised"]) assert.equal(dark(`color/elevation/surface/${s === "overlay" ? "overlay/default" : s}`), `color/neutral/${e[s]}`);
  // Tokens outside the list do not move.
  assert.equal(dark("color/border/inverse"), "color/neutral/950");
  // The containers follow the surfaces they match.
  assert.equal(dark("color/bg/container"), `color/neutral/${e.overlay}`);
  for (const t of ["color/bg/input", "color/bg/action/secondary/default"]) assert.equal(dark(t), `color/neutral/${e.menu}`, t);
  // The secondary action states follow the canvas too, one and two steps lighter than their default.
  const actionSteps: Record<number, string[]> = { 950: ["800", "700"], 900: ["700", "600"], 850: ["600", "500"] };
  assert.deepEqual(["hover", "pressed"].map((st) => dark(`color/bg/action/secondary/${st}`)), actionSteps[step].map((x) => `color/neutral/${x}`));
  // The brand and danger action states do not follow it.
  assert.equal(dark("color/bg/action/brand/pressed"), "color/brand/150");
  assert.equal(dark("color/bg/action/danger/hover"), "color/danger/200");
}
// Surfaces around the canvas and the overlay, for every dark canvas step. Black counts as one step darker than 950.
const expectedDeep: Record<string, string[]> = {
  950: ["black", "black", "950", "black"],
  900: ["950", "black", "900", "950"],
  850: ["900", "950", "850", "900"],
  black: ["black", "black", "950", "black"],
};
for (const [step, want] of Object.entries(expectedDeep)) {
  const p = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], darkCanvasStep: step === "black" ? "black" : Number(step) });
  assert.equal(p.ok, true, `canvas ${step}`);
  const dark = (name: string) => (p.variables.find((v) => v.collection === "Appearance" && v.name === name)!.values.Dark as { alias: string }).alias;
  const got = ["canvas/deep", "canvas/deeper", "overlay/deep", "overlay/deeper"].map((n) => dark(`color/elevation/surface/${n}`).split("/").pop());
  assert.deepEqual(got, want, `canvas ${step}`);
}
// The shadows do not follow the canvas, and alpha tokens are not contrast-checked.
{
  const p = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], darkCanvasStep: 850 });
  for (const n of ["convex/top", "convex/bottom", "concave/top", "concave/bottom"]) {
    const name = `color/elevation/shadow/${n}`;
    const shadow = p.variables.find((v) => v.collection === "Appearance" && v.name === name)!;
    assert.deepEqual(shadow.values.Dark, { alias: spec.appearance.tokens[name].Dark });
    assert.deepEqual(shadow.scopes, ["EFFECT_COLOR"]);
    assert.ok(spec.appearance.alphaDependentTokens.includes(name));
  }
}
// The design file's Appearance collection (Tokenseed UI) is what the default settings generate.
{
  const p = buildPlan(spec, { numberOfThemes: 1, themes: [themeA] });
  const two = (name: string) => { const v = p.variables.find((x) => x.collection === "Appearance" && x.name === name)!.values as any; return [v.Light.alias, v.Dark.alias]; };
  const a = "color/neutral/alpha/", n = "color/neutral/";
  const want: Record<string, string[]> = {
    "color/elevation/shadow/card": [a + "black/a12", a + "white/a00"],
    "color/elevation/shadow/convex/top": [a + "white/a12", a + "white/a06"],
    "color/elevation/shadow/convex/bottom": [a + "black/a04", a + "black/a20"],
    "color/elevation/shadow/concave/top": [a + "black/a04", a + "black/a12"],
    "color/elevation/shadow/concave/bottom": [a + "white/a48", a + "white/a04"],
    "color/elevation/surface/canvas/default": [n + "white", n + "900"],
    "color/elevation/surface/canvas/deep": [n + "50", n + "950"],
    "color/elevation/surface/canvas/deeper": [n + "100", n + "black"],
    "color/elevation/surface/menu": [n + "50", n + "800"],
    "color/elevation/surface/overlay/default": [n + "white", n + "850"],
    "color/elevation/surface/overlay/deep": [n + "50", n + "900"],
    "color/elevation/surface/overlay/deeper": [n + "100", n + "950"],
    "color/elevation/surface/raised": [n + "50", n + "800"],
    "color/elevation/surface/scrim": [a + "black/a48", a + "black/a80"],
    "color/bg/base": [n + "white", n + "900"],
    "color/bg/container": [n + "white", n + "850"],
    "color/bg/input": [n + "white", n + "800"],
    "color/bg/action/brand/default": ["color/brand/500", "color/brand/300"],
    "color/bg/action/brand/hover": ["color/brand/600", "color/brand/200"],
    "color/bg/action/brand/pressed": ["color/brand/700", "color/brand/150"],
    "color/bg/action/danger/default": ["color/danger/500", "color/danger/300"],
    "color/bg/action/danger/hover": ["color/danger/600", "color/danger/200"],
    "color/bg/action/danger/pressed": ["color/danger/700", "color/danger/150"],
    "color/bg/action/secondary/default": [n + "white", n + "800"],
    "color/bg/action/secondary/hover": [n + "50", n + "700"],
    "color/bg/action/secondary/pressed": [n + "100", n + "600"],
    "color/bg/action/ghost/hover": [n + "alpha/black/a04", n + "alpha/white/a08"],
    "color/bg/action/ghost/pressed": [n + "alpha/black/a08", n + "alpha/white/a12"],
    "color/border/input/default": [n + "400", n + "400"],
    "color/border/input/hover": [n + "500", n + "300"],
  };
  for (const [name, values] of Object.entries(want)) assert.deepEqual(two(name), values, name);
  assert.deepEqual(two("color/text/default"), [n + "900", n + "white"]);
  assert.deepEqual(two("color/icon/default"), [n + "900", n + "white"]);
  assert.deepEqual(two("color/text/brand/strong"), ["color/brand/600", "color/brand/200"]);
  assert.deepEqual(two("color/icon/brand/strong"), ["color/brand/600", "color/brand/200"]);
  assert.deepEqual(two("color/border/danger/default"), ["color/danger/300", "color/danger/500"]);
  assert.deepEqual(two("color/border/danger/strong"), ["color/danger/400", "color/danger/400"]);
  // Icons and text on a solid background are the same color.
  assert.deepEqual(two("color/icon/inverse"), two("color/text/inverse"));
  // Tokens in the same Figma group are listed together: canvas, the surfaces, then overlay.
  const names = p.variables.filter((v) => v.collection === "Appearance").map((v) => v.name);
  const e = "color/elevation/";
  assert.deepEqual(names.filter((x) => x.includes("/elevation/")), [
    "shadow/card", "shadow/convex/top", "shadow/convex/bottom", "shadow/concave/top", "shadow/concave/bottom",
    "surface/canvas/default", "surface/canvas/deep", "surface/canvas/deeper", "surface/menu", "surface/raised", "surface/scrim",
    "surface/overlay/default", "surface/overlay/deep", "surface/overlay/deeper",
  ].map((x) => e + x));
  assert.deepEqual(names.filter((x) => /^color\/bg\/[a-z]+$/.test(x)), ["color/bg/base", "color/bg/container", "color/bg/disabled", "color/bg/input"]);
  // The action backgrounds are listed by family, each family default, hover, pressed. Ghost has no default.
  assert.deepEqual(names.filter((x) => x.startsWith("color/bg/action/")), ["brand", "secondary", "ghost", "danger"].flatMap((f) =>
    (f === "ghost" ? ["hover", "pressed"] : ["default", "hover", "pressed"]).map((st) => `color/bg/action/${f}/${st}`)));
  // Button text on hover and pressed is a warning (contrast_target), never an error.
  assert.ok(!p.report.some((r) => r.severity === "error" && r.token === "color/text/inverse"));
  // The old single token is renamed in place.
  assert.deepEqual(appearanceRenames(spec, [], ["color/bg/action"]), { "color/bg/action": "color/bg/action/secondary/default" });
}
assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], darkCanvasStep: 800 }).includes("missing_input"));

// 5e. Two themes: per-theme palettes; a palette shared by both themes (same name and HEX) is created once.
const themeB: ThemeInput = { ...themeA, brand: { hex: "#2A9D8F" }, fontFamily: "Garamond" };
const plan2 = buildPlan(spec, { numberOfThemes: 2, themes: [themeA, themeB] });
assert.equal(plan2.ok, true, JSON.stringify(plan2.report.filter((r) => r.severity === "error")));
assert.deepEqual(plan2.variables.find((v) => v.name === "color/brand/400")!.values, {
  "Main theme": { alias: "Color/Purple/400" }, "Custom theme": { alias: "Color/Teal/400" },
});
assert.equal(plan2.variables.filter((v) => v.name === "Color/Red/500").length, 1);
assert.ok(plan2.variables.some((v) => v.name === "Typography/Font-family/Garamond"));

// 5g. More than two themes, and extra appearances based on Light or Dark (section 5.1).
const themeC: ThemeInput = { ...themeA, brand: { hex: "#E4572E" }, fontFamily: "Roboto" };
const extras = [{ name: "Dim", base: "Dark", canvasStep: 850 }, { name: "Paper", base: "Light" }];
const plan3 = buildPlan(spec, { numberOfThemes: 3, themes: [themeA, themeB, themeC], extraAppearances: extras });
assert.equal(plan3.ok, true, JSON.stringify(plan3.report.filter((r) => r.severity === "error")));
assert.deepEqual(plan3.collections.find((c) => c.name === "Theme")!.modes, ["Main theme", "Custom theme", "Custom theme 2"]);
assert.deepEqual(plan3.collections.find((c) => c.name === "Appearance")!.modes, ["Light", "Dark", "Dim", "Paper"]);
const find3 = (c: string, name: string) => plan3.variables.find((v) => v.collection === c && v.name === name)!;
assert.deepEqual(find3("Theme", "color/brand/500").values["Custom theme 2"], { alias: "Color/Vermilion/500" });
assert.deepEqual(find3("Theme", "color/neutral/500").values["Custom theme 2"], { alias: "Color/Gray/500" });
// Dim = Dark with canvas 850; Dark keeps the default 900; Paper = Light.
assert.deepEqual(find3("Appearance", "color/elevation/surface/canvas/default").values, {
  Light: { alias: "color/neutral/white" }, Dark: { alias: "color/neutral/900" },
  Dim: { alias: "color/neutral/850" }, Paper: { alias: "color/neutral/white" },
});
assert.deepEqual(find3("Appearance", "color/bg/success/softer").values.Dim, { alias: "color/success/700" });
assert.deepEqual(find3("Appearance", "color/text/link").values.Paper, find3("Appearance", "color/text/link").values.Light);
// Every Appearance token has a value in all 4 appearances; checks ran in all 3 × 4 contexts.
assert.ok(plan3.variables.filter((v) => v.collection === "Appearance").every((v) => Object.keys(v.values).length === 4));
assert.ok(plan3.manifest.some((e) => e.contrast?.some((c) => c.theme === "Custom theme 2") && e.mode === "Dim"));
// Invalid extra appearances stop generation.
for (const bad of [[{ name: "Dark", base: "Dark" }], [{ name: "Dim!", base: "Dark" }],
  [{ name: "Dim", base: "Dark" }, { name: "Dim", base: "Light" }], [{ name: "Dim", base: "Sepia" }],
  [{ name: "Dim", base: "Dark", canvasStep: 800 }]]) {
  assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], extraAppearances: bad }).includes("missing_input"), JSON.stringify(bad));
}

// 5h. Status roles that are turned off (inputs.statusRoles): nothing is asked for or created for them.
const { warning: _w, info: _i, ...themeNoWI } = themeA;
const planSD = buildPlan(spec, { numberOfThemes: 1, themes: [themeNoWI], statusRoles: ["success", "danger"] });
assert.equal(planSD.ok, true, JSON.stringify(planSD.report.filter((r) => r.severity === "error")));
assert.equal(planSD.variables.filter((v) => /warning|info|Yellow|Blue/.test(v.name)).length, 0);
const countSD = (c: string) => planSD.variables.filter((v) => v.collection === c).length;
assert.equal(countSD("Primitives"), count("Primitives") - 2 * 13); // two palettes fewer
assert.equal(countSD("Theme"), count("Theme") - 2 * (13 + 15)); // two roles and their alpha tokens fewer
assert.equal(countSD("Appearance"), count("Appearance") - 2 * 9); // bg ×4, text ×2, border ×2, icon per role
assert.ok(!planSD.manifest.some((e) => e.contrast?.some((c) => /warning|info/.test(c.against))));
assert.ok(!buildTables(spec, planSD)[2].groups.some((g) => g.rows.some((r) => /warning|info/.test(r.name))));
// All four off: only brand and neutral remain, and the plan still passes.
const { success: _s, danger: _d, ...brandOnly } = themeNoWI;
assert.equal(buildPlan(spec, { numberOfThemes: 1, themes: [brandOnly], statusRoles: [] }).ok, true);
// An unknown role is an error; a missing color for a role in use is still reported.
assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], statusRoles: ["success", "error"] }).includes("missing_input"));
assert.ok(checksOf({ numberOfThemes: 1, themes: [themeNoWI], statusRoles: ["warning"] }).includes("missing_input"));

// 6. Same-palette pairing (section 1.1.5, last row).
// 6a. The pairings in palette.ts must match tokens.json exactly.
assert.deepEqual(
  CONTRAST_PAIRS.map((p) => [p.text, p.bg, p.bgPalette, p.min, p.target]),
  spec.primitives.contrastPairs.map((p: any) => [p.text, p.background, p.backgroundPalette, p.minimum, p.target]),
  "palette.ts CONTRAST_PAIRS differs from tokens.json primitives.contrastPairs",
);

// 6b. Inputs that used to fail step 500 vs their own step 100: very light colors anchored at step 100,
// and saturated reds whose step 500 only just passed against Gray 100.
for (const hex of ["#FFDDC3", "#F9DFCB", "#FFDEBA", "#F6E1C9", "#D2006F", "#D60056", "#C83B2C"]) {
  const p = buildPalette("Sample", hex);
  assert.equal(p.errors.length, 0, `${hex}: errors ${JSON.stringify(p.errors)}`);
  const r = contrast(p.steps[500].hex, p.steps[100].hex);
  assert.ok(r >= 4.5, `${hex}: step 500 vs own 100 = ${r.toFixed(2)}`);
  const Ls = STEPS.map((s) => p.steps[s].lch.L);
  for (let i = 1; i < Ls.length; i++) assert.ok(Ls[i] > Ls[i - 1], `${hex}: order broken at step ${STEPS[i]}`);
}

// 6c. A pale status color passes the status pairing on softer in the full plan.
const pale = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, info: { hex: "#FFDDC3" } }] });
assert.equal(pale.ok, true, JSON.stringify(pale.report.filter((r) => r.severity === "error")));

// 7. Color tables (src/tables.ts).
const tables = buildTables(spec, plan2); // two themes
assert.deepEqual(tables.map((t) => t.collection), ["Primitives", "Theme", "Appearance", "ColorScheme"]);
const colorCount = (c: string) => plan2.variables.filter((v) => v.collection === c && v.type === "COLOR").length;
for (const t of tables) {
  assert.equal(t.count, colorCount(t.collection), `${t.collection} count`);
  assert.equal(t.groups.reduce((n, g) => n + g.rows.length, 0), t.count, `${t.collection} rows`);
}
const [tPrim, tTheme, tApp] = tables;
assert.equal(tPrim.groups[0].name, "Color"); // Color/Black and Color/White
assert.deepEqual(tPrim.groups[0].rows.map((r) => r.name), ["Color/Black", "Color/White"]);
assert.ok(tPrim.groups.some((g) => g.name === "Color/Purple" && g.rows.length === 13));
assert.deepEqual(tTheme.columns, ["MAIN THEME", "CUSTOM THEME"]);
const brand400 = tTheme.groups.find((g) => g.name === "color/brand")!.rows.find((r) => r.name === "color/brand/400")!;
assert.deepEqual(brand400.cells.map((c) => c.ref), ["Color/Purple/400", "Color/Teal/400"]);
assert.equal(brand400.cells[0].opacityRef, undefined);
const a36 = tTheme.groups.find((g) => g.name === "color/danger")!.rows.find((r) => r.name === "color/danger/alpha/a36")!;
assert.deepEqual(a36.cells.map((c) => c.opacityRef), ["Opacity/36", "Opacity/36"]);
assert.deepEqual(tApp.groups.map((g) => g.name), ["color/elevation", "color/bg", "color/text", "color/border", "color/icon"]);
assert.deepEqual(tApp.columns, ["MAIN THEME LIGHT", "MAIN THEME DARK", "CUSTOM THEME LIGHT", "CUSTOM THEME DARK"]);
const appBase = tApp.groups.find((g) => g.name === "color/bg")!.rows.find((r) => r.name === "color/bg/base")!;
assert.deepEqual(appBase.cells.map((c) => [c.themeMode, c.appMode, c.dark, c.ref]), [
  ["Main theme", "Light", false, "color/neutral/white"], ["Main theme", "Dark", true, "color/neutral/900"],
  ["Custom theme", "Light", false, "color/neutral/white"], ["Custom theme", "Dark", true, "color/neutral/900"],
]);
assert.ok(tApp.info.startsWith("Four contexts"));
// One theme: two Appearance columns, one Theme column.
const [, tTheme1, tApp1] = buildTables(spec, plan);
assert.deepEqual(tTheme1.columns, ["MAIN THEME"]);
assert.deepEqual(tApp1.columns, ["MAIN THEME LIGHT", "MAIN THEME DARK"]);
assert.ok(tApp1.info.startsWith("Two contexts"));
// Three themes and four appearances: 12 Appearance columns; Dim is dark by its colors, Paper is not.
const [, tTheme3, tApp3] = buildTables(spec, plan3);
assert.deepEqual(tTheme3.columns, ["MAIN THEME", "CUSTOM THEME", "CUSTOM THEME 2"]);
assert.ok(tTheme3.info.includes("Main theme, Custom theme and Custom theme 2"));
assert.equal(tApp3.columns.length, 12);
assert.ok(tApp3.info.startsWith("Twelve contexts"));
const canvasRow = tApp3.groups.find((g) => g.name === "color/elevation")!.rows.find((r) => r.name === "color/elevation/surface/canvas/default")!;
const darkByMode = Object.fromEntries(canvasRow.cells.filter((c) => c.themeMode === "Custom theme 2").map((c) => [c.appMode, c.dark]));
assert.deepEqual(darkByMode, { Light: false, Dark: true, Dim: true, Paper: false });

// 7c. Appearance order (appearance.order): groups elevation, bg, text, border, icon; emphasis bolder to softest.
const appNames = plan.variables.filter((v) => v.collection === "Appearance").map((v) => v.name);
const groupsInOrder = [...new Set(appNames.map((n) => n.split("/")[1]))];
assert.deepEqual(groupsInOrder, ["elevation", "bg", "text", "border", "icon"]);
const sub = (prefix: string) => appNames.filter((n) => n.startsWith(prefix)).map((n) => n.slice(prefix.length));
assert.deepEqual(sub("color/bg/brand/"), ["bold", "accent", "soft", "softer", "softest"]);
assert.deepEqual(sub("color/bg/neutral/"), ["bolder", "soft", "softer", "softest"]);
assert.deepEqual(sub("color/icon/brand/"), ["default", "strong", "accent"]);
// Each group starts with its default and its variant; a role's strong variant follows the role.
for (const [group, first] of [["text", ["color/text/default", "color/text/subtle"]], ["icon", ["color/icon/default", "color/icon/subtle"]], ["border", ["color/border/default", "color/border/strong"]]] as [string, string[]][]) {
  assert.deepEqual(appNames.filter((n) => n.split("/")[1] === group).slice(0, 2), first, group);
}
assert.equal(appNames.indexOf("color/text/brand/strong"), appNames.indexOf("color/text/brand/default") + 1);
assert.equal(appNames.indexOf("color/border/brand/strong"), appNames.indexOf("color/border/brand/default") + 1);
// Roles: neutral, brand, selected, success, danger, warning, info, in every group.
{
  const rolesIn = (prefix: string) => [...new Set(appNames.filter((n) => n.startsWith(prefix)).map((n) => n.slice(prefix.length).split("/")[0]))];
  assert.deepEqual(rolesIn("color/bg/"), ["base", "container", "disabled", "input", "action", "neutral", "brand", "selected", "success", "danger", "warning", "info"]);
  // The neutral default and its variant come first: color/text/default and color/text/subtle, and so on.
  assert.deepEqual(rolesIn("color/text/"), ["default", "subtle", "disabled", "inverse", "link", "fixed", "brand", "selected", "success", "danger", "warning", "info"]);
  assert.deepEqual(rolesIn("color/border/"), ["default", "strong", "disabled", "input", "focus", "inverse", "brand", "selected", "success", "danger", "warning", "info"]);
  assert.deepEqual(rolesIn("color/icon/"), ["default", "subtle", "disabled", "inverse", "fixed", "brand", "success", "danger", "warning", "info"]);
}
// Renamed tokens (section 3.2, appearance.renamedTokens): every new name exists, no old name does, and a file
// that has an old name gets it renamed in place, unless the new name is already there.
{
  const rule = spec.appearance.renamedTokens;
  for (const [from, to] of Object.entries(rule.tokens) as [string, string][]) {
    assert.ok(to in spec.appearance.tokens, to);
    assert.ok(!(from in spec.appearance.tokens), from);
  }
  assert.deepEqual(appearanceRenames(spec, [], ["color/text/neutral/bolder", "color/text/brand/bold", "color/bg/base"]),
    { "color/text/neutral/bolder": "color/text/default", "color/text/brand/bold": "color/text/brand/default" });
  // Both names in the file: nothing is renamed (Figma would refuse a duplicate name). The old one is reported as an orphan.
  assert.deepEqual(appearanceRenames(spec, [], ["color/border/neutral/light", "color/border/default"]), {});
  // Custom roles are renamed too.
  assert.deepEqual(appearanceRenames(spec, ["promo"], ["color/text/promo/bold", "color/text/promo/bolder"]),
    { "color/text/promo/bold": "color/text/promo/default", "color/text/promo/bolder": "color/text/promo/strong" });
  // The status borders got a strong variant, so the old border became the default.
  assert.deepEqual(appearanceRenames(spec, ["promo"], ["color/border/danger", "color/border/promo"]),
    { "color/border/danger": "color/border/danger/default", "color/border/promo": "color/border/promo/default" });
  assert.deepEqual(appearanceRenames(spec, [], []), {});
  // Canvas and overlay moved into their own groups, next to deep and deeper.
  assert.deepEqual(appearanceRenames(spec, [], ["color/elevation/surface/canvas", "color/elevation/surface/canvas/deep", "color/elevation/surface/overlay"]), {
    "color/elevation/surface/canvas": "color/elevation/surface/canvas/default", "color/elevation/surface/overlay": "color/elevation/surface/overlay/default",
  });
}
// Theme: neutral runs from black to white, roles keep their order, and alpha runs from a96 to a00 for every color.
{
  const p = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, custom: { promo: { hex: "#D6336C" } } }], customRoles: ["promo"] });
  const themeNames = p.variables.filter((v) => v.collection === "Theme").map((v) => v.name);
  const stepsOf = (role: string) => themeNames.filter((n) => n.startsWith(`color/${role}/`) && !n.includes("/alpha/")).map((n) => n.split("/")[2]);
  const scale = ["950", "900", "850", "800", "700", "600", "500", "400", "300", "200", "150", "100", "50"];
  assert.deepEqual(stepsOf("neutral"), ["black", ...scale, "white"]);
  assert.deepEqual(stepsOf("brand"), scale);
  assert.deepEqual([...new Set(themeNames.filter((n) => /^color\/[^/]+\/\d+$/.test(n)).map((n) => n.split("/")[1]))], ["neutral", "brand", "success", "danger", "warning", "info", "promo"]);
  const down = ["96", "88", "80", "64", "48", "40", "36", "24", "20", "16", "12", "08", "06", "04", "00"].map((o) => `a${o}`);
  for (const group of ["neutral/alpha/black", "neutral/alpha/white", "brand/alpha", "success/alpha", "danger/alpha", "warning/alpha", "info/alpha", "promo/alpha"]) {
    assert.deepEqual(themeNames.filter((n) => n.startsWith(`color/${group}/`)).map((n) => n.split("/").pop()), down, group);
  }
  // Primitives keep their own order.
  assert.deepEqual(p.variables.filter((v) => v.collection === "Primitives" && v.name.startsWith("Opacity/")).map((v) => v.name).slice(0, 3), ["Opacity/0", "Opacity/4", "Opacity/6"]);
}
// The tables use the same order even when the file's variables come in another order (shuffled here).
const shuffled = { collections: plan.collections, variables: [...plan.variables].reverse() };
const [, , tAppShuffled] = buildTables(spec, shuffled);
assert.deepEqual(tAppShuffled.groups.map((g) => g.name), ["color/elevation", "color/bg", "color/text", "color/border", "color/icon"]);
assert.deepEqual(tAppShuffled.groups.flatMap((g) => g.rows.map((r) => r.name)), appNames);

// A failed plan draws nothing.
assert.deepEqual(buildTables(spec, failed), []);

// 7b. "Update tables only" uses the variables read from the file, which the user may have edited by hand.
// Simulated here: color/brand/400 re-pointed in Main theme, no "alpha" flag (live variables have none),
// and no Appearance or ColorScheme collection yet.
const live = {
  collections: plan2.collections.filter((c) => c.name !== "Appearance" && c.name !== "ColorScheme"),
  variables: plan2.variables
    .filter((v) => v.collection !== "Appearance" && v.collection !== "ColorScheme")
    .map((v) => {
      const { alpha, ...rest } = v;
      return v.name === "color/brand/400"
        ? { ...rest, values: { ...v.values, "Main theme": { alias: "Color/Purple/300" } } }
        : rest;
    }),
};
const liveTables = buildTables(spec, live);
assert.deepEqual(liveTables.map((t) => t.collection), ["Primitives", "Theme"]);
const liveBrand400 = liveTables[1].groups.find((g) => g.name === "color/brand")!.rows.find((r) => r.name === "color/brand/400")!;
assert.deepEqual(liveBrand400.cells.map((c) => c.ref), ["Color/Purple/300", "Color/Teal/400"]);
const liveA36 = liveTables[1].groups.find((g) => g.name === "color/danger")!.rows.find((r) => r.name === "color/danger/alpha/a36")!;
assert.equal(liveA36.cells[0].opacityRef, "Opacity/36");

// A canvas edited by hand can skip Theme, or hold a typed color. The column background follows its real color.
{
  const canvasName = spec.appearance.contrastCanvas;
  const withCanvas = (values: any) => ({
    collections: plan.collections,
    variables: plan.variables.map((v) => (v.collection === "Appearance" && v.name === canvasName ? { ...v, values } : v)),
  });
  const darkCells = (source: any) => buildTables(spec, source).find((t) => t.collection === "Appearance")!.groups[0].rows[0].cells.map((c) => [c.appMode, c.dark]);
  assert.deepEqual(darkCells(withCanvas({ Light: "#000000", Dark: "#FFFFFF" })), [["Light", true], ["Dark", false]]); // typed colors
  assert.deepEqual(darkCells(withCanvas({ Light: { alias: "Color/Black" }, Dark: { alias: "Color/White" } })), [["Light", true], ["Dark", false]]); // straight to a Primitive
  assert.deepEqual(darkCells(plan), [["Light", false], ["Dark", true]]); // as generated
}

// 8. Theme names (inputs.themeNames): the user's names, defaults for empty entries; invalid or duplicated names stop.
const planN = buildPlan(spec, { numberOfThemes: 3, themes: [themeA, themeB, themeC], themeNames: ["Acme", "", "Night Shop"] });
assert.equal(planN.ok, true, JSON.stringify(planN.report.filter((r) => r.severity === "error")));
assert.deepEqual(planN.collections.find((c) => c.name === "Theme")!.modes, ["Acme", "Custom theme", "Night Shop"]);
assert.deepEqual(planN.variables.find((v) => v.name === "color/brand/500")!.values["Night Shop"], { alias: "Color/Vermilion/500" });
assert.deepEqual(themeModeNames(spec, 2), ["Main theme", "Custom theme"]);
for (const bad of [["Acme", "Acme"], ["Acme!"], ["Two  spaces"]]) {
  assert.ok(checksOf({ numberOfThemes: bad.length, themes: [themeA, themeB].slice(0, bad.length), themeNames: bad }).includes("missing_input"), JSON.stringify(bad));
}

// 9. Without Dark (inputs.includeDark false): no Dark mode, no Dark values or checks; Dark-based extras still work.
const planL = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], includeDark: false, extraAppearances: [{ name: "Dim", base: "Dark", canvasStep: 900 }] });
assert.equal(planL.ok, true, JSON.stringify(planL.report.filter((r) => r.severity === "error")));
assert.deepEqual(planL.collections.find((c) => c.name === "Appearance")!.modes, ["Light", "Dim"]);
assert.ok(planL.variables.filter((v) => v.collection === "Appearance").every((v) => !("Dark" in v.values)));
assert.deepEqual(planL.variables.find((v) => v.name === "color/bg/base")!.values.Dim, { alias: "color/neutral/900" });
assert.ok(!planL.manifest.some((e) => e.mode === "Dark"));
// The dark canvas step is ignored without Dark.
assert.equal(buildPlan(spec, { numberOfThemes: 1, themes: [themeA], includeDark: false, darkCanvasStep: 800 }).ok, true);

// 10. Light canvas 50 (appearance.lightCanvas): only the two canvas tokens change; nothing else moves,
// so the plan passes with all status roles on.
for (const viaExtra of [false, true]) {
  const p = viaExtra
    ? buildPlan(spec, { numberOfThemes: 1, themes: [themeA], extraAppearances: [{ name: "Paper", base: "Light", canvasStep: "50" }] })
    : buildPlan(spec, { numberOfThemes: 1, themes: [themeA], lightCanvasStep: 50 });
  assert.equal(p.ok, true, JSON.stringify(p.report.filter((r) => r.severity === "error")));
  const mode = viaExtra ? "Paper" : "Light";
  const val = (name: string) => (p.variables.find((v) => v.collection === "Appearance" && v.name === name)!.values[mode] as { alias: string }).alias;
  assert.equal(val("color/elevation/surface/canvas/default"), "color/neutral/50");
  assert.equal(val("color/bg/base"), "color/neutral/50");
  assert.equal(val("color/elevation/surface/menu"), "color/neutral/white");
  assert.equal(val("color/elevation/surface/raised"), "color/neutral/100");
  // Everything else keeps its Light value from the spec.
  assert.equal(val("color/elevation/surface/canvas/deep"), "color/neutral/100");
  assert.equal(val("color/elevation/surface/canvas/deeper"), "color/neutral/150");
  const changed = [...spec.appearance.lightCanvas.canvasTokens, ...Object.keys(spec.appearance.lightCanvas.valuesByStep["50"])];
  for (const name of Object.keys(spec.appearance.tokens)) {
    if (changed.includes(name)) continue;
    assert.equal(val(name), spec.appearance.tokens[name].Light, name);
  }
}
// With an extra Paper at 50, Light itself stays white.
const planP = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], extraAppearances: [{ name: "Paper", base: "Light", canvasStep: 50 }] });
assert.deepEqual(planP.variables.find((v) => v.name === "color/bg/base")!.values.Light, { alias: "color/neutral/white" });
assert.deepEqual(planP.variables.find((v) => v.name === "color/elevation/surface/menu")!.values.Light, { alias: "color/neutral/50" });
assert.deepEqual(planP.variables.find((v) => v.name === "color/elevation/surface/raised")!.values.Light, { alias: "color/neutral/50" });
assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], lightCanvasStep: 100 }).includes("missing_input"));
assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], extraAppearances: [{ name: "Paper", base: "Light", canvasStep: 950 }] }).includes("missing_input"));

// 11. Custom roles (inputs.customRoles): per-theme palettes and the same tokens and checks as a status role.
const promoA = { ...themeA, custom: { promo: { hex: "#D6336C" } } };
const promoB = { ...themeB, custom: { promo: { hex: "#E8590C" } } };
const planC = buildPlan(spec, { numberOfThemes: 2, themes: [promoA, promoB], customRoles: ["promo"] });
assert.equal(planC.ok, true, JSON.stringify(planC.report.filter((r) => r.severity === "error")));
const findC = (c: string, name: string) => planC.variables.find((v) => v.collection === c && v.name === name);
const countC = (c: string) => planC.variables.filter((v) => v.collection === c).length;
const count2 = (c: string) => plan2.variables.filter((v) => v.collection === c).length;
assert.equal(countC("Primitives"), count2("Primitives") + 2 * 13); // Cerise and Persimmon
assert.equal(countC("Theme"), count2("Theme") + 13 + 15);
assert.equal(countC("Appearance"), count2("Appearance") + 9);
assert.deepEqual(findC("Theme", "color/promo/500")!.values, { "Main theme": { alias: "Color/Cerise/500" }, "Custom theme": { alias: "Color/Persimmon/500" } });
assert.deepEqual(findC("Theme", "color/promo/alpha/a08")!.values["Custom theme"], { alias: "Color/Persimmon/500", opacityAlias: "Opacity/8" });
assert.deepEqual(findC("Appearance", "color/bg/promo/softer")!.values, { Light: { alias: "color/promo/100" }, Dark: { alias: "color/promo/800" } });
assert.deepEqual(findC("Appearance", "color/icon/promo")!.scopes, ["SHAPE_FILL", "TEXT_FILL"]);
// Custom backgrounds follow both canvases.
const planC2 = buildPlan(spec, { numberOfThemes: 1, themes: [promoA], customRoles: ["promo"], darkCanvasStep: 900, extraAppearances: [{ name: "Paper", base: "Light", canvasStep: 50 }] });
// On a Light canvas of 50 the promo backgrounds keep their Light values.
assert.equal(planC2.ok, true, JSON.stringify(planC2.report.filter((r) => r.severity === "error")));
assert.deepEqual(planC2.variables.find((v) => v.name === "color/bg/promo/soft")!.values.Paper, { alias: "color/promo/150" });
const planC3 = buildPlan(spec, { numberOfThemes: 1, themes: [promoA], customRoles: ["promo"], darkCanvasStep: 900 });
assert.deepEqual(planC3.variables.find((v) => v.name === "color/bg/promo/soft")!.values, { Light: { alias: "color/promo/150" }, Dark: { alias: "color/promo/700" } });
// Checks: canvas contrast and status pairings ran for promo.
const promoChecks = planC.manifest.filter((e) => e.name === "color/text/promo/default" && e.mode === "Light")[0].contrast!;
assert.ok(promoChecks.some((c) => c.against === "color/elevation/surface/canvas/default"));
assert.ok(promoChecks.some((c) => c.against === "color/bg/promo/softer"));
// Ordered after the built-in tokens of each group.
const appC = planC.variables.filter((v) => v.collection === "Appearance").map((v) => v.name);
assert.ok(appC.indexOf("color/bg/promo/bold") > appC.indexOf("color/bg/info/softest"));
assert.ok(appC.indexOf("color/bg/promo/bold") < appC.indexOf("color/text/default"));
assert.deepEqual(appC.filter((n) => n.startsWith("color/bg/promo/")).map((n) => n.split("/")[3]), ["bold", "soft", "softer", "softest"]);
// Invalid role names, and a missing color in one theme, stop generation.
for (const bad of [["Promo"], ["promo", "promo"], ["brand"], ["link"], [""], ["a b"], ["a_b"], ["a/b"], ["a.b"], ["-x"], ["x-"], ["a--b"]]) {
  assert.ok(checksOf({ numberOfThemes: 1, themes: [promoA], customRoles: bad }).includes("missing_input"), JSON.stringify(bad));
}
// Role names can use numbers and single hyphens. Every token, check and export name works with them.
for (const role of ["7", "brand-2", "blue-7"]) {
  const named = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, custom: { [role]: promoA.custom.promo } }], customRoles: [role] });
  assert.equal(named.ok, true, `${role}: ${JSON.stringify(named.report.filter((r) => r.severity === "error"))}`);
  assert.ok(named.variables.some((v) => v.collection === "Theme" && v.name === `color/${role}/500`), role);
  assert.ok(named.variables.some((v) => v.collection === "Appearance" && v.name === `color/bg/${role}/bold`), role);
}
assert.equal(exportName("color/bg/brand-2/bold", { keepColorPrefix: true, naming: "kebab" }), "--color-bg-brand-2-bold");
assert.equal(exportName("color/bg/brand-2/bold", { keepColorPrefix: false, naming: "camel" }), "bgBrand2Bold");
assert.equal(exportName("color/bg/7/bold", { keepColorPrefix: false, naming: "pascal" }), "Bg7Bold");
assert.ok(checksOf({ numberOfThemes: 2, themes: [promoA, themeB], customRoles: ["promo"] }).includes("missing_input"));

// 12. The plugin chooses the font weights from the family's own styles (section 5.1).
const findPlan = (p: any, name: string) => p.variables.find((v: any) => v.name === name);
assert.ok(findPlan(plan, "Typography/Font-weight/Semi Bold"));
assert.deepEqual(findPlan(plan, "typography/font-weight/semibold").values, { "Main theme": { alias: "Typography/Font-weight/Semi Bold" } });
assert.equal(findPlan(plan, "Typography/Font-weight/Thin"), undefined); // matches no slot, so it is not used
// Different names per family fill the same slot. Garamond has no Light or Medium: the closest is used, and reported once.
const garamond = { ...themeA, fontFamily: "Garamond", availableWeights: ["Regular", "SemiBold", "Bold", "ExtraBold"] };
const planF = buildPlan(spec, { numberOfThemes: 2, themes: [themeA, { ...garamond, brand: themeB.brand }] });
assert.equal(planF.ok, true, JSON.stringify(planF.report.filter((r) => r.severity === "error")));
for (const [slot, main, custom] of [["semibold", "Semi Bold", "SemiBold"], ["light", "Light", "Regular"], ["medium", "Medium", "SemiBold"]]) {
  assert.deepEqual(findPlan(planF, `typography/font-weight/${slot}`).values, {
    "Main theme": { alias: `Typography/Font-weight/${main}` }, "Custom theme": { alias: `Typography/Font-weight/${custom}` },
  }, slot);
}
const replaced = planF.report.filter((r) => r.check === "text_style_weight");
assert.deepEqual(replaced.map((r) => [r.severity, r.mode]), [["warning", "Custom theme"]]); // not repeated for titles, which use the same font
assert.equal(replaced[0].message, "Garamond does not have every weight, so Custom theme uses Regular for light, SemiBold for medium.");
// A weight that no theme's font has is not created. Weights saved by an earlier version are ignored.
const planG = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...garamond, fontWeights: ["ExtraBold"] } as ThemeInput] });
assert.equal(findPlan(planG, "typography/font-weight/light"), undefined);
assert.equal(findPlan(planG, "Typography/Font-weight/ExtraBold"), undefined);
// A font that is not installed stops generation.
assert.ok(checksOf({ numberOfThemes: 1, themes: [{ ...themeA, availableWeights: undefined }] }).includes("missing_input"));
assert.equal(weightSlotOf("Semi Bold"), "semibold");

// 13. Developer export (src/export.ts): Appearance tokens as HEX per theme and appearance.
const opts = (keepColorPrefix: boolean, naming: any) => ({ keepColorPrefix, naming });
assert.equal(exportName("color/bg/brand/bold", opts(true, "dot")), "color.bg.brand.bold");
assert.equal(exportName("color/bg/brand/bold", opts(false, "dot")), "bg.brand.bold");
assert.equal(exportName("color/bg/brand/bold", opts(true, "pascal")), "ColorBgBrandBold");
assert.equal(exportName("color/bg/brand/bold", opts(false, "camel")), "bgBrandBold");
assert.equal(exportName("color/bg/brand/bold", opts(true, "kebab")), "--color-bg-brand-bold");
assert.equal(exportName("color/text/on-dark", opts(false, "camel")), "textOnDark");
const ex = buildAppearanceExport(plan2, opts(false, "dot"));
assert.deepEqual(ex.problems, []);
assert.equal(ex.data.version, 1);
assert.deepEqual(Object.keys(ex.data.themes), ["Main theme", "Custom theme"]);
assert.deepEqual(Object.keys(ex.data.themes["Main theme"].appearances), ["Light", "Dark"]);
const exLight = ex.data.themes["Main theme"].appearances.Light;
assert.equal(Object.keys(exLight).length, count2("Appearance"));
assert.deepEqual(Object.keys(exLight), [...Object.keys(exLight)].sort((a, b) => a.localeCompare(b))); // alphabetical
// The HEX values match the plan's own resolution (the manifest), per theme.
const resolved = (name: string, mode: string, t: string) =>
  (plan2.manifest.find((e) => e.name === name && e.mode === mode)!.resolved_hex as Record<string, string>)[t];
assert.equal(exLight["bg.brand.bold"], resolved("color/bg/brand/bold", "Light", "Main theme"));
assert.equal(ex.data.themes["Custom theme"].appearances.Dark["text.brand.default"], resolved("color/text/brand/default", "Dark", "Custom theme"));
assert.notEqual(ex.data.themes["Main theme"].appearances.Light["bg.brand.bold"], ex.data.themes["Custom theme"].appearances.Light["bg.brand.bold"]);
// Alpha-based tokens become 8-digit HEX: the color source plus its opacity.
const disabledTarget = (plan2.variables.find((v) => v.name === "color/bg/disabled")!.values.Light as { alias: string }).alias;
const disabledTheme = plan2.variables.find((v) => v.collection === "Theme" && v.name === disabledTarget)!.values["Main theme"] as { alias: string; opacityAlias: string };
const opacity = plan2.variables.find((v) => v.name === disabledTheme.opacityAlias)!.values.Default as number;
const sourceHex = plan2.variables.find((v) => v.name === disabledTheme.alias)!.values.Default as string;
assert.equal(exLight["bg.disabled"], sourceHex + Math.round(opacity / 100 * 255).toString(16).padStart(2, "0").toUpperCase());
// An opacity changed by hand in Figma is exported too, on the Theme token or on the Appearance token itself.
{
  const change = (collection: string, name: string, mode: string, value: Value) => ({ ...plan2, variables: plan2.variables.map((v) =>
    (v.collection === collection && v.name === name ? { ...v, values: { ...v.values, [mode]: value } } : v)) });
  const exportOf = (source: TableSource, token: string) => {
    const e = buildAppearanceExport(source, opts(false, "dot"));
    return { hex: e.data.themes["Main theme"].appearances.Light[token], problems: e.problems };
  };
  const typed = (o: object) => exportOf(change("Theme", disabledTarget, "Main theme", { alias: disabledTheme.alias, ...o }), "bg.disabled");
  assert.deepEqual(typed({ opacity: 50 }), { hex: sourceHex + "80", problems: [] });
  assert.equal(typed({ opacity: 100 }).hex, sourceHex);
  assert.equal(typed({ opacity: 0 }).hex, sourceHex + "00");
  // An opacity from a library cannot be read: the token is reported, never exported as a full color.
  const library = typed({ opacityAlias: "(library variable)" });
  assert.equal(library.hex, undefined);
  assert.ok(library.problems.some((p) => p.includes("color/bg/disabled (Main theme, Light)")));
  const boldTarget = (plan2.variables.find((v) => v.name === "color/bg/brand/bold")!.values.Light as { alias: string }).alias;
  assert.equal(exportOf(change("Appearance", "color/bg/brand/bold", "Light", { alias: boldTarget, opacity: 50 }), "bg.brand.bold").hex, exLight["bg.brand.bold"] + "80");
  // Half of a color that is already at 50%: the two opacities are combined.
  const half = change("Theme", disabledTarget, "Main theme", { alias: disabledTheme.alias, opacity: 50 });
  half.variables = half.variables.map((v) => (v.name === "color/bg/disabled" ? { ...v, values: { ...v.values, Light: { alias: disabledTarget, opacity: 50 } } } : v));
  assert.equal(exportOf(half, "bg.disabled").hex, sourceHex + "40");
}
// A missing Primitive is reported, and the token is left out.
const broken = { collections: plan2.collections, variables: plan2.variables.filter((v) => v.name !== "Color/Purple/500") };
const exBroken = buildAppearanceExport(broken, opts(true, "kebab"));
assert.ok(exBroken.problems.some((p) => p.includes("color/bg/brand/bold (Main theme, Light)")));
assert.equal(exBroken.data.themes["Main theme"].appearances.Light["--color-bg-brand-bold"], undefined);
assert.ok(exBroken.data.themes["Custom theme"].appearances.Light["--color-bg-brand-bold"]); // Custom theme uses Teal
// No Appearance collection: one clear problem, nothing exported.
assert.equal(buildAppearanceExport({ collections: [], variables: [] }, opts(true, "dot")).problems.length, 1);

// 13b. Export files: one file with all themes, or one file per theme with the same structure.
const all = exportFiles(ex.data, "all");
assert.deepEqual(all.map((f) => f.fileName), ["appearance-tokens.json"]);
assert.deepEqual(all[0].data, ex.data);
const per = exportFiles(ex.data, "perTheme");
assert.deepEqual(per.map((f) => f.fileName), ["appearance-tokens-main-theme.json", "appearance-tokens-custom-theme.json"]);
assert.deepEqual(Object.keys(per[1].data!.themes), ["Custom theme"]);
assert.deepEqual(per[1].data!.themes["Custom theme"], ex.data.themes["Custom theme"]);
assert.equal(per[0].data!.version, 1);
// Theme names that make the same file name get a number.
const twin = { version: 1 as const, themes: { "Night Shop": ex.data.themes["Main theme"], "night-shop": ex.data.themes["Custom theme"] } };
assert.deepEqual(exportFiles(twin, "perTheme").map((f) => f.fileName), ["appearance-tokens-night-shop.json", "appearance-tokens-night-shop-2.json"]);

// 13c. Appearance tokens as Kotlin (section 6.1.2): one AppearanceColors class, one value per theme and appearance.
{
  const exCamel = buildAppearanceExport(plan2, opts(false, "camel"));
  const ktA = appearanceKotlinFiles(exCamel.data, "all", "com.acme.theme");
  assert.deepEqual(ktA.problems, []);
  assert.deepEqual(ktA.files.map((f) => f.fileName), ["AppearanceColors.kt"]);
  const text = ktA.files[0].text!;
  assert.ok(text.includes("package com.acme.theme\n"));
  assert.ok(text.includes("@Immutable\ndata class AppearanceColors(\n"));
  const names = Object.keys(exCamel.data.themes["Main theme"].appearances.Light);
  assert.equal(names.length, count2("Appearance"));
  for (const n of names) assert.ok(text.includes(`    val ${n}: Color,\n`), n); // every token is a property
  for (const v of ["MainThemeLight", "MainThemeDark", "CustomThemeLight", "CustomThemeDark"]) assert.ok(text.includes(`val ${v}AppearanceColors = AppearanceColors(\n`), v);
  const brandBold = exCamel.data.themes["Main theme"].appearances.Light.bgBrandBold.slice(1);
  assert.ok(text.includes(`    bgBrandBold = Color(0xFF${brandBold}),`));
  // Alpha first, as Compose wants it.
  const disabled = exCamel.data.themes["Main theme"].appearances.Light.bgDisabled.slice(1);
  assert.equal(disabled.length, 8);
  assert.ok(text.includes(`    bgDisabled = Color(0x${disabled.slice(6)}${disabled.slice(0, 6)}),`));
  // Every value gives every property: as many assignments as properties, per value.
  assert.equal(text.split("\n").filter((l) => /^    [a-z][A-Za-z0-9]* = Color\(0x[0-9A-F]{8}\),$/.test(l)).length, names.length * 4);
  // Keeping "color" keeps it in the property names.
  const withColor = appearanceKotlinFiles(buildAppearanceExport(plan2, opts(true, "camel")).data, "all", "com.acme.theme").files[0].text!;
  assert.ok(withColor.includes("    val colorBgBrandBold: Color,"));
  // One file per theme: the class on its own, then the values of each theme.
  const perA = appearanceKotlinFiles(exCamel.data, "perTheme", "com.acme.theme");
  assert.deepEqual(perA.files.map((f) => f.fileName), ["AppearanceColors.kt", "MainThemeAppearanceColors.kt", "CustomThemeAppearanceColors.kt"]);
  assert.ok(perA.files[0].text!.includes("data class AppearanceColors(") && !perA.files[0].text!.includes("val MainThemeLight"));
  assert.ok(perA.files[2].text!.includes("val CustomThemeDarkAppearanceColors = AppearanceColors(") && !perA.files[2].text!.includes("data class"));
  // A bad package falls back to the default.
  const badPkg = appearanceKotlinFiles(exCamel.data, "all", "Not A Package");
  assert.equal(badPkg.problems.length, 1);
  assert.ok(badPkg.files[0].text!.includes("package com.example.ui.theme\n"));
  // A token missing in one theme (a missing Primitive) is left out of every value, and reported.
  const exHole = buildAppearanceExport(broken, opts(false, "camel"));
  const ktHole = appearanceKotlinFiles(exHole.data, "all", "com.acme.theme");
  assert.ok(ktHole.problems.some((p) => p.startsWith("bgBrandBold is missing")));
  assert.ok(!ktHole.files[0].text!.includes("bgBrandBold"));
  // A name that is not a Kotlin property name (a token added by hand) is left out, and reported.
  const odd = { version: 1 as const, themes: { T: { appearances: { Light: { bgBase: "#FFFFFF", "bg base": "#000000", in: "#111111" } } } } };
  const ktOdd = appearanceKotlinFiles(odd, "all", "com.acme.theme");
  assert.equal(ktOdd.problems.length, 2);
  assert.ok(ktOdd.files[0].text!.includes("    val bgBase: Color,") && !ktOdd.files[0].text!.includes("bg base") && !ktOdd.files[0].text!.includes("val in:"));
  // With no valid property at all there is no class to write (Kotlin needs at least one): no file, and a problem.
  const none = appearanceKotlinFiles({ version: 1, themes: { T: { appearances: { Light: { "bg base": "#000000" } } } } }, "all", "com.acme.theme");
  assert.equal(none.files.length, 0);
  assert.ok(none.problems.some((p) => p.startsWith("No Appearance token can be written")));
  // Theme names that start with a digit and give the same Kotlin word: every value name is still a valid Kotlin name.
  const digits = { version: 1 as const, themes: { "2024": { appearances: { Light: { bgBase: "#FFFFFF" } } }, "2024!": { appearances: { Light: { bgBase: "#000000" } } } } };
  const validNames = (text: string) => (text.match(/^val (\S+)/gm) ?? []).map((v) => v.slice(4));
  assert.deepEqual(validNames(appearanceKotlinFiles(digits, "all", "com.acme.theme").files[0].text!), ["Theme2024LightAppearanceColors", "Theme2024Light2AppearanceColors"]);
  assert.deepEqual(validNames(kotlinFiles({ data: digits, dark: {} }, "all", "com.acme.theme", ["bgBase"]).files[0].text!), ["Scheme2024LightColorScheme", "Scheme2024Light2ColorScheme"]);
  // The window offers the format, with the package field and naming row that follow it.
  const ui = readFileSync(new URL("../ui.html", import.meta.url), "utf8");
  assert.ok(ui.includes('id="appearanceFormat"') && ui.includes('<option value="kotlin">Kotlin (Jetpack Compose)</option>') && ui.includes('id="appearanceKotlinPackage"'));
}

// 14. Palette names (src/naming.ts, section 1.1.8). The plugin names palettes from the HSL hue.
assert.equal(hslHue("#FFFFFF"), null);
assert.equal(hslHue("#808080"), null);
assert.equal(hslHue("#FF0000"), 0);
assert.equal(hslHue("#0000FF"), 240);
assert.equal(hueDistance(358, 2), 4);
const pn = spec.primitives.paletteNaming;
assert.equal(pn.names.length, 60);
assert.equal(new Set(pn.names).size, 60);
assert.ok(!pn.names.some((n: string) => spec.inputs.reservedHueNames.includes(n)));
const nameAll = (...hexes: string[]) =>
  assignPaletteNames(pn, "Gray", hexes.map((hex, i) => ({ source: `s${i}`, hex, label: `color ${i}` })));
// Range edges: Red covers 357° up to 3°.
assert.equal(nameAll("#FF0008").palettes[0].name, "Red"); // 358.1°
assert.equal(nameAll("#FF0D00").palettes[0].name, "Scarlet"); // 3.1°
assert.equal(nameAll("#FF000D").palettes[0].name, "Carmine"); // 356.9°
// No hue: Gray, and no palette is made.
const grays = nameAll("#FFFFFF", "#000000", "#808080");
assert.deepEqual(grays.assignments.map((a) => a.palette), ["Gray", "Gray", "Gray"]);
assert.equal(grays.palettes.length, 0);
// Two shades of the same hue (within 1°) share one palette, shaped by the first color.
const shades = nameAll("#2E7D32", "#81C784"); // 123.0° and 122.6°
assert.equal(shades.palettes.length, 1);
assert.deepEqual(shades.assignments.map((a) => a.palette), ["Shamrock", "Shamrock"]);
assert.equal(shades.palettes[0].hex, "#2E7D32");
assert.deepEqual(shades.palettes[0].sources, ["s0", "s1"]);
// A different hue in a taken range takes the nearest free name; equally far, the colder side wins.
const taken = nameAll("#FF0000", "#FF0008"); // 0° and 358.1°: both in Red's range
assert.deepEqual(taken.palettes.map((p) => p.name), ["Red", "Carmine"]); // Carmine (354°) is closer to 240° than Scarlet (6°)
// In another range: its own name.
assert.deepEqual(nameAll("#FF0000", "#FF0D00").palettes.map((p) => p.name), ["Red", "Scarlet"]);
// Renames: the color that made Purple now makes Violet, so Purple is renamed in place.
const moved = nameAll("#7F00FF"); // 270°: Amethyst
const movedName = moved.palettes[0].name;
assert.deepEqual(paletteRenames({ s0: "Purple" }, moved.palettes, new Set(["Purple"])), { Purple: movedName });
assert.deepEqual(paletteRenames({ s0: "Purple" }, moved.palettes, new Set(["Purple", movedName])), {}); // new name exists
assert.deepEqual(paletteRenames({ s0: "Purple" }, moved.palettes, new Set()), {}); // nothing to rename
assert.deepEqual(paletteRenames({ s0: movedName }, moved.palettes, new Set([movedName])), {}); // unchanged
// In a plan: the order is theme by theme, a gray brand uses Color/Gray, and similar palettes are warned.
const grayBrand = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, brand: { hex: "#333333" } }] });
assert.ok(grayBrand.ok);
assert.deepEqual(grayBrand.variables.find((v) => v.name === "color/brand/500")!.values, { "Main theme": { alias: "Color/Gray/500" } });
// Similar palettes (rule 4) are found by comparing the finished palettes, not the hues.
const paletteOfRole = (plan: Plan, role: string) => (plan.variables.find((v) => v.name === `color/${role}/500`)!.values["Main theme"] as { alias: string }).alias.replace(/\/500$/, "");
const similarOn = (plan: Plan, token: string) => plan.report.filter((r) => r.check === "similar_palette" && r.token === token);
// #FF0026 and #BD4242 are 8.9° apart in HSL, but as status colors they make almost the same palette.
const twoReds = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, danger: { hex: "#FF0026" }, warning: { hex: "#BD4242" } }] });
assert.ok(twoReds.ok);
assert.notEqual(paletteOfRole(twoReds, "danger"), paletteOfRole(twoReds, "warning"));
const redNotice = similarOn(twoReds, paletteOfRole(twoReds, "warning"));
assert.equal(redNotice.length, 1);
assert.equal(redNotice[0].severity, "warning");
assert.ok(redNotice[0].expected.includes(paletteOfRole(twoReds, "danger")));
assert.match(String(redNotice[0].actual), /^largest step difference 0\.0\d\d$/);
// The same notice reaches the form, with the theme and role it is about.
const formNotice = namePalettes(spec, { numberOfThemes: 1, themes: [{ ...themeA, danger: { hex: "#FF0026" }, warning: { hex: "#BD4242" } }] }).similar;
assert.deepEqual(formNotice.map((x) => [x.theme, x.role]), [[0, "warning"]]);
// A brand keeps its HEX: #B03C3C as brand (at its closest step, 500) still looks like the #FF0026 status palette...
const brandRed = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, brand: { hex: "#B03C3C" }, danger: { hex: "#FF0026" } }] });
assert.equal(brandRed.report.filter((r) => r.check === "close_to_brand").length, 1); // one notice per color: closeness covers it
assert.equal(similarOn(brandRed, paletteOfRole(brandRed, "danger")).length, 0);
// ...but the neon #FF0026 as brand does not look like the #BD4242 status palette.
const neonBrand = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, brand: { hex: "#FF0026" }, danger: { hex: "#BD4242" } }] });
assert.equal(similarOn(neonBrand, paletteOfRole(neonBrand, "danger")).length, 0);
// A status color with the same hue as a brand (#B48ED0 is within 1° of #78449F) uses the brand's palette.
const shared = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, success: { hex: "#B48ED0" } }] });
assert.deepEqual(shared.variables.find((v) => v.name === "color/success/500")!.values, { "Main theme": { alias: "Color/Purple/500" } });
assert.equal(shared.palettes!.find((p) => p.name === "Purple")!.source, "Main theme|brand");
assert.equal(shared.palettes!.find((p) => p.name === "Purple")!.hex, "#78449F");
// Two brands with the same hue but a different HEX: each keeps its HEX, so each gets its own palette.
const twoBrands = buildPlan(spec, { numberOfThemes: 2, themes: [themeA, { ...themeB, brand: { hex: "#B48ED0" } }] });
assert.deepEqual(twoBrands.variables.find((v) => v.name === "color/brand/500")!.values["Custom theme"], { alias: "Color/Amethyst/500" });
// Their palettes differ by 0.066 at most, so they are not reported as similar.
assert.equal(similarOn(twoBrands, "Color/Amethyst").length, 0);
// The same brand HEX in two themes shares one palette.
const sameBrand = buildPlan(spec, { numberOfThemes: 2, themes: [themeA, { ...themeB, brand: themeA.brand }] });
assert.deepEqual(sameBrand.variables.find((v) => v.name === "color/brand/500")!.values, { "Main theme": { alias: "Color/Purple/500" }, "Custom theme": { alias: "Color/Purple/500" } });

// 15. Palette chroma (sections 5.2, 5.3, 5.5). The constants in palette.ts must match tokens.json.
assert.deepEqual(CHROMA_CEILING, Object.fromEntries(Object.entries(spec.primitives.chromaCeiling.steps).map(([k, v]) => [Number(k), v])));
const hop = spec.primitives.hueOnlyPalette;
assert.equal(SHIFT_NOTICE_DISTANCE, hop.shiftNotice.maxDistance);
// The chroma table: a row's own hue gives its percent of the sRGB limit; a hue between two rows blends the
// two rows' chroma by distance, around the circle between the last row (350°) and the first (27°); never past sRGB.
const rowC = (h: number, s: number) => (CHROMA_TABLE[h][s] / 100) * maxChroma(TARGET_L[s], h);
assert.ok(Math.abs(tableChroma(145, 400) - rowC(145, 400)) < 1e-12);
assert.ok(Math.abs(tableChroma(505, 400) - rowC(145, 400)) < 1e-12); // 505° is 145°
assert.ok(Math.abs(tableChroma(152.5, 500) - Math.min((rowC(145, 500) + rowC(160, 500)) / 2, maxChroma(TARGET_L[500], 152.5))) < 1e-12);
const wrapT = (360 - 350) / (360 - 350 + 27); // 0° is 10° past 350° on the 37° way to 27°
assert.ok(Math.abs(tableChroma(0, 600) - Math.min(rowC(350, 600) * (1 - wrapT) + rowC(27, 600) * wrapT, maxChroma(TARGET_L[600], 0))) < 1e-12);
assert.ok(Math.abs(tableChroma(359.9, 600) - tableChroma(-0.1, 600)) < 1e-12);
for (let h = 0; h < 360; h += 2.5) for (const s of STEPS) {
  const C = tableChroma(h, s);
  assert.ok(C >= 0 && C <= maxChroma(TARGET_L[s], h) + 1e-12, `${h}° ${s}: ${C}`);
}
// Between two rows, the chroma stays between the two rows' chroma: no bump, even where the sRGB limit changes a lot.
for (let h = 126; h < 145; h += 1) for (const s of STEPS) {
  const a = rowC(125, s), b = rowC(145, s);
  assert.ok(tableChroma(h, s) <= Math.max(a, b) + 1e-12, `${h}° ${s}: bump`);
}
// The brand keeps its exact HEX at its anchor, even when it is above a ceiling; other steps stay under it.
const vivid = buildPalette("Red", "#E53935"); // anchor 400, chroma 0.209
assert.equal(vivid.anchor, 400);
assert.equal(vivid.steps[400].hex, "#E53935");
for (const s of STEPS) {
  const cap = CHROMA_CEILING[s];
  if (cap && s !== vivid.anchor) assert.ok(vivid.steps[s].lch.C <= cap + 1e-9, `brand step ${s} above its ceiling`);
}
// A vivid brand that anchors at 500: its generated 400 is held at the 0.18 ceiling.
const red500 = buildPalette("Red", "#C62828");
assert.equal(red500.anchor, 500);
assert.ok(hexToOklch(red500.steps[400].hex).C <= 0.18 + 0.005);
// Status and custom palettes use only the hue: no anchor, target L, chroma from the table, and the contrast
// adjustment never raises a step above its table chroma.
for (const hex of ["#E74B3C", "#D62828", "#48A13F", "#4785E6", "#F4C430", "#39FF14", "#8A9A7B", "#FFDDC3"]) {
  const p = buildHuePalette("X", hex);
  const H = p.steps[500].lch.H;
  assert.equal(p.anchor, -1);
  assert.equal(p.errors.length, 0, `${hex}: ${p.errors.map((e) => e.message).join("; ")}`);
  for (const s of STEPS) {
    const fromTable = Math.max(tableChroma(H, s), MIN_CHROMA);
    assert.ok(Math.abs(p.chromaLimit![s] - fromTable) < 1e-9, `${hex} step ${s} limit`);
    assert.ok(p.steps[s].lch.C <= fromTable + 1e-9, `${hex} step ${s} above its table chroma`);
    // A step the contrast adjustment left at its target L keeps exactly its table chroma.
    if (Math.abs(p.steps[s].lch.L - TARGET_L[s]) < 1e-9) assert.ok(Math.abs(p.steps[s].lch.C - fromTable) < 1e-9, `${hex} step ${s} chroma`);
  }
  assert.ok(!p.warnings.some((w) => w.check === "gamut_clamp"), `${hex}: the table never needs a clamp`);
}
// The same hue gives the same palette, whatever the lightness and chroma of the pick.
const hueOf = (hex: string) => Math.round(hexToOklch(hex).H * 10) / 10;
assert.equal(hueOf("#FF0000"), hueOf("#FF0000"));
assert.deepEqual(buildHuePalette("X", "#FF0000").steps, buildHuePalette("X", "#FF0000").steps);
// The table gives yellow more chroma than green in the light steps, and green more than yellow in the middle ones.
assert.ok(buildHuePalette("X", "#F4C430").steps[150].lch.C > buildHuePalette("X", "#48A13F").steps[150].lch.C);
assert.ok(buildHuePalette("X", "#48A13F").steps[600].lch.C > buildHuePalette("X", "#F4C430").steps[600].lch.C);
// Shift notice: a default status color has a close step; a neon pick does not.
assert.ok(closestStep(buildHuePalette("X", "#48A13F"), "#48A13F").distance < SHIFT_NOTICE_DISTANCE);
assert.ok(closestStep(buildHuePalette("X", "#39FF14"), "#39FF14").distance > SHIFT_NOTICE_DISTANCE);
const neon = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, success: { hex: "#39FF14" } }] });
assert.ok(neon.ok);
assert.ok(neon.report.some((r) => r.check === "hue_only_shift" && r.severity === "warning" && r.message.includes("#39FF14")));
const calm = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, success: { hex: "#48A13F" } }] }).report.filter((r) => r.check === "hue_only_shift");
assert.ok(!calm.some((r) => r.message.includes("success")));
assert.ok(calm.some((r) => r.message.includes("#D62828"))); // the vivid test red gets a calmer palette

// 16. ColorScheme (section 3.5): Material 3 roles for Android, parallel to Appearance.
const csSpec = spec.colorScheme.tokens as { name: string; sameAs?: string; role?: string; kind: string; group: string }[];
// Every name is a unique Compose name in lowerCamelCase, and every kind has scopes.
assert.equal(new Set(csSpec.map((t) => t.name)).size, csSpec.length);
assert.ok(csSpec.every((t) => /^[a-z][A-Za-z]*$/.test(t.name) && spec.colorScheme.scopesByKind[t.kind]));
const scheme = (p: Plan) => p.variables.filter((v) => v.collection === "ColorScheme");
const schemeVar = (p: Plan, name: string) => scheme(p).find((v) => v.name === name)!;
const appVar = (p: Plan, name: string) => p.variables.find((v) => v.collection === "Appearance" && v.name === name)!;
const bySlot = (p: Plan, slot: string) => scheme(p).filter((v) => csSpec.find((t) => t.name === v.name)!.role === `{${slot}}`);
// No custom roles: no secondary or tertiary roles (8 each, with their fixed roles).
assert.equal(scheme(plan).length, csSpec.length - 16);
assert.equal(bySlot(plan, "secondary").length, 0);
// One custom role: secondary only. Two: secondary and tertiary, in the custom roles' order.
assert.equal(scheme(planC).length, csSpec.length - 8);
assert.equal(bySlot(planC, "secondary").length, 8);
assert.deepEqual(schemeVar(planC, "secondary").values, { Light: { alias: "color/promo/500" }, Dark: { alias: "color/promo/300" } });
const twoCustom = buildPlan(spec, {
  numberOfThemes: 1, themes: [{ ...themeA, custom: { promo: { hex: "#D6336C" }, sea: { hex: "#127681" } } }], customRoles: ["promo", "sea"],
});
assert.equal(twoCustom.ok, true, JSON.stringify(twoCustom.report.filter((r) => r.severity === "error")));
assert.equal(scheme(twoCustom).length, csSpec.length);
assert.deepEqual(schemeVar(twoCustom, "onTertiaryContainer").values, appVar(twoCustom, "color/text/sea/strong").values);
assert.equal((schemeVar(twoCustom, "tertiaryFixedDim").values.Dark as { alias: string }).alias, "color/sea/200");
// Same modes as Appearance, and aliases to Theme tokens.
for (const p of [plan, plan3]) {
  assert.deepEqual(p.collections.find((c) => c.name === "ColorScheme")!.modes, p.collections.find((c) => c.name === "Appearance")!.modes);
}
assert.ok(scheme(plan).every((v) => Object.values(v.values).every((x) => typeof x === "object" && plan.variables.some((t) => t.collection === "Theme" && t.name === x.alias))));
// A "sameAs" role has exactly the Appearance token's values in every mode, also with a dark canvas step and
// extra appearances (plan3 has Dim and Paper).
for (const p of [plan, plan900, plan3]) {
  for (const t of csSpec.filter((x) => x.sameAs && !x.role?.startsWith("{"))) {
    assert.deepEqual(schemeVar(p, t.name).values, appVar(p, t.sameAs!).values, `${t.name} matches ${t.sameAs}`);
  }
}
assert.deepEqual(schemeVar(plan, "primary").values, { Light: { alias: "color/brand/500" }, Dark: { alias: "color/brand/300" } });
// Own values: inversePrimary swaps primary's steps; surface containers follow the dark canvas step.
assert.deepEqual(schemeVar(plan, "inversePrimary").values, { Light: { alias: "color/brand/300" }, Dark: { alias: "color/brand/500" } });
const plan950 = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], darkCanvasStep: 950 });
assert.equal((schemeVar(plan950, "surfaceContainerLow").values.Dark as { alias: string }).alias, "color/neutral/900");
assert.deepEqual(plan.variables, plan900.variables); // 900 is the default
assert.equal((schemeVar(plan900, "surfaceContainerLow").values.Dark as { alias: string }).alias, "color/neutral/850");
assert.equal((schemeVar(plan900, "surfaceContainerLow").values.Light as { alias: string }).alias, "color/neutral/50");
assert.equal((schemeVar(plan900, "primaryFixed").values.Dark as { alias: string }).alias, "color/brand/100"); // fixed roles never move
// Scopes by kind.
assert.deepEqual(schemeVar(plan, "primary").scopes, ["FRAME_FILL", "SHAPE_FILL"]);
assert.deepEqual(schemeVar(plan, "onPrimary").scopes, ["TEXT_FILL", "SHAPE_FILL"]);
assert.deepEqual(schemeVar(plan, "outline").scopes, ["STROKE_COLOR"]);
// danger turned off: no error roles.
const noDanger = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], statusRoles: ["success", "warning", "info"] });
assert.equal(noDanger.ok, true);
assert.ok(!scheme(noDanger).some((v) => /^(on)?[eE]rror/.test(v.name)));
// The manifest resolves ColorScheme roles to HEX, like Appearance; alpha roles have none.
const primaryHex = plan.manifest.find((e) => e.collection === "ColorScheme" && e.name === "primary" && e.mode === "Light")!.resolved_hex;
assert.equal(primaryHex, plan.manifest.find((e) => e.collection === "Appearance" && e.name === "color/bg/brand/bold" && e.mode === "Light")!.resolved_hex);
assert.equal(plan.manifest.find((e) => e.collection === "ColorScheme" && e.name === "scrim")!.resolved_hex, undefined);
// Table: in Compose order, grouped by role family.
const tScheme = buildTables(spec, twoCustom).find((t) => t.collection === "ColorScheme")!;
assert.equal(tScheme.count, csSpec.length);
assert.deepEqual(tScheme.groups.flatMap((g) => g.rows.map((r) => r.name)), csSpec.map((t) => t.name).filter((n) => tScheme.groups.some((g) => g.rows.some((r) => r.name === n))));
assert.equal(tScheme.groups[0].name, "primary");
assert.deepEqual(tScheme.columns, ["MAIN THEME LIGHT", "MAIN THEME DARK"]);

// 16a. ColorScheme contrast pairs (section 3.5.1): every pair names real roles, the plugin's own mapping
// passes them (also with a lighter dark canvas), and a failure stops generation.
const csPairs = spec.colorScheme.contrastRequired as { text: string; background: string; minimum: number; source: string }[];
const csNames = csSpec.map((t) => t.name);
assert.ok(csPairs.every((p) => csNames.includes(p.text) && csNames.includes(p.background) && p.minimum === 4.5));
assert.ok(csPairs.some((p) => p.text === "onPrimary" && p.background === "primary" && p.source === "documented"));
// The fixed mapping (approved with the checks).
assert.deepEqual(schemeVar(plan, "onSurfaceVariant").values, { Light: { alias: "color/neutral/600" }, Dark: { alias: "color/neutral/200" } });
assert.deepEqual(schemeVar(plan, "inverseSurface").values, { Light: { alias: "color/neutral/700" }, Dark: { alias: "color/neutral/100" } });
// High and Highest differ in Dark at canvas 950 and 900. At 850 the limit of step 600 makes them meet.
const darkStepOf = (p: Plan, role: string) => (schemeVar(p, role).values.Dark as { alias: string }).alias;
assert.equal(darkStepOf(plan950, "surfaceContainerHigh"), "color/neutral/800");
assert.equal(darkStepOf(plan950, "surfaceContainerHighest"), "color/neutral/700");
assert.equal(darkStepOf(plan950, "surfaceBright"), "color/neutral/700");
assert.equal(darkStepOf(plan900, "surfaceContainerHigh"), "color/neutral/700");
assert.equal(darkStepOf(plan900, "surfaceContainerHighest"), "color/neutral/600");
const plan850 = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], darkCanvasStep: 850 });
assert.equal(plan850.ok, true, JSON.stringify(plan850.report.filter((r) => r.severity === "error")));
assert.equal(darkStepOf(plan850, "surfaceContainerHigh"), "color/neutral/600");
assert.equal(darkStepOf(plan850, "surfaceContainerHighest"), "color/neutral/600");
assert.equal(darkStepOf(plan850, "surfaceBright"), "color/neutral/600");
assert.equal(twoCustom.ok, true); // secondary and tertiary pairs pass too
// Results are kept in the manifest, like Appearance contrast.
const onPrimaryLight = plan.manifest.find((e) => e.collection === "ColorScheme" && e.name === "onPrimary" && e.mode === "Light")!;
assert.ok(onPrimaryLight.contrast!.some((c) => c.against === "primary" && c.pass && c.minimum === 4.5));
// TEST-ONLY copy of the spec with the old onSurfaceVariant (Gray 500 on Gray 150 in Light): generation stops.
const oldVariant = structuredClone(spec);
const ov = oldVariant.colorScheme.tokens.find((t: any) => t.name === "onSurfaceVariant");
delete ov.Light; delete ov.Dark; ov.sameAs = "color/text/subtle";
const failing = buildPlan(oldVariant, { numberOfThemes: 1, themes: [themeA] });
assert.equal(failing.ok, false);
assert.ok(failing.report.some((r) => r.check === "contrast_minimum" && r.severity === "error" && r.collection === "ColorScheme"
  && r.token === "onSurfaceVariant" && r.mode === "Light" && r.message.includes("surfaceVariant")));

// 16b. ColorScheme export: JSON with the Compose names, and Kotlin for Jetpack Compose.
const csExp = buildColorSchemeExport(plan3);
assert.deepEqual(csExp.problems, []);
assert.deepEqual(Object.keys(csExp.data.themes), ["Main theme", "Custom theme", "Custom theme 2"]);
assert.deepEqual(Object.keys(csExp.data.themes["Main theme"].appearances), ["Light", "Dark", "Dim", "Paper"]);
assert.equal(csExp.data.themes["Main theme"].appearances.Light.primary,
  (plan3.manifest.find((e) => e.collection === "ColorScheme" && e.name === "primary" && e.mode === "Light")!.resolved_hex as Record<string, string>)["Main theme"]);
// Dark schemes are found by their surface color, so Dark-based extra appearances count as dark.
assert.equal(csExp.dark["Main theme"].Light, false);
assert.equal(csExp.dark["Main theme"].Dark, true);
assert.equal(typeof csExp.dark["Main theme"].Dim, "boolean");
assert.match(csExp.data.themes["Main theme"].appearances.Light.scrim, /^#000000[0-9A-F]{2}$/); // alpha kept as two digits
assert.deepEqual(exportFiles(csExp.data, "all", "colorscheme-tokens").map((f) => f.fileName), ["colorscheme-tokens.json"]);
assert.deepEqual(exportFiles(csExp.data, "perTheme", "colorscheme-tokens").map((f) => f.fileName),
  ["colorscheme-tokens-main-theme.json", "colorscheme-tokens-custom-theme.json", "colorscheme-tokens-custom-theme-2.json"]);
const roleNames = csSpec.map((t) => t.name);
const kt = kotlinFiles(csExp, "all", "com.acme.theme", roleNames);
assert.deepEqual(kt.problems, []);
assert.deepEqual(kt.files.map((f) => f.fileName), ["ColorSchemes.kt"]);
const ktText = kt.files[0].text!;
assert.ok(ktText.includes("package com.acme.theme\n"));
assert.ok(ktText.includes("val MainThemeLightColorScheme = lightColorScheme(\n"));
assert.ok(ktText.includes("val MainThemeDarkColorScheme = darkColorScheme(\n"));
const lightPrimary = csExp.data.themes["Main theme"].appearances.Light.primary.slice(1);
assert.ok(ktText.includes(`    primary = Color(0xFF${lightPrimary}),`));
// Compose writes alpha first: #RRGGBBAA becomes 0xAARRGGBB.
const scrimHex = csExp.data.themes["Main theme"].appearances.Light.scrim.slice(1);
assert.ok(ktText.includes(`    scrim = Color(0x${scrimHex.slice(6)}${scrimHex.slice(0, 6)}),`));
assert.deepEqual(kotlinFiles(csExp, "perTheme", "com.acme.theme", roleNames).files.map((f) => f.fileName),
  ["MainThemeColorScheme.kt", "CustomThemeColorScheme.kt", "CustomTheme2ColorScheme.kt"]);
// A bad package name falls back to the default; a role added by hand in Figma is left out of Kotlin.
assert.equal(kotlinFiles(csExp, "all", "Not A Package", roleNames).problems.length, 1);
const handAdded = { collections: plan.collections, variables: [...plan.variables, { ...schemeVar(plan, "primary"), name: "brandGlow" }] };
const ktHand = kotlinFiles(buildColorSchemeExport(handAdded), "all", "com.acme.theme", roleNames);
assert.ok(ktHand.problems.some((p) => p.startsWith("brandGlow")));
assert.ok(!ktHand.files[0].text!.includes("brandGlow"));

// 17. Moved brand anchor (section 5.2 steps 1 and 3, tokens.json primitives.brandAnchor).
// A brand closest to step 500 but too light for 500 on Gray 100 moves to 400 and keeps its exact HEX.
// With the lighter Gray 100, #127681 and #2E7D32 pass at 500, so they stay there.
for (const hex of ["#127681", "#2E7D32"]) assert.deepEqual(placeAnchor(hex), { closest: 500, anchor: 500 }, hex);
for (const hex of ["#0E7C86", "#1E8449", "#D62828"]) {
  assert.deepEqual(placeAnchor(hex), { closest: 500, anchor: 400 }, hex);
  const p = buildPalette("x", hex);
  assert.equal(p.anchor, 400);
  assert.equal(p.steps[400].hex, hex, `${hex} stays exact`);
  assert.deepEqual(p.errors, [], `${hex} meets every minimum`);
  assert.ok(contrast(p.steps[500].hex, GRAY_HEX[100]) >= 4.5);
  assert.deepEqual([...p.respaced!].sort((a, b) => a - b), [150, 200, 300, 500, 600]);
  // Step 500 keeps the usual gap below the brand; 50, 100, 150 and 800 to 950 keep their targets.
  const L = hexToOklch(hex).L;
  assert.ok(Math.abs(p.steps[500].lch.L - (L - (TARGET_L[400] - TARGET_L[500]))) < 0.002 || p.steps[500].lch.L < L - 0.11);
  for (const s of [50, 100, 800, 850, 900, 950]) assert.ok(Math.abs(p.steps[s].lch.L - TARGET_L[s]) < 0.0011, `${hex} step ${s}`);
  // The lightness order is kept.
  for (let i = 1; i < STEPS.length; i++) assert.ok(p.steps[STEPS[i]].lch.L > p.steps[STEPS[i - 1]].lch.L, `${hex} order at ${STEPS[i]}`);
}
// A brand that passes at its closest step stays there, and its palette is built as before.
for (const hex of ["#5B3CC4", "#78449F", "#E53935", "#1D4ED8", "#B03C3C"]) {
  const a = placeAnchor(hex);
  assert.equal(a.anchor, a.closest, hex);
  assert.equal(buildPalette("x", hex).respaced, undefined);
}
// Re-spaced steps take their chroma at their new L: a gamut clamp at the target L is not carried over.
for (const hex of ["#CC3333", "#D92B2B", "#C2410C", "#2F6FED", "#0066FF"]) {
  const p = buildPalette("x", hex);
  const src = hexToOklch(hex);
  const step = p.steps[200].lch;
  const expected = Math.min(src.C * CHROMA_MULT[200] / CHROMA_MULT[p.anchor], maxChroma(step.L, step.H));
  assert.ok(Math.abs(step.C - expected) < 0.002, `${hex} step 200 chroma ${step.C} expected ${expected}`);
  // The report has one clamp for the step at most: the one at its final L.
  assert.ok(p.warnings.filter((w) => w.check === "gamut_clamp" && w.step === 200).length <= 1, `${hex} clamp warnings`);
}
assert.deepEqual(RESPACE_FROM_500_TO_400, Object.fromEntries(Object.entries(spec.primitives.brandAnchor.respaceFrom500To400.fractions).map(([k, v]) => [Number(k), v])));
// A brand moved from 500 to 400: 150, 200 and 300 sit at their fractions, with no jump between 150 and 200.
assert.equal(buildPalette("x", "#D62828").steps[150].hex, "#FFCDC7");
assert.equal(buildPalette("x", "#D62828").steps[200].hex, "#FFA398");
// A dark brand that moved to 600 keeps its even spacing: step 150 is not re-spaced.
assert.equal(buildPalette("x", "#770000").anchor, 600);
assert.ok(!buildPalette("x", "#770000").respaced!.includes(150));
// Re-spaced steps have no ceiling: a saturated brand's 300 follows the curve.
assert.equal(buildPalette("x", "#D62828").steps[300].hex, "#FA685C");
assert.ok(buildPalette("x", "#E30426").steps[300].lch.C > CHROMA_CEILING[300]);
// Re-spaced steps report only their minimums: no target warning, and no error while the minimum holds.
{
  const p = buildPalette("x", "#D62828");
  assert.ok(p.respaced!.includes(150) && p.respaced!.includes(300));
  assert.equal(p.warnings.filter((w) => w.check === "contrast_target" && p.respaced!.includes(w.step!)).length, 0);
  assert.ok(contrast(p.steps[150].hex, GRAY_HEX[700]) >= 7 && contrast(p.steps[300].hex, GRAY_HEX[700]) >= 4.5);
}
// The constant rules match tokens.json: the moved anchor table in section 5.2.
assert.ok(spec.primitives.brandAnchor.move.includes("500 to 400") && spec.primitives.brandAnchor.move.includes("150 to 200"));

// 18. Tinted neutrals (section 1.1.9, tokens.json primitives.neutralTint).
const nt = spec.primitives.neutralTint;
assert.equal(NEUTRAL_CHROMA, nt.chroma);
assert.deepEqual(NEUTRAL_FADE, Object.fromEntries(Object.entries(nt.fade.steps).map(([k, v]) => [Number(k), v])));
assert.deepEqual(NEUTRAL_GREEN_DIP, { center: nt.greenDip.center, halfWidth: nt.greenDip.halfWidth, depth: nt.greenDip.depth });
assert.deepEqual(Object.keys(NEUTRAL_FADE).map(Number).sort((a, b) => a - b), [...STEPS].sort((a, b) => a - b)); // every step has a share
// The green factor: 65% at 150°, all of it from 55° away (around the circle too), and smooth in between.
assert.ok(Math.abs(neutralGreenFactor(150) - 0.65) < 1e-12);
for (const h of [95, 205, 0, 259, 62, 350]) assert.equal(neutralGreenFactor(h), 1, `${h}°`);
assert.ok(Math.abs(neutralGreenFactor(122.5) - (1 - 0.35 * 0.5)) < 1e-12);
assert.ok(Math.abs(neutralGreenFactor(130) - neutralGreenFactor(170)) < 1e-12);
// 24 single-word names, none of them a palette name or a reserved name.
assert.equal(nt.naming.names.length, 24);
assert.ok(nt.naming.names.every((n: string) => /^[A-Z][a-z]+$/.test(n)));
assert.ok(!nt.naming.names.some((n: string) => spec.primitives.paletteNaming.names.includes(n) || spec.inputs.reservedHueNames.includes(n)));
// Gray's lightness at every step, the picked hue, and chroma 0.0155 × the step's share (a blue gets no green cut).
const slate = buildNeutralPalette("Slate", "#4785E6");
for (const st of STEPS) {
  assert.ok(Math.abs(slate.steps[st].lch.L - hexToOklch(GRAY_HEX[st]).L) < 0.001, `neutral L at ${st}`);
  assert.ok(slate.steps[st].lch.C <= NEUTRAL_CHROMA * NEUTRAL_FADE[st] + 1e-9, `neutral chroma at ${st}`);
}
assert.ok(Math.abs(slate.steps[500].lch.C - 0.0155) < 1e-6);
// The lightest and darkest steps carry much less tint than the middle ones.
assert.ok(slate.steps[50].lch.C < 0.002 && slate.steps[950].lch.C < 0.0035 && slate.steps[600].lch.C > 0.015);
// A green neutral gets less tint than a blue one at every step.
const sage = buildNeutralPalette("Sage", "#6B8F71");
for (const st of STEPS) assert.ok(sage.steps[st].lch.C < slate.steps[st].lch.C + 1e-12, `green neutral at ${st}`);
assert.ok(Math.abs(slate.steps[500].lch.H - hexToOklch("#4785E6").H) < 0.1);
// Only the hue counts: a barely saturated and a vivid color get the same tint strength.
for (const hex of ["#7F00FF", "#8A8590"]) assert.ok(Math.abs(buildNeutralPalette("x", hex).steps[500].lch.C - NEUTRAL_CHROMA) < 1e-6, hex); // purples: no green cut
// In a plan: plain gray (the default) keeps Color/Gray; a tinted neutral gets its own name and palette.
const neutralAlias = (p: Plan, theme: string) => (p.variables.find((v) => v.collection === "Theme" && v.name === "color/neutral/500")!.values[theme] as { alias: string }).alias;
assert.equal(neutralAlias(plan, "Main theme"), "Color/Gray/500");
assert.equal(neutralAlias(buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, neutral: { hex: "#808080" } }] }), "Main theme"), "Color/Gray/500");
const tintedInputs = { numberOfThemes: 2, themes: [{ ...themeA, neutral: { hex: "#4785E6" } }, { ...themeB, neutral: { hex: "#C9A27A" } }] };
const tinted = buildPlan(spec, tintedInputs);
assert.equal(tinted.ok, true, JSON.stringify(tinted.report.filter((r) => r.severity === "error")));
assert.equal(neutralAlias(tinted, "Main theme"), "Color/Slate/500"); // HSL hue 216.6°
assert.equal(neutralAlias(tinted, "Custom theme"), "Color/Taupe/500"); // HSL hue 30.4°
assert.ok(tinted.variables.some((v) => v.name === "Color/Slate/50"));
// Color/Gray is made only when something uses it (section 1.1.6): a plain neutral in any theme, or a color with no hue.
{
  const graySteps = (inputs: Inputs) => {
    const p = buildPlan(spec, inputs);
    assert.ok(p.ok);
    // Whatever is made, every link leads to a variable of the plan.
    const names = new Set(p.variables.map((v) => v.name));
    for (const v of p.variables) for (const x of Object.values(v.values) as any[]) if (x?.alias) assert.ok(names.has(x.alias), `${v.name} links to ${x.alias}`);
    return p.variables.filter((v) => v.name.startsWith("Color/Gray/")).length;
  };
  assert.equal(graySteps(tintedInputs), 0);
  assert.equal(graySteps({ numberOfThemes: 2, themes: [tintedInputs.themes[0], themeB] }), 13, "one theme keeps the plain neutral");
  const white = { ...tintedInputs.themes[0], brand: { hex: "#FFFFFF" } };
  assert.equal(graySteps({ numberOfThemes: 1, themes: [white] }), 13, "a white brand uses Gray");
  const grayCustom = { ...tintedInputs.themes[0], custom: { extra: { hex: "#777777" } } };
  assert.equal(graySteps({ numberOfThemes: 1, themes: [grayCustom], customRoles: ["extra"] }), 13, "an added gray color uses Gray");
}
// Black and white stay pure, and the neutral alpha tokens still link to them.
assert.deepEqual(tinted.variables.find((v) => v.name === "color/neutral/white")!.values["Main theme"], { alias: "Color/White" });
// The same tint in two themes shares one palette.
const sameTint = buildPlan(spec, { numberOfThemes: 2, themes: [{ ...themeA, neutral: { hex: "#4785E6" } }, { ...themeB, neutral: { hex: "#4785E6" } }] });
assert.equal(sameTint.variables.filter((v) => v.name === "Color/Slate/500").length, 1);
assert.equal(neutralAlias(sameTint, "Custom theme"), "Color/Slate/500");
// A palette shared by themes with different neutrals is calibrated against both (section 1.1.5).
const sharedNaming = namePalettes(spec, tintedInputs);
const successPalette = sharedNaming.build().find((p) => p.name === sharedNaming.paletteOf(0, "success"))!;
assert.equal(successPalette.neutrals.length, 2);
for (const neutral of successPalette.neutrals) {
  assert.ok(contrast(successPalette.steps[500].hex, neutral[100]) >= 4.5);
  assert.ok(contrast(successPalette.steps[700].hex, neutral[200]) >= 7);
}
// An invalid neutral HEX stops generation.
const badNeutral = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, neutral: { hex: "#12345" } }] });
assert.equal(badNeutral.ok, false);
assert.ok(badNeutral.report.some((r) => r.check === "invalid_hex" && r.token === "neutral color"));
// Every check still passes with tinted neutrals of many hues and every canvas setting.
for (const hex of ["#4785E6", "#5B6B8C", "#C9A27A", "#48A13F", "#A930FF", "#D4667A", "#FFD400"]) {
  for (const extra of [{}, { darkCanvasStep: 850 }, { lightCanvasStep: 50 }]) {
    const p = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, neutral: { hex } }], ...extra });
    assert.equal(p.ok, true, `${hex} ${JSON.stringify(extra)}: ${JSON.stringify(p.report.filter((r) => r.severity === "error").slice(0, 2))}`);
  }
}

// 19. ColorScheme color maps (src/color-maps.ts): one chart per theme and appearance.
assert.equal(MAP_BLOCKS.length, 48);
const allRoles = (spec.colorScheme.tokens as { name: string }[]).map((t) => t.name);
for (const b of MAP_BLOCKS) {
  assert.ok(allRoles.includes(b.role), `${b.role} is a ColorScheme role`);
  assert.ok(allRoles.includes(b.labelRole), `${b.labelRole} is a ColorScheme role`);
  assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= MAP_WIDTH && b.y + b.h <= MAP_HEIGHT, `${b.role} stays inside the map`);
}
assert.equal(new Set(MAP_BLOCKS.map((b) => b.role)).size, MAP_BLOCKS.length);
// No two blocks overlap.
MAP_BLOCKS.forEach((a, i) => MAP_BLOCKS.slice(i + 1).forEach((b) => {
  assert.ok(a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01, `${a.role} overlaps ${b.role}`);
}));
// Every role is charted, and the scrim's label uses primaryFixed.
assert.deepEqual(allRoles.filter((r) => !MAP_BLOCKS.some((b) => b.role === r)), []);
assert.equal(MAP_BLOCKS.find((b) => b.role === "scrim")!.labelRole, "primaryFixed");
// One theme: named after the mode. Without added colors, secondary and tertiary leave their places empty.
const mapsOne = buildColorMaps(plan);
assert.deepEqual(mapsOne.map((m) => m.name), ["ColorScheme map - Light", "ColorScheme map - Dark"]);
assert.equal(mapsOne[0].blocks.length, 48 - 16);
assert.ok(!mapsOne[0].blocks.some((b) => /secondary|tertiary/i.test(b.role)));
assert.equal(mapsOne[0].blocks.find((b) => b.role === "primary")!.x, 128); // the others do not move
// Several themes and extra appearances: one map for each combination, named after both.
const mapsMany = buildColorMaps(plan3);
assert.equal(mapsMany.length, 3 * 4);
assert.equal(mapsMany[0].name, "ColorScheme map - Main theme Light");
assert.deepEqual([mapsMany[0].themeMode, mapsMany[0].appMode], ["Main theme", "Light"]);
// All roles present with two added colors; danger off removes the error blocks; no collection, no maps.
assert.equal(buildColorMaps(twoCustom)[0].blocks.length, 48);
assert.equal(buildColorMaps(noDanger)[0].blocks.filter((b) => /error/i.test(b.role)).length, 0);
assert.deepEqual(buildColorMaps(live), []);

// 20. ColorScheme descriptions (section 3.5): one per role, in the plan, and in the spec's table.
const specMd = readFileSync(new URL("../spec/foundations-spec.md", import.meta.url), "utf8");
for (const t of spec.colorScheme.tokens as { name: string; description: string }[]) {
  assert.ok(t.description?.length > 0, `${t.name} has a description`);
  assert.ok(specMd.includes(`| ${t.description} |`), `${t.name}'s description is in section 3.5`);
}
assert.equal(schemeVar(twoCustom, "primary").description, spec.colorScheme.tokens.find((t: any) => t.name === "primary").description);
assert.ok(scheme(twoCustom).every((v) => v.description));
// Appearance descriptions (section 3.3): every token has one, custom roles included, with the role filled in.
for (const v of twoCustom.variables.filter((x) => x.collection === "Appearance")) {
  assert.ok(v.description, `${v.name} has a description`);
  assert.ok(!v.description!.includes("{"), v.name);
  // The color tables have room for two lines of about 60 characters, or one when a long name takes two lines.
  assert.ok(v.description!.length <= (v.name.length > 36 ? 60 : 120), `${v.name}'s description is too long`);
}
assert.equal(appVar(twoCustom, "color/text/sea/strong").description, "Text in the sea color, on tinted backgrounds and on raised, menu, and deep surfaces.");
for (const list of [spec.appearance.descriptions.tokens, spec.appearance.descriptions.roleTokens]) {
  for (const [name, words] of Object.entries(list)) assert.ok(specMd.includes(`| ${name} | ${words} |`), `${name}'s description is in section 3.3`);
}

// 21. Text fill (section 5.1, tokens.json appearance.textFill): the bolder text and icon step of each appearance.
{
  const planOf = (extra: Partial<Inputs>) => buildPlan(spec, { numberOfThemes: 1, themes: [themeA], ...extra });
  const value = (p: Plan, name: string, mode: string) => {
    const v = p.variables.find((x) => x.name === name && x.collection !== "Primitives" && x.collection !== "Theme");
    return (v!.values[mode] as { alias: string }).alias;
  };
  // The defaults are the values in appearance.tokens.
  const plain = planOf({});
  assert.equal(value(plain, "color/text/default", "Light"), "color/neutral/900");
  assert.equal(value(plain, "color/text/default", "Dark"), "color/neutral/white");
  assert.equal(value(plain, "color/text/brand/strong", "Dark"), "color/brand/200");
  // Another step moves the main neutral text and icons, in that mode only. Role colors keep their step.
  // Dark's stored neutral value is white, which is not a number: the rule must still move it.
  const p150 = planOf({ darkTextFillStep: 150 });
  assert.equal(value(p150, "color/text/default", "Dark"), "color/neutral/150");
  assert.equal(value(p150, "color/icon/default", "Dark"), "color/neutral/150");
  assert.equal(value(p150, "color/text/brand/strong", "Dark"), "color/brand/200");
  const p700 = planOf({ lightTextFillStep: 700 });
  assert.equal(p700.ok, true);
  for (const name of ["color/text/default", "color/icon/default"]) {
    assert.equal(value(p700, name, "Light"), "color/neutral/700", name);
    assert.equal(value(p700, name, "Dark"), value(plain, name, "Dark"), name);
  }
  // Nothing else changes, the strong text of the color roles included. Fixed dark text and icons follow Light's step.
  const moved = new Set([...spec.appearance.textFill.tokens, "color/text/fixed/dark", "color/icon/fixed/dark"]);
  for (const v of p700.variables.filter((x) => x.collection === "Appearance" && !moved.has(x.name))) {
    assert.deepEqual(v.values, plain.variables.find((x) => x.collection === "Appearance" && x.name === v.name)!.values, v.name);
  }
  // The fixed text and icon tokens are the main neutral of one base, at that base's step, in every mode.
  for (const [inputs, dark, light] of [[{}, "900", "white"], [{ lightTextFillStep: 800, darkTextFillStep: 100 }, "800", "100"],
    [{ lightTextFillStep: "black", darkTextFillStep: 50, extraAppearances: [{ name: "Dim", base: "Dark", canvasStep: 850, textFillStep: 150 }, { name: "Paper", base: "Light", textFillStep: 700 }] }, "black", "50"],
    [{ includeDark: false, darkTextFillStep: 150 }, "900", "150"]] as [Partial<Inputs>, string, string][]) {
    const p = planOf(inputs);
    const modes = p.collections.find((c) => c.name === "Appearance")!.modes;
    for (const kind of ["text", "icon"]) {
      for (const m of modes) {
        assert.equal(value(p, `color/${kind}/fixed/dark`, m), `color/neutral/${dark}`, `${kind} ${JSON.stringify(inputs)} ${m}`);
        assert.equal(value(p, `color/${kind}/fixed/light`, m), `color/neutral/${light}`, `${kind} ${JSON.stringify(inputs)} ${m}`);
      }
      assert.equal(value(p, `color/${kind}/fixed/dark`, "Light"), value(p, `color/${kind}/default`, "Light"));
      if (modes.includes("Dark")) assert.equal(value(p, `color/${kind}/fixed/light`, "Dark"), value(p, `color/${kind}/default`, "Dark"));
    }
  }
  // Black and white reach only the neutral text.
  const ends = planOf({ lightTextFillStep: "black", darkTextFillStep: "white" });
  assert.equal(ends.ok, true);
  assert.equal(value(ends, "color/text/default", "Light"), "color/neutral/black");
  assert.equal(value(ends, "color/text/brand/strong", "Light"), "color/brand/600");
  assert.equal(value(ends, "color/text/default", "Dark"), "color/neutral/white");
  assert.equal(value(ends, "color/text/brand/strong", "Dark"), "color/brand/200");
  // ColorScheme tokens that are the same as an Appearance token follow it.
  assert.equal(value(ends, "onSurface", "Light"), "color/neutral/black");
  assert.equal(value(ends, "onPrimaryContainer", "Dark"), "color/brand/200");
  // Each extra appearance has its own step, with the default of its base; custom roles do not follow it.
  const extra = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, custom: { promo: { hex: "#127681" } } }], customRoles: ["promo"],
    extraAppearances: [{ name: "Oled", base: "Dark", canvasStep: "black", textFillStep: "white" }, { name: "Dim", base: "Dark" }, { name: "Paper", base: "Light", textFillStep: "850" }] });
  assert.equal(extra.ok, true, JSON.stringify(extra.report.filter((r) => r.severity === "error")));
  assert.equal(value(extra, "color/text/default", "Oled"), "color/neutral/white");
  assert.equal(value(extra, "color/text/promo/strong", "Oled"), "color/promo/200");
  assert.equal(value(extra, "color/text/default", "Dim"), "color/neutral/white"); // the default
  assert.equal(value(extra, "color/text/default", "Paper"), "color/neutral/850");
  assert.equal(value(extra, "color/text/promo/strong", "Paper"), "color/promo/600");
  // A step from the other list, or an unknown one, stops generation.
  for (const bad of [{ lightTextFillStep: 150 }, { lightTextFillStep: "white" }, { darkTextFillStep: 700 }, { darkTextFillStep: "black" },
    { extraAppearances: [{ name: "Oled", base: "Dark", textFillStep: 700 }] }, { extraAppearances: [{ name: "Paper", base: "Light", textFillStep: 150 }] }]) {
    assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], ...bad }).includes("missing_input"), JSON.stringify(bad));
  }
  // Without Dark, the dark step is ignored.
  assert.equal(planOf({ includeDark: false, darkTextFillStep: 700 }).ok, true);
  // Every step passes every contrast check, for hues that are hard to read, on every canvas.
  for (const hex of ["#553ADF", "#FFE500", "#00C2FF", "#FF5454", "#808080"]) {
    const t = { ...themeA, brand: { hex }, warning: { hex: "#FFD400" } };
    for (const light of spec.inputs.lightTextFillStep.allowed) for (const dark of spec.inputs.darkTextFillStep.allowed) {
      for (const canvas of spec.inputs.darkCanvasStep.allowed) {
        const p = buildPlan(spec, { numberOfThemes: 1, themes: [t], lightTextFillStep: light, darkTextFillStep: dark, darkCanvasStep: canvas });
        assert.equal(p.ok, true, `${hex} ${light} ${dark} ${canvas}: ${JSON.stringify(p.report.filter((r) => r.severity === "error"))}`);
      }
    }
  }

  // 22. Black dark canvas (section 5.1): the canvas is black, and everything above it stays as at 950.
  const black = planOf({ darkCanvasStep: "black" });
  const at950 = planOf({ darkCanvasStep: 950 });
  assert.equal(black.ok, true);
  assert.equal(value(black, "color/elevation/surface/canvas/default", "Dark"), "color/neutral/black");
  assert.equal(value(black, "color/bg/base", "Dark"), "color/neutral/black");
  assert.equal(value(black, "surface", "Dark"), "color/neutral/black");
  const canvasTokens = new Set(spec.appearance.darkCanvas.canvasTokens);
  for (const v of black.variables.filter((x) => x.collection === "Appearance" && !canvasTokens.has(x.name))) {
    assert.deepEqual(v.values, at950.variables.find((x) => x.collection === "Appearance" && x.name === v.name)!.values, v.name);
  }
  assert.equal(value(black, "surfaceContainer", "Dark"), value(at950, "surfaceContainer", "Dark"));
  assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], lightCanvasStep: "black" }).includes("missing_input"));
  assert.ok(checksOf({ numberOfThemes: 1, themes: [themeA], extraAppearances: [{ name: "Paper", base: "Light", canvasStep: "black" }] }).includes("missing_input"));
  assert.equal(buildTables(spec, black).length > 0, true);

  // 23. Appearance card colors (src/previews.ts): the real values of the first theme, one per appearance.
  const inputs: Inputs = { numberOfThemes: 1, themes: [themeA], lightCanvasStep: 50, lightTextFillStep: "black",
    extraAppearances: [{ name: "Oled", base: "Dark", canvasStep: "black", textFillStep: "white" }] };
  const n = namePalettes(spec, inputs);
  const neutral = n.neutralStepsOf(0) as unknown as Record<string, string>;
  const brandSteps = n.build().find((x) => x.name === n.paletteOf(0, "brand"))!.steps;
  const brand = Object.fromEntries(STEPS.map((s) => [s, brandSteps[s].hex]));
  const [light, dark, oled, none] = appearancePreviews(spec, inputs, neutral, brand);
  assert.equal(none, undefined);
  assert.equal(light.canvas, neutral[50]);
  assert.equal(light.input, "#FFFFFF");
  assert.equal(light.text, "#000000");
  assert.equal(light.icon, "#000000");
  assert.equal(light.textBold, neutral[500]);
  assert.equal(light.brandBolder, brand[600]);
  assert.equal(light.brandBold, brand[500]);
  assert.equal(light.softNeutral, neutral[50]);
  assert.equal(light.softBrand, brand[50]);
  assert.equal(light.border, "#00000029"); // black at 16%
  assert.equal(dark.canvas, neutral[900]); // the default dark canvas
  assert.equal(dark.text, "#FFFFFF"); // the default text fill
  assert.equal(dark.border, "#FFFFFF29");
  assert.equal(oled.canvas, "#000000");
  assert.equal(oled.text, "#FFFFFF");
  assert.equal(oled.brandBolder, brand[200]);
  assert.equal(oled.softNeutral, neutral[900]);
  // The card shows exactly what the plan writes.
  const planned = buildPlan(spec, inputs);
  assert.equal(value(planned, "color/bg/neutral/softest", "Oled"), "color/neutral/900");
  assert.equal(value(planned, "color/text/brand/strong", "Light"), "color/brand/600");
}

// 23b. Colored backgrounds, buttons and status borders stay readable for many colors, on every canvas.
{
  const lowestBorder: Record<string, number> = { Light: 99, Dark: 99 };
  for (let H = 0; H < 360; H += 30) for (const [L, C] of [[0.35, 0.12], [0.5, 0.2], [0.8, 0.14]]) {
    const hex = oklchToHex(clampChroma({ L, C, H }));
    for (const darkCanvasStep of spec.inputs.darkCanvasStep.allowed) for (const lightCanvasStep of spec.inputs.lightCanvasStep.allowed) {
      const p = buildPlan(spec, { numberOfThemes: 1, darkCanvasStep, lightCanvasStep, customRoles: ["promo"],
        themes: [{ ...themeA, brand: { hex }, success: { hex }, danger: { hex }, warning: { hex }, info: { hex }, custom: { promo: { hex } } }] });
      const where = `${hex} ${lightCanvasStep} ${darkCanvasStep}`;
      // Every strong text check is in the plan's own rules, so an error here means text that is hard to read.
      assert.equal(p.ok, true, `${where}: ${JSON.stringify(p.report.filter((r) => r.severity === "error"))}`);
      // Button text on hover and pressed, and field borders, also pass, though a failure is only a warning.
      assert.deepEqual(p.report.filter((r) => r.check === "contrast_target" && ["color/text/inverse", "color/border/input/default"].includes(r.token)), [], where);
      const hexOf = (name: string, mode: string) => p.manifest.find((e) => e.collection === "Appearance" && e.name === name && e.mode === mode)!.resolved_hex as string;
      for (const m of ["Light", "Dark"]) for (const r of ["success", "danger", "warning", "info", "promo"]) {
        // Strong text is readable on every neutral surface where the spec asks for it.
        for (const surface of spec.appearance.statusPairings.strongTextSurfaces) {
          assert.ok(contrast(hexOf(`color/text/${r}/strong`, m), hexOf(surface, m)) >= 4.5, `${where} ${m} ${r} on ${surface}`);
        }
        lowestBorder[m] = Math.min(lowestBorder[m], contrast(hexOf(`color/border/${r}/strong`, m), hexOf("color/elevation/surface/canvas/default", m)));
      }
    }
  }
  // The strong status border aims for 3:1 on the canvas. Dark always reaches it. In Light, a few very light colors
  // land just under it, mostly on the canvas of 50.
  assert.ok(lowestBorder.Dark >= 3, String(lowestBorder.Dark));
  assert.ok(lowestBorder.Light >= 2.8, String(lowestBorder.Light));
}

// 24. Light steps (sections 1.1.4 and 5.5): the code and tokens.json hold the same curves. Colored palettes get
// more color in steps 50 to 200 than the neutrals, whose lightness stays on Color/Gray.
assert.deepEqual(TARGET_L, spec.primitives.targetL);
assert.deepEqual(CHROMA_MULT, spec.primitives.chromaMultiplier);
// The window takes the first step of the light canvas list as its default. The plugin sends the other defaults.
for (const rule of [spec.inputs.lightCanvasStep, spec.inputs.extraAppearances.canvasStep.Light]) assert.equal(rule.allowed[0], rule.default);
for (const [rule, value] of [[spec.inputs.darkCanvasStep, 900], [spec.inputs.extraAppearances.canvasStep.Dark, 900],
  [spec.inputs.lightTextFillStep, 900], [spec.inputs.extraAppearances.textFillStep.Light, 900],
  [spec.inputs.darkTextFillStep, "white"], [spec.inputs.extraAppearances.textFillStep.Dark, "white"]] as [{ allowed: unknown[]; default: unknown }, unknown][]) {
  assert.equal(rule.default, value);
  assert.ok(rule.allowed.includes(rule.default));
}
// The brand keeps its exact HEX: colors that a conversion would round by a digit (section 5.2 step 5).
for (const hex of ["#EE560C", "#553ADF", "#127681"]) {
  const b = buildPalette("Brand", hex);
  assert.equal(b.steps[b.anchor].hex, hex);
}
{
  // A brand that fails on its own step 100 keeps its exact HEX: step 100 gets lighter instead (section 5.4 step 2).
  for (const hex of ["#CD006C", "#A54D6C", "#C5256D", "#C82462", "#B214CF", "#915495"]) {
    for (const neutral of [GRAY_HEX, neutralOf(buildNeutralPalette("n", "#3C8B5E"))]) {
      const b = buildPalette("Brand", hex, [neutral]);
      assert.equal(b.errors.length, 0, hex);
      assert.equal(b.steps[b.anchor].hex, hex);
      assert.ok(contrast(b.steps[500].hex, b.steps[100].hex) >= 4.5, hex);
      assert.ok(b.steps[100].lch.L < b.steps[50].lch.L, hex);
    }
  }
  assert.ok(buildPalette("Brand", "#CC3333").steps[100].lch.L > TARGET_L[100]);
  // Gaps between the light steps keep rising from the light end, and the multipliers keep rising to 400.
  const lightGaps = [[50, 100], [100, 150], [150, 200], [200, 300]].map(([a, b]) => TARGET_L[a] - TARGET_L[b]);
  for (let i = 1; i < lightGaps.length; i++) assert.ok(lightGaps[i] > lightGaps[i - 1], `gap ${i}`);
  for (const [a, b] of [[50, 100], [100, 150], [150, 200], [200, 300], [300, 400]]) assert.ok(CHROMA_MULT[a] < CHROMA_MULT[b]);
  // A tinted neutral does not use these curves: it keeps Gray's lightness.
  const n = buildNeutralPalette("n", "#DBE1E5");
  for (const s of STEPS) assert.ok(Math.abs(n.steps[s].lch.L - hexToOklch(GRAY_HEX[s]).L) < 0.006, `neutral ${s}`);
  // Example from the option the user chose: violet's step 50 at the gamut limit of its new lightness.
  assert.equal(buildPalette("Violet", "#553ADF").steps[50].hex, "#F5F6FF");
}

// 25. Default names (section 5.1): Main theme first, then numbered custom themes and appearances.
assert.deepEqual(themeModeNames(spec, 4), ["Main theme", "Custom theme", "Custom theme 2", "Custom theme 3"]);
assert.deepEqual(themeModeNames(spec, 3, ["Acme", "", " "]), ["Acme", "Custom theme", "Custom theme 2"]);
assert.deepEqual(themeModeNames(spec, 3, ["", "Custom theme", ""]), ["Main theme", "Custom theme", "Custom theme 2"]); // a typed name keeps its place
assert.deepEqual(themeModeNames(spec, 3, ["", "", "Custom theme"]), ["Main theme", "Custom theme 2", "Custom theme"]);
{
  const three = buildPlan(spec, { numberOfThemes: 1, themes: [themeA], extraAppearances: [{ name: "", base: "Dark" }, { name: " ", base: "Light" }, { name: "Oled", base: "Dark" }, { base: "Dark" } as never] });
  assert.equal(three.ok, true, JSON.stringify(three.report.filter((r) => r.severity === "error")));
  const modes = three.collections.find((c) => c.name === "Appearance")!.modes;
  assert.deepEqual(modes, ["Light", "Dark", "Custom appearance", "Custom appearance 2", "Oled", "Custom appearance 3"]);
  assert.deepEqual(three.collections.find((c) => c.name === "ColorScheme")!.modes, modes);
}

// 26. Saved settings (section 6.3): each file keeps its own, and a file with no tokens starts fresh.
{
  const mine = { numberOfThemes: 1, themes: [themeA] };
  const older = { numberOfThemes: 2, themes: [themeA, themeB] };
  assert.equal(fileHasTokens([]), false);
  assert.equal(fileHasTokens(["Brand kit", undefined]), false); // variables of something else are not tokens
  for (const name of ["Primitives", "Theme", "Appearance", "ColorScheme"]) assert.equal(fileHasTokens(["Other", name]), true);
  // All tokens deleted, or a new file: defaults, whatever was saved before.
  assert.equal(inputsToShow(false, mine, older), null);
  assert.equal(inputsToShow(false, null, older), null);
  // Tokens: this file's settings first, then what an earlier version kept, then defaults.
  assert.equal(inputsToShow(true, mine, older), mine);
  assert.equal(inputsToShow(true, null, older), older);
  assert.equal(inputsToShow(true, null, null), null);
  assert.deepEqual(readSavedInputs(JSON.stringify(mine)), mine);
  assert.equal(readSavedInputs(""), null);
  assert.equal(readSavedInputs("{not json"), null);
}

// 27. Danger in Dark (section 3.3): step 300, like the other status colors, so a danger color that shares the
// brand's palette keeps readable text on error.
assert.equal(spec.appearance.tokens["color/bg/danger/bold"].Dark, "color/danger/300");
assert.ok(specMd.includes("| color/bg/danger/bold | color/danger/500 | color/danger/300 |"));
for (const [brand, danger] of [["#886666", "#D62828"], ["#CC3333", "#D62828"], ["#CC3322", "#E74B3C"], ["#0066FF", "#0066FF"]]) {
  const shared = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, brand: { hex: brand }, danger: { hex: danger } }] });
  assert.deepEqual(shared.report.filter((r) => r.severity === "error"), [], `${brand} with danger ${danger}`);
}

// 28. Close to the brand (section 1.1.8 rule 6): the notice is under the other color, never the brand.
assert.equal(spec.primitives.paletteNaming.closeToBrandDegrees, 13);
assert.ok(spec.validation.checks.warning.includes("close_to_brand"));
// A brand with no hue (rule 1), such as the white the form starts with, is a warning that does not stop generation.
{
  const noHue = (...brands: string[]) => {
    const plan = buildPlan(spec, { numberOfThemes: brands.length, themes: brands.map((hex) => ({ ...themeA, brand: { hex } })) });
    assert.ok(plan.ok);
    return plan.report.filter((r) => r.check === "brand_without_hue");
  };
  assert.deepEqual(noHue("#FFFFFF").map((r) => [r.severity, r.mode, r.actual]), [["warning", "Main theme", "#FFFFFF"]]);
  assert.deepEqual(noHue("#1D4ED8", "#000000").map((r) => r.mode), ["Custom theme"]); // only the theme it is about
  assert.equal(noHue("#1D4ED8").length, 0);
}
{
  const status = { success: { hex: "#48A13F" }, danger: { hex: "#E74B3C" }, warning: { hex: "#CE6924" }, info: { hex: "#4785E6" } };
  const close = (brand: string, extra = {}) => namePalettes(spec, { numberOfThemes: 1, themes: [{ ...themeA, ...status, brand: { hex: brand }, ...extra }] }).closeToBrand.map((c) => c.role);
  assert.deepEqual(close("#CC3333"), ["danger"]); // 3.3° apart, and today's palette comparison stays silent
  assert.deepEqual(close("#E74B3C"), ["danger"]); // the same color: they share a palette
  assert.deepEqual(close("#E8590C", { warning: { hex: "#4785E6" } }), ["danger"]); // 12.5° apart
  assert.deepEqual(close("#2F6FED", { info: { hex: "#48A13F" } }), []);
  assert.deepEqual(close("#808080"), []); // a brand with no hue
  assert.deepEqual(close("#CC3333", { danger: { hex: "#808080" } }), []); // a color with no hue
  // Custom colors count, and only the brand of the same theme is compared.
  const custom = namePalettes(spec, { numberOfThemes: 1, customRoles: ["promo"], themes: [{ ...themeA, ...status, brand: { hex: "#2F6FED" }, info: { hex: "#48A13F" }, custom: { promo: { hex: "#3070F0" } } }] });
  assert.deepEqual(custom.closeToBrand.map((c) => c.role), ["promo"]);
  const twoThemes = namePalettes(spec, { numberOfThemes: 2, themes: [
    { ...themeA, ...status, brand: { hex: "#2F6FED" }, info: { hex: "#48A13F" }, danger: { hex: "#FF0026" } },
    { ...themeA, ...status, brand: { hex: "#B03C3C" }, danger: { hex: "#48A13F" } },
  ] });
  assert.deepEqual(twoThemes.closeToBrand, []);
  // A brand never gets a notice, even when it looks like a color of an earlier theme.
  assert.deepEqual([...twoThemes.similar, ...twoThemes.closeToBrand].filter((n) => n.role === "brand"), []);
  // It is a warning in the report, and generation goes on.
  const plan = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, ...status, brand: { hex: "#CC3333" } }] });
  const notice = plan.report.filter((r) => r.check === "close_to_brand");
  assert.ok(plan.ok);
  assert.equal(notice.length, 1);
  assert.equal(notice[0].severity, "warning");
  assert.match(notice[0].message, /the danger color/);
}

// 29. Saturation (sections 5.1 and 5.5): a level per theme, for brand, status and custom palettes (not the brand HEX, not neutrals).
assert.deepEqual(SATURATION_FACTORS, Object.fromEntries(Object.entries(spec.primitives.hueOnlyPalette.saturationFactors).map(([k, v]) => [Number(k), v])));
assert.equal(spec.inputs.saturation.default, DEFAULT_SATURATION);
assert.equal(SATURATION_FACTORS[DEFAULT_SATURATION], 1);
{
  const status = { success: { hex: "#48A13F" }, danger: { hex: "#E74B3C" }, warning: { hex: "#CE6924" }, info: { hex: "#4785E6" } };
  const theme = (level?: number, extra = {}) => ({ ...themeA, ...status, brand: { hex: "#2F6FED" }, neutral: { hex: "#4785E6" }, saturation: level, ...extra });
  const named = (t: ThemeInput) => namePalettes(spec, { numberOfThemes: 1, themes: [t] });
  const stepsOf = (n: ReturnType<typeof namePalettes>, role: string) => n.build().find((p) => p.name === n.paletteOf(0, role))!.steps;
  const hexes = (steps: Record<number, { hex: string }>) => STEPS.map((s) => steps[s].hex);
  // Level 5 is the usual palette, and a missing level is level 5.
  assert.deepEqual(hexes(buildHuePalette("x", "#E74B3C", [GRAY_HEX], 5).steps), hexes(buildHuePalette("x", "#E74B3C").steps));
  assert.deepEqual(hexes(stepsOf(named(theme(undefined)), "danger")), hexes(stepsOf(named(theme(5)), "danger")));
  // Lower levels are softer and higher levels stronger: the table's chroma times the level's factor,
  // stopping at the sRGB limit at high levels, with no clamp warning.
  const c400 = (level: number) => buildHuePalette("x", "#E74B3C", [GRAY_HEX], level).steps[400].lch.C;
  assert.ok(c400(1) < c400(5) && c400(5) < c400(10));
  const lim = (level: number) => buildHuePalette("x", "#E74B3C", [GRAY_HEX], level).chromaLimit!;
  assert.ok(Math.abs(lim(1)[400] - lim(5)[400] * 0.28) < 1e-9);
  const strong = buildHuePalette("x", "#E74B3C", [GRAY_HEX], 10);
  for (const s of STEPS) assert.ok(strong.chromaLimit![s] <= maxChroma(TARGET_L[s], strong.steps[500].lch.H) + 1e-9, `level 10 step ${s} past sRGB`);
  assert.ok(!strong.warnings.some((w) => w.check === "gamut_clamp"));
  // The brand palette follows the level too, except the brand color itself; neutral palettes never change.
  const brandAt = (level: number) => named(theme(level)).build().find((p) => p.name === named(theme(level)).paletteOf(0, "brand"))!;
  assert.deepEqual(hexes(buildPalette("x", "#2F6FED", [GRAY_HEX], 5).steps), hexes(buildPalette("x", "#2F6FED").steps)); // level 5 is today's
  for (const level of [1, 10]) {
    const b = brandAt(level), b5 = brandAt(5);
    assert.equal(b.steps[b.anchor].hex, "#2F6FED", `level ${level}: the brand HEX stays`);
    assert.ok(STEPS.some((s) => s !== b.anchor && b.steps[s].hex !== b5.steps[s].hex), `level ${level}: other steps change`);
    assert.ok(!b.warnings.some((w) => w.check === "gamut_clamp") || b5.warnings.some((w) => w.check === "gamut_clamp"), `level ${level}: no new clamp warnings`);
    assert.deepEqual(named(theme(level)).neutralStepsOf(0), named(theme(5)).neutralStepsOf(0));
  }
  const soft = brandAt(1), loud = brandAt(10), mid = brandAt(5);
  assert.ok(soft.steps[700].lch.C < mid.steps[700].lch.C && mid.steps[700].lch.C < loud.steps[700].lch.C); // the lightest steps of this blue are at the sRGB limit at every level
  for (const s of STEPS) assert.ok(loud.steps[s].lch.C <= maxChroma(loud.steps[s].lch.L, loud.steps[s].lch.H) + 1e-9, `level 10 brand step ${s} past sRGB`);
  // A status color with the brand's hue shares the brand's palette at the same level (both are at the theme's level).
  const same = { danger: { hex: "#2F6FED" } };
  for (const level of [5, 8]) assert.equal(named(theme(level, same)).paletteOf(0, "danger"), named(theme(level, same)).paletteOf(0, "brand"));
  // The same brand HEX in two themes at different levels makes two palettes; at the same level, one.
  const brands = (a: number, b: number) => namePalettes(spec, { numberOfThemes: 2, themes: [theme(a), theme(b)] });
  assert.equal(brands(4, 4).paletteOf(0, "brand"), brands(4, 4).paletteOf(1, "brand"));
  assert.notEqual(brands(4, 9).paletteOf(0, "brand"), brands(4, 9).paletteOf(1, "brand"));
  // Two themes with the same hue at different levels do not share; at the same level they do.
  const two = (a: number, b: number) => namePalettes(spec, { numberOfThemes: 2, themes: [theme(a), { ...theme(b), brand: { hex: "#2A9D8F" } }] });
  assert.equal(two(3, 3).paletteOf(0, "danger"), two(3, 3).paletteOf(1, "danger"));
  assert.notEqual(two(3, 8).paletteOf(0, "danger"), two(3, 8).paletteOf(1, "danger"));
  // Every level generates, with the minimums met. Other values stop generation.
  for (const level of spec.inputs.saturation.allowed) assert.deepEqual(checksOf({ numberOfThemes: 1, themes: [theme(level)] }), [], `level ${level}`);
  for (const level of [0, 11, 2.5]) assert.deepEqual(checksOf({ numberOfThemes: 1, themes: [theme(level)] }), ["missing_input"], `level ${level}`);
}

// Hue shift (sections 5.1 and 5.5): a curve of three points moves the hue from step to step.
{
  const curve = (light: number, middle: number, dark: number, steps = [50, 500, 950]) =>
    [light, middle, dark].map((shift, i) => ({ step: steps[i], shift }));
  const hexesOf = (p: any) => STEPS.map((s) => p.steps[s].hex);
  // Between points the shift goes evenly; past the outer ones it stays level.
  assert.equal(shiftAt(curve(30, 0, -20), 200), 15);
  assert.equal(shiftAt(curve(30, 0, -20), 950), -20);
  assert.equal(shiftAt(curve(30, 10, -20, [200, 700, 800]), 50), 30);
  assert.equal(shiftAt(curve(30, 10, -20, [200, 700, 800]), 950), -20);
  assert.equal(shiftAt(undefined, 500), 0);
  // A brand's middle point is its own step; the outer points stay on their side, or are not used.
  assert.deepEqual(brandCurve(curve(30, 9, -20, [400, 500, 600]), 300), [{ step: 200, shift: 30 }, { step: 300, shift: 0 }, { step: 600, shift: -20 }]);
  assert.deepEqual(brandCurve(curve(30, 9, -20), 950), [{ step: 50, shift: 30 }, { step: 950, shift: 0 }]);
  assert.deepEqual(brandCurve(curve(30, 9, -20), 50), [{ step: 50, shift: 0 }, { step: 950, shift: -20 }]);
  // Every hue, at every kind of curve: no shift changes nothing, the minimums are met, the order holds, and the brand stays exact.
  for (let h = 0; h < 360; h += 30) {
    for (const [L, C] of [[0.2, 0.05], [0.45, 0.2], [0.75, 0.12], [0.97, 0.02]]) {
      const hex = oklchToHex(clampChroma({ L, C, H: h }));
      for (const build of [buildPalette, buildHuePalette]) {
        assert.deepEqual(build("X", hex, undefined, 5, curve(0, 0, 0)), build("X", hex));
        for (const c of [curve(60, 0, -60), curve(-60, 60, 60), curve(-60, 0, 60, [200, 700, 800]), curve(45, -45, 45, [800, 850, 900])]) {
          const p = build("X", hex, undefined, 5, c);
          assert.deepEqual(p.errors, [], `${hex} ${JSON.stringify(c)}`);
          for (let i = 1; i < STEPS.length; i++) assert.ok(p.steps[STEPS[i]].lch.L > p.steps[STEPS[i - 1]].lch.L, `${hex}: order at ${STEPS[i]}`);
          if (build === buildPalette) assert.equal(p.steps[p.anchor].hex, hex);
        }
      }
    }
  }
  // The steps really take the shifted hue.
  const base = hexToOklch("#4785E6").H;
  const shifted = buildHuePalette("X", "#4785E6", undefined, 5, curve(-30, 0, 30));
  assert.ok(Math.abs(shifted.steps[50].lch.H - (base - 30)) < 0.11);
  assert.ok(Math.abs(shifted.steps[500].lch.H - base) < 0.06);

  // Naming: colors share a palette only when their curves do the same.
  const theme = (danger: any, brand: any = {}) => ({ ...themeA, brand: { hex: "#2A9D8F", ...brand }, danger: { hex: "#D62828", ...danger } });
  const two = (a: any, b: any) => namePalettes(spec, { numberOfThemes: 2, themes: [a, b] });
  const shares = (n: ReturnType<typeof two>, role: string) => n.paletteOf(0, role) === n.paletteOf(1, role);
  assert.ok(shares(two(theme({}), theme({ hueShift: curve(0, 0, 0) })), "danger"));
  assert.ok(shares(two(theme({ hueShift: curve(20, 0, 0) }), theme({ hueShift: curve(20, 0, 0) })), "danger"));
  assert.ok(!shares(two(theme({}), theme({ hueShift: curve(20, 0, 0) })), "danger"));
  assert.ok(!shares(two(theme({}), theme({}, { hueShift: curve(20, 0, 0) })), "brand"));
  assert.ok(shares(two(theme({}, { hueShift: curve(20, 0, 0) }), theme({}, { hueShift: curve(20, 5, 0) })), "brand")); // a brand's middle point does not count
  const both = two(theme({}), theme({ hueShift: curve(20, 0, 0) }));
  assert.ok(both.palettes.every((p) => spec.primitives.paletteNaming.names.includes(p.name)));
  assert.notDeepEqual(hexesOf(both.build().find((p) => p.name === both.paletteOf(0, "danger"))), hexesOf(both.build().find((p) => p.name === both.paletteOf(1, "danger"))));

  // A color almost the same as the brand of its own theme uses the brand's palette (section 1.1.8 rule 2).
  {
    const shift = curve(-24, 0, 0, [50, 400, 950]);
    const greens = (brand: any, success: any) => namePalettes(spec, { numberOfThemes: 1, themes: [{ ...themeA, brand: { hex: "#58A653", ...brand }, success: { hex: "#48A13F", ...success } }] });
    const one = (brand: any, success: any) => { const n = greens(brand, success); return n.paletteOf(0, "brand") === n.paletteOf(0, "success"); };
    assert.ok(one({}, {}), "0.7° apart in OKLCH, 1.9° in HSL");
    assert.ok(one({ hueShift: shift }, { hueShift: shift }), "the same hue shift");
    assert.ok(one({ hueShift: shift }, {}), "a hue shift on the brand only");
    assert.ok(one({ hueShift: shift }, { hueShift: curve(0, 0, 0) }), "a hue shift that is on but moves nothing");
    assert.ok(one({ hueShift: shift }, { hueShift: curve(-24, 0, 0) }), "the middle point's step does not count");
    assert.ok(!one({}, { hueShift: shift }), "a hue shift on the status color only");
    assert.ok(!one({ hueShift: shift }, { hueShift: curve(-20, 0, 0) }), "another hue shift");
    assert.ok(!one({ hueShift: shift }, { hueShift: curve(-24, 10, 0) }), "a shift in the middle");
    assert.ok(!one({}, { hex: "#3FA14A" }), "3.6° apart");
    // The brand keeps its HEX, and the notice says that the palette is shared.
    const n = greens({ hueShift: shift }, { hueShift: shift });
    assert.ok(Object.values(n.build().find((p) => p.name === n.paletteOf(0, "brand"))!.steps).some((s) => s.hex === "#58A653"));
    assert.match(n.closeToBrand.find((c) => c.role === "success")!.note, /uses the brand's palette/);
    assert.match(greens({}, { hex: "#3FA14A" }).closeToBrand[0].note, /close to the brand/);
    // The brand of its own theme comes before a palette of another theme.
    const t = (brand: string) => ({ ...themeA, brand: { hex: brand }, success: { hex: "#58A653" } });
    const later = namePalettes(spec, { numberOfThemes: 2, themes: [t("#2F6FED"), t("#58A653")] });
    assert.equal(later.paletteOf(1, "success"), later.paletteOf(1, "brand"));
  }

  // The input checks: a curve that breaks a rule stops generation.
  const checks = (hueShift: any) => checksOf({ numberOfThemes: 1, themes: [theme({ hueShift })] });
  assert.deepEqual(checks(curve(60, 0, -60, [200, 700, 800])), []);
  for (const bad of [curve(61, 0, 0), curve(1.5, 0, 0), curve(0, 0, 0, [500, 50, 950]), curve(0, 0, 0, [50, 50, 950]), curve(0, 0, 0, [55, 500, 950]), curve(0, 0, 0).slice(1), "x"]) {
    assert.deepEqual(checks(bad), ["missing_input"], JSON.stringify(bad));
  }
  // The starting points are steps of the palette, one per point.
  const hs = spec.primitives.hueShift;
  assert.equal(hs.defaultSteps.length, hs.points);
  assert.ok(hs.defaultSteps.every((s: number) => STEPS.includes(s)));
}

// 30. Window size: always inside the limits, in whole pixels.
assert.deepEqual(clampWindowSize(1000.4, 700.6), { width: 1000, height: 701 });
assert.deepEqual(clampWindowSize(100, 100), { width: WINDOW_SIZE.minWidth, height: WINDOW_SIZE.minHeight });
assert.deepEqual(clampWindowSize(9000, 9000), { width: WINDOW_SIZE.maxWidth, height: WINDOW_SIZE.maxHeight });
assert.deepEqual(clampWindowSize(undefined, "tall"), { width: WINDOW_SIZE.defaultWidth, height: WINDOW_SIZE.defaultHeight });
assert.deepEqual(clampWindowSize(Number.NaN, Infinity), { width: WINDOW_SIZE.defaultWidth, height: WINDOW_SIZE.defaultHeight });

// tokens.json is the source of truth: every value palette.ts keeps its own copy of must match it.
{
  const p = spec.primitives;
  const withoutDescription = ({ description, ...values }: any) => values;
  assert.deepEqual(STEPS, p.steps);
  assert.deepEqual(GRAY_HEX, p.neutralPalette.steps);
  assert.equal(MIN_CHROMA, p.minChroma);
  assert.equal(MAX_ADJUSTMENTS, spec.validation.maxAdjustmentsPerPalette);
  assert.deepEqual(CHROMA_TABLE, Object.fromEntries(Object.entries(p.hueOnlyPalette.chromaTable.percent as Record<string, Record<string, number>>)
    .map(([h, row]) => [Number(h), Object.fromEntries(Object.entries(row).map(([k, v]) => [Number(k), v]))])));
  for (const row of Object.values(CHROMA_TABLE)) assert.deepEqual(Object.keys(row).map(Number).sort((a, b) => a - b), [...STEPS].sort((a, b) => a - b));
  assert.equal(SHIFT_NOTICE_DISTANCE, p.hueOnlyPalette.shiftNotice.maxDistance);
  assert.equal(DEFAULT_SATURATION, spec.inputs.saturation.default);
  assert.equal(NEUTRAL_CHROMA, p.neutralTint.chroma);
  assert.deepEqual(NEUTRAL_FADE, p.neutralTint.fade.steps);
  assert.deepEqual(NEUTRAL_GREEN_DIP, withoutDescription(p.neutralTint.greenDip));
  assert.deepEqual(CONTRAST_PAIRS, p.contrastPairs.map((x: any) => ({ text: x.text, bg: x.background, bgPalette: x.backgroundPalette, min: x.minimum, target: x.target })));
}

// A plan with no themes at all reports it, and does not crash.
assert.equal(buildPlan(spec, { numberOfThemes: 1 } as unknown as Inputs).ok, false);

// Section 6.1.3: text styles.
{
  const inputsWith = (weights: string[][], families = ["Inter"]): Inputs => {
    const themes = families.map((fontFamily, i) => ({
      brand: { hex: "#553ADF" }, neutral: { hex: "#808080" }, saturation: 5, success: { hex: "#48A13F" }, danger: { hex: "#E74B3C" },
      warning: { hex: "#CE6924" }, info: { hex: "#4785E6" }, custom: {}, fontFamily, availableWeights: weights[i],
    })) as unknown as ThemeInput[];
    return {
      numberOfThemes: themes.length, themes, themeNames: themes.map((_, i) => (i ? "Custom theme" : "Main theme")),
      statusRoles: ["success", "danger", "warning", "info"], customRoles: [], includeDark: true,
      lightCanvasStep: "white", lightTextFillStep: 900, darkCanvasStep: 900, darkTextFillStep: "white", extraAppearances: [],
    } as unknown as Inputs;
  };
  const stylesFor = (weights: string[][], families?: string[]) => {
    const plan = buildPlan(spec, inputsWith(weights, families));
    assert.ok(plan.ok, JSON.stringify(plan.report.filter((r) => r.severity === "error").slice(0, 2)));
    return buildTextStyles(spec, plan);
  };
  const named = (list: { name: string }[], name: string) => list.find((s) => s.name === name) as any;

  // A font with all the weights: 71 styles with the agreed names and values, and no warning.
  const all = stylesFor([["Light", "Regular", "Medium", "Semi Bold", "Bold"]]);
  assert.equal(all.styles.length, 71);
  assert.equal(new Set(all.styles.map((s) => s.name)).size, 71, "no duplicate names");
  assert.equal(all.styles.filter((s) => s.name.startsWith("android/")).length, 30);
  assert.equal(all.styles.filter((s) => s.name.startsWith("ios/")).length, 22);
  assert.equal(all.styles.filter((s) => s.name.startsWith("web/")).length, 19);
  assert.deepEqual(all.report, []);
  for (const s of all.styles) assert.ok(/^(android|ios|web)(\/[a-z0-9-]+)+$/.test(s.name), `lowercase name: ${s.name}`);
  const medium = named(all.styles, "android/display/medium");
  assert.deepEqual([medium.fontSize, medium.lineHeight, medium.letterSpacing, medium.weightToken], [45, 52, 0, "typography/font-weight/title/default"]);
  assert.equal(medium.familyToken, "typography/font-family/title");
  assert.equal(named(all.styles, "android/display/medium-emphasized").weightToken, "typography/font-weight/title/bold");
  assert.equal(named(all.styles, "ios/title2-emphasized").weightToken, "typography/font-weight/title/bold");
  assert.equal(named(all.styles, "web/h1-emphasized"), undefined, "headings have no emphasized variant");
  assert.equal(named(all.styles, "web/body/medium-emphasized").weightToken, "typography/font-weight/semibold");

  // Each theme shows its own font, with that font's own weight name.
  const two = stylesFor([["Regular", "Semi Bold"], ["Regular", "SemiBold"]], ["Inter", "Playfair Display"]);
  assert.deepEqual(named(two.styles, "ios/title2-emphasized").fonts.length, 2);
  assert.deepEqual(named(two.styles, "ios/body-emphasized").fonts, [{ family: "Inter", style: "Semi Bold" }, { family: "Playfair Display", style: "SemiBold" }]);

  // A missing weight falls back: Medium to Semibold, Bold to Semibold.
  const noMedium = stylesFor([["Regular", "Semi Bold"]]);
  assert.equal(named(noMedium.styles, "android/label/medium").weightToken, "typography/font-weight/semibold");
  assert.equal(named(noMedium.styles, "ios/title-emphasized").weightToken, "typography/font-weight/title/semibold");

  // Only Regular: emphasized variants look the same as their normal style. That is a warning per group.
  const regularOnly = stylesFor([["Regular"]]);
  assert.equal(regularOnly.styles.length, 71);
  assert.deepEqual(regularOnly.report.map((r) => [r.check, r.severity, r.token]), [
    ["text_style_emphasis", "warning", "android"], ["text_style_emphasis", "warning", "ios"], ["text_style_emphasis", "warning", "web"],
  ]);
  // Titles are not counted, because the user chooses their weight: only the six text styles of iOS are.
  assert.ok(regularOnly.report[1].message.startsWith("6 "));

  // A font with no standard weight: its only style is used everywhere.
  const black = stylesFor([["Black"]]);
  assert.equal(black.styles.length, 71);
  assert.ok(black.styles.every((s) => s.fonts[0].style === "Black"));

  // Web headings are set tighter, in percent of their size. Every other style is in pixels.
  assert.deepEqual(all.styles.filter((s) => typeof s.letterSpacing === "string").map((s) => [s.name.replace("web/", ""), s.letterSpacing]),
    [["display", "-3%"], ["h1", "-2%"], ["h2", "-2%"], ["h3", "-2%"], ["h4", "-2%"], ["h5", "-2%"], ["h6", "-1%"]]);
  assert.deepEqual([spacingUnit("-2%"), spacingUnit(0.5)], [{ unit: "PERCENT", value: -2 }, { unit: "PIXELS", value: 0.5 }]);

  // Tables: one per group, rows in the spec's order, each emphasized variant right after its style.
  const liveFrom = (list: { name: string; fontSize: number; lineHeight: number; letterSpacing: number | string; weightToken: string }[]) => list.map((s) => ({
    id: s.name, name: s.name, fontSize: s.fontSize, lineHeight: shortNumber(s.lineHeight), letterSpacing: typeof s.letterSpacing === "string" ? s.letterSpacing : shortNumber(s.letterSpacing), weight: s.weightToken.split("/").pop()!,
  }));
  const tables = buildTextStyleTables(spec, liveFrom(all.styles).reverse());
  assert.deepEqual(tables.map((t) => [t.group, t.count]), [["android", 30], ["ios", 22], ["web", 19]]);
  assert.deepEqual(tables[0].sections.map((s) => s.name), ["android/display", "android/headline", "android/title", "android/body", "android/label"]);
  assert.deepEqual(tables[1].sections.map((s) => s.name), ["ios"]);
  assert.deepEqual(tables[2].sections.map((s) => [s.name, s.rows.length]), [["web/headings", 7], ["web/body", 6], ["web/label", 4], ["web/caption", 2]]);
  assert.deepEqual(tables[0].sections[0].rows.slice(0, 2).map((r) => r.name), ["android/display/large", "android/display/large-emphasized"]);
  assert.ok(tables.every((t) => t.description), "every table has a description");
  // A style that is not in the file has no row, a group with no style has no table, and other styles are ignored.
  const partial = buildTextStyleTables(spec, liveFrom(all.styles.filter((s) => s.name === "ios/body")).concat([{ id: "x", name: "brand/title", fontSize: 1, lineHeight: "1", letterSpacing: "0", weight: "bold" }]));
  assert.deepEqual(partial.map((t) => [t.group, t.count]), [["ios", 1]]);
  assert.deepEqual(buildTextStyleTables(spec, []), []);
  assert.equal(shortNumber(-0.20000000298023224), "-0.2");

  // Styles the plugin no longer makes are reported, in its own groups only.
  const orphans = findOrphanTextStyles(spec, ["android/old", "web/h1", "web/h1-emphasized", "web/body/medium-emphasized", "brand/title", "webby/x"]);
  assert.deepEqual(orphans.map((r) => [r.check, r.severity, r.token]), [
    ["orphan_text_style", "warning", "android/old"], ["orphan_text_style", "warning", "web/h1-emphasized"],
  ]);
  // Every style the plugin makes counts as its own, even in a run that writes none (no weight selected).
  assert.deepEqual(findOrphanTextStyles(spec, all.styles.map((s) => s.name)), []);
}

// The color fields (ui.html). The window is a plain page with no build step, so the test reads the function from it.
{
  const page = readFileSync(new URL("../ui.html", import.meta.url), "utf8");
  const source = page.slice(page.indexOf("// color-input start"), page.indexOf("// color-input end"));
  const parse = new Function(`${source}; return parseColorInput;`)() as (text: unknown) => string | null;
  const reads: [string, string][] = [
    ["HSL 160° 100 32", "#00A36D"], ["hsl(160, 100%, 32%)", "#00A36D"], ["hsl(160deg 100% 32%)", "#00A36D"], ["  HSL: 160 100 32 ", "#00A36D"],
    ["HSB 160 100 64", "#00A36D"], ["hsv(160, 100%, 64%)", "#00A36D"],
    ["RGB 0 133 102", "#008566"], ["rgb(0, 133, 102)", "#008566"], ["rgb(0 133 102)", "#008566"],
    ["008566", "#008566"], ["#008566", "#008566"], ["abcdef", "#ABCDEF"],
    ["hsl(0, 0%, 100%)", "#FFFFFF"], ["hsl(0, 0%, 0%)", "#000000"], ["HSL 360 100 50", "#FF0000"], ["HSL 120.5 50.5 40.5", "#339B34"],
  ];
  for (const [text, hex] of reads) assert.equal(parse(text), hex, text);
  const refused = ["160 100 32", "HSL 400 100 32", "HSL 160 120 32", "RGB 256 0 0", "HSL 160 100", "HSL 160 100 32 50", "rgba(0, 0, 0, .5)", "hsla(160, 100%, 32%, 50%)",
    "hsl(160 100% 32% / 50%)", "rgb(50% 50% 50%)", "HSL -10 100 32", "#12", "red", "", null, undefined];
  for (const text of refused) assert.equal(parse(text), null, String(text));
}

// Section 5.5 step 1: the reference values match the spec, and a dark brand keeps its exact HEX and its lighter steps' chroma.
{
  const { description, ...reference } = spec.primitives.anchorChromaReference;
  assert.deepEqual(Object.fromEntries(Object.entries(ANCHOR_CHROMA_REFERENCE).map(([s, v]) => [s, v])), reference);
  const dark = buildPalette("Dark", "#1C184D");
  assert.equal(dark.anchor, 800);
  assert.equal(dark.steps[800].hex, "#1C184D");
  const C = hexToOklch("#1C184D").C;
  const expected700 = (C / ANCHOR_CHROMA_REFERENCE[800]) * CHROMA_MULT[700];
  assert.ok(Math.abs(dark.steps[700].lch.C - expected700) < 0.002, "step 700 follows the reference value");
  assert.ok(dark.steps[850].lch.C < C && dark.steps[950].lch.C < dark.steps[850].lch.C, "the steps below the brand stay soft");
}

// Section 5.5: the softer darkest steps. The chroma keeps falling from step to step, so 800 to 950 stay in order.
assert.deepEqual([CHROMA_MULT[800], CHROMA_MULT[850], CHROMA_MULT[900], CHROMA_MULT[950]], [0.323, 0.192, 0.154, 0.135]);
{
  const dark = [700, 800, 850, 900, 950].map((s) => CHROMA_MULT[s]);
  dark.slice(1).forEach((m, i) => assert.ok(m < dark[i], "the multipliers fall toward 950"));
}

// Section 5.1: choosing what Generate tokens writes (inputs.collections and inputs.textStylePlatforms).
{
  const base: Inputs = { numberOfThemes: 1, themes: [themeA] };
  const names = (p: Plan, c: string) => p.variables.filter((v) => v.collection === c).map((v) => JSON.stringify(v));
  const collectionsOf = (p: Plan) => p.collections.map((c) => c.name);

  // Nothing chosen means everything, as before.
  assert.deepEqual(skippedCollections(spec, base), []);
  assert.deepEqual(chosenPlatforms(spec, base), ["android", "ios", "web"]);
  assert.deepEqual(spec.inputs.textStylePlatforms.allowed, Object.keys(spec.textStyles.groups), "one platform per text style group");
  assert.deepEqual(skippedCollections(spec, { ...base, collections: ["ColorScheme"] }), ["Appearance"]);
  assert.deepEqual(chosenPlatforms(spec, { ...base, textStylePlatforms: ["web", "ios"] }), ["ios", "web"], "in the spec's order");

  // Unticked collections are left out of the plan. What is written is the same as with everything ticked.
  const full = buildPlan(spec, base);
  const onlyScheme = buildPlan(spec, { ...base, collections: ["ColorScheme"] });
  assert.ok(onlyScheme.ok);
  assert.deepEqual(collectionsOf(onlyScheme), ["Primitives", "Theme", "ColorScheme"]);
  assert.equal(names(onlyScheme, "Appearance").length, 0);
  assert.ok(onlyScheme.manifest.every((e) => e.collection !== "Appearance"));
  for (const c of ["Primitives", "Theme", "ColorScheme"]) assert.deepEqual(names(onlyScheme, c), names(full, c), `${c} unchanged`);
  const none = buildPlan(spec, { ...base, collections: [] });
  assert.deepEqual(collectionsOf(none), ["Primitives", "Theme"]);
  for (const c of ["Primitives", "Theme"]) assert.deepEqual(names(none, c), names(full, c), `${c} unchanged`);
  assert.deepEqual(collectionsOf(buildPlan(spec, { ...base, collections: ["Appearance"] })), ["Primitives", "Theme", "Appearance"]);

  // An unticked collection is not checked, so it cannot stop generation (TEST-ONLY strict copies of the spec).
  const strictApp = structuredClone(spec);
  strictApp.appearance.statusPairings["text"] = 21;
  assert.equal(buildPlan(strictApp, base).ok, false);
  const skipApp = buildPlan(strictApp, { ...base, collections: ["ColorScheme"] });
  assert.ok(skipApp.ok, "Appearance problems do not count when Appearance is not written");
  assert.ok(skipApp.report.every((r) => r.collection !== "Appearance"));
  const strictScheme = structuredClone(spec);
  for (const pair of strictScheme.colorScheme.contrastRequired) pair.minimum = 21;
  assert.equal(buildPlan(strictScheme, base).ok, false);
  assert.ok(buildPlan(strictScheme, { ...base, collections: ["Appearance"] }).ok);
  // Input checks still count: the inputs shape the collections that are written too.
  assert.ok(checksOf({ ...base, collections: [], darkCanvasStep: 800 }).includes("missing_input"));
  // Only the names in tokens.json can be chosen.
  assert.ok(checksOf({ ...base, collections: ["Primitives"] }).includes("missing_input"));
  assert.ok(checksOf({ ...base, textStylePlatforms: ["desktop"] }).includes("missing_input"));

  // Text styles: only the chosen platforms, and their warnings only.
  const allStyles = buildTextStyles(spec, full).styles;
  const iosOnly = buildTextStyles(spec, full, ["ios"]);
  assert.deepEqual(iosOnly.styles, allStyles.filter((st) => st.name.startsWith("ios/")));
  assert.deepEqual(buildTextStyles(spec, full, []), { styles: [], report: [] }, "no platform: no style and no warning");

  // Tables after a write: the plan for what it wrote, the file for the unticked collections.
  const fromFile = { collections: full.collections, variables: full.variables };
  const merged = tableSourceAfterWrite(onlyScheme, fromFile, ["Appearance"]);
  assert.deepEqual(merged.collections.map((c) => c.name).sort(), ["Appearance", "ColorScheme", "Primitives", "Theme"]);
  assert.equal(merged.variables.length, full.variables.length);
  assert.deepEqual(buildTables(spec, merged).map((t) => t.collection), ["Primitives", "Theme", "Appearance", "ColorScheme"]);
  const emptyFile = { collections: [], variables: [] };
  assert.deepEqual(buildTables(spec, tableSourceAfterWrite(onlyScheme, emptyFile, ["Appearance"])).map((t) => t.collection),
    ["Primitives", "Theme", "ColorScheme"], "a file without the unticked collection has no table for it");

  // The window's checkboxes use the names in tokens.json.
  const page = readFileSync(new URL("../ui.html", import.meta.url), "utf8");
  const values = (cls: string) => [...page.matchAll(new RegExp(`class="cb ${cls}" value="([^"]+)"`, "g"))].map((m) => m[1]);
  assert.deepEqual(values("choose-collection"), spec.inputs.collections.allowed);
  assert.deepEqual(values("choose-platform"), spec.inputs.textStylePlatforms.allowed);
}

// Brand star (src/previews.ts): on the anchor step, the window's fixed light icon color from step 400 down
// (no color sent), step 600 of the palette on 300 or lighter.
{
  const hexes: Record<string, string> = { 50: "#F1", 200: "#F2", 300: "#F3", 400: "#P4", 600: "#P6", 700: "#P7" };
  assert.deepEqual(brandStar(700, hexes), { step: 700 });
  assert.deepEqual(brandStar(400, hexes), { step: 400 });
  assert.deepEqual(brandStar(300, hexes), { step: 300, color: "#P6" });
  assert.deepEqual(brandStar(200, hexes), { step: 200, color: "#P6" });
  assert.deepEqual(brandStar(50, hexes), { step: 50, color: "#P6" });
  assert.equal(brandStar(-1, hexes), null); // status and custom palettes have no anchor
  // A real brand: the star sits where the brand HEX is.
  const p = buildPalette("brand", "#A930FF");
  const real = Object.fromEntries(STEPS.map((s) => [s, p.steps[s].hex]));
  assert.equal(real[brandStar(p.anchor, real)!.step].toUpperCase(), "#A930FF");
}

// "action" is the group of the action backgrounds, so a custom color cannot use it as a role name.
assert.ok(checksOf({ numberOfThemes: 1, themes: [{ ...themeA, custom: { action: { hex: "#D6336C" } } }], customRoles: ["action"] }).includes("missing_input"));

// The shadows of the components use Appearance shadow tokens (EFFECT_COLOR).
{
  const plan = buildPlan(spec, { numberOfThemes: 1, themes: [themeA] });
  for (const layers of Object.values(spec.components.shadows).filter(Array.isArray) as { color: string }[][]) {
    for (const l of layers) assert.deepEqual(plan.variables.find((v) => v.name === l.color)!.scopes, ["EFFECT_COLOR"], l.color);
  }
}

// Title font (sections 2.2, 5.1 and 6.1.3).
{
  const token = (p: Plan, name: string) => p.variables.find((v) => v.collection === "Theme" && v.name === name)?.values;
  const allStyles = (p: Plan) => buildTextStyles(spec, p);
  const inter = { ...themeA, availableWeights: ["Regular", "Medium", "Semi Bold", "Bold"] };
  // Without a title font, titles are exactly the text font.
  const same = buildPlan(spec, { numberOfThemes: 1, themes: [inter] });
  assert.deepEqual(token(same, "typography/font-family/title"), token(same, "typography/font-family/default"));
  for (const w of ["regular", "medium", "semibold", "bold"]) assert.deepEqual(token(same, `typography/font-weight/title/${w}`), token(same, `typography/font-weight/${w}`), w);
  assert.equal(token(same, "typography/font-weight/title/light"), undefined);
  // The styles that use it: every display, headline, title and heading.
  const titles = allStyles(same).styles.filter((s) => s.familyToken === "typography/font-family/title").map((s) => s.name);
  assert.ok(allStyles(same).styles.every((s) => s.weightToken.startsWith("typography/font-weight/title/") === titles.includes(s.name)));
  assert.deepEqual(titles.filter((n) => !n.endsWith("-emphasized")), [
    ...["display/large", "display/medium", "display/small", "headline/large", "headline/medium", "headline/small", "title/large", "title/medium", "title/small"].map((n) => `android/${n}`),
    ...["large-title", "title", "title2", "title3", "headline"].map((n) => `ios/${n}`),
    ...["display", "h1", "h2", "h3", "h4", "h5", "h6"].map((n) => `web/${n}`)]);
  // One theme with its own title font, one without.
  const playfair = { ...inter, titleFontFamily: "Playfair Display", availableTitleWeights: ["Regular", "Bold", "Black"] };
  const two = buildPlan(spec, { numberOfThemes: 2, themes: [playfair, inter] });
  assert.equal(two.ok, true, JSON.stringify(two.report));
  assert.deepEqual(token(two, "typography/font-family/title"), { "Main theme": { alias: "Typography/Font-family/Playfair Display" }, "Custom theme": { alias: "Typography/Font-family/Inter" } });
  // Playfair has no semibold here: bold is the closest, and the report says so.
  assert.deepEqual(token(two, "typography/font-weight/title/semibold"), { "Main theme": { alias: "Typography/Font-weight/Bold" }, "Custom theme": { alias: "Typography/Font-weight/Semi Bold" } });
  assert.ok(two.report.some((r) => r.check === "text_style_weight" && r.severity === "warning" && r.token === "title font family" && r.mode === "Main theme"));
  assert.deepEqual(allStyles(two).styles.find((s) => s.name === "web/h1")!.fonts, [{ family: "Playfair Display", style: "Bold" }, { family: "Inter", style: "Bold" }]);
  assert.deepEqual(allStyles(two).styles.find((s) => s.name === "web/body/medium")!.fonts.map((f) => f.family), ["Inter", "Inter"]);
  // A font with one weight works, next to another theme or alone, even when the weight matches no slot.
  for (const style of ["Regular", "Black"]) {
    const single = { ...inter, titleFontFamily: "Poster", availableTitleWeights: [style] };
    for (const themes of [[single], [single, inter], [inter, single]]) {
      const p = buildPlan(spec, { numberOfThemes: themes.length, themes });
      assert.equal(p.ok, true, JSON.stringify(p.report.filter((r) => r.severity === "error")));
      assert.equal(allStyles(p).styles.length, 71);
      assert.equal(allStyles(p).styles.find((s) => s.name === "web/h1")!.fonts[themes.indexOf(single)].style, style);
    }
  }
  // Title weight: Bold when it is not chosen, one for each theme, on every title. Emphasized titles are always Bold.
  assert.deepEqual(token(same, "typography/font-weight/title/default"), { "Main theme": { alias: "Typography/Font-weight/Bold" } });
  const weights = buildPlan(spec, { numberOfThemes: 2, themes: [{ ...inter, titleWeight: "medium" }, { ...playfair, titleWeight: "regular" }] });
  assert.deepEqual(token(weights, "typography/font-weight/title/default"), { "Main theme": { alias: "Typography/Font-weight/Medium" }, "Custom theme": { alias: "Typography/Font-weight/Regular" } });
  for (const s of allStyles(weights).styles.filter((x) => titles.includes(x.name))) {
    assert.equal(s.weightToken, `typography/font-weight/title/${s.name.endsWith("-emphasized") ? "bold" : "default"}`, s.name);
  }
  assert.ok(!weights.report.some((r) => r.token === "title weight"));
  // A chosen weight the font does not have: the closest one, and a warning. A weight that does not exist is an error.
  const closest = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...playfair, titleWeight: "light" }] });
  assert.deepEqual(token(closest, "typography/font-weight/title/default"), { "Main theme": { alias: "Typography/Font-weight/Regular" } });
  assert.ok(closest.ok && closest.report.some((r) => r.check === "text_style_weight" && r.token === "title weight"));
  assert.ok(buildPlan(spec, { numberOfThemes: 1, themes: [{ ...inter, titleWeight: "heavy" }] }).report.some((r) => r.check === "missing_input" && r.token === "title weight"));
  // tokens.json: the weights that can be chosen are the weight slots.
  assert.deepEqual(spec.inputs.titleFontWeights.allowed, Object.keys(spec.textStyles.weightFallback).filter((k) => k !== "description"));
  // A title font that is not installed stops generation, with its name in the message.
  const gone = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...inter, titleFontFamily: "Gone Sans" }] });
  assert.ok(gone.report.some((r) => r.check === "missing_input" && r.message.includes("Gone Sans")));
  // The old family token is renamed in place, unless the new name is already there.
  assert.deepEqual(themeRenames(spec, ["typography/font-family"]), { "typography/font-family": "typography/font-family/default" });
  assert.deepEqual(themeRenames(spec, ["typography/font-family", "typography/font-family/default"]), {});
}

// Font preview in the window (src/font-preview.ts).
{
  const styles = { Inter: themeA.availableWeights!, "Playfair Display": ["Regular", "Bold", "Black"], Poster: ["Black"] };
  const show = (fontFamily: string, titleFontFamily = "") => fontPreviewLines(spec, { fontFamily, titleFontFamily }, styles).map((l) => [l.kind, l.family, l.style, l.fontSize]);
  assert.deepEqual(show("Inter"), [["title", "Inter", "Bold", 28], ["text", "Inter", "Regular", 16]]);
  assert.deepEqual(show("Inter", "Playfair Display"), [["title", "Playfair Display", "Bold", 28], ["text", "Inter", "Regular", 16]]);
  assert.deepEqual(show("Poster"), [["title", "Poster", "Black", 28], ["text", "Poster", "Black", 16]]);
  assert.deepEqual(show("Inter", "Gone Sans")[0], ["title", "Gone Sans", null, 28]); // not available: nothing to draw
  assert.equal(fontPreviewLines(spec, { fontFamily: "Inter", titleWeight: "regular" }, styles)[0].style, "Regular"); // the chosen weight
  // The preview shows the same fonts as the text styles that Generate tokens makes.
  for (const titleFontFamily of ["", "Playfair Display", "Poster"] as (keyof typeof styles | "")[]) {
    const p = buildPlan(spec, { numberOfThemes: 1, themes: [{ ...themeA, titleFontFamily, availableTitleWeights: titleFontFamily ? styles[titleFontFamily] : undefined }] });
    const made = buildTextStyles(spec, p).styles;
    const fontOf = (name: string) => made.find((s) => s.name === name)!.fonts[0];
    const lines = fontPreviewLines(spec, { fontFamily: "Inter", titleFontFamily }, styles);
    assert.deepEqual(lines.map((l) => ({ family: l.family, style: l.style })), [fontOf("web/h4"), fontOf("web/body/medium")]);
  }
}

// Modes (section 5.8): all are added before anything else changes, and a refusal leaves the file as it was.
// A pretend Figma collection, which allows only so many modes, stands in for the real one.
{
  let nextId = 0;
  const removed: string[] = [];
  const fake = (name: string, modeNames: string[], limit: number): any => {
    const col: any = {
      name, modes: modeNames.map((n) => ({ modeId: `m${nextId++}`, name: n })), data: "",
      addMode(n: string) {
        if (col.modes.length >= limit) throw new Error("limited");
        if (col.modes.some((m: any) => m.name === n)) throw new Error("duplicate name");
        const m = { modeId: `m${nextId++}`, name: n };
        col.modes = [...col.modes, m];
        return m.modeId;
      },
      removeMode(id: string) { col.modes = col.modes.filter((m: any) => m.modeId !== id); },
      renameMode(id: string, n: string) {
        if (col.modes.some((m: any) => m.name === n && m.modeId !== id)) throw new Error("duplicate name");
        col.modes = col.modes.map((m: any) => (m.modeId === id ? { ...m, name: n } : m));
      },
      getPluginData: () => col.data, setPluginData: (_k: string, v: string) => { col.data = v; },
      remove() { removed.push(name); },
    };
    return col;
  };
  const wanted = (collection: string, ...names: string[]) => names.map((name) => ({ collection, name, key: name }));
  // A new file: "Mode 1" becomes the first mode, and the others are added.
  const fresh = addMissingModes([...wanted("Theme", "A", "B")], [], (n) => fake(n, ["Mode 1"], 4));
  nameModes(fresh.collections[0], fresh.modes);
  assert.deepEqual(fresh.collections[0].modes.map((m) => m.name), ["A", "B"]);
  // Figma refuses the third mode: what was added is taken away, and what was there stays.
  const old = fake("Theme", ["A"], 2);
  const oldId = old.modes[0].modeId;
  assert.throws(() => addMissingModes([{ ...wanted("Theme", "A")[0], modeId: oldId }, ...wanted("Theme", "B", "C")], [old], (n) => fake(n, ["Mode 1"], 2)), /mode "C" to the Theme collection.*Nothing was changed/);
  assert.deepEqual(old.modes, [{ modeId: oldId, name: "A" }]);
  // A collection made in the same run is taken away too. One that was there never is.
  assert.throws(() => addMissingModes([{ ...wanted("Theme", "A")[0], modeId: oldId }, ...wanted("Appearance", "Light", "Dark")], [old], (n) => fake(n, ["Mode 1"], 1)));
  assert.deepEqual(removed, ["Appearance"]);
  // A theme gives up its name to a new theme: the old mode is renamed, and the new one gets the name.
  const swap = addMissingModes([{ collection: "Theme", name: "Z", key: "k1", modeId: oldId }, { collection: "Theme", name: "A", key: "k2" }], [old], () => assert.fail());
  nameModes(old, swap.modes);
  assert.deepEqual(old.modes.map((m: any) => m.name), ["Z", "A"]);
  assert.equal(JSON.parse(old.data).k1, oldId);

  // Two or more themes that exchange names in one run: every mode keeps its id and its key, and gets its new name.
  const rename = (from: string[], to: string[], extraMode?: string) => {
    const col = fake("Theme", [...from, ...(extraMode ? [extraMode] : [])], 9);
    const idsBefore = col.modes.map((m: any) => m.modeId);
    col.data = JSON.stringify(Object.fromEntries(from.map((_n, i) => [`k${i}`, idsBefore[i]])));
    const inputs: Inputs = { numberOfThemes: to.length, themes: to.map(() => themeA), themeNames: to, themeKeys: to.map((_n, i) => `k${i}`) };
    const modes = matchModes(buildPlan(spec, inputs), inputs, [col]).filter((m) => m.collection === "Theme");
    checkRenames(modes, [col]);
    nameModes(col, addMissingModes(modes, [col], () => assert.fail()).modes);
    assert.deepEqual(col.modes.slice(0, from.length).map((m: any) => m.modeId), idsBefore.slice(0, from.length));
    return col.modes.map((m: any) => m.name);
  };
  assert.deepEqual(rename(["A", "B"], ["B", "A"]), ["B", "A"]); // a swap
  assert.deepEqual(rename(["A", "B"], ["C", "A"]), ["C", "A"]); // a chain, in both orders
  assert.deepEqual(rename(["A", "B"], ["B", "C"]), ["B", "C"]);
  assert.deepEqual(rename(["A", "B", "C"], ["B", "C", "A"]), ["B", "C", "A"]); // a circle of three
  assert.deepEqual(rename(["A", "B"], ["B", "C", "A"]), ["B", "C", "A"]); // a new theme takes a name that is given up
  assert.deepEqual(rename(["A", "B"], ["B", "A"], "A (new)"), ["B", "A", "A (new)"]); // the temporary name is taken too
  // A mode that is not in the plan keeps its name, so nobody else can have it.
  assert.throws(() => rename(["A", "B"], ["A", "X"], "X"), /Cannot rename a mode to "X" in Theme.*Nothing was changed/);
  // A new theme with a renamed theme's old name gets a mode of its own, also when it comes first.
  const reused = fake("Theme", ["A"], 9);
  reused.data = JSON.stringify({ k1: reused.modes[0].modeId });
  const newFirst: Inputs = { numberOfThemes: 2, themes: [themeA, themeA], themeNames: ["A", "Z"], themeKeys: ["k2", "k1"] };
  assert.deepEqual(matchModes(buildPlan(spec, newFirst), newFirst, [reused]).filter((m) => m.collection === "Theme").map((m) => m.modeId), [undefined, reused.modes[0].modeId]);
}

// The mistakes the Edit tab shows next to each field (src/mistakes.ts): the same ones that stop Generate tokens.
{
  const fonts = { Inter: ["Regular", "Bold"], Poster: ["Black"] };
  const color = (hex: string) => ({ hex });
  const theme = { brand: color("#553ADF"), success: color("#48A13F"), danger: color("#E74B3C"), warning: color("#CE6924"), info: color("#4785E6"), fontFamily: "Inter" };
  const base: Inputs = { numberOfThemes: 1, themes: [theme] };
  const two: Inputs = { numberOfThemes: 2, themes: [theme, theme] };
  const added = (...names: string[]): Inputs => ({ ...base, customRoles: names, themes: [{ ...theme, custom: Object.fromEntries(names.map((n) => [n, color("#0E7C86")])) }] });
  const modes = (...names: string[]) => names.map((name) => ({ name, base: "Dark" }));
  const where = (inputs: Inputs) => findMistakes(spec, inputs, fonts).map((m) => [m.field, m.theme ?? m.mode, m.role].filter((x) => x !== undefined && x !== "").join(" "));
  // Each case: the form, and the fields that must have a message.
  const cases: [Inputs, string[]][] = [
    [base, []],
    [{ ...base, themes: [{ ...theme, titleFontFamily: "Poster" }] }, []],
    [{ ...base, themes: [{ ...theme, neutral: color("") }] }, []], // the neutral is optional
    [{ ...base, themes: [{ ...theme, neutral: color("#80") }] }, ["color 0 neutral"]],
    [{ ...base, themes: [{ ...theme, brand: color("") }] }, ["color 0 brand"]],
    [{ ...two, themes: [theme, { ...theme, success: color("#48A1") }] }, ["color 1 success"]],
    [{ ...base, themes: [{ ...theme, fontFamily: "Nowhere" }] }, ["font 0"]], // titles use the same font: one message
    [{ ...base, themes: [{ ...theme, titleFontFamily: "Nowhere" }] }, ["title font 0"]],
    [added("accent", "accent-two"), []],
    [added(""), ["color name"]],
    [added("My color"), ["color name My color"]],
    [added("brand"), ["color name brand"]],
    [added("link"), ["color name link"]],
    [{ ...two, themeNames: ["Shop", "Night shop"] }, []],
    [{ ...two, themeNames: ["", ""] }, []], // empty names get default ones
    [{ ...two, themeNames: ["Shop", "Shop"] }, ["theme name 1"]],
    [{ ...two, themeNames: ["Shop/day", "Night"] }, ["theme name 0"]],
    [{ ...base, extraAppearances: modes("Dim", "Night") }, []],
    [{ ...base, extraAppearances: modes("Dim", "Dim") }, ["color mode name 1"]],
    [{ ...base, extraAppearances: modes("Dark") }, ["color mode name 0"]],
    [{ ...base, includeDark: false, extraAppearances: modes("Dark") }, ["color mode name 0"]],
    [{ ...base, extraAppearances: modes("Dim!") }, ["color mode name 0"]],
  ];
  for (const [inputs, fields] of cases) {
    const label = JSON.stringify(inputs);
    assert.deepEqual(where(inputs), fields, label);
    // The report agrees: it stops for exactly the forms that have a message.
    const withStyles = { ...inputs, themes: inputs.themes.map((t) => ({ ...t, availableWeights: (fonts as any)[t.fontFamily], availableTitleWeights: (fonts as any)[t.titleFontFamily ?? ""] })) };
    const stops = buildPlan(spec, withStyles).report.filter((r) => ["missing_input", "invalid_hex"].includes(r.check));
    assert.equal(stops.length, fields.length, label);
  }
  // The window sends stand-in names for the palettes, and the names as typed next to them.
  const typed = findMistakes(spec, added("accent", "2nd added"), fonts, ["accent", " accent "]);
  assert.deepEqual(typed, [{ field: "color name", role: "2nd added", text: "“accent” is already the name of another color. Choose a different one." }]);
  assert.equal(fontMistake(spec, "Poster", fonts), null, "a font with one heavy style can be used");
  assert.match(fontMistake(spec, "Nowhere", fonts)!, /^Nowhere is not installed/);
}

// The plugin's drawings on a page: new ones take the place of the old ones, and a failure leaves the page as it was.
// A pretend Figma page stands in for the real one.
{
  const page: any = { name: "Tables", children: [], getPluginData: (k: string) => (k === "page" ? "1" : ""), setPluginData() {}, async loadAsync() {} };
  const add = (name: string, x: number, tag = ""): any => {
    const frame: any = { name, x, y: 10, width: 100, removed: false, getPluginData: () => tag, remove() { frame.removed = true; page.children = page.children.filter((n: any) => n !== frame); } };
    page.children = [...page.children, frame];
    return frame;
  };
  (globalThis as any).figma = { root: { children: [page] } };
  add("The user's own", 0);
  add("Old", 300, "drawing");
  const draw = (...names: string[]) => replaceDrawings({ page: "Tables", pageTag: "page", drawingTag: "tag", gap: 20 }, names.map((name) => (_page, made) => {
    const frame = add(name, 0, "drawing");
    made(frame);
    if (name === "Broken") throw new Error("failed halfway");
    return frame;
  }));
  const shown = () => page.children.map((n: any) => `${n.name} ${n.x}`);
  await assert.rejects(() => draw("New", "Broken"), /failed halfway/);
  assert.deepEqual(shown(), ["The user's own 0", "Old 300"]);
  assert.equal(await draw("New", "Newer"), "Tables");
  assert.deepEqual(shown(), ["The user's own 0", "New 300", "Newer 420"]);
  delete (globalThis as any).figma;
}

// Components (components-spec.md): made only from the variables and text styles the plugin makes.
{
  const make = (raw: object = {}, inputs: Inputs = { numberOfThemes: 1, themes: [themeA] }, styleFilter: (n: string) => boolean = () => true) => {
    const plan = buildPlan(spec, inputs);
    const variables = plan.variables.filter((v) => v.collection === "Theme" || v.collection === "Appearance").map((v) => v.name);
    const textStyles = buildTextStyles(spec, plan).styles.map((s) => s.name).filter(styleFilter);
    return { variables: new Set(variables), textStyles: new Set(textStyles), made: buildComponents(spec, readChoices(spec, raw), { variables, textStyles }) };
  };
  // Every component, the parts made for another one, and the icons have exactly one page to go on.
  {
    const listed = spec.components.pages.flatMap((p: { components: string[] }) => p.components);
    const sets = make().made.sets.map((s) => s.name);
    assert.deepEqual([...listed].sort(), [...sets, "Icon"].sort());
    const names = spec.components.pages.map((p: { name: string }) => p.name);
    assert.equal(new Set(names).size, names.length);
  }
  // A component the user already has is not made a second time.
  {
    const all = make().made.sets.map((s) => s.name);
    const skip = (...theirs: string[]) => [...alreadyThere(spec, all, theirs).keys()].sort();
    assert.deepEqual(skip(), []);
    assert.deepEqual(skip("Button"), ["Button"]); // and Icon button is still made
    assert.deepEqual(skip("IconButton", "InputField", "radio"), ["Icon button", "Input field", "Radio button"]);
    assert.deepEqual(skip("Tab"), ["Tab", "Tabs"]); // a part and its component go together
    assert.deepEqual(skip("SegmentedControl"), ["Segment", "Segmented control"]);
    assert.deepEqual(skip("TabFolder", "CheckboxItem", "Card title"), []); // only the whole name counts
  }
  // Every component on the list is in the written specification, in the group it has in the window.
  {
    const rows = readFileSync(new URL("../spec/components-spec.md", import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("| ")).map((l) => l.split(" | "));
    for (const g of spec.components.groups as { name: string; components: string[] }[]) for (const name of g.components)
      assert.ok(rows.some((r) => r[0] === `| ${g.name}` && r[1].split(", ").includes(name)), `${name} is in components-spec.md`);
  }
  const set = (r: ReturnType<typeof make>, name: string) => r.made.sets.find((s) => s.name === name)!;
  // Every combination of options and platforms makes every component, with nothing missing.
  for (const platform of ["android", "ios", "web"]) for (const effects of ["on", "off"])
    for (const strokes of ["thin", "regular"]) {
      const r = make({ platform, effects, strokes });
      assert.deepEqual(r.made.problems, []);
      assert.deepEqual(r.made.sets.map((s) => s.name).filter((n) => !["Segment", "Tab", "Breadcrumb item", "Page button", "Accordion item", "Table cell", "Table row"].includes(n)), componentNames(spec));
      const effectNames = new Set(r.made.effectStyles.map((e) => e.name));
      assert.equal(effectNames.size, effects === "on" ? 4 : 0);
      for (const s of r.made.sets) {
        assert.equal(new Set(s.variants.map((v) => variantName(v.props))).size, s.variants.length, s.name);
        // Every variant has the same properties, so Figma can combine them.
        assert.equal(new Set(s.variants.map((v) => Object.keys(v.props).join())).size, 1, s.name);
        for (const v of s.variants) {
          for (const n of layerVariables(v.root)) assert.ok(r.variables.has(n), `${s.name}: ${n}`);
          // A border with an effect is clipped, and a focus ring never is.
          for (const f of allLayers(v.root)) if (f.kind === "frame") {
            const hasRing = f.children.some((c) => c.kind === "ring");
            if (hasRing) assert.equal(clipsContent(f), false, `${s.name}: ring`);
            else if (f.border && f.effect) assert.equal(clipsContent(f), true, `${s.name}: ${f.name}`);
          }
          for (const l of allLayers(v.root)) {
            if (l.kind === "text") assert.ok(r.textStyles.has(l.style) && l.style.startsWith(platform + "/"), l.style);
            if (l.kind === "icon") assert.ok(l.icon in ICONS && r.made.icons.includes(l.icon));
            if (l.kind === "frame" && l.effect) assert.ok(effectNames.has(l.effect));
            if ("shownBy" in l && l.shownBy) assert.ok(l.shownBy in s.toggles, l.shownBy);
            if (l.kind === "frame" && l.border) assert.ok(l.border.startsWith("color/border/"), `${s.name}: ${l.border}`); // strokes use border tokens
          }
        }
      }
      for (const e of r.made.effectStyles) for (const l of e.layers) assert.ok(r.variables.has(l.color));
    }
  const all = make();
  assert.equal(set(all, "Button").variants.length, 108);
  assert.equal(set(all, "Icon button").variants.length, 108);
  // Fields have one size, and State, Filled and Error in every combination but Error with Disabled.
  assert.equal(set(all, "Input field").variants.length, 28);
  assert.equal(set(all, "Select").variants.length, 28);
  assert.equal(set(all, "Text area").variants.length, 14);
  {
    const input = set(all, "Input field").variants;
    const one = (r: ReturnType<typeof make>, position: string, State: string) => set(r, "Input field").variants.find((v) => v.props["Label position"] === position && v.props.State === State && v.props.Filled === "Off" && v.props.Error === "Off")!;
    const box = (v: (typeof input)[number]) => allLayers(v.root).find((l) => l.name === "Field") as { minHeight: number; padH: string; children: { name: string; style: string }[] };
    assert.deepEqual([box(one(all, "Outside", "Default")).minHeight, box(one(all, "Inside", "Default")).minHeight], [40, 56]);
    // A size saved by an earlier version changes nothing.
    assert.deepEqual(make({ size: "compact" }).made.sets, all.made.sets);
    assert.deepEqual(["Small", "Medium", "Large"].map((Size) => set(all, "Button").variants.find((v) => v.props.Size === Size)!.root.minHeight), [28, 40, 56]);
    // The label of a large button is in the platform's large emphasized style. iOS has no large one.
    for (const [platform, large] of [["web", "web/body/large-emphasized"], ["android", "android/body/large-emphasized"], ["ios", "ios/body-emphasized"]]) {
      const root = set(make({ platform }), "Button").variants.find((v) => v.props.Size === "Large")!.root;
      assert.equal((root.children.find((l) => l.name === "Label") as { style: string }).style, large);
    }
    // A select with its label inside: the label moves up only when an option is chosen, and the arrow is always there.
    for (const v of set(all, "Select").variants.filter((x) => x.props["Label position"] === "Inside")) {
      const [text, arrow] = box(v).children as unknown as { name: string; children: { name: string; style: string }[] }[];
      assert.deepEqual([box(v).minHeight, text.children.map((l) => [l.name, l.style]), arrow.name],
        [56, v.props.Filled === "On" ? [["Label", "web/caption"], ["Value", "web/body/medium"]] : [["Label", "web/body/medium"]], "Arrow"]);
    }
    for (const v of input.filter((x) => x.props["Label position"] === "Inside")) {
      const focus = v.props.State === "Focus", raised = focus || v.props.Filled === "On";
      // The label shrinks and moves above the value or the cursor; in an empty field at rest it is alone.
      assert.deepEqual(box(v).children.map((l) => [l.name, l.style]),
        raised ? [["Label", "web/caption"], focus ? ["Typed", undefined] : ["Value", "web/body/medium"]] : [["Label", "web/body/medium"]]);
      // The helper text starts where the label starts.
      assert.equal((allLayers(v.root).find((l) => l.name === "Helper line") as { padH: string }).padH, box(v).padH);
    }
    // In Focus the cursor is before the placeholder, or after the value. A select has none.
    for (const name of ["Input field", "Text area", "Select"]) for (const v of set(all, name).variants) {
      const { State, Filled, Error } = v.props, layers = allLayers(v.root);
      assert.ok(!(State === "Disabled" && Error === "On"));
      const row = layers.find((l) => l.name === "Typed");
      assert.equal(!!row, State === "Focus" && name !== "Select", `${name}: ${variantName(v.props)}`);
      if (row?.kind === "frame") assert.deepEqual(row.children.map((l) => l.name), Filled === "On" ? ["Value", "Cursor"] : v.props["Label position"] === "Inside" ? ["Cursor"] : ["Cursor", "Value"]);
      // An error stays visible in Focus, with the thick border.
      const field = layers.find((l) => l.name === "Field") as { border: string; borderWidth: string };
      if (Error === "On") assert.equal(field.border, "color/border/danger/strong");
      assert.equal(field.borderWidth, State === "Focus" ? "size/border/lg" : "size/border/sm");
    }
    // Every state of an earlier version becomes a variant that exists.
    for (const name of ["Input field", "Text area", "Select"]) {
      const s = set(all, name), names = s.variants.map((v) => variantName(v.props));
      for (const State of ["Default", "Hover", "Focus", "Typing", "Filled", "Error", "Disabled"]) {
        const now = { ...s.added, State, ...s.states![State] };
        assert.ok(names.includes(variantName(now)), `${name}: ${State}`);
      }
    }
    // A click goes to a variant that exists.
    for (const name of ["Input field", "Select"]) {
      const names = new Set(set(all, name).variants.map((v) => variantName(v.props)));
      const clicks = set(all, name).clicks!;
      assert.equal(clicks.length, 8);
      for (const k of clicks) assert.ok(names.has(variantName(k.from)) && names.has(variantName(k.to)));
    }
    // A property has another name than the texts and switches, because Figma shows them in one list.
    for (const s of all.made.sets) {
      const others = new Set([...Object.keys(s.toggles), ...s.variants.flatMap((v) => allLayers(v.root)).flatMap((l) => (l.kind === "text" && l.prop ? [l.prop] : l.kind === "icon" && l.swap ? [l.swap] : []))]);
      for (const k of Object.keys(s.variants[0].props)) assert.ok(!others.has(k), `${s.name}: ${k}`);
    }
  }
  // A property added later says which of its values the older variants stand for.
  for (const s of all.made.sets) for (const [k, v] of Object.entries(s.added ?? {})) assert.ok(s.variants.some((x) => x.props[k] === v), `${s.name}: ${k}=${v}`);
  for (const s of all.made.sets) for (const k of Object.keys(s.retired ?? {})) assert.ok(!(k in s.variants[0].props), `${s.name}: ${k}`);
  // Names in Figma are in PascalCase, and no two components share one.
  assert.deepEqual(["Button", "Icon button", "Menu item", "Icon/chevron-down"].map(figmaName), ["Button", "IconButton", "MenuItem", "Icon/ChevronDown"]);
  assert.equal(new Set(all.made.sets.map((s) => figmaName(s.name))).size, all.made.sets.length);
  // Every control that can be focused shows it.
  for (const name of ["Button", "Icon button", "Input field", "Text area", "Select", "Checkbox", "Radio button", "Switch", "Slider", "Chip", "Segment", "Tab", "List item", "Breadcrumb item", "Page button", "Accordion item"]) {
    const focus = set(all, name).variants.filter((v) => v.props.State === "Focus" && v.props.Error !== "On");
    assert.ok(focus.length > 0 && focus.every((v) => layerVariables(v.root).includes("color/border/focus")), name);
  }
  // Primary and secondary buttons have the default stroke, 0.5px when strokes are thin. Ghost and disabled ones have none.
  for (const name of ["Button", "Icon button"]) for (const v of set(all, name).variants) {
    const stroked = v.props.Hierarchy !== "Ghost" && v.props.State !== "Disabled";
    assert.deepEqual([v.root.border, v.root.borderWidth], stroked ? ["color/border/default", "size/border/sm"] : [undefined, undefined], variantName(v.props));
  }
  // A selected switch, checkbox and radio button have the default border.
  for (const name of ["Switch", "Checkbox", "Radio button"]) {
    const on = set(all, name).variants.find((v) => v.props.Selected === "On" && v.props.State === "Default")!;
    assert.equal((on.root.children[0] as { border: string }).border, "color/border/default", name);
  }
  // A tag has a stroke in its own role's color, and the raised effect.
  assert.deepEqual(set(all, "Tag").variants.map((v) => [v.root.border, v.root.borderWidth, v.root.effect]),
    ["default", "success/default", "warning/default", "danger/default", "info/default"].map((b) => [`color/border/${b}`, "size/border/sm", "shadow/convex"]));
  // Each message type has its own icon.
  assert.deepEqual(set(all, "Message").variants.map((v) => (v.root.children[0] as { icon: string }).icon), ["success", "warning", "danger", "info"]);
  // Dialog, Tooltip, Avatar and List item.
  assert.deepEqual(["Dialog", "Tooltip", "Avatar", "List item"].map((n) => set(all, n).variants.length), [2, 5, 6, 30]);
  // A component used inside another one is made before it, and has the variant and the properties that are asked for.
  for (const [i, s] of all.made.sets.entries()) for (const l of s.variants.flatMap((v) => allLayers(v.root))) if (l.kind === "use") {
    const at = all.made.sets.findIndex((x) => x.name === l.set), used = all.made.sets[at];
    assert.ok(at >= 0 && at < i, `${s.name}: ${l.set}`);
    assert.ok(used.variants.some((v) => variantName(v.props) === variantName(l.variant)), `${s.name}: ${l.set} ${variantName(l.variant)}`);
    for (const name of l.off ?? []) assert.ok(name in used.toggles, `${s.name}: ${name}`);
    if (l.icon) assert.ok(all.made.icons.includes(l.icon));
  }
  // In a selected list item the avatar is one step stronger than the row.
  for (const v of set(all, "List item").variants) {
    const avatar = v.root.children.find((l) => l.name === "Avatar") as { bg?: string };
    assert.equal(avatar.bg, v.props.State === "Selected" ? "color/bg/selected/soft" : undefined);
  }
  // Both dialogs have the same shape, with more padding on the side of the text.
  for (const v of set(all, "Dialog").variants) {
    assert.deepEqual([v.root.radius, v.root.pad], ["size/border-radius/5xl", { top: "size/padding/xl", right: "size/padding/xl", bottom: "size/padding/xl", left: "size/padding/2xl" }]);
    assert.ok(layerVariables(v.root).includes("size/padding/xl"));
  }
  // Everything in a card is in one slot, with no properties: Figma allows none there. Its title and text are close together.
  type Group = Extract<ReturnType<typeof allLayers>[number], { kind: "frame" }>;
  const [cardSlot, ...besides] = set(all, "Card").variants[0].root.children as Group[];
  assert.deepEqual([besides.length, cardSlot.slotFor, cardSlot.gap, cardSlot.children.map((l) => l.name)], [0, ANYTHING, "size/padding/lg", ["Content", "Button"]]);
  assert.equal((cardSlot.children[0] as Group).gap, "size/padding/2xs");
  for (const s of all.made.sets) for (const l of s.variants.flatMap((v) => allLayers(v.root))) if (l.kind === "frame" && l.slotFor)
    for (const x of l.children.flatMap(allLayers)) assert.ok(!("prop" in x && x.prop) && !("swap" in x && x.swap) && !("shownBy" in x && x.shownBy), `${s.name}: ${x.name}`);
  // Every dialog has an empty slot between its text and its buttons, hidden until it is asked for.
  for (const v of set(all, "Dialog").variants) {
    const main = v.root.children[0] as Group;
    assert.deepEqual([v.root.children.map((l) => l.name), main.children.map((l) => l.name), (main.children[1] as Group).children.length], [["Main", "Actions"], ["Content", "Slot"], 0]);
  }
  assert.equal(set(all, "Dialog").toggles["Show content"], false);
  // The slider's knob has as many spaces before it as its value asks for, and four in all.
  for (const v of set(all, "Slider").variants) {
    const names = (v.root.children[1] as Group).children.map((l) => l.name);
    assert.deepEqual([names.length, names.indexOf("Knob") * 25], [5, Number(v.props.Value)]);
    const number = allLayers(v.root).find((l) => l.name === "Number") as { text: string; prop?: string };
    assert.deepEqual([number.text, number.prop], [v.props.Value, undefined]); // each variant shows its own number
  }
  // A loading button has the spinner instead of its left icon, in the color of the icon. An icon button has only the spinner.
  for (const [name, layer] of [["Button", "Left icon"], ["Icon button", "Icon"]]) for (const v of set(all, name).variants.filter((x) => x.props.State === "Loading")) {
    const icon = set(all, name).variants.find((x) => variantName(x.props) === variantName({ ...v.props, State: "Default" }))!.root.children[0] as { name: string; size: number; color: string };
    const spinner = v.root.children[0] as Group;
    assert.deepEqual([icon.name, spinner.name, spinner.width], [layer, "Spinner", icon.size]);
    assert.ok(spinner.children.every((a) => a.kind === "arc" && a.color === icon.color));
  }
  assert.deepEqual(["Slider", "Chip", "Badge", "Spinner"].map((n) => set(all, n).variants.length), [20, 8, 6, 3]);
  // Properties follow the layers, and an on/off property is right before what it shows.
  assert.deepEqual(propertyOrder(set(all, "List item")), ["Show icon", "Icon", "Show avatar", "Title", "Show description", "Description"]);
  assert.deepEqual(propertyOrder(set(all, "Button")), ["Show left icon", "Left icon", "Label", "Show right icon", "Right icon"]);
  assert.deepEqual(propertyOrder(set(all, "Dialog")), ["Title", "Show close", "Show body", "Body", "Show content", "Content", "Show cancel"]);
  assert.deepEqual(propertyOrder(set(all, "Slider")), ["Show label", "Label", "Show value"]);
  assert.deepEqual([propertyOrder(set(all, "Card")), propertyOrder(set(all, "Menu"))], [["Content"], ["Items"]]);
  for (const name of ["Input field", "Text area", "Select"]) assert.deepEqual(propertyOrder(set(all, name)), ["Show label", "Label", "Value", "Show helper", "Helper"], name);
  // The menu's rows are list items in a slot, with a check on the selected one. Without List item there is no menu.
  const slot = (r: ReturnType<typeof make>) => set(r, "Menu").variants[0].root.children[0] as Extract<ReturnType<typeof allLayers>[number], { kind: "frame" }>;
  const rows = (r: ReturnType<typeof make>) => slot(r).children.map((l) => l.name);
  assert.deepEqual([slot(all).name, slot(all).slotFor, rows(all)], ["Items", "List item", ["Item 1", "Item 2", "Item 3", "Divider", "Item 4"]]);
  assert.deepEqual(slot(all).children.flatMap((l) => (l.kind === "use" ? [variantName(l.variant)] : [])),
    ["State=Selected, Trailing=Check", "State=Default, Trailing=None", "State=Default, Trailing=None", "State=Danger, Trailing=None"]);
  assert.deepEqual([set(all, "Menu").variants[0].root.radius, set(all, "List item").variants[0].root.radius], ["size/border-radius/lg", "size/border-radius/md"]);
  assert.deepEqual(withWhatIsThere(set(all, "Menu"), () => false).missing, ["List item"]);
  // Segments and tabs are in a slot too.
  for (const [name, part] of [["Segmented control", "Segment"], ["Tabs", "Tab"]]) {
    const [items, ...rest] = set(all, name).variants[0].root.children;
    assert.ok(items.kind === "frame" && rest.length === 0);
    assert.deepEqual([items.name, items.slotFor, items.dir, items.children.map((l) => l.name)], ["Items", part, "HORIZONTAL", [1, 2, 3].map((n) => `${part} ${n}`)]);
  }
  // Progress bar, Breadcrumb, Pagination, Accordion and Table.
  assert.deepEqual(["Progress bar", "Breadcrumb item", "Page button", "Accordion item", "Table cell", "Table row"].map((n) => set(all, n).variants.length), [5, 4, 5, 8, 8, 4]);
  for (const v of set(all, "Progress bar").variants) {
    const bars = allLayers(v.root).filter((l) => l.kind === "bar") as { name: string; share: number; effect?: string }[];
    const bar = bars.find((l) => l.name === "Bar");
    // The bar is raised, in front of a sunken background. A full bar needs no background.
    assert.deepEqual(bars.map((l) => [l.name, l.effect]), [...(v.props.Value === "100" ? [] : [["Background", "shadow/concave"]]), ...(v.props.Value === "0" ? [] : [["Bar", "shadow/convex"]])]);
    const number = allLayers(v.root).find((l) => l.name === "Number") as { text: string; prop?: string };
    assert.deepEqual([(bar?.share ?? 0) * 100, number.text, number.prop], [Number(v.props.Value), `${v.props.Value}%`, undefined]);
  }
  assert.deepEqual(["Breadcrumb", "Pagination", "Accordion", "Table", "Table row"].map((n) => propertyOrder(set(all, n))), [["Items"], ["Pages"], ["Items"], ["Rows"], ["Cells"]]);
  assert.deepEqual(["Progress bar", "Accordion item", "Table cell"].map((n) => propertyOrder(set(all, n))), [["Show label", "Label", "Show value"], ["Title", "Content"], ["Text"]]);
  // Only the selected page is raised, and every number is in the middle of its button.
  for (const v of set(all, "Page button").variants) {
    const number = v.root.children[0] as { fill?: boolean; center?: boolean };
    assert.deepEqual([v.root.effect, number.fill, number.center], [v.props.State === "Selected" ? "shadow/convex" : undefined, true, true]);
  }
  // Only the current page of a breadcrumb has no arrow, and only an open accordion item has content.
  for (const v of set(all, "Breadcrumb item").variants) assert.equal(v.root.children.length, v.props.State === "Current" ? 1 : 2);
  for (const v of set(all, "Accordion item").variants) assert.equal(v.root.children.length, v.props.Open === "On" ? 2 : 1);
  // Every row of a table has the same number of cells, with the numbers under their header. A selected row has selected cells.
  for (const v of set(all, "Table row").variants) {
    const cells = (v.root.children[0] as Group).children as { variant: Record<string, string> }[];
    assert.deepEqual([cells.length, /number$/i.test(cells[3].variant.Type)], [4, true]);
    assert.ok(cells.every((x) => x.variant.Selected === (v.props.State === "Selected" ? "On" : "Off")));
  }
  // Without Icon button and Tag they are still made: no arrows, and an empty cell.
  {
    const has = (name: string) => !["Icon button", "Tag"].includes(name);
    assert.deepEqual(["Pagination", "Table cell", "Table row", "Table"].map((n) => withWhatIsThere(set(all, n), has).missing), [[], [], [], []]);
    assert.equal(withWhatIsThere(set(all, "Table cell"), has).set.variants.length, 8);
  }
  // The tooltip's arrow is on the side opposite to its position.
  assert.deepEqual(set(all, "Tooltip").variants.map((v) => v.root.children.flatMap((l) => (l.kind === "arrow" ? [l.side] : [])).join()), ["", "bottom", "top", "right", "left"]);
  // Its tip is a little rounded, and it sits a little inside the edge.
  for (const v of set(all, "Tooltip").variants) for (const l of v.root.children) if (l.kind === "arrow") assert.deepEqual([l.size, l.radius, l.inset], [8, 1, 1]);
  // The corner radiuses of the fields, the slider's track and the checkbox, whose focus ring is one step rounder.
  const layer = (component: string, name: string) => set(all, component).variants.flatMap((v) => allLayers(v.root)).filter((l) => l.name === name) as { radius?: string }[];
  for (const [component, name, radius] of [["Input field", "Field", "md"], ["Text area", "Field", "md"], ["Select", "Field", "md"], ["Slider", "Track", "md"], ["Checkbox", "Checkbox", "xs"], ["Checkbox", "Focus ring", "sm"]]) {
    const found = layer(component, name);
    assert.ok(found.length > 0, `${component} has a ${name}`);
    for (const l of found) assert.equal(l.radius, `size/border-radius/${radius}`, `${component}, ${name}`);
  }
  // The number of a badge is in the middle of it.
  for (const l of layer("Badge", "Number") as { fill?: boolean; center?: boolean }[]) assert.deepEqual([l.fill, l.center], [true, true]);
  // With nothing else in the file, a list item has no Switch and no Tag, and a dialog has no row of buttons.
  {
    const alone = withWhatIsThere(set(all, "List item"), () => false);
    assert.deepEqual([alone.set.variants.length, alone.missing], [18, ["Switch", "Tag"]]);
    const names = (has: boolean) => withWhatIsThere(set(all, "Dialog"), () => has).set.variants[0].root.children.map((l) => l.name);
    assert.deepEqual([names(false), names(true)], [["Main"], ["Main", "Actions"]]);
    assert.deepEqual(withWhatIsThere(set(all, "List item"), () => true), { set: set(all, "List item"), missing: [] });
  }
  // Danger turned off: its variants are left out, and the rest is made.
  const noDanger = make({}, { numberOfThemes: 1, themes: [themeA], statusRoles: ["success", "warning", "info"] });
  assert.equal(set(noDanger, "Message").variants.length, 3);
  assert.ok(set(noDanger, "Button").variants.every((v) => v.props.Style === "Brand"));
  assert.deepEqual(set(noDanger, "Dialog").variants.map((v) => v.props.Type), ["Default"]);
  assert.deepEqual([rows(noDanger), set(noDanger, "List item").variants.length], [["Item 1", "Item 2", "Item 3"], 25]);
  assert.deepEqual(set(noDanger, "Badge").variants.map((v) => v.props.Style), ["Neutral", "Brand", "Neutral", "Brand"]);
  // Without the chosen platform's text styles nothing is made, and the user is told.
  const noWeb = make({}, undefined, (n) => !n.startsWith("web/"));
  assert.equal(noWeb.made.sets.length, 0);
  assert.match(noWeb.made.problems[0], /Web text styles are not all in the file/);
  // Only what was chosen, with the parts it needs. Unknown saved values become the defaults.
  assert.deepEqual(make({ components: ["Menu", "Nope"] }).made.sets.map((s) => s.name), ["Menu"]);
  assert.equal(readChoices(spec, { strokes: "huge" }).strokes, "thin");
  // Choices saved when Tabs had a look: the segmented one is Segmented control now.
  const olderChoices = (tabs: string) => readChoices(spec, { components: ["Tabs", "Card"], tabs } as object).components;
  assert.deepEqual([olderChoices("segmented"), olderChoices("underline"), readChoices(spec, { components: ["Tabs"] }).components], [["Segmented control", "Card"], ["Tabs", "Card"], ["Tabs"]]);
  // The selected segment is a raised pill in a sunken bar. The selected tab is only underlined.
  const picked = (name: string) => set(all, name).variants.find((v) => v.props.State === "Selected")!.root;
  assert.deepEqual([picked("Segment").effect, !!picked("Segment").bg, !!picked("Segment").bottomOnly], ["shadow/convex+drop", true, false]);
  assert.deepEqual([picked("Tab").effect, picked("Tab").bg, picked("Tab").bottomOnly], [undefined, undefined, true]);
  assert.deepEqual([set(all, "Segmented control").variants[0].root.effect, set(all, "Tabs").variants[0].root.bg], ["shadow/concave", undefined]);
  assert.deepEqual(readChoices(spec, { components: [] }).components, []);
}

console.log("All logic tests passed.");
