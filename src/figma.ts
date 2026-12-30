// Figma side of the plugin: its entry point. Only this file and the *-figma.ts files use the Figma API.
// It shows the form (ui.html), asks src/foundations.ts for a plan, and writes the plan into the open file.
// Implements foundations-spec.md sections 5.8 and 6.3. It never deletes variables or modes.

import spec from "../spec/tokens.json";
import { buildPlan, hueOnlyShifts, namePalettes, appearanceRenames, themeRenames } from "./foundations.ts";
import type { CollectionName, Inputs, Plan, ReportEntry, Value, VariableDef } from "./foundations.ts";
import { appearancePreviews, brandStar } from "./previews.ts";
import { fontPreviewLines } from "./font-preview.ts";
import { drawFontPreview } from "./font-preview-figma.ts";
import { chosenPlatforms, skippedCollections, tableSourceAfterWrite } from "./selection.ts";
import { fileHasTokens, inputsToShow, readSavedInputs } from "./saved-inputs.ts";
import { clampWindowSize, WINDOW_SIZE } from "./window-size.ts";
import { buildTables } from "./tables.ts";
import { appearanceKotlinFiles, buildAppearanceExport, buildColorSchemeExport, exportFiles, kotlinFiles } from "./export.ts";
import type { ExportOptions } from "./export.ts";
import type { TableSource } from "./tables.ts";
import { drawColorTables } from "./tables-figma.ts";
import { buildTextStyles, findOrphanTextStyles } from "./text-styles.ts";
import { writeTextStyles } from "./text-styles-figma.ts";
import { drawTextStyleTables } from "./text-style-tables-figma.ts";
import { drawShowcase } from "./showcase-figma.ts";
import { readChoices } from "./components.ts";
import type { ComponentChoices } from "./components.ts";
import { writeComponents } from "./components-figma.ts";
import type { TextStyleSummary } from "./text-styles-figma.ts";
import { buildColorMaps } from "./color-maps.ts";
import { checkRenames, addMissingModes, nameModes, OUR_COLLECTIONS, findOrphanModes, matchModes } from "./modes-figma.ts";
import type { ModeMatch } from "./modes-figma.ts";
import { plannedPaletteRenames, renamePalettes, storePaletteSources } from "./palettes-figma.ts";

// What happened during a write, shown to the user next to the validation report.
// updated = an existing variable had at least one value or its scopes changed; unchanged = nothing to write.
type WriteSummary = { created: number; updated: number; unchanged: number; problems: string[]; renamed: string[]; tablesPage?: string; textStyles?: TextStyleSummary; textTablesPage?: string; showcasePage?: string };

// Where the form's settings are saved: in the file, so each file keeps its own (section 6.3).
const FILE_INPUTS = "form-inputs";
// Earlier versions kept one copy per user, in every file. It is only read now, for files they generated.
const OLDER_STORAGE_KEY = "last-inputs";

// What was last chosen on the Components page, saved in the file too (components-spec.md).
const FILE_COMPONENTS = "component-choices";

// Light or dark window: this person's choice, in every file.
const UI_MODE_KEY = "ui-mode";

// The size of the window: this person's choice too.
const WINDOW_SIZE_KEY = "window-size";

figma.showUI(__html__, { width: WINDOW_SIZE.defaultWidth, height: WINDOW_SIZE.defaultHeight });
figma.clientStorage.getAsync(WINDOW_SIZE_KEY).then((size) => {
  if (!size) return;
  const { width, height } = clampWindowSize(size.width, size.height);
  figma.ui.resize(width, height);
});
figma.clientStorage.getAsync(UI_MODE_KEY).then((mode) => {
  if (mode) figma.ui.postMessage({ type: "ui-mode", mode });
});

// The font families installed in Figma, with their non-italic styles (for the font lists and the weights).
let fontStyles: Record<string, string[]> | null = null;
async function loadFontStyles(): Promise<Record<string, string[]>> {
  if (fontStyles) return fontStyles;
  const styles: Record<string, string[]> = {};
  for (const f of await figma.listAvailableFontsAsync()) {
    if (/italic|oblique/i.test(f.fontName.style)) continue;
    (styles[f.fontName.family] ??= []).push(f.fontName.style);
  }
  fontStyles = styles;
  return styles;
}

// The settings the form opens with: this file's, or the defaults when the file has no tokens (section 6.3).
async function settingsForThisFile(): Promise<{ inputs: Inputs | null; hasTokens: boolean }> {
  const variables = await figma.variables.getLocalVariablesAsync();
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const nameOf = new Map(collections.map((c) => [c.id, c.name]));
  const hasTokens = fileHasTokens(variables.map((v) => nameOf.get(v.variableCollectionId)));
  const older = (await figma.clientStorage.getAsync(OLDER_STORAGE_KEY)) ?? null;
  return { inputs: inputsToShow(hasTokens, readSavedInputs(figma.root.getPluginData(FILE_INPUTS)), older), hasTokens };
}

// Send the fonts and the settings to the form, so the user does not have to type them again.
(async () => {
  const { inputs: saved, hasTokens } = await settingsForThisFile();
  // Values from spec/tokens.json that the form shows, so the form never holds its own copy.
  const ui = {
    gray: spec.primitives.neutralPalette.steps, // swatches of the canvas dropdowns
    lightSteps: spec.inputs.lightCanvasStep.allowed,
    darkSteps: spec.inputs.darkCanvasStep.allowed,
    darkDefault: spec.inputs.darkCanvasStep.default,
    lightFillSteps: spec.inputs.lightTextFillStep.allowed,
    darkFillSteps: spec.inputs.darkTextFillStep.allowed,
    lightFillDefault: spec.inputs.lightTextFillStep.default,
    darkFillDefault: spec.inputs.darkTextFillStep.default,
    steps: [...spec.primitives.steps].sort((a, b) => a - b), // palette steps, lightest first
    hueShift: spec.primitives.hueShift, // where the hue knobs start, and how far they go
    titleWeights: { allowed: spec.inputs.titleFontWeights.allowed, default: spec.inputs.titleFontWeights.default, fallback: spec.textStyles.weightFallback },
    maxThemes: spec.inputs.numberOfThemes.maximum,
    firstThemeName: spec.collections.Theme.firstModeName, // default names
    customThemeName: spec.collections.Theme.customModeName,
    customAppearanceName: spec.inputs.extraAppearances.defaultName,
    components: { groups: spec.components.groups, options: spec.components.options }, // the Components page
  };
  figma.ui.postMessage({ type: "saved-inputs", inputs: saved ?? null, hasTokens, componentChoices: savedComponentChoices(), fonts: await loadFontStyles(), ui });
})().catch((e) => {
  // The window stays hidden until these settings arrive, so without them there is nothing to show.
  figma.closePlugin(`Tokenseed could not read this file: ${e instanceof Error ? e.message : String(e)}`);
});

figma.ui.onmessage = async (msg: {
  type: string; inputs: Inputs; write: boolean; options: ExportChoice; mode: string; width: number; height: number;
  id: string; fontFamily: string; titleFontFamily: string; titleWeight?: string; choices: ComponentChoices;
}) => {
  // While the resize handle is dragged, the window follows it. The size is remembered when it is released.
  if (msg.type === "resize" || msg.type === "resize-end") {
    const { width, height } = clampWindowSize(msg.width, msg.height);
    figma.ui.resize(width, height);
    if (msg.type === "resize-end") await figma.clientStorage.setAsync(WINDOW_SIZE_KEY, { width, height });
    return;
  }
  if (msg.type === "ui-mode") return figma.clientStorage.setAsync(UI_MODE_KEY, msg.mode);
  if (msg.type === "tables") return updateTablesOnly();
  if (msg.type === "export") return exportTokens(msg.options);
  if (msg.type === "components") return makeComponents(msg.choices);
  if (msg.type === "names") return previewNames(msg.inputs);
  if (msg.type === "font-preview") {
    // The id goes back with the answer, so the window knows which theme and which choice it belongs to.
    const lines = fontPreviewLines(spec, msg, await loadFontStyles());
    const drawings = await Promise.all(lines.map(async (l) => ({
      kind: l.kind, family: l.family, text: l.text, svg: await drawFontPreview(l).catch(() => null),
    })));
    return figma.ui.postMessage({ type: "font-preview-result", id: msg.id, lines: drawings });
  }
  if (msg.type !== "run") return;
  try {
    // The plan chooses the font weights from the styles each font has (section 5.1).
    const fonts = await loadFontStyles();
    const inputs: Inputs = {
      ...msg.inputs,
      themes: (msg.inputs.themes ?? []).map((t) => ({
        ...t, availableWeights: fonts[t.fontFamily?.trim()], availableTitleWeights: fonts[t.titleFontFamily?.trim() ?? ""],
      })),
    };
    const plan = buildPlan(spec, inputs);
    const existing = await figma.variables.getLocalVariablesAsync();
    const collections = await figma.variables.getLocalVariableCollectionsAsync();

    // Orphans are only meaningful when there is a manifest to compare against.
    const report: ReportEntry[] = [...plan.report];
    let modes: ModeMatch[] = [];
    // Palettes whose name changed are renamed in place (section 1.1.8), so they are not orphans.
    let renames: Record<string, string> = {};
    // Appearance tokens with a new name in this version are renamed in place too (section 3.2).
    let tokenRenames: Record<string, string> = {};
    let themeTokenRenames: Record<string, string> = {}; // the same for Theme tokens (section 2.2)
    // Collections the user did not choose (section 5.1): not written, and what the file holds in them is left alone,
    // so their variables and modes are not orphans and their tokens are not renamed.
    const skipped: string[] = skippedCollections(spec, inputs);
    const inChosenCollection = (r: ReportEntry): boolean => !skipped.includes(r.collection);
    // The text styles this plan asks for, for the chosen platforms only (section 6.1.3). Nothing is written yet.
    const textStyles = plan.ok ? buildTextStyles(spec, plan, chosenPlatforms(spec, inputs)) : { styles: [], report: [] };
    if (plan.ok) {
      modes = matchModes(plan, inputs, collections);
      renames = plannedPaletteRenames(plan, existing, collections);
      themeTokenRenames = themeRenames(spec, variablesIn("Theme", existing, collections).map((v) => v.name));
      if (!skipped.includes("Appearance")) {
        tokenRenames = appearanceRenames(spec, inputs.customRoles ?? [], variablesIn("Appearance", existing, collections).map((v) => v.name));
      }
      const renamed = (name: string) => Object.keys(renames).some((old) => name.startsWith(`Color/${old}/`));
      report.push(
        ...findOrphans(plan, existing, collections).filter((r) => inChosenCollection(r)
          && !(r.collection === "Primitives" && renamed(r.token))
          && !(r.collection === "Theme" && r.token in themeTokenRenames)
          && !(r.collection === "Appearance" && r.token in tokenRenames)),
        ...findOrphanModes(modes, collections).filter(inChosenCollection),
        ...textStyles.report,
        ...findOrphanTextStyles(spec, (await figma.getLocalTextStylesAsync()).map((s) => s.name)),
      );
    }

    let summary: WriteSummary | null = null;
    if (plan.ok && msg.write) {
      checkRenames(modes, collections); // stops before anything is written
      // Collections and modes come first: Figma may refuse a mode, and then nothing has changed yet.
      const ready = addMissingModes(modes, collections, (name) => figma.variables.createVariableCollection(name));
      const renamedPalettes = renamePalettes(renames, existing, collections);
      const renamedTokens = [
        ...renameTokens("Theme", themeTokenRenames, existing, collections),
        ...renameTokens("Appearance", tokenRenames, existing, collections),
      ];
      summary = writePlan(plan, existing, ready.collections, ready.modes);
      summary.renamed = [...renamedPalettes, ...renamedTokens];
      await storePaletteSources(plan);
      // The variables are already written, so a problem with a text style is reported but does not undo anything.
      try {
        summary.textStyles = await writeTextStyles(textStyles.styles);
        summary.problems.push(...summary.textStyles.problems);
      } catch (e) {
        summary.problems.push(`Text styles were not written: ${e instanceof Error ? e.message : String(e)}`);
      }
      // Redraw the color tables on the "Color tokens" page. A collection that was not chosen is read from the file,
      // so its table shows it as the file holds it. The variables are already written,
      // so a drawing problem is reported but does not undo anything.
      try {
        const source = skipped.length ? tableSourceAfterWrite(plan, await readLiveVariables(), skipped) : plan;
        summary.tablesPage = (await drawColorTables(buildTables(spec, source), buildColorMaps(source))).page;
      } catch (e) {
        summary.problems.push(`Color tables were not drawn: ${e instanceof Error ? e.message : String(e)}`);
      }
      const textTables = await drawTextTables();
      summary.textTablesPage = textTables.page;
      summary.problems.push(...textTables.problems);
      const showcase = await drawShowcaseSafely();
      summary.showcasePage = showcase.page;
      summary.problems.push(...showcase.problems);
      // A missing font is reported by both the text styles and their tables: list each problem once.
      summary.problems = [...new Set(summary.problems)];
      figma.root.setPluginData(FILE_INPUTS, JSON.stringify(msg.inputs)); // the variables are written, so keep these settings
    }

    figma.ui.postMessage({
      type: "result",
      ok: plan.ok,
      wrote: summary !== null,
      summary,
      report,
      manifest: plan.manifest,
      collections: plan.collections,
      variables: plan.variables,
    });
    if (summary) figma.notify(`Variables: ${summary.created} created, ${summary.updated} updated, ${summary.unchanged} unchanged.`);
  } catch (e) {
    sendFailure("run", e);
  }
};

// Tells the window that an action failed, and which one, so the message appears next to its own buttons.
function sendFailure(action: "run" | "tables" | "export" | "components", e: unknown): void {
  figma.ui.postMessage({ type: "failure", action, message: e instanceof Error ? e.message : String(e) });
}

// While the user picks colors, the form asks which ones would make a palette that looks almost the
// same as another one (similar_palette), which status or custom colors have a hue close to the brand
// (close_to_brand), and which get a palette that looks quite different from the color picked
// (hue_only_shift), so it can show a notice next to them.
// It also gets every color's palette, shown next to the color as a strip of 13 steps. Writes nothing.
function previewNames(inputs: Inputs): void {
  try {
    const naming = namePalettes(spec, inputs);
    const built = naming.build();
    const notes = [...naming.closeToBrand, ...naming.similar].map((s) => ({ theme: s.theme, role: s.role, note: s.note }));
    for (const h of hueOnlyShifts(naming, built)) {
      notes.push({ theme: h.theme, role: h.role, note: `Only the hue of this color is used. Its palette will be closer to ${h.stepHex} (step ${h.step}).` });
    }
    // The palette each color will get, as HEX values from the lightest step to the darkest.
    // These are the same palettes "Generate tokens" writes. A color with no hue uses the Gray palette.
    const steps = [...spec.primitives.steps].sort((a, b) => a - b);
    const gray = spec.primitives.neutralPalette.steps as Record<string, string>;
    const palettes = naming.colors.map((c) => {
      const p = built.find((x) => x.name === naming.paletteOf(c.theme, c.role));
      const hexes = steps.map((s) => (p ? p.steps[s].hex : gray[String(s)]));
      // The star on the step that holds the brand HEX. A color with no hue (Gray palette) gets none.
      const star = p ? brandStar(p.anchor, Object.fromEntries(steps.map((s, i) => [s, hexes[i]]))) : null;
      return { theme: c.theme, role: c.role, hexes, star, hasHue: !!p }; // hasHue: false has nothing for the hue shift to move
    });
    // Each theme's neutral: Color/Gray, or its tinted neutral (section 1.1.9).
    for (let i = 0; i < (inputs.themes ?? []).length; i++) {
      const neutral = naming.neutralStepsOf(i);
      palettes.push({ theme: i, role: "neutral", hexes: steps.map((s) => neutral[s]), star: null, hasHue: false });
    }
    // The real colors of each appearance card, from the first theme. A brand with no hue uses Gray.
    const brandName = naming.paletteOf(0, "brand");
    const brandPalette = built.find((x) => x.name === brandName);
    const brandSteps: Record<string, string> = Object.fromEntries(steps.map((s) => [s, brandPalette ? brandPalette.steps[s].hex : gray[String(s)]]));
    const previews = appearancePreviews(spec, inputs, naming.neutralStepsOf(0) as unknown as Record<string, string>, brandSteps);
    figma.ui.postMessage({ type: "names-result", similar: notes, palettes, previews });
  } catch {
    figma.ui.postMessage({ type: "names-result", similar: [], palettes: [], previews: [] });
  }
}

// Draws the text style tables. What came before them is already done, so a problem here is reported but undoes nothing.
async function drawTextTables(): Promise<{ page?: string; problems: string[] }> {
  try {
    const drawn = await drawTextStyleTables(spec);
    return { page: drawn?.page, problems: drawn?.problems ?? [] };
  } catch (e) {
    return { problems: [`Text style tables were not drawn: ${e instanceof Error ? e.message : String(e)}`] };
  }
}

// Draws the components showcase (section 6.1.4). What came before it is already done, so a problem here is
// reported but undoes nothing.
async function drawShowcaseSafely(): Promise<{ page?: string; problems: string[] }> {
  try {
    const drawn = await drawShowcase(spec);
    return { page: drawn?.page || undefined, problems: drawn?.problems ?? [] };
  } catch (e) {
    return { problems: [`The components showcase was not drawn: ${e instanceof Error ? e.message : String(e)}`] };
  }
}

// "Update tables only": redraws the color and text style tables from the file as it is now,
// including changes made by hand in Figma. Reads variables and text styles only; never changes them.
async function updateTablesOnly(): Promise<void> {
  try {
    const source = await readLiveVariables();
    const names = source.collections.map((c) => c.name);
    const missing = ["Primitives", "Theme", "Appearance", "ColorScheme"].filter((n) => !names.includes(n as CollectionName));
    if (names.length === 0) {
      sendFailure("tables", new Error("No Primitives, Theme or Appearance collection in this file. Generate tokens first."));
      return;
    }
    const result = await drawColorTables(buildTables(spec, source), buildColorMaps(source));
    const textTables = await drawTextTables();
    const showcase = await drawShowcaseSafely();
    const problems = [...new Set([...textTables.problems, ...showcase.problems])];
    figma.ui.postMessage({ type: "tables-result", page: result.page, tables: result.tables, missing, textTables: textTables.page, showcase: showcase.page, problems });
    figma.notify("Tables updated.");
  } catch (e) {
    sendFailure("tables", e);
  }
}

// The Components page's saved choices, made safe. With none saved: every component, and the default look.
function savedComponentChoices(): ComponentChoices {
  try {
    return readChoices(spec, JSON.parse(figma.root.getPluginData(FILE_COMPONENTS) || "null"));
  } catch {
    return readChoices(spec, null); // saved text that cannot be read
  }
}

// "Generate components": makes or updates the chosen Figma components (components-spec.md) from the variables and
// text styles in the file. It changes neither of them.
async function makeComponents(raw: ComponentChoices): Promise<void> {
  try {
    const choices = readChoices(spec, raw);
    const result = await writeComponents(spec, choices);
    if (result.created + result.updated > 0) {
      figma.root.setPluginData(FILE_COMPONENTS, JSON.stringify(choices));
      figma.notify(`Components: ${result.created} created, ${result.updated} updated.`);
    }
    figma.ui.postMessage({ type: "components-result", ...result });
  } catch (e) {
    sendFailure("components", e);
  }
}

// What the form's Export panel asks for. collection: Appearance tokens, or ColorScheme tokens for Android.
// format applies to ColorScheme only: JSON, or Kotlin for Jetpack Compose (in kotlinPackage).
// split: "all" for one file with every theme, "perTheme" for one file per theme.
type ExportChoice = ExportOptions & {
  split?: "all" | "perTheme"; collection?: "appearance" | "colorScheme"; format?: "json" | "kotlin"; kotlinPackage?: string;
};

// "Export for developers": tokens as HEX, per theme and appearance, read from the variables as they are
// now in the file. Reads only; never changes anything.
async function exportTokens(options: ExportChoice): Promise<void> {
  try {
    const source = await readLiveVariables(true);
    const split = options.split ?? "all";
    if (options.collection === "colorScheme") {
      const exp = buildColorSchemeExport(source);
      const ok = Object.keys(exp.data.themes).length > 0;
      if (options.format === "kotlin") {
        const roles = (spec.colorScheme.tokens as { name: string }[]).map((t) => t.name);
        const k = ok ? kotlinFiles(exp, split, options.kotlinPackage ?? "", roles) : { files: [], problems: [] };
        figma.ui.postMessage({ type: "export-result", data: exp.data, files: k.files, problems: [...exp.problems, ...k.problems] });
      } else {
        const files = ok ? exportFiles(exp.data, split, "colorscheme-tokens") : [];
        figma.ui.postMessage({ type: "export-result", data: exp.data, files, problems: exp.problems });
      }
      return;
    }
    // Kotlin property names are camelCase, whatever naming the window shows (section 6.1.2).
    const kotlin = options.format === "kotlin";
    const { data, problems } = buildAppearanceExport(source, kotlin ? { ...options, naming: "camel" } : options);
    const ok = Object.keys(data.themes).length > 0;
    if (kotlin) {
      const k = ok ? appearanceKotlinFiles(data, split, options.kotlinPackage ?? "") : { files: [], problems: [] };
      figma.ui.postMessage({ type: "export-result", data, files: k.files, problems: [...problems, ...k.problems] });
      return;
    }
    const files = ok ? exportFiles(data, split) : [];
    figma.ui.postMessage({ type: "export-result", data, files, problems });
  } catch (e) {
    sendFailure("export", e);
  }
}

// Reads the Primitives, Theme, Appearance and ColorScheme collections into the shape src/tables.ts expects.
// Values become alias names ({ alias: "Color/Violet/500" }) or HEX strings, keyed by mode name.
// keepAlpha adds two alpha digits to colors typed in by hand that are not fully opaque (for the export;
// the tables use six-digit HEX).
async function readLiveVariables(keepAlpha = false): Promise<TableSource> {
  const wanted: CollectionName[] = ["Primitives", "Theme", "Appearance", "ColorScheme"];
  const cols = (await figma.variables.getLocalVariableCollectionsAsync()).filter((c) => wanted.includes(c.name as CollectionName));
  const all = await figma.variables.getLocalVariablesAsync();
  const nameById = new Map(all.map((v) => [v.id, v.name]));
  const variables: VariableDef[] = [];
  for (const col of cols) {
    for (const v of all.filter((x) => x.variableCollectionId === col.id)) {
      if (v.resolvedType !== "COLOR" && v.resolvedType !== "FLOAT" && v.resolvedType !== "STRING") continue;
      const values: Record<string, Value> = {};
      for (const m of col.modes) {
        const val = v.valuesByMode[m.modeId];
        if (val && typeof val === "object" && "type" in val && val.type === "VARIABLE_ALIAS") {
          values[m.name] = { alias: nameById.get(val.id) ?? "(library variable)" };
        } else if (val && typeof val === "object" && "color" in val && "opacity" in val) {
          // Composed color (alpha tokens): keep both links, by name.
          const c = val.color, o = val.opacity;
          const colorName = typeof c === "object" && "type" in c ? nameById.get(c.id) ?? "(library variable)" : rgbaToHex(c as RGBA, keepAlpha);
          const opacityName = typeof o === "object" ? nameById.get(o.id) : undefined;
          values[m.name] = { alias: colorName, ...(opacityName ? { opacityAlias: opacityName } : {}) };
        } else if (val && typeof val === "object" && "r" in val) {
          values[m.name] = rgbaToHex(val as RGBA, keepAlpha);
        } else if (typeof val === "number" || typeof val === "string") {
          values[m.name] = val;
        }
      }
      variables.push({ collection: col.name as CollectionName, name: v.name, type: v.resolvedType, scopes: [...v.scopes], values });
    }
  }
  // Keep the order Primitives, Theme, Appearance, ColorScheme.
  const collections = wanted.flatMap((name) => {
    const c = cols.find((x) => x.name === name);
    return c ? [{ name, modes: c.modes.map((m) => m.name) }] : [];
  });
  return { collections, variables };
}

function rgbaToHex(c: RGBA, keepAlpha = false): string {
  const channels = keepAlpha && c.a !== undefined && c.a < 1 ? [c.r, c.g, c.b, c.a] : [c.r, c.g, c.b];
  return "#" + channels.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}

// The variables of one collection.
function variablesIn(collection: string, existing: Variable[], collections: VariableCollection[]): Variable[] {
  const id = collections.find((c) => c.name === collection)?.id;
  return existing.filter((v) => v.variableCollectionId === id);
}

// Renames the variables of one collection in place (old name -> new name), so layers that use them keep working.
// Returns one line per renamed variable.
function renameTokens(collection: string, renames: Record<string, string>, existing: Variable[], collections: VariableCollection[]): string[] {
  const done: string[] = [];
  for (const v of variablesIn(collection, existing, collections)) {
    const to = renames[v.name];
    if (!to) continue;
    done.push(`${collection} token ${v.name} was renamed to ${to}.`);
    v.name = to;
  }
  return done;
}

// Every variable of the plugin's own collections that is not in the plan is reported, and left alone.
// Variables in the user's other collections are none of the plugin's business, so they are not listed.
function findOrphans(plan: Plan, existing: Variable[], collections: VariableCollection[]): ReportEntry[] {
  const planned = new Set(plan.variables.map((v) => `${v.collection}|${v.name}`));
  const nameOf = new Map(collections.map((c) => [c.id, c.name]));
  return existing
    .filter((v) => OUR_COLLECTIONS.includes(nameOf.get(v.variableCollectionId) ?? ""))
    .filter((v) => !planned.has(`${nameOf.get(v.variableCollectionId)}|${v.name}`))
    .map((v) => ({
      check: "orphan_variable",
      severity: "warning" as const,
      collection: nameOf.get(v.variableCollectionId) ?? "",
      token: v.name,
      mode: "",
      expected: "in manifest",
      actual: "not in manifest",
      message: "Not part of the tokens these settings make. Left untouched; the plugin never deletes variables.",
    }));
}

// Section 6.3 implementation steps 2 to 6. existing and allCollections are the file's variables and
// collections, read once before writing. Only values and scopes that differ are written, so a re-run
// with the same inputs changes nothing in the file.
function writePlan(plan: Plan, existing: Variable[], allCollections: VariableCollection[], modes: ModeMatch[]): WriteSummary {
  const summary: WriteSummary = { created: 0, updated: 0, unchanged: 0, problems: [], renamed: [] };

  // Step 2: each collection and its modes, already added by addMissingModes. Modes get their final names here.
  const collectionOf = new Map<string, VariableCollection>();
  const modeIds = new Map<string, Record<string, string>>(); // collection name -> mode name -> mode id
  for (const c of plan.collections) {
    const col = allCollections.find((x) => x.name === c.name)!;
    collectionOf.set(c.name, col);
    modeIds.set(c.name, nameModes(col, modes.filter((m) => m.collection === c.name)));
  }

  // Index existing variables by collection and name, so nothing is created twice.
  const nameOfCollection = new Map([...collectionOf.values()].map((c) => [c.id, c.name]));
  const byKey = new Map<string, Variable>();
  for (const v of existing) {
    const col = nameOfCollection.get(v.variableCollectionId);
    if (col) byKey.set(`${col}|${v.name}`, v);
  }

  // Steps 3 to 7: the plan is already ordered Primitives, Theme (with alpha), Appearance, ColorScheme,
  // so every alias target exists before it is referenced.
  for (const def of plan.variables) {
    const key = `${def.collection}|${def.name}`;
    let variable = byKey.get(key);
    if (variable && variable.resolvedType !== def.type) {
      summary.problems.push(`${key}: exists as ${variable.resolvedType}, expected ${def.type}. Not changed.`);
      continue;
    }
    const isNew = !variable;
    if (!variable) {
      variable = figma.variables.createVariable(def.name, collectionOf.get(def.collection)!, def.type);
      byKey.set(key, variable);
    }

    let changed = false;
    if (!sameScopes(variable.scopes, def.scopes)) {
      variable.scopes = def.scopes as VariableScope[];
      changed = true;
    }

    // Only tokens with a description in the spec get one; others keep whatever the file has.
    if (def.description !== undefined && variable.description !== def.description) {
      variable.description = def.description;
      changed = true;
    }

    const modes = modeIds.get(def.collection)!;
    for (const [modeName, value] of Object.entries(def.values)) {
      const modeId = modes[modeName];
      const figmaValue = toFigmaValue(def, value, byKey);
      if (figmaValue === null) {
        summary.problems.push(`${key} (${modeName}): alias target not found.`);
        continue;
      }
      if (isNew || !sameValue(variable.valuesByMode[modeId], figmaValue)) {
        variable.setValueForMode(modeId, figmaValue);
        changed = true;
      }
    }

    if (isNew) summary.created++;
    else if (changed) summary.updated++;
    else summary.unchanged++;
  }
  return summary;
}

function sameScopes(current: VariableScope[], wanted: string[]): boolean {
  return current.length === wanted.length && wanted.every((s) => current.includes(s as VariableScope));
}

// True when Figma already stores this value: the same alias, the same two links (alpha tokens),
// the same color (compared as 8-bit channels, as stored in HEX), or the same number or text.
function sameValue(current: VariableValue | undefined, wanted: VariableValue): boolean {
  if (current === undefined) return false;
  if (typeof wanted !== "object" || wanted === null) return current === wanted;
  if (typeof current !== "object" || current === null) return false;
  const isAliasValue = (v: object): v is VariableAlias => "type" in v && (v as VariableAlias).type === "VARIABLE_ALIAS";
  if (isAliasValue(wanted)) return isAliasValue(current) && current.id === wanted.id;
  if ("opacity" in wanted) {
    if (!("opacity" in current) || !("color" in current)) return false;
    const w = wanted as { color: VariableAlias; opacity: VariableAlias };
    const c = current as { color: VariableValue; opacity: VariableValue };
    return sameValue(c.color, w.color) && sameValue(c.opacity, w.opacity);
  }
  if ("r" in wanted && "r" in current) {
    const byte = (x: number): number => Math.round(x * 255);
    const w = wanted as RGBA, c = current as RGBA;
    return byte(c.r) === byte(w.r) && byte(c.g) === byte(w.g) && byte(c.b) === byte(w.b) && byte(c.a ?? 1) === byte(w.a ?? 1);
  }
  return false;
}

// Converts a plan value into what Figma stores: an alias, a composed color (alias + opacity alias),
// an RGBA color, a number, or a string.
function toFigmaValue(def: VariableDef, value: Value, byKey: Map<string, Variable>): VariableValue | null {
  if (typeof value === "object") {
    // Theme aliases point to Primitives; Appearance and ColorScheme aliases point to Theme (sections 2, 3, 3.5).
    const target = def.collection === "Appearance" || def.collection === "ColorScheme" ? "Theme" : "Primitives";
    const v = byKey.get(`${target}|${value.alias}`);
    if (!v) return null;
    if (value.opacityAlias === undefined) return figma.variables.createVariableAlias(v);
    // Alpha tokens: color link plus opacity link, both to Primitives (section 2.1).
    const op = byKey.get(`Primitives|${value.opacityAlias}`);
    if (!op) return null;
    return { color: figma.variables.createVariableAlias(v), opacity: figma.variables.createVariableAlias(op) };
  }
  if (def.type === "COLOR") return hexToRgba(value as string);
  return value;
}

function hexToRgba(hex: string): RGBA {
  return {
    r: parseInt(hex.slice(1, 3), 16) / 255,
    g: parseInt(hex.slice(3, 5), 16) / 255,
    b: parseInt(hex.slice(5, 7), 16) / 255,
    a: 1,
  };
}
