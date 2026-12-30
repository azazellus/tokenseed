// Turns the user's inputs plus spec/tokens.json into a full variable plan and a validation report.
// Pure functions, no Figma API. Implements foundations-spec.md sections 2, 3, 5.1, 5.6 and 6.1.

import { contrast, hexToOklch } from "./color.ts";
import { buildHuePalette, buildNeutralPalette, buildPalette, closestStep, GRAY_HEX, neutralOf, paletteDifference, SHIFT_NOTICE_DISTANCE, shiftAt } from "./palette.ts";
import type { HuePoint, Neutral, Palette } from "./palette.ts";
import { nameProblem, validateHex } from "./validate.ts";
import { assignPaletteNames, hslHue, hueDistance, similarPalettes } from "./naming.ts";
import type { NamedColorInput, NamedPalette, SimilarNotice } from "./naming.ts";
import { skippedCollections, unknownChoices } from "./selection.ts";

// The parsed contents of spec/tokens.json. Kept loose on purpose: the file is the source of truth.
export type Spec = any;

// ---------- Input shapes (section 5.1) ----------

// A color the user picked. The palette name is chosen by the plugin (naming.ts); an old saved
// name, if any, is ignored.
// hueShift is the color's hue curve: three points, lightest step first (section 5.5). Left out, the hue never shifts.
export type HueInput = { hex: string; name?: string; hueShift?: HuePoint[] };

export type ThemeInput = {
  brand: HueInput;
  // The neutral color (section 5.1): only its hue is used. A plain gray, or none, gives Color/Gray.
  neutral?: HueInput;
  // Status colors: needed only for the roles in Inputs.statusRoles.
  success?: HueInput;
  danger?: HueInput;
  warning?: HueInput;
  info?: HueInput;
  custom?: Record<string, HueInput>; // one color per custom role (Inputs.customRoles)
  saturation?: number; // the slider for the colors of this theme, neutrals and the brand HEX aside: 1 to 10, 5 when omitted (section 5.1)
  fontFamily: string;
  // The non-italic styles the family has in Figma, with the font's own names ("Semi Bold"). Supplied by the
  // Figma layer: the plugin chooses the weights from them (section 5.1).
  availableWeights?: string[];
  // The font of titles (section 5.1). Without it, titles use the font above.
  titleFontFamily?: string;
  titleWeight?: string; // the weight slot of all titles, such as "bold"; the default in tokens.json when omitted
  availableTitleWeights?: string[]; // supplied by the Figma layer, like availableWeights
};

// An extra appearance mode (section 5.1): copies Light or Dark, with its own canvas step
// ("white" or 50 for Light, 950/900/850/"black" for Dark) and text fill step.
// "key" identifies it across renames (Figma layer only).
export type AppearanceInput = { name: string; base: string; canvasStep?: number | string; textFillStep?: number | string; key?: string };

// What one Appearance mode needs to get its values: its base and its two steps.
export type AppearanceMode = { name: string; base: string; canvasStep: number | string; textFillStep: number | string };

export type Inputs = {
  numberOfThemes: number; // 1 to 26
  themes: ThemeInput[];
  themeNames?: string[]; // optional; "Main theme", "Custom theme", "Custom theme 2", ... for missing or empty entries
  themeKeys?: string[]; // identifies each theme across renames (Figma layer only)
  includeDark?: boolean; // optional; true when omitted
  lightCanvasStep?: number | string; // optional; "white" when omitted. Applies to Light itself.
  darkCanvasStep?: number | string; // optional; the default in tokens.json when omitted. Applies to Dark itself.
  lightTextFillStep?: number | string; // optional; the default in tokens.json when omitted. Applies to Light itself.
  darkTextFillStep?: number | string; // optional; the default in tokens.json when omitted. Applies to Dark itself.
  customRoles?: string[]; // optional; extra color roles such as "promo", treated like status roles
  extraAppearances?: AppearanceInput[]; // optional; besides Light and Dark
  statusRoles?: string[]; // optional; which of success, danger, warning, info exist (all four when omitted)
  collections?: string[]; // optional; which of Appearance and ColorScheme are written (both when omitted)
  textStylePlatforms?: string[]; // optional; which of android, ios, web get text styles (all three when omitted)
};

// ---------- Output shapes (section 6.1) ----------

// The four variable collections the plugin makes, in their order. Any other collection in the file belongs to the user.
export type CollectionName = "Primitives" | "Theme" | "Appearance" | "ColorScheme";
export const COLLECTION_NAMES: CollectionName[] = ["Primitives", "Theme", "Appearance", "ColorScheme"];
export const isTokenCollection = (name: string | undefined): boolean => (COLLECTION_NAMES as (string | undefined)[]).includes(name);
export type VarType = "COLOR" | "FLOAT" | "STRING";

// A raw value (HEX string for colors, number, or string) or an alias to another variable by name.
// opacityAlias is used only by alpha tokens: a second link, to an Opacity Primitive (section 2.1).
// opacity (0 to 100) is never planned: it is an alpha token's opacity typed in by hand in Figma, read for the export.
export type Value = { alias: string; opacityAlias?: string; opacity?: number } | string | number;

export type VariableDef = {
  collection: CollectionName;
  name: string;
  type: VarType;
  scopes: string[];
  values: Record<string, Value>; // mode name -> value
  alpha?: boolean; // true for alpha tokens (section 2.1): color link plus opacity link; never contrast-checked
  description?: string; // written as the Figma variable's description (Appearance tokens, section 3.3; ColorScheme tokens, section 3.5)
};

export type ReportEntry = {
  check: string;
  severity: "error" | "warning";
  collection: string;
  token: string;
  mode: string;
  expected: string;
  actual: string | number;
  message: string;
};

export type ContrastResult = { against: string; theme: string; minimum: number; ratio: number; pass: boolean };

export type ManifestEntry = {
  collection: CollectionName;
  name: string;
  type: VarType;
  value: Value;
  scopes: string[];
  mode: string;
  resolved_hex?: string | Record<string, string>; // per theme for Appearance and ColorScheme tokens when there is more than one theme
  contrast?: ContrastResult[];
};

export type Plan = {
  ok: boolean; // false when any error was found; nothing may be written to Figma then
  collections: { name: CollectionName; modes: string[] }[];
  variables: VariableDef[];
  report: ReportEntry[];
  manifest: ManifestEntry[];
  // The generated palettes and the color (theme key + role) that made each one. Used by the Figma
  // layer to rename a palette whose name changed (section 1.1.8).
  palettes?: NamedPalette[];
};

// Built-in input roles in the order they are generated. Brand comes first (section 5.2).
// Custom roles (Inputs.customRoles) follow them.
const ROLE_INPUTS = ["brand", "success", "danger", "warning", "info"];

// "white" stays a word; "50" from a form becomes the number 50.
function canvasStepOf(v: unknown): number | string {
  return typeof v === "string" && /^\d+$/.test(v) ? Number(v) : (v as number | string);
}

// Every Appearance mode with its steps: Light, Dark when included, and the extra appearances (section 5.1).
// An omitted step takes its default.
export function appearanceModes(spec: Spec, inputs: Inputs): AppearanceMode[] {
  const si = spec.inputs;
  const xa = si.extraAppearances;
  const extras = inputs.extraAppearances ?? [];
  const extraNames = extraAppearanceNames(spec, extras);
  return [
    { name: "Light", base: "Light", canvasStep: canvasStepOf(inputs.lightCanvasStep ?? si.lightCanvasStep.default), textFillStep: canvasStepOf(inputs.lightTextFillStep ?? si.lightTextFillStep.default) },
    ...(inputs.includeDark !== false
      ? [{ name: "Dark", base: "Dark", canvasStep: canvasStepOf(inputs.darkCanvasStep ?? si.darkCanvasStep.default), textFillStep: canvasStepOf(inputs.darkTextFillStep ?? si.darkTextFillStep.default) }]
      : []),
    ...extras.map((a, i) => ({
      name: extraNames[i],
      base: a.base,
      canvasStep: canvasStepOf(a.canvasStep ?? xa.canvasStep[a.base]?.default),
      textFillStep: canvasStepOf(a.textFillStep ?? xa.textFillStep[a.base]?.default),
    })),
  ];
}

// The value of an Appearance token in one mode, from its value in appearance.tokens: first the canvas
// rules, then the text fill rule (section 5.1).
export function appearanceValueFor(spec: Spec, name: string, value: string, mode: AppearanceMode, customRoles: string[]): string {
  const canvased = canvasValueFor(spec, name, value, mode.base, mode.canvasStep, customRoles);
  return textFillValueFor(spec, name, canvased, mode.textFillStep);
}

// Section 5.1, appearance.textFill in tokens.json: the main neutral text and icons use the mode's text
// fill step. The strong text of the color roles does not follow it, so it always shows its color.
function textFillValueFor(spec: Spec, name: string, value: string, step: number | string): string {
  return spec.appearance.textFill.tokens.includes(name) ? `color/neutral/${step}` : value;
}

// Section 5.1, appearance.lightCanvas and appearance.darkCanvas in tokens.json: the value of an
// Appearance token in a Light- or Dark-based mode for that mode's canvas step. Canvas tokens use the
// step itself. In Dark, following tokens move lighter along primitives.steps by as many steps as the
// canvas moved from 950 (a canvas of black is not on that scale, so they stay as at 950). Tokens in
// belowCanvasTokens sit a set number of steps darker than the canvas, and stop at black. Light has no
// following tokens, only fixed values per step (valuesByStep).
// Other tokens keep their value.
// customRoles fills in the {role} following tokens.
function canvasValueFor(
  spec: Spec, name: string, value: string, base: string, step: number | string, customRoles: string[],
): string {
  const rule = base === "Dark" ? spec.appearance.darkCanvas : spec.appearance.lightCanvas;
  if (rule.canvasTokens.includes(name)) return `color/neutral/${step}`;
  // Fixed values for this canvas step (appearance.lightCanvas.valuesByStep: the surfaces that move on 50).
  const fixed = rule.valuesByStep?.[String(step)]?.[name];
  if (fixed) return fixed;
  // Darker than the canvas. Steps run darkest first, so a step past the start of the list is black,
  // and so is any step below a canvas of black, which is not in the list.
  const below: number | undefined = rule.belowCanvasTokens?.[name];
  if (below) {
    const darker = spec.primitives.steps[spec.primitives.steps.indexOf(Number(step)) - below];
    return `color/neutral/${darker ?? "black"}`;
  }
  const following: string[] = [
    ...(rule.followingTokens ?? []),
    ...customRoles.flatMap((r) => (rule.customRoleFollowingTokens ?? []).map((t: string) => t.replace("{role}", r))),
  ];
  if (!following.includes(name)) return value;
  return shiftWithDarkCanvas(spec, value, step);
}

// A Dark value moved lighter along primitives.steps by as many steps as the dark canvas is from the step
// the values are written for (appearance.darkCanvas.referenceStep, 950). Also used by ColorScheme tokens
// with followsDarkCanvas (section 3.5).
function shiftWithDarkCanvas(spec: Spec, value: string, step: number | string): string {
  const steps: number[] = spec.primitives.steps; // darkest first: 950, 900, 850, ...
  if (!steps.includes(step as number)) return value; // a canvas of black: as at 950 (section 5.1)
  const shift = steps.indexOf(step as number) - steps.indexOf(spec.appearance.darkCanvas.referenceStep); // toward 50
  const m = value.match(/^(.*\/)(\d+|black)$/);
  if (!m || shift === 0) return value;
  // Black counts as one step darker than the darkest step of the scale.
  const moved = steps[(m[2] === "black" ? -1 : steps.indexOf(Number(m[2]))) + shift];
  // Past either end of the scale there is nothing to point to; the alias check then reports it.
  return `${m[1]}${moved ?? "out-of-scale"}`;
}

// A ColorScheme surface that follows the dark canvas never gets lighter than this step (section 3.5).
// Lower step numbers are lighter.
function limitDarkShift(value: string, limit: number): string {
  const m = value.match(/^(.*\/)(\d+)$/);
  return m && Number(m[2]) < limit ? `${m[1]}${limit}` : value;
}

// The weight slot a style fills: its name without spaces, in lowercase ("Semi Bold" -> "semibold").
export function weightSlotOf(style: string): string {
  return style.replace(/\s+/g, "").toLowerCase();
}

// The weight slots of the Theme tokens: light, regular, medium, semibold, bold.
function weightSlots(spec: Spec): string[] {
  return (Object.values(spec.theme.typography) as string[]).filter((src) => src.startsWith("auto:text.")).map((src) => src.split(".")[1]);
}

// The styles of a font that the plugin uses: those that match a weight slot, or its first style when none does.
export function standardWeights(spec: Spec, available: string[] = []): string[] {
  const slots = weightSlots(spec);
  const matching = available.filter((w) => slots.includes(weightSlotOf(w)));
  return matching.length > 0 ? matching : available.slice(0, 1);
}

// The style a slot uses, among a font's standard weights: its match, or the closest one the font has.
export function closestWeight(spec: Spec, weights: string[], slot: string): string | undefined {
  return [slot, ...(spec.textStyles.weightFallback[slot] as string[])]
    .map((s) => weights.find((w) => weightSlotOf(w) === s)).find((w) => w) ?? weights[0];
}

// ---------- Small helpers ----------

function severityOf(spec: Spec, check: string): "error" | "warning" {
  return spec.validation.checks.warning.includes(check) ? "warning" : "error";
}

function isAlias(v: Value): v is { alias: string } {
  return typeof v === "object" && v !== null && "alias" in v;
}

// "Size/0-5" for 0.5: Figma names cannot hold a dot in this system.
function sizeName(v: number): string {
  return `Size/${String(v).replace(".", "-")}`;
}

// What is wrong with a hue curve, or null when it can be used (sections 5.1 and 5.5): three points, lightest step
// first, each on a step of its own, with a shift in whole degrees inside the limit. A brand's middle point is always
// its own step, so what the curve says about it does not count.
function hueShiftProblem(spec: Spec, curve: HuePoint[], isBrand: boolean): string | null {
  const { points, maxDegrees } = spec.primitives.hueShift;
  const steps = [...spec.primitives.steps].sort((a: number, b: number) => a - b);
  if (!Array.isArray(curve) || curve.length !== points) return `A hue shift needs ${points} points.`;
  const used = isBrand ? [curve[0], curve[points - 1]] : curve;
  if (used.some((p) => !steps.includes(p?.step))) return "Every point of a hue shift must be on a step of the palette.";
  if (used.some((p, i) => i > 0 && p.step <= used[i - 1].step)) return "The points of a hue shift must go from light to dark, each on its own step.";
  if (used.some((p) => !Number.isInteger(p.shift) || Math.abs(p.shift) > maxDegrees)) return `A hue shift must be whole degrees from -${maxDegrees} to ${maxDegrees}.`;
  return null;
}

// ---------- Palette names (section 1.1.8) ----------

// The colors to name, in the spec's fixed order: theme by theme; within a theme brand, the status
// roles in use, then the custom roles. Colors without a valid HEX are left out.
function orderedColors(spec: Spec, inputs: Inputs): (NamedColorInput & { theme: number; role: string })[] {
  const n = Math.max(0, Math.min(inputs?.numberOfThemes ?? 0, inputs?.themes?.length ?? 0));
  const modes = themeModeNames(spec, n, inputs?.themeNames);
  const statusRoles: string[] = inputs?.statusRoles ?? spec.inputs.statusRoles.default;
  const customRoles = (inputs?.customRoles ?? []).map((r) => String(r ?? "").trim());
  const roles = [...ROLE_INPUTS.filter((r) => r === "brand" || statusRoles.includes(r)), ...customRoles];
  const out: (NamedColorInput & { theme: number; role: string })[] = [];
  for (let i = 0; i < n; i++) {
    const t = inputs.themes[i];
    for (const role of roles) {
      const h = customRoles.includes(role) ? t?.custom?.[role] : (t as any)?.[role];
      const hex = h?.hex?.trim().toUpperCase() ?? "";
      if (validateHex(hex).length > 0) continue;
      out.push({
        theme: i, role, hex, source: `${inputs.themeKeys?.[i] || modes[i]}|${role}`, label: `the ${role} color of ${modes[i]}`,
        exact: role === "brand", // only the brand keeps its HEX (section 5.2)
        saturation: t?.saturation,
        // A curve that cannot be used is left out here and reported by the input checks.
        hueShift: h?.hueShift && !hueShiftProblem(spec, h.hueShift, role === "brand") ? h.hueShift : undefined,
      });
    }
  }
  return out;
}

// Section 1.1.8 rule 6: the status and custom colors whose OKLCH hue is close to the brand of their own theme.
// The brand has priority, so the notice is always about the other color. A color with no hue is left out.
// shares tells whether a color uses the brand's palette: then the notice says so, whatever the hue shift.
function colorsCloseToBrand(colors: ReturnType<typeof orderedColors>, maxDegrees: number, shares: (theme: number, role: string) => boolean) {
  const hasHue = (hex: string): boolean => hslHue(hex) !== null;
  const out: { theme: number; role: string; hex: string; label: string; degrees: number; message: string; note: string }[] = [];
  for (const c of colors) {
    const brand = colors.find((x) => x.theme === c.theme && x.exact);
    if (c.exact || !brand || !hasHue(c.hex) || !hasHue(brand.hex)) continue;
    // A color with a hue shift is compared by its hue at step 500, where solid fills are.
    const degrees = hueDistance((hexToOklch(c.hex).H + shiftAt(c.hueShift, 500) + 360) % 360, hexToOklch(brand.hex).H);
    const shared = shares(c.theme, c.role);
    if (degrees > maxDegrees && !shared) continue;
    out.push({
      theme: c.theme, role: c.role, hex: c.hex, label: c.label, degrees,
      message: shared
        ? `The hue of ${c.label} (${c.hex}) is almost the same as the brand color (${brand.hex}), so it uses the brand's palette.`
        : `The hue of ${c.label} (${c.hex}) is close to the brand color (${brand.hex}), so the two may be hard to tell apart.`,
      note: shared ? "It uses the brand's palette, because the two colors have almost the same hue."
        : "Its hue is close to the brand color, so the two may be hard to tell apart.",
    });
  }
  return out;
}

// Names the palettes of these inputs. Used by buildPlan, and by the plugin form to warn about
// similar palettes while the user is still picking colors.
export function namePalettes(spec: Spec, inputs: Inputs) {
  const colors = orderedColors(spec, inputs);
  const result = assignPaletteNames(spec.primitives.paletteNaming, spec.primitives.neutralPalette.name, colors);

  // Neutral palettes (section 1.1.9): one per theme, named from their own list. A plain gray, a missing
  // or an invalid HEX gives Color/Gray (an invalid HEX is reported by the input checks).
  const n = Math.max(0, Math.min(inputs?.numberOfThemes ?? 0, inputs?.themes?.length ?? 0));
  const modes = themeModeNames(spec, n, inputs?.themeNames);
  const neutralColors = Array.from({ length: n }, (_, i) => {
    const hex = inputs.themes[i]?.neutral?.hex?.trim().toUpperCase() || spec.inputs.neutralColor.default;
    return { theme: i, hex: validateHex(hex).length > 0 ? spec.inputs.neutralColor.default : hex,
      source: `${inputs.themeKeys?.[i] || modes[i]}|neutral`, label: `the neutral color of ${modes[i]}` };
  });
  const neutralNaming = assignPaletteNames(spec.primitives.neutralTint.naming, spec.primitives.neutralPalette.name, neutralColors);
  const neutralBuilt: Palette[] = neutralNaming.palettes.map((p) => buildNeutralPalette(p.name, p.hex));
  // The neutral palette of theme i: its name, and its steps as HEX.
  const neutralNameOf = (i: number): string =>
    neutralNaming.assignments.find((a) => a.source === neutralColors[i]?.source)?.palette ?? spec.primitives.neutralPalette.name;
  const neutralStepsOf = (i: number): Neutral => {
    const tinted = neutralBuilt.find((p) => p.name === neutralNameOf(i));
    return tinted ? neutralOf(tinted) : GRAY_HEX;
  };
  // The neutrals a palette is calibrated against: the neutral of every theme that uses it (section 1.1.5).
  const neutralsFor = (p: NamedPalette): Neutral[] => {
    const themesUsing = [...new Set(colors.filter((c) => p.sources.includes(c.source)).map((c) => c.theme))];
    const names = [...new Set(themesUsing.map(neutralNameOf))];
    return names.map((name) => neutralStepsOf(themesUsing.find((i) => neutralNameOf(i) === name)!));
  };
  // The palette of each color, by theme index and role.
  const paletteOf = (theme: number, role: string): string | undefined => {
    const c = colors.find((x) => x.theme === theme && x.role === role);
    return c ? result.assignments.find((a) => a.source === c.source)?.palette : undefined;
  };
  // Every palette: brand palettes keep their HEX, the others use only the hue (sections 5.2, 5.3).
  const built: Palette[] = result.palettes.map((p) =>
    (p.exact ? buildPalette(p.name, p.hex, neutralsFor(p), p.saturation, p.hueShift) : buildHuePalette(p.name, p.hex, neutralsFor(p), p.saturation, p.hueShift)));
  const byName = (name: string): Palette => built.find((p) => p.name === name)!;
  const build = (): Palette[] => built;
  // Palettes that look almost the same as an earlier one (section 1.1.8 rule 4), with the theme index
  // and role of the color they are about (for the form).
  const similar = similarPalettes(result.palettes, (a, b) => paletteDifference(byName(a), byName(b)),
    spec.primitives.paletteNaming.similarMaxStepDifference).map((s: SimilarNotice) => {
    const c = colors.find((x) => x.source === s.source)!;
    return { ...s, theme: c.theme, role: c.role };
  });
  // One notice per color: being close to the brand already covers looking like the brand's palette.
  const closeToBrand = colorsCloseToBrand(colors, spec.primitives.paletteNaming.closeToBrandDegrees,
    (theme, role) => paletteOf(theme, role) === paletteOf(theme, "brand"));
  const similarOthers = similar.filter((s) => !(s.otherPalette === paletteOf(s.theme, "brand")
    && closeToBrand.some((c) => c.theme === s.theme && c.role === s.role)));
  return { ...result, similar: similarOthers, closeToBrand, paletteOf, build, colors, neutralNaming, neutralBuilt, neutralNameOf, neutralStepsOf };
}

// Status and custom colors whose palette has no step close to the HEX picked (section 5.3 step 5).
export function hueOnlyShifts(naming: ReturnType<typeof namePalettes>, built: Palette[]) {
  const out: { theme: number; role: string; label: string; hex: string; palette: string; step: number; stepHex: string; distance: number }[] = [];
  for (const c of naming.colors) {
    if (c.exact) continue;
    const name = naming.paletteOf(c.theme, c.role);
    const p = built.find((x) => x.name === name);
    if (!p) continue; // Gray: no generated palette
    const near = closestStep(p, c.hex);
    if (near.distance > SHIFT_NOTICE_DISTANCE) {
      out.push({ theme: c.theme, role: c.role, label: c.label, hex: c.hex, palette: p.name, step: near.step, stepHex: near.hex, distance: near.distance });
    }
  }
  return out;
}

// ---------- Main entry ----------

export function buildPlan(spec: Spec, inputs: Inputs): Plan {
  const report: ReportEntry[] = [];
  // Collections the user did not choose: their checks are skipped, so they cannot stop generation.
  // Input checks still count, because the inputs shape the collections that are written too.
  const skipped: string[] = skippedCollections(spec, inputs);
  const add = (
    check: string, collection: string, token: string, mode: string,
    expected: string, actual: string | number, message: string,
  ): void => {
    if (skipped.includes(collection) && check !== "missing_input") return;
    report.push({ check, severity: severityOf(spec, check), collection, token, mode, expected, actual, message });
  };
  const hasErrors = (): boolean => report.some((r) => r.severity === "error");
  const stop = (): Plan => ({ ok: false, collections: [], variables: [], report, manifest: [] });

  // ----- 1. Validate inputs (section 5.1) -----

  const n = inputs?.numberOfThemes;
  const { minimum, maximum } = spec.inputs.numberOfThemes;
  if (!Number.isInteger(n) || n < minimum || n > maximum) {
    add("missing_input", "Theme", "numberOfThemes", "Global", `${minimum} to ${maximum}`, String(n),
      `Number of themes must be a whole number from ${minimum} to ${maximum}.`);
    return stop();
  }
  // Theme mode names: the user's names, or the default names (section 5.1).
  const themeModes = themeModeNames(spec, n, inputs.themeNames);
  themeModes.forEach((name, i) => {
    const problem = nameProblem(themeModes, i, spec.inputs.themeNames);
    if (problem === "characters") {
      add("missing_input", "Theme", `theme ${i + 1} name`, "Global", "letters, numbers and single spaces", name,
        `"${name}" is not a valid theme name.`);
    } else if (problem) {
      add("missing_input", "Theme", `theme ${i + 1} name`, "Global", "unique theme name", name, `"${name}" is used by more than one theme.`);
    }
  });

  // The saturation slider of each theme, when given, is a whole level from 1 to 10.
  themeModes.forEach((name, i) => {
    const level = inputs.themes?.[i]?.saturation;
    if (level !== undefined && !spec.inputs.saturation.allowed.includes(level)) {
      add("missing_input", "Theme", "saturation", name, spec.inputs.saturation.allowed.join(", "), String(level), `Saturation must be a whole level from 1 to 10.`);
    }
  });

  // Every color needs a valid HEX. The palette names are chosen later (section 1.1.8).
  const checkHue = (h: HueInput | undefined, label: string, mode: string): void => {
    const hex = h?.hex?.trim().toUpperCase() ?? "";
    if (!hex) add("missing_input", "Primitives", label, mode, "#RRGGBB", "", `The ${label} needs a HEX value.`);
    else for (const p of validateHex(hex)) add(p.check, "Primitives", label, mode, "#RRGGBB", hex, p.message);
    const problem = h?.hueShift ? hueShiftProblem(spec, h.hueShift, label === "brand color") : null;
    if (problem) add("missing_input", "Primitives", `${label} hue shift`, mode, "three points, light to dark", JSON.stringify(h?.hueShift), problem);
  };

  const themes: ThemeInput[] = [];
  for (let i = 0; i < n; i++) {
    const t = inputs.themes?.[i];
    const mode = themeModes[i];
    if (!t) {
      add("missing_input", "Theme", "theme inputs", mode, "inputs for this theme", "", `${mode} has no inputs.`);
      continue;
    }
    themes.push(t);
  }

  // Status roles in use (section 5.1). Brand is always in use; the others only when listed.
  const sr = spec.inputs.statusRoles;
  const statusRoles: string[] = inputs.statusRoles ?? sr.default;
  for (const r of statusRoles) {
    if (!sr.allowed.includes(r)) {
      add("missing_input", "Theme", "statusRoles", "Global", sr.allowed.join(", "), String(r), `"${r}" is not a status role.`);
    }
  }
  const inactiveRoles = sr.allowed.filter((r: string) => !statusRoles.includes(r));

  // Custom roles (section 5.1): lowercase letters, numbers and single hyphens, unique, not a name the spec already uses.
  const cr = spec.inputs.customRoles;
  const customRoles: string[] = (inputs.customRoles ?? []).map((r) => String(r ?? "").trim());
  customRoles.forEach((r, i) => {
    const label = `custom color ${i + 1}`;
    const problem = nameProblem(customRoles, i, cr);
    if (problem === "empty" || problem === "characters") {
      add("missing_input", "Theme", label, "Global", "lowercase letters, numbers and single hyphens", r,
        r ? `"${r}" is not a valid color role name. Use lowercase letters and numbers, with single hyphens between them.` : `The ${label} needs a role name.`);
    } else if (problem === "reserved") {
      add("missing_input", "Theme", label, "Global", `not ${cr.reservedNames.join(", ")}`, r, `"${r}" is already used by the spec.`);
    } else if (problem === "used") {
      add("missing_input", "Theme", label, "Global", "unique role name", r, `"${r}" is used by more than one custom color.`);
    }
  });

  const activeRoles = ROLE_INPUTS.filter((r) => r === "brand" || statusRoles.includes(r));
  const colorOf = (t: ThemeInput, role: string): HueInput | undefined =>
    customRoles.includes(role) ? t.custom?.[role] : (t as any)[role];

  themes.forEach((t, i) => {
    for (const role of [...activeRoles, ...customRoles]) checkHue(colorOf(t, role), `${role} color`, themeModes[i]);
    // The neutral color is optional: only a HEX that was typed is checked.
    if (t.neutral?.hex?.trim()) checkHue(t.neutral, "neutral color", themeModes[i]);
  });

  // Fonts (section 5.1). Titles use the theme's title font, or its font family when it has none.
  // The plugin chooses the weights: the styles of each font that match a weight slot (theme.typography, auto:text.{slot}).
  const titleFamilyOf = (t: ThemeInput): string => t.titleFontFamily?.trim() || (t.fontFamily ?? "").trim();
  const slots = weightSlots(spec);
  // The weights of one kind of font (text or title), given each theme's family and the styles it has in Figma.
  const chooseWeights = (fonts: { family: string; available?: string[]; sameAsText?: boolean }[]) => {
    const weights = fonts.map((font) => standardWeights(spec, font.available));
    const match = (slot: string, i: number): string | undefined => weights[i].find((w) => weightSlotOf(w) === slot);
    // The slots to create: those that match in at least one theme, or regular when none does.
    const matched = slots.filter((slot) => fonts.some((_, i) => match(slot, i)));
    const created = matched.length > 0 ? matched : ["regular"];
    // The style a slot uses in theme i: its match, or the closest weight the font has.
    const styleFor = (slot: string, i: number): string => closestWeight(spec, weights[i], slot)!;
    return { fonts, weights, match, created, styleFor };
  };
  const textWeights = chooseWeights(themes.map((t) => ({ family: (t.fontFamily ?? "").trim(), available: t.availableWeights })));
  const titleWeights = chooseWeights(themes.map((t) => (t.titleFontFamily?.trim()
    ? { family: titleFamilyOf(t), available: t.availableTitleWeights }
    : { family: titleFamilyOf(t), available: t.availableWeights, sameAsText: true })));

  themes.forEach((t, i) => {
    if (!t.fontFamily?.trim()) {
      add("missing_input", "Theme", "font family", themeModes[i], "font family name", "", `${themeModes[i]} needs a font family.`);
    }
  });
  for (const [kind, label] of [[textWeights, "font family"], [titleWeights, "title font family"]] as const) {
    kind.fonts.forEach((font, i) => {
      if (!font.family || font.sameAsText) return; // reported above, or with the text font
      if (kind.weights[i].length === 0) {
        add("missing_input", "Theme", label, themeModes[i], "a font installed on this computer", font.family,
          `${font.family} has no styles in Figma. Install it, or choose another ${label} for ${themeModes[i]}.`);
        return;
      }
      // One line per theme and font, naming every weight that had to be replaced.
      const replaced = kind.created.filter((slot) => !kind.match(slot, i));
      if (replaced.length === 0) return;
      const list = replaced.map((slot) => `${kind.styleFor(slot, i)} for ${slot}`).join(", ");
      add("text_style_weight", "Theme", label, themeModes[i], replaced.join(", "), kind.weights[i].join(", "),
        `${font.family} does not have every weight, so ${themeModes[i]} uses ${list}.`);
    });
  }

  // The weight of all titles in a theme (section 5.1).
  const titleWeightOf = (t: ThemeInput): string => t.titleWeight || spec.inputs.titleFontWeights.default;
  themes.forEach((t, i) => {
    const slot = titleWeightOf(t);
    if (!slots.includes(slot)) {
      add("missing_input", "Theme", "title weight", themeModes[i], slots.join(", "), slot, `"${slot}" is not a title weight.`);
    } else if (t.titleWeight && titleWeights.weights[i].length > 0 && !titleWeights.match(slot, i)) {
      add("text_style_weight", "Theme", "title weight", themeModes[i], slot, titleWeights.weights[i].join(", "),
        `${titleFamilyOf(t)} has no ${slot} weight, so titles in ${themeModes[i]} use ${titleWeights.styleFor(slot, i)}.`);
    }
  });

  // Appearance modes: Light, Dark when included, and the extra appearances (section 5.1).
  const includeDark = inputs.includeDark !== false;
  const lightStep = canvasStepOf(inputs.lightCanvasStep ?? spec.inputs.lightCanvasStep.default);
  if (!spec.inputs.lightCanvasStep.allowed.includes(lightStep)) {
    const allowed = spec.inputs.lightCanvasStep.allowed.join(", ");
    add("missing_input", "Appearance", "lightCanvasStep", "Global", allowed, String(lightStep), `Light canvas step must be one of ${allowed}.`);
  }
  const darkStep = canvasStepOf(inputs.darkCanvasStep ?? spec.inputs.darkCanvasStep.default);
  if (includeDark && !spec.inputs.darkCanvasStep.allowed.includes(darkStep)) {
    const allowed = spec.inputs.darkCanvasStep.allowed.join(", ");
    add("missing_input", "Appearance", "darkCanvasStep", "Global", allowed, String(darkStep), `Dark canvas step must be one of ${allowed}.`);
  }
  // Text fill steps (section 5.1).
  const lightFill = canvasStepOf(inputs.lightTextFillStep ?? spec.inputs.lightTextFillStep.default);
  if (!spec.inputs.lightTextFillStep.allowed.includes(lightFill)) {
    const allowed = spec.inputs.lightTextFillStep.allowed.join(", ");
    add("missing_input", "Appearance", "lightTextFillStep", "Global", allowed, String(lightFill), `Light text fill step must be one of ${allowed}.`);
  }
  const darkFill = canvasStepOf(inputs.darkTextFillStep ?? spec.inputs.darkTextFillStep.default);
  if (includeDark && !spec.inputs.darkTextFillStep.allowed.includes(darkFill)) {
    const allowed = spec.inputs.darkTextFillStep.allowed.join(", ");
    add("missing_input", "Appearance", "darkTextFillStep", "Global", allowed, String(darkFill), `Dark text fill step must be one of ${allowed}.`);
  }

  // Extra appearances: user-named modes based on Light or Dark, each with its own canvas step.
  const xa = spec.inputs.extraAppearances;
  const extraNames: string[] = [];
  const filledNames = extraAppearanceNames(spec, inputs.extraAppearances ?? []);
  (inputs.extraAppearances ?? []).forEach((a, i) => {
    const label = `extra appearance ${i + 1}`;
    const name = filledNames[i];
    const problem = nameProblem(filledNames, i, xa);
    if (problem === "characters") {
      add("missing_input", "Appearance", label, "Global", "letters, numbers and single spaces", name,
        `"${name}" is not a valid appearance name.`);
    } else if (problem) {
      add("missing_input", "Appearance", label, "Global", "unique, not Light or Dark", name, `"${name}" is already an appearance.`);
    }
    const rule = xa.canvasStep[a?.base];
    if (!rule) {
      add("missing_input", "Appearance", label, "Global", xa.bases.join(" or "), String(a?.base), `The base of "${name}" must be Light or Dark.`);
      return;
    }
    const step = canvasStepOf(a.canvasStep ?? rule.default);
    if (!rule.allowed.includes(step)) {
      add("missing_input", "Appearance", label, "Global", rule.allowed.join(", "), String(step),
        `The canvas of "${name}" must be one of ${rule.allowed.join(", ")}.`);
    }
    const fillRule = xa.textFillStep[a.base];
    const fill = canvasStepOf(a.textFillStep ?? fillRule.default);
    if (!fillRule.allowed.includes(fill)) {
      add("missing_input", "Appearance", label, "Global", fillRule.allowed.join(", "), String(fill),
        `The text fill of "${name}" must be one of ${fillRule.allowed.join(", ")}.`);
    }
    extraNames.push(name);
  });

  // Which collections and text style platforms to write: only the names in tokens.json.
  const unknown = unknownChoices(spec, inputs);
  for (const c of unknown.collections) {
    add("missing_input", "Collections", "collections", "Global", spec.inputs.collections.allowed.join(", "), c, `"${c}" is not a collection that can be chosen.`);
  }
  for (const p of unknown.platforms) {
    add("missing_input", "Text styles", "textStylePlatforms", "Global", spec.inputs.textStylePlatforms.allowed.join(", "), p, `"${p}" is not a text style platform.`);
  }

  if (hasErrors()) return stop();

  // ----- 2. Name and generate palettes (sections 1.1.8 and 5.2 to 5.5) -----

  // Colors with (almost) the same hue share a palette; a color with no hue uses Gray.
  const naming = namePalettes(spec, inputs);
  for (const p of [...naming.problems, ...naming.neutralNaming.problems]) {
    add("missing_input", "Primitives", "palette names", "Default", "a free palette name", "none left", p);
  }
  // A brand with no hue (section 1.1.8 rule 1). The form starts with a white brand, so this also tells the user
  // who has not chosen one yet.
  for (const c of naming.colors.filter((x) => x.role === "brand" && hslHue(x.hex) === null)) {
    add("brand_without_hue", "Primitives", `Color/${naming.paletteOf(c.theme, c.role)}`, themeModes[c.theme], "a brand color with a hue", c.hex,
      `${c.label.charAt(0).toUpperCase()}${c.label.slice(1)} (${c.hex}) has no hue, so its palette is plain gray. If you have not chosen a brand color yet, choose one.`);
  }
  for (const s of naming.similar) {
    add("similar_palette", "Primitives", `Color/${s.palette}`, themeModes[s.theme],
      `a step more than ${spec.primitives.paletteNaming.similarMaxStepDifference} from Color/${s.otherPalette}`,
      `largest step difference ${s.difference.toFixed(3)}`, s.message);
  }
  for (const c of naming.closeToBrand) {
    add("close_to_brand", "Primitives", `Color/${naming.paletteOf(c.theme, c.role)}`, themeModes[c.theme],
      `more than ${spec.primitives.paletteNaming.closeToBrandDegrees}° from the brand's hue`, `${c.degrees.toFixed(1)}°`, c.message);
  }
  if (hasErrors()) return stop();

  const palettes: Palette[] = naming.build();
  // Status and custom colors only give a hue; tell the user when the palette looks quite different.
  for (const h of hueOnlyShifts(naming, palettes)) {
    add("hue_only_shift", "Primitives", `Color/${h.palette}`, themeModes[h.theme], `a step within ${SHIFT_NOTICE_DISTANCE} of ${h.hex}`,
      `step ${h.step} ${h.stepHex}`,
      `Only the hue of ${h.label} (${h.hex}) is used. Its palette is closer to ${h.stepHex} (step ${h.step}).`);
  }
  for (const p of [...palettes, ...naming.neutralBuilt]) {
    for (const f of [...p.errors, ...p.warnings]) {
      const token = f.step !== undefined ? `Color/${p.name}/${f.step}` : `Color/${p.name}`;
      if (f.check === "gamut_clamp") {
        add(f.check, "Primitives", token, "Default", "inside sRGB", "chroma reduced", f.message);
      } else {
        add(f.check, "Primitives", token, "Default", f.expected ?? "", f.actual ?? "", f.message);
      }
    }
  }
  if (hasErrors()) return stop();

  // ----- 3. Build variable definitions -----

  const vars: VariableDef[] = [];
  const primMode: string = spec.collections.Primitives.modes[0];
  // Light, Dark (when included), then the extra appearances in the order given.
  const baseModes: string[] = spec.collections.Appearance.modes.filter((m: string) => includeDark || m !== "Dark");
  const appModes: string[] = [...baseModes, ...extraNames];

  // Same value in every Theme mode.
  const everyTheme = (v: Value): Record<string, Value> =>
    Object.fromEntries(themeModes.map((m) => [m, v]));

  // Primitives (section 1)
  const prim = (name: string, type: VarType, value: Value, scopes: string[] = []): void => {
    vars.push({ collection: "Primitives", name, type, scopes, values: { [primMode]: value } });
  };
  for (const [name, hex] of Object.entries(spec.primitives.baseColors) as [string, string][]) prim(name, "COLOR", hex);
  const gray = spec.primitives.neutralPalette;
  // Gray only when something uses it: a theme with no tinted neutral, or a color with no hue (section 1.1.6).
  const usesGray = [...naming.neutralNaming.assignments, ...naming.assignments].some((a) => a.palette === gray.name);
  if (usesGray) for (const step of spec.primitives.steps) prim(`Color/${gray.name}/${step}`, "COLOR", gray.steps[String(step)]);
  // Tinted neutrals first, then the other palettes.
  for (const p of [...naming.neutralBuilt, ...palettes]) {
    for (const step of spec.primitives.steps) prim(`Color/${p.name}/${step}`, "COLOR", p.steps[step].hex);
  }
  for (const v of spec.primitives.sizes) prim(sizeName(v), "FLOAT", v);
  const families = [...new Set([...themes.map((t) => t.fontFamily.trim()), ...themes.map(titleFamilyOf)])];
  for (const f of families) prim(`Typography/Font-family/${f}`, "STRING", f);
  // One Primitive per style in use, across all themes, in the order first selected.
  const usedWeights = [...new Set([...textWeights.weights.flat(), ...titleWeights.weights.flat()])];
  for (const w of usedWeights) prim(`Typography/Font-weight/${w}`, "STRING", w);
  for (const o of spec.primitives.opacities) prim(`Opacity/${o}`, "FLOAT", o, ["OPACITY"]);

  // Theme (section 2). Which palette a role uses in theme i.
  const paletteFor = (role: string, i: number): string =>
    (role === "neutral" ? naming.neutralNameOf(i) : naming.paletteOf(i, role)!); // neutral: Gray or a tinted neutral
  const theme = (name: string, type: VarType, values: Record<string, Value>, scopes: string[] = [], alpha = false): void => {
    vars.push({ collection: "Theme", name, type, scopes, values, ...(alpha ? { alpha } : {}) });
  };

  const exp = spec.theme.colorExpansion;
  const neutralExtra = (name: string): void => theme(name, "COLOR", everyTheme({ alias: exp.neutralExtras[name] }));
  // Built-in roles, then custom roles (theme.customRoles): the same 13-step expansion.
  for (const role of [...Object.keys(spec.theme.colorRoles), ...customRoles]) {
    if (inactiveRoles.includes(role)) continue; // a status role the user turned off
    if (role === "neutral") neutralExtra("color/neutral/black"); // the darkest neutral comes first
    for (const step of exp.steps) {
      const name = exp.pattern.replace("{role}", role).replace("{step}", String(step));
      theme(name, "COLOR", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Color/${paletteFor(role, i)}/${step}` }])));
    }
    if (role === "neutral") neutralExtra("color/neutral/white"); // and the lightest comes last
  }

  // Alpha tokens: a composed color with two links, the color source and the Opacity Primitive.
  // The listed tokens first, then the same 15 tokens for each custom role (theme.customRoles).
  const al = spec.theme.alpha;
  const customAlpha = customRoles.flatMap((role) => al.opacities.map((o: number) => ({
    name: al.coloredNamePattern.replace("{role}", role).replace("{NN}", String(o).padStart(2, "0")),
    role,
    opacity: o,
  })));
  for (const t of [...al.tokens, ...customAlpha]) {
    if (t.role && inactiveRoles.includes(t.role)) continue;
    const values = Object.fromEntries(themeModes.map((m, i) => [
      m,
      {
        alias: t.colorSource ?? `Color/${paletteFor(t.role, i)}/${spec.theme.alpha.coloredSourceStep}`,
        opacityAlias: `Opacity/${t.opacity}`,
      },
    ]));
    theme(t.name, "COLOR", values, [], true);
  }

  for (const [name, src] of Object.entries(spec.theme.typography) as [string, string][]) {
    if (src === "input:fontFamilies") {
      theme(name, "STRING", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Typography/Font-family/${themes[i].fontFamily.trim()}` }])));
    } else if (src === "input:titleFontFamilies") {
      theme(name, "STRING", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Typography/Font-family/${titleFamilyOf(themes[i])}` }])));
    } else if (src === "input:titleFontWeights") {
      theme(name, "STRING", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Typography/Font-weight/${titleWeights.styleFor(titleWeightOf(themes[i]), i)}` }])));
    } else if (src.startsWith("auto:")) {
      // A weight slot, for example auto:title.bold: the style it uses in each theme.
      const [kind, slot] = src.slice("auto:".length).split(".");
      const chosen = kind === "title" ? titleWeights : textWeights;
      if (!chosen.created.includes(slot)) continue; // no font has this weight: the slot is not created
      theme(name, "STRING", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Typography/Font-weight/${chosen.styleFor(slot, i)}` }])));
    }
  }

  for (const [category, group] of Object.entries(spec.theme.size) as [string, any][]) {
    for (const [variant, target] of Object.entries(group.values) as [string, string][]) {
      theme(`size/${category}/${variant}`, "FLOAT", everyTheme({ alias: target }), [group.scope]);
    }
  }

  // Appearance (section 3)
  const categories = Object.keys(spec.appearance.scopesByCategory).sort((a, b) => b.length - a.length);
  const scopesFor = (name: string): string[] => {
    const rest = name.replace(/^color\//, "");
    const cat = categories.find((c) => rest.startsWith(c + "/"));
    return cat ? spec.appearance.scopesByCategory[cat] : [];
  };
  // Appearance tokens of the roles in use. A token belongs to a role when its third name segment is the
  // role (color/bg/warning/soft, color/border/warning/default) or when one of its values points to color/{role}/.
  const usesInactiveRole = (name: string): boolean => {
    const map = spec.appearance.tokens[name] as Record<string, string>;
    return inactiveRoles.some((r: string) =>
      name.split("/")[2] === r || Object.values(map).some((target) => target.startsWith(`color/${r}/`)));
  };
  // Light and Dark values of every Appearance token: the spec's list, then each custom role's
  // tokens from the appearance.customRoles template with {role} filled in.
  const appMaps = new Map<string, Record<string, string>>();
  for (const name of Object.keys(spec.appearance.tokens)) {
    if (!usesInactiveRole(name)) appMaps.set(name, spec.appearance.tokens[name]);
  }
  for (const role of customRoles) {
    for (const [tpl, map] of Object.entries(spec.appearance.customRoles.tokens) as [string, Record<string, string>][]) {
      appMaps.set(tpl.replace("{role}", role), { Light: map.Light.replace("{role}", role), Dark: map.Dark.replace("{role}", role) });
    }
  }
  const appNames = [...appMaps.keys()];

  // Every mode copies its base (Light or Dark) and applies its own canvas and text fill steps (section 5.1).
  const modeBases = appearanceModes(spec, inputs);
  // Fixed text tokens keep one value in every mode: the bolder text of one base, at that base's text fill step.
  const fixedText: Record<string, string> = spec.appearance.textFill.fixedTokens;
  const baseTextFill: Record<string, number | string> = {
    Light: canvasStepOf(inputs.lightTextFillStep ?? spec.inputs.lightTextFillStep.default),
    Dark: canvasStepOf(inputs.darkTextFillStep ?? spec.inputs.darkTextFillStep.default),
  };
  // What each token is for (appearance.descriptions). Status and custom roles share one text, with {role} filled in.
  const descriptions = new Map<string, string>(Object.entries(spec.appearance.descriptions.tokens) as [string, string][]);
  for (const role of [...spec.appearance.statusPairings.roles, ...customRoles] as string[]) {
    for (const [name, words] of Object.entries(spec.appearance.descriptions.roleTokens) as [string, string][]) {
      descriptions.set(name.replace("{role}", role), words.split("{role}").join(role));
    }
  }
  // Created in appearance.order, so a new collection lists them in that order in Figma.
  for (const name of appearanceOrder(spec, appNames)) {
    const map = appMaps.get(name)!;
    const values: Record<string, Value> = {};
    const fixedBase = fixedText[name];
    for (const m of modeBases) {
      values[m.name] = {
        alias: fixedBase
          ? `color/neutral/${baseTextFill[fixedBase]}`
          : appearanceValueFor(spec, name, map[m.base], m, customRoles),
      };
    }
    vars.push({ collection: "Appearance", name, type: "COLOR", scopes: scopesFor(name), values, description: descriptions.get(name) });
  }

  // ColorScheme (section 3.5): Material 3 roles for Android, with the same modes as Appearance.
  // A "sameAs" token copies the Appearance token's value in every mode, so the two never drift apart.
  // Its own tokens list a Light and a Dark Theme token, and may follow the dark canvas step.
  const cs = spec.colorScheme;
  const appearanceVar = new Map(vars.filter((v) => v.collection === "Appearance").map((v) => [v.name, v]));
  // {secondary} is the first custom role, {tertiary} the second; brand and danger are input roles.
  const slotRole = (r: string): string | undefined => (r in cs.slots ? customRoles[cs.slots[r]] : r);
  const fill = (text: string): string => text.replace(/\{(secondary|tertiary)\}/g, (slot) => slotRole(slot) ?? slot);
  for (const t of cs.tokens) {
    if (t.role) {
      const role = slotRole(t.role);
      if (!role || inactiveRoles.includes(role)) continue; // no such custom role, or a status role turned off
    }
    const values: Record<string, Value> = {};
    if (t.sameAs) {
      const source = appearanceVar.get(fill(t.sameAs));
      if (!source) continue; // the Appearance token is not generated
      for (const m of modeBases) values[m.name] = source.values[m.name];
    } else {
      for (const m of modeBases) {
        const own = fill(t[m.base]);
        values[m.name] = { alias: t.followsDarkCanvas && m.base === "Dark" ? limitDarkShift(shiftWithDarkCanvas(spec, own, m.canvasStep), cs.followsDarkCanvasLimit) : own };
      }
    }
    vars.push({ collection: "ColorScheme", name: t.name, type: "COLOR", scopes: cs.scopesByKind[t.kind], values, description: t.description });
  }

  const collections: Plan["collections"] = [
    { name: "Primitives", modes: [primMode] },
    { name: "Theme", modes: themeModes },
    { name: "Appearance", modes: appModes },
    { name: "ColorScheme", modes: appModes },
  ];

  // ----- 4. Structural checks (section 6.1) -----

  const byName: Record<CollectionName, Map<string, VariableDef>> = {
    Primitives: new Map(), Theme: new Map(), Appearance: new Map(), ColorScheme: new Map(),
  };
  for (const v of vars) {
    if (byName[v.collection].has(v.name)) {
      add("duplicate_name", v.collection, v.name, "", "unique name", v.name, "This name is used more than once.");
    }
    byName[v.collection].set(v.name, v);
    if (!followsGrammar(v)) {
      add("naming_grammar", v.collection, v.name, "", "naming pattern of the spec", v.name, "This name breaks the naming rules.");
    }
  }

  // Aliases point one way only: Theme -> Primitives, Appearance -> Theme, ColorScheme -> Theme.
  const targetOf: Record<CollectionName, CollectionName | null> = {
    Primitives: null, Theme: "Primitives", Appearance: "Theme", ColorScheme: "Theme",
  };
  for (const v of vars) {
    const modes = collections.find((c) => c.name === v.collection)!.modes;
    for (const m of modes) {
      const val = v.values[m];
      if (val === undefined) {
        add("missing_mandatory_token", v.collection, v.name, m, "a value", "none", `No value in mode ${m}.`);
        continue;
      }
      if (!isAlias(val)) continue;
      const target = targetOf[v.collection];
      if (!target || !byName[target].has(val.alias)) {
        add("unresolved_reference", v.collection, v.name, m, `${target ?? "no alias"}: ${val.alias}`, "not found",
          `Cannot resolve ${val.alias}.`);
      }
      // Alpha tokens: the opacity link must point to a Primitive too.
      if (val.opacityAlias !== undefined && !byName.Primitives.has(val.opacityAlias)) {
        add("unresolved_reference", v.collection, v.name, m, `Primitives: ${val.opacityAlias}`, "not found",
          `Cannot resolve ${val.opacityAlias}.`);
      }
    }
  }

  for (const name of appNames) {
    if (!byName.Appearance.has(name)) {
      add("missing_mandatory_token", "Appearance", name, "", "present", "missing", "Mandatory Appearance token is missing.");
    }
  }
  if (hasErrors()) return stop();

  // ----- 5. Contrast checks (sections 3.4 and 5.7) -----

  // Resolve an Appearance token to a HEX for one theme and one appearance.
  // Returns null when the token goes through an alpha token, which is never checked.
  const alphaDependent: string[] = spec.appearance.alphaDependentTokens;
  const resolveAppearance = (name: string, themeIdx: number, appMode: string): string | null => {
    if (alphaDependent.includes(name)) return null;
    const a = byName.Appearance.get(name)!.values[appMode] as { alias: string };
    const t = byName.Theme.get(a.alias)!;
    if (t.alpha) return null;
    return resolveTheme(t, themeIdx);
  };
  // A ColorScheme token in one theme and mode, or null when it goes through an alpha token.
  const resolveScheme = (v: VariableDef, themeIdx: number, mode: string): string | null => {
    const t = byName.Theme.get((v.values[mode] as { alias: string }).alias)!;
    return t.alpha ? null : resolveTheme(t, themeIdx);
  };
  const resolveTheme = (t: VariableDef, themeIdx: number): string => {
    const p = t.values[themeModes[themeIdx]] as { alias: string };
    return byName.Primitives.get(p.alias)!.values[primMode] as string;
  };

  // Results kept for the manifest: key "token|appearanceMode" -> results.
  const contrastByToken = new Map<string, ContrastResult[]>();
  const modeLabel = (i: number, m: string): string => (n === 1 ? m : `${themeModes[i]} / ${m}`);

  const checkPair = (fg: string, bg: string, minimum: number, check: string, i: number, m: string): void => {
    if (!byName.Appearance.has(fg) || !byName.Appearance.has(bg)) return; // a status role not in use
    const fgHex = resolveAppearance(fg, i, m);
    const bgHex = resolveAppearance(bg, i, m);
    if (!fgHex || !bgHex) return; // alpha-based: excluded (section 3.4)
    const ratio = contrast(fgHex, bgHex);
    const rounded = Math.round(ratio * 100) / 100;
    const key = `${fg}|${m}`;
    if (!contrastByToken.has(key)) contrastByToken.set(key, []);
    contrastByToken.get(key)!.push({ against: bg, theme: themeModes[i], minimum, ratio: rounded, pass: ratio >= minimum });
    if (ratio < minimum) {
      add(check, "Appearance", fg, modeLabel(i, m), `>= ${minimum}`, rounded, `Minimum contrast not met against ${bg}.`);
    }
  };

  // The spec's pairs, plus each custom role's pairs (appearance.customRoles.contrastRequired).
  // A pair with its own check (contrast_target, for button text on hover and pressed) is a warning, not an error.
  const contrastPairs: { text: string; background: string; minimum: number; check?: string }[] = [
    ...spec.appearance.contrastRequired,
    ...customRoles.flatMap((role) => spec.appearance.customRoles.contrastRequired.map((p: any) => ({
      ...p, text: p.text.replace("{role}", role), background: p.background.replace("{role}", role),
    }))),
  ];
  for (let i = 0; i < n; i++) {
    for (const m of appModes) {
      for (const pair of contrastPairs) {
        checkPair(pair.text, pair.background, pair.minimum, pair.check ?? "contrast_minimum", i, m);
      }
      const sp = spec.appearance.statusPairings;
      for (const role of [...sp.roles.filter((r: string) => !inactiveRoles.includes(r)), ...customRoles]) {
        for (const bgName of sp.backgrounds) {
          const bg = `color/bg/${role}/${bgName}`;
          checkPair(`color/text/${role}/default`, bg, sp["text"], "status_pairing", i, m);
          checkPair(`color/icon/${role}`, bg, sp["icon"], "status_pairing", i, m);
        }
        // Text on a colored background uses the role's strong color, so it is checked on all three.
        for (const [bgName, minimum] of Object.entries(sp.textStrong) as [string, number][]) {
          checkPair(`color/text/${role}/strong`, `color/bg/${role}/${bgName}`, minimum, "status_pairing", i, m);
        }
      }
    }
  }
  // ColorScheme pairs (section 3.5.1, colorScheme.contrastRequired): each Material text role on the
  // background it is drawn on, in every theme and mode. Tokens not generated are skipped.
  for (let i = 0; i < n; i++) {
    for (const m of appModes) {
      for (const pair of spec.colorScheme.contrastRequired as { text: string; background: string; minimum: number }[]) {
        const fg = byName.ColorScheme.get(pair.text);
        const bg = byName.ColorScheme.get(pair.background);
        if (!fg || !bg) continue; // no tertiary, danger turned off, ...
        const fgHex = resolveScheme(fg, i, m);
        const bgHex = resolveScheme(bg, i, m);
        if (!fgHex || !bgHex) continue; // alpha-based: excluded, as in Appearance
        const ratio = contrast(fgHex, bgHex);
        const rounded = Math.round(ratio * 100) / 100;
        const key = `${pair.text}|${m}`;
        if (!contrastByToken.has(key)) contrastByToken.set(key, []);
        contrastByToken.get(key)!.push({ against: pair.background, theme: themeModes[i], minimum: pair.minimum, ratio: rounded, pass: ratio >= pair.minimum });
        if (ratio < pair.minimum) {
          add("contrast_minimum", "ColorScheme", pair.text, modeLabel(i, m), `>= ${pair.minimum}`, rounded,
            `Minimum contrast not met against ${pair.background}.`);
        }
      }
    }
  }
  if (hasErrors()) return stop();

  // ----- 6. Token manifest (section 6.1, output 1) -----

  const manifest: ManifestEntry[] = [];
  for (const v of vars) {
    for (const [mode, value] of Object.entries(v.values)) {
      const entry: ManifestEntry = { collection: v.collection, name: v.name, type: v.type, value, scopes: v.scopes, mode };
      if (v.type === "COLOR" && !v.alpha) {
        if (v.collection === "Primitives") entry.resolved_hex = value as string;
        if (v.collection === "Theme") entry.resolved_hex = resolveTheme(v, themeModes.indexOf(mode));
        if (v.collection === "Appearance" || v.collection === "ColorScheme") {
          const perTheme = themeModes.map((_, i) => (v.collection === "Appearance" ? resolveAppearance(v.name, i, mode) : resolveScheme(v, i, mode)));
          if (perTheme.every((h) => h !== null)) {
            entry.resolved_hex = n === 1 ? perTheme[0]! : Object.fromEntries(themeModes.map((t, i) => [t, perTheme[i]!]));
          }
        }
      }
      const c = contrastByToken.get(`${v.name}|${mode}`);
      if (c) entry.contrast = c;
      manifest.push(entry);
    }
  }

  // Collections that were not chosen are built (ColorScheme copies some Appearance values) but not written.
  const written = (collection: string): boolean => !skipped.includes(collection);
  return {
    ok: true,
    collections: collections.filter((c) => written(c.name)),
    variables: vars.filter((v) => written(v.collection)),
    report,
    manifest: manifest.filter((e) => written(e.collection)),
    palettes: [...naming.neutralNaming.palettes, ...naming.palettes],
  };
}

// Appearance token names in the order of appearance.order (section 3.3): group (elevation, bg, text,
// border, icon), then sub-group in order of first appearance in appearance.tokens, then emphasis
// (bolder ... softest), then tokens without an emphasis in appearance.tokens order. A token directly under
// its group (color/icon/danger) is a sub-group of its own, so the list alone sets its place. A token nested
// under another token (canvas/deep under canvas) stays in that token's sub-group, so they are listed together.
// Names that the spec does not know (added by hand in Figma) keep their relative order after the known
// ones of their sub-group.
export function appearanceOrder(spec: Spec, names: string[]): string[] {
  const { categories, emphasis } = spec.appearance.order as { categories: string[]; emphasis: string[] };
  const specNames = Object.keys(spec.appearance.tokens);
  const reference = [...specNames, ...names.filter((n) => !specNames.includes(n))];
  const pos = new Map(reference.map((n, i) => [n, i]));
  const up = (n: string): string => n.split("/").slice(0, -1).join("/");
  // A token directly under its group (color/icon/danger) is a sub-group of its own. Every other token belongs to
  // its Figma group (color/text/default with color/text/subtle), or to the token it is nested under.
  const subGroupOf = (n: string): string => {
    if (n.split("/").length <= 3) return n;
    return pos.has(up(n)) ? subGroupOf(up(n)) : up(n);
  };
  const firstOfSubGroup = new Map<string, number>();
  for (const n of reference) if (!firstOfSubGroup.has(subGroupOf(n))) firstOfSubGroup.set(subGroupOf(n), pos.get(n)!);
  const rank = (list: string[], x: string): number => (list.includes(x) ? list.indexOf(x) : list.length);
  const key = (n: string): number[] => {
    const parts = n.split("/");
    // A sub-group's own token comes before the tokens nested under it.
    const own = subGroupOf(n) === n ? -1 : rank(emphasis, parts[parts.length - 1]);
    return [rank(categories, parts[1]), firstOfSubGroup.get(subGroupOf(n))!, own, pos.get(n)!];
  };
  const keys = new Map(names.map((n) => [n, key(n)]));
  return [...names].sort((a, b) => {
    const ka = keys.get(a)!, kb = keys.get(b)!;
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  });
}

// Section 3.2, appearance.renamedTokens: old name -> new name for the Appearance tokens that were renamed,
// limited to the old names that are in the file and whose new name is not. Changes nothing.
export function appearanceRenames(spec: Spec, customRoles: string[], namesInFile: string[]): Record<string, string> {
  const rule = spec.appearance.renamedTokens;
  const all: Record<string, string> = { ...rule.tokens };
  for (const role of customRoles) {
    for (const [from, to] of Object.entries(rule.customRoleTokens) as [string, string][]) all[from.replace("{role}", role)] = to.replace("{role}", role);
  }
  const inFile = new Set(namesInFile);
  return Object.fromEntries(Object.entries(all).filter(([from, to]) => inFile.has(from) && !inFile.has(to)));
}

// Section 2.2, theme.renamedTokens: the same for Theme tokens.
export function themeRenames(spec: Spec, namesInFile: string[]): Record<string, string> {
  const inFile = new Set(namesInFile);
  return Object.fromEntries((Object.entries(spec.theme.renamedTokens.tokens) as [string, string][]).filter(([from, to]) => inFile.has(from) && !inFile.has(to)));
}

// Theme mode names: the user's name for each theme, or the default names in tokens.json
// (collections.Theme) when a name is missing or empty.
export function themeModeNames(spec: Spec, n: number, names: string[] = []): string[] {
  const t = spec.collections.Theme;
  const wanted = Array.from({ length: n }, (_, i) => names[i]);
  return fillDefaultNames(wanted, (i) => (i === 0 ? t.firstModeName : t.customModeName));
}

// Names of the extra appearances: the user's names, or the default names (section 5.1).
export function extraAppearanceNames(spec: Spec, extras: AppearanceInput[]): string[] {
  return fillDefaultNames(extras.map((a) => a?.name), () => spec.inputs.extraAppearances.defaultName);
}

// Fills every empty name with its default, followed by the lowest number that is free ("Custom theme",
// "Custom theme 2", ...). Names the user typed are never changed, and keep their number free of defaults.
function fillDefaultNames(names: (string | undefined)[], defaultOf: (i: number) => string): string[] {
  const used = new Set(names.map((x) => x?.trim()).filter(Boolean));
  return names.map((x, i) => {
    const typed = x?.trim();
    if (typed) return typed;
    const base = defaultOf(i);
    let name = base;
    for (let k = 2; used.has(name); k++) name = `${base} ${k}`;
    used.add(name);
    return name;
  });
}

// Naming grammar per collection (sections 1, 2 and 3.2).
function followsGrammar(v: VariableDef): boolean {
  const parts = v.name.split("/");
  if (parts.some((p) => p.length === 0 || p.trim() !== p)) return false;
  if (v.collection === "Primitives") return ["Color", "Size", "Typography", "Opacity"].includes(parts[0]);
  const lower = parts.every((p) => /^[a-z0-9-]+$/.test(p));
  if (v.collection === "Theme") return lower && ["color", "typography", "size"].includes(parts[0]);
  // ColorScheme: one Compose name in lowerCamelCase, such as onPrimaryContainer.
  if (v.collection === "ColorScheme") return parts.length === 1 && /^[a-z][A-Za-z]*$/.test(parts[0]);
  return lower && parts[0] === "color" && ["elevation", "bg", "text", "border", "icon"].includes(parts[1]);
}
