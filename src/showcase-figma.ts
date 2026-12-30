// Draws the components showcase described by src/showcase.ts on a page called "Components showcase"
// (foundations-spec.md section 6.1.4). Figma-specific. It changes no variable and no text style. On this page it
// removes only the showcase it drew itself on an earlier run (it carries a plugin tag). The frame around the
// panels looks like the color and text style tables (src/tables-figma.ts); the panels themselves are drawn
// only with the file's variables and text styles, each panel in one theme and appearance.

import { C, loadFonts, solid, stack, text } from "./tables-figma.ts";
import { fontLoader } from "./text-styles-figma.ts";
import { buildShowcase, SECTIONS, showcaseVariables } from "./showcase.ts";
import type { Box, Label, PlatformShowcase, Ring, ShadowLayer, Showcase } from "./showcase.ts";
import type { Spec } from "./foundations.ts";

const PAGE_TAG = "showcase-page"; // marks the page, so it is found again even if renamed
const SHOWCASE_TAG = "showcase"; // marks the frame this plugin drew
const PANEL_W = 720; // layout width of one panel (a plain value, section 6.1.4)
const PANEL_GAP = 40; // space between panels in the outer frame
const DOT = 16; // size of the icon dot in an alert
const PLATFORM_NAMES: Record<string, string> = { android: "Android", ios: "iOS", web: "Web" };

export type ShowcaseResult = { page: string; panels: number; problems: string[] } | null;

type Ctx = {
  vars: Map<string, Variable>; // Theme and Appearance variables by name
  styles: Map<string, TextStyle>; // text styles by name
};

// Draws the showcase from the variables and text styles in the file. With no Theme or Appearance collection,
// or no platform to show, it draws nothing, leaves any earlier showcase, and returns null.
export async function drawShowcase(spec: Spec): Promise<ShowcaseResult> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const theme = collections.find((c) => c.name === "Theme");
  const appearance = collections.find((c) => c.name === "Appearance");
  if (!theme || !appearance) return null;
  const all = await figma.variables.getLocalVariablesAsync();
  const vars = new Map<string, Variable>();
  for (const v of all) if (v.variableCollectionId === theme.id || v.variableCollectionId === appearance.id) vars.set(v.name, v);
  const textStyles = await figma.getLocalTextStylesAsync();
  const styles = new Map(textStyles.map((s) => [s.name, s]));

  const showcase = buildShowcase(spec, { variables: vars.keys(), textStyles: styles.keys() });
  const problems = [...showcase.problems];
  if (showcase.platforms.length === 0) return problems.length ? { page: "", panels: 0, problems } : null;
  for (const name of [...showcaseVariables(showcase), "size/padding/md", "size/padding/2xl"]) if (!vars.has(name)) throw new Error(`Variable not found: ${name}`);

  await loadStyleFonts(new Set(usedStyles(showcase)), styles, all, theme, problems);
  const fonts = await loadFonts();

  let page = figma.root.children.find((p) => p.getPluginData(PAGE_TAG) === "1") ?? figma.root.children.find((p) => p.name === showcase.page);
  if (!page) {
    page = figma.createPage();
    page.name = showcase.page;
  }
  page.setPluginData(PAGE_TAG, "1");
  await page.loadAsync();

  const old = page.children.filter((n) => n.getPluginData(SHOWCASE_TAG) !== "");
  const x = old.length ? Math.min(...old.map((n) => n.x)) : page.children.length ? Math.max(...page.children.map((n) => n.x + n.width)) + 200 : 0;
  const y = old.length ? Math.min(...old.map((n) => n.y)) : 0;

  // The new showcase is finished before the old one goes. If drawing fails, the half-built one is removed and the old one stays.
  const ctx: Ctx = { vars, styles };
  let outer: FrameNode | null = null;
  let panels = 0;
  try {
    outer = stack(page, "VERTICAL", { name: "Components showcase", gap: 64, pad: [56, 56, 56, 56] });
    outer.fills = [solid(C.white)];
    outer.cornerRadius = 32;
    text(outer, "Components showcase", fonts.bold, 64, null, C.black);
    for (const p of showcase.platforms) {
      const block = stack(outer, "VERTICAL", { name: PLATFORM_NAMES[p.platform] ?? p.platform, gap: 24 });
      text(block, PLATFORM_NAMES[p.platform] ?? p.platform, fonts.bold, 32, null, C.black);
      const row = stack(block, "HORIZONTAL", { name: "Panels", gap: PANEL_GAP });
      for (const t of theme.modes) {
        for (const a of appearance.modes) {
          const column = stack(row, "VERTICAL", { name: `${t.name} ${a.name}`, gap: 12 });
          const label = theme.modes.length > 1 ? `${t.name} · ${a.name}` : a.name;
          text(column, label, fonts.medium, 16, 20, C.muted);
          const panel = await drawPanel(column, showcase, p, ctx);
          panel.setExplicitVariableModeForCollection(theme, t.modeId);
          panel.setExplicitVariableModeForCollection(appearance, a.modeId);
          panels++;
        }
      }
    }
    outer.setPluginData(SHOWCASE_TAG, "1");
    outer.x = x;
    outer.y = y;
  } catch (e) {
    if (outer && !outer.removed) outer.remove();
    throw e;
  }
  for (const n of old) n.remove();
  return { page: page.name, panels, problems: [...new Set(problems)] };
}

// Loads every font that some text styles use: their own font, and the font they show in each theme.
// src/components-figma.ts uses it too.
export async function loadStyleFonts(names: Set<string>, styles: Map<string, TextStyle>, all: Variable[], theme: VariableCollection, problems: string[]): Promise<void> {
  const load = fontLoader(problems);
  const byId = new Map(all.map((v) => [v.id, v]));
  const textIn = (id: string | undefined, modeId: string): string | null => {
    const v = id ? byId.get(id) : undefined;
    if (!v) return null;
    const value = v.valuesByMode[modeId] ?? Object.values(v.valuesByMode)[0];
    if (typeof value === "string") return value;
    return value && typeof value === "object" && "type" in value && value.type === "VARIABLE_ALIAS" ? textIn(value.id, "") : null;
  };
  for (const name of names) {
    const s = styles.get(name)!;
    if (!(await load(s.fontName))) throw new Error(`The font of the text style ${name} is not available.`);
    for (const { modeId } of theme.modes) {
      const family = textIn(s.boundVariables?.fontFamily?.id, modeId);
      const style = textIn(s.boundVariables?.fontStyle?.id, modeId);
      if (family && style) await load({ family, style });
    }
  }
}

// Every text style name the showcase uses.
function usedStyles(s: Showcase): string[] {
  const out: string[] = [];
  for (const p of s.platforms) {
    out.push(p.heading.style);
    for (const row of p.buttonRows) for (const b of row.buttons) out.push(b.label.style);
    if (p.card) out.push(p.card.title.style, p.card.body.style, ...(p.card.button ? [p.card.button.label.style] : []));
    for (const f of p.fields) out.push(f.label.style, f.value.style, ...(f.helper ? [f.helper.style] : []));
    for (const a of p.alerts) out.push(a.title.style, a.body.style);
    for (const t of p.tags) out.push(t.label.style);
  }
  return out;
}

// ---------- One panel: the components of one platform, in one theme and appearance ----------

async function drawPanel(parent: FrameNode, s: Showcase, p: PlatformShowcase, ctx: Ctx): Promise<FrameNode> {
  const panel = frame(parent, "Panel", "VERTICAL");
  panel.resize(PANEL_W, 1);
  panel.layoutSizingHorizontal = "FIXED";
  panel.layoutSizingVertical = "HUG";
  panel.cornerRadius = 24;
  panel.clipsContent = true;
  panel.fills = [paint(ctx, s.panel.background)];
  bindNumber(panel, ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"], ctx, s.panel.padding);
  bindNumber(panel, ["itemSpacing"], ctx, s.panel.gap);

  const section = async (name: string): Promise<FrameNode> => {
    const sec = frame(panel, name, "VERTICAL");
    sec.layoutSizingHorizontal = "FILL";
    bindNumber(sec, ["itemSpacing"], ctx, s.panel.sectionGap);
    await label(sec, { text: name, ...p.heading }, ctx);
    return sec;
  };

  if (p.buttonRows.length) {
    const sec = await section(SECTIONS.buttons);
    for (const row of p.buttonRows) {
      const line = frame(sec, row.name, "HORIZONTAL");
      bindNumber(line, ["itemSpacing"], ctx, "size/padding/md"); // 12, between buttons
      line.counterAxisAlignItems = "CENTER"; // a focused button is a little taller, because of its ring
      for (const b of row.buttons) await button(b.ring ? ringFrame(line, b.ring, b.box.radius, ctx) : line, b.box, b.label, ctx);
    }
  }

  if (p.card) {
    const sec = await section(SECTIONS.card);
    const c = p.card;
    const card = box(sec, "Card", "VERTICAL", c.box, ctx);
    card.resize(360, 1);
    card.layoutSizingHorizontal = "FIXED";
    card.layoutSizingVertical = "HUG";
    (await label(card, c.title, ctx)).layoutSizingHorizontal = "FILL";
    const body = await label(card, c.body, ctx);
    body.layoutSizingHorizontal = "FILL";
    const line = figma.createFrame();
    card.appendChild(line);
    line.name = "Divider";
    line.resize(10, 1);
    line.layoutSizingHorizontal = "FILL";
    line.fills = [paint(ctx, c.divider)];
    if (c.button) await button(card, c.button.box, c.button.label, ctx);
  }

  if (p.fields.length) {
    const sec = await section(SECTIONS.fields);
    // Two fields per line.
    for (let i = 0; i < p.fields.length; i += 2) {
      const line = frame(sec, "Fields", "HORIZONTAL");
      line.layoutSizingHorizontal = "FILL";
      bindNumber(line, ["itemSpacing"], ctx, "size/padding/2xl"); // 24, between two fields
      for (const f of p.fields.slice(i, i + 2)) {
        const field = frame(line, f.label.text, "VERTICAL");
        field.layoutSizingHorizontal = "FILL";
        bindNumber(field, ["itemSpacing"], ctx, f.box.gap);
        await label(field, f.label, ctx);
        const input = box(field, "Input", "HORIZONTAL", f.box, ctx);
        input.layoutSizingHorizontal = "FILL";
        (await label(input, f.value, ctx)).layoutSizingHorizontal = "FILL";
        if (f.helper) (await label(field, f.helper, ctx)).layoutSizingHorizontal = "FILL";
      }
      // A field alone on the last line keeps the width of the others: an empty frame takes the other half.
      if (i > 0 && i + 1 === p.fields.length) frame(line, "Empty", "HORIZONTAL").layoutSizingHorizontal = "FILL";
    }
  }

  if (p.alerts.length || p.tags.length) {
    const sec = await section(SECTIONS.alerts);
    for (const a of p.alerts) {
      const alert = box(sec, a.title.text, "HORIZONTAL", a.box, ctx);
      alert.layoutSizingHorizontal = "FILL";
      alert.counterAxisAlignItems = "MIN";
      const dot = figma.createEllipse();
      alert.appendChild(dot);
      dot.name = "Icon";
      dot.resize(DOT, DOT);
      dot.fills = [paint(ctx, a.icon)];
      const words = frame(alert, "Text", "VERTICAL");
      words.layoutSizingHorizontal = "FILL";
      bindNumber(words, ["itemSpacing"], ctx, a.box.gap);
      (await label(words, a.title, ctx)).layoutSizingHorizontal = "FILL";
      (await label(words, a.body, ctx)).layoutSizingHorizontal = "FILL";
    }
    if (p.tags.length) {
      const line = frame(sec, "Tags", "HORIZONTAL");
      bindNumber(line, ["itemSpacing"], ctx, p.tags[0].box.gap);
      for (const t of p.tags) {
        const tag = box(line, t.label.text, "HORIZONTAL", t.box, ctx);
        await label(tag, t.label, ctx);
      }
    }
  }
  return panel;
}

// ---------- Building blocks, every value bound to a variable or a text style ----------

// An empty auto-layout frame that fits its content.
function frame(parent: FrameNode, name: string, dir: "HORIZONTAL" | "VERTICAL"): FrameNode {
  const f = figma.createFrame();
  parent.appendChild(f);
  f.name = name;
  f.layoutMode = dir;
  f.primaryAxisSizingMode = "AUTO";
  f.counterAxisSizingMode = "AUTO";
  f.fills = [];
  f.clipsContent = false;
  return f;
}

// A frame drawn from a Box: fill, border, radius, padding, gap and shadow, all from variables.
function box(parent: FrameNode, name: string, dir: "HORIZONTAL" | "VERTICAL", b: Box, ctx: Ctx): FrameNode {
  const f = frame(parent, name, dir);
  f.counterAxisAlignItems = "CENTER";
  if (b.bg) f.fills = [paint(ctx, b.bg)];
  if (b.border && b.borderWidth) {
    f.strokes = [paint(ctx, b.border)];
    f.strokeAlign = "INSIDE";
    bindNumber(f, ["strokeTopWeight", "strokeBottomWeight", "strokeLeftWeight", "strokeRightWeight"], ctx, b.borderWidth);
  }
  bindNumber(f, ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"], ctx, b.radius);
  bindNumber(f, ["paddingTop", "paddingBottom"], ctx, b.padV);
  bindNumber(f, ["paddingLeft", "paddingRight"], ctx, b.padH);
  bindNumber(f, ["itemSpacing"], ctx, b.gap);
  if (b.shadow.length) {
    f.effects = b.shadow.map((l) => shadowEffect(l, ctx.vars));
    f.clipsContent = f.strokes.length > 0; // without it, the shadow would also change the border
  }
  return f;
}

// One shadow layer as a Figma effect, with its color bound to its variable.
export function shadowEffect(l: ShadowLayer, vars: Map<string, Variable>): Effect {
  const base = { color: { r: 0, g: 0, b: 0, a: 0.1 }, offset: { x: l.x, y: l.y }, radius: l.blur, spread: l.spread, visible: true, blendMode: "NORMAL" as const };
  const effect: Effect = l.type === "DROP_SHADOW" ? { ...base, type: "DROP_SHADOW", showShadowBehindNode: false } : { ...base, type: "INNER_SHADOW" };
  return figma.variables.setBoundVariableForEffect(effect, "color", vars.get(l.color)!);
}

// The ring around a focused button: a frame with a border outside it, and padding that leaves the gap.
function ringFrame(parent: FrameNode, r: Ring, radius: string, ctx: Ctx): FrameNode {
  const f = frame(parent, "Focus ring", "HORIZONTAL");
  f.strokes = [paint(ctx, r.border)];
  f.strokeAlign = "OUTSIDE";
  bindNumber(f, ["strokeTopWeight", "strokeBottomWeight", "strokeLeftWeight", "strokeRightWeight"], ctx, r.borderWidth);
  bindNumber(f, ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"], ctx, radius);
  bindNumber(f, ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"], ctx, r.gap);
  return f;
}

async function button(parent: FrameNode, b: Box, l: Label, ctx: Ctx): Promise<FrameNode> {
  const f = box(parent, l.text, "HORIZONTAL", b, ctx);
  await label(f, l, ctx);
  return f;
}

// A text with its text style and its color variable. Its fonts are already loaded.
async function label(parent: FrameNode, l: Label, ctx: Ctx): Promise<TextNode> {
  const style = ctx.styles.get(l.style)!;
  const t = figma.createText();
  parent.appendChild(t);
  t.fontName = style.fontName;
  t.characters = l.text;
  await t.setTextStyleIdAsync(style.id);
  t.fills = [paint(ctx, l.color)];
  return t;
}

// A solid paint bound to a color variable. The paint's own color is replaced by the variable's value.
function paint(ctx: Ctx, name: string): SolidPaint {
  return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", ctx.vars.get(name)!);
}

function bindNumber(node: FrameNode, fields: VariableBindableNodeField[], ctx: Ctx, name: string): void {
  const v = ctx.vars.get(name)!;
  for (const field of fields) node.setBoundVariable(field, v);
}
