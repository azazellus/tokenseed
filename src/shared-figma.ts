// What the files that draw or write in Figma share: replacing the plugin's own drawings on a page, the building
// blocks and the look of the tables, loading fonts, colors as HEX, and the text of an error.
// Figma-specific. It never deletes variables or styles, and removes only drawings the plugin made itself.

import { hexToRgb255 } from "./color.ts";
import type { ShadowLayer } from "./components.ts";

// The message of anything that was thrown, for a report or the window.
export const errorText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

// ---------- Drawings on a page of the plugin ----------

// One drawing: makes a frame on the page and returns it when it is finished. It calls made() as soon as the frame
// exists, so a frame that failed halfway can be removed. It puts the drawing's tag on the frame last, so a frame that
// failed halfway is never taken for a finished one.
export type Drawing = (page: PageNode, made: (frame: FrameNode) => void) => FrameNode | Promise<FrameNode>;

// Draws on one of the plugin's own pages, in a row from left to right, and then removes what an earlier run drew there.
// The page is found by its tag (also when the user renamed it), then by its name, or created. The new drawings go where
// the old ones were, or to the right of anything else on the page. They are drawn on this page, never on the page
// the user is looking at. The old ones go only once all new ones are finished: if drawing fails, the new ones are
// removed and the old ones stay. Returns the name of the page.
export async function replaceDrawings(
  o: { page: string; pageTag: string; drawingTag: string; gap: number }, drawings: Drawing[],
): Promise<string> {
  let page = figma.root.children.find((p) => p.getPluginData(o.pageTag) === "1")
    ?? figma.root.children.find((p) => p.name === o.page);
  if (!page) {
    page = figma.createPage();
    page.name = o.page;
  }
  page.setPluginData(o.pageTag, "1");
  await page.loadAsync();

  const old = page.children.filter((n) => n.getPluginData(o.drawingTag) !== "");
  let x = old.length ? Math.min(...old.map((n) => n.x))
    : page.children.length ? Math.max(...page.children.map((n) => n.x + n.width)) + 200 : 0;
  const y = old.length ? Math.min(...old.map((n) => n.y)) : 0;

  const drawn: FrameNode[] = [];
  try {
    for (const draw of drawings) {
      const frame = await draw(page, (f) => drawn.push(f));
      frame.x = x;
      frame.y = y;
      x += frame.width + o.gap;
    }
  } catch (e) {
    for (const f of drawn) if (!f.removed) f.remove();
    throw e;
  }
  for (const n of old) n.remove();
  return page.name;
}

// ---------- Colors ----------

export function solid(hex: string, opacity?: number): SolidPaint {
  return { type: "SOLID", color: hexToRgb(hex), ...(opacity !== undefined ? { opacity } : {}) };
}

// "#RRGGBB" as the numbers from 0 to 1 that Figma uses.
export function hexToRgb(hex: string): RGB {
  const [r, g, b] = hexToRgb255(hex);
  return { r: r / 255, g: g / 255, b: b / 255 };
}

// "#RRGGBB", or "#RRGGBBAA" when withAlpha is true.
export function colorToHex(c: RGBA, withAlpha: boolean): string {
  const channels = [c.r, c.g, c.b, ...(withAlpha ? [c.a] : [])];
  return "#" + channels.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}

// One shadow layer as a Figma effect, with its color bound to its variable.
export function shadowEffect(l: ShadowLayer, vars: Map<string, Variable>): Effect {
  const base = { color: { r: 0, g: 0, b: 0, a: 0.1 }, offset: { x: l.x, y: l.y }, radius: l.blur, spread: l.spread, visible: true, blendMode: "NORMAL" as const };
  const effect: Effect = l.type === "DROP_SHADOW" ? { ...base, type: "DROP_SHADOW", showShadowBehindNode: false } : { ...base, type: "INNER_SHADOW" };
  return figma.variables.setBoundVariableForEffect(effect, "color", vars.get(l.color)!);
}

// ---------- Building blocks, and the look of the tables ----------

// Colors of the tables (#RRGGBB), from their design.
export const C = {
  black: "#000000",
  white: "#FFFFFF",
  muted: "#6D6D6D", // metadata labels, descriptions, alias lines on Light cells
  mutedDark: "#757575", // alias lines on Dark cells
  legendText: "#6A6A6A",
  legendBg: "#F1F1F1",
  divider: "#A2A2A2", // used at 24% opacity
  checker: "#D9D9D9", // grey squares behind transparent swatches
};

// An auto-layout frame that hugs its content, with no fill, attached to its parent at once.
export function stack(
  parent: BaseNode & ChildrenMixin, dir: "HORIZONTAL" | "VERTICAL",
  o: { name: string; gap: number; pad?: [number, number, number, number] },
): FrameNode {
  const fr = figma.createFrame();
  parent.appendChild(fr);
  fr.name = o.name;
  fr.layoutMode = dir;
  fr.primaryAxisSizingMode = "AUTO";
  fr.counterAxisSizingMode = "AUTO";
  if (o.gap) fr.itemSpacing = o.gap;
  // New frames already have zero padding, so only non-zero sides are set (fewer calls into Figma).
  const [t, r, b, l] = o.pad ?? [0, 0, 0, 0];
  if (t) fr.paddingTop = t;
  if (r) fr.paddingRight = r;
  if (b) fr.paddingBottom = b;
  if (l) fr.paddingLeft = l;
  fr.fills = [];
  fr.clipsContent = false;
  return fr;
}

// Gives an auto-layout frame a fixed width while its height keeps fitting its content.
// resize() fixes both directions, so the height is switched back to "fit content" afterwards.
// Sizes are never read while drawing: reading one makes Figma re-measure the whole table so far.
export function fixedWidth(fr: FrameNode, width: number): void {
  fr.resize(width, 1);
  fr.layoutSizingHorizontal = "FIXED";
  fr.layoutSizingVertical = "HUG";
}

// A 1px divider line at 24% opacity: top and bottom (metadata line) or bottom only (rows).
export function divider(fr: FrameNode, topToo: boolean): void {
  fr.strokes = [solid(C.divider, 0.24)];
  fr.strokeAlign = "OUTSIDE";
  fr.strokeTopWeight = topToo ? 1 : 0;
  fr.strokeBottomWeight = 1;
  fr.strokeLeftWeight = 0;
  fr.strokeRightWeight = 0;
}

// A text layer attached to its parent. With a width it wraps; without, it grows to fit.
// lineHeight null means auto.
export function text(
  parent: FrameNode, chars: string, font: FontName, size: number, lineHeight: number | null, color: string, width?: number,
): TextNode {
  const t = figma.createText();
  parent.appendChild(t);
  t.fontName = font;
  t.fontSize = size;
  t.characters = chars;
  t.lineHeight = lineHeight === null ? { unit: "AUTO" } : { value: lineHeight, unit: "PIXELS" };
  t.fills = [solid(color)];
  if (width !== undefined) {
    t.resize(width, lineHeight ?? size); // any height: HEIGHT below recomputes it from the text
    t.textAutoResize = "HEIGHT";
  }
  return t;
}

// ---------- Fonts ----------

export type Fonts = Record<"bold" | "medium" | "regular" | "light" | "body", FontName>;

// The tables use IBM Plex Sans. Inter is only a last resort, for when Figma cannot get that font (offline),
// so the tables can still be drawn.
export async function loadFonts(): Promise<Fonts> {
  const pick = async (style: string): Promise<FontName> => {
    try {
      await figma.loadFontAsync({ family: "IBM Plex Sans", style });
      return { family: "IBM Plex Sans", style };
    } catch {
      await figma.loadFontAsync({ family: "Inter", style });
      return { family: "Inter", style };
    }
  };
  const regular = await pick("Regular");
  return {
    bold: await pick("Bold"),
    medium: await pick("Medium"),
    regular,
    light: await pick("Light"),
    body: regular, // descriptions and info text
  };
}

// Loads fonts, each one once. One that cannot be loaded (not installed) is added to problems, once.
// Each font keeps its promise, so two themes asking for the same font at the same moment share one load.
export function fontLoader(problems: string[]): (font: FontName) => Promise<boolean> {
  const loads = new Map<string, Promise<boolean>>();
  return (font) => {
    const key = `${font.family}|${font.style}`;
    let load = loads.get(key);
    if (!load) {
      load = figma.loadFontAsync(font).then(() => true, () => {
        problems.push(`Font not available: ${font.family} ${font.style}.`);
        return false;
      });
      loads.set(key, load);
    }
    return load;
  };
}

// The text a variable holds in a mode. A Theme token links to a Primitive, which holds the text in its only mode.
// byId: the file's variables by id. Null when there is no such variable, or it holds no text.
export function textIn(byId: Map<string, Variable>, id: string | undefined, modeId: string): string | null {
  const variable = id ? byId.get(id) : undefined;
  if (!variable) return null;
  const value = variable.valuesByMode[modeId] ?? Object.values(variable.valuesByMode)[0];
  if (typeof value === "string") return value;
  return value && typeof value === "object" && "type" in value && value.type === "VARIABLE_ALIAS" ? textIn(byId, value.id, "") : null;
}

// Loads every font that some text styles use: their own font, and the font they show in each theme.
export async function loadStyleFonts(names: Set<string>, styles: Map<string, TextStyle>, all: Variable[], theme: VariableCollection, problems: string[]): Promise<void> {
  const load = fontLoader(problems);
  const byId = new Map(all.map((v) => [v.id, v]));
  for (const name of names) {
    const s = styles.get(name)!;
    if (!(await load(s.fontName))) throw new Error(`The font of the text style ${name} is not available.`);
    for (const { modeId } of theme.modes) {
      const family = textIn(byId, s.boundVariables?.fontFamily?.id, modeId);
      const style = textIn(byId, s.boundVariables?.fontStyle?.id, modeId);
      if (family && style) await load({ family, style });
    }
  }
}
