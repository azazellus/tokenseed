// Makes the Figma components described by src/components.ts, each on its own page, such as "❖ Buttons"
// (components-spec.md). Figma-specific. It changes no variable and no text style.
// Made again, a component is updated in place: it keeps its identity, so the instances in the file stay linked.
// It finds its own components and layers by a plugin tag. Components and layers made by the user are never touched.

import { allLayers, alreadyThere, ANYTHING, buildComponents, clipsContent, componentNames, figmaName, ICONS, propertyOrder, variantName, withWhatIsThere } from "./components.ts";
import type { Arc, Arrow, Bar, ComponentChoices, ComponentSet, Frame, Icon, Layer, Words } from "./components.ts";
import { errorText, loadStyleFonts, shadowEffect } from "./shared-figma.ts";
import type { Spec } from "./foundations.ts";

const PAGE_TAG = "components-page"; // on a page: its name in the spec, so it is found again even if renamed
const SET_TAG = "component"; // on a component or a set: its name on the list (or "Icon/add")
const ICONS_PAGE = "Icon"; // how the spec lists the icons among the pages
const OLD_PAGE = "1"; // the tag of the single "Components" page that an earlier version made
const FILE_IDS = "component-ids"; // saved in the file: where each component is, wherever the user moved it
const LAYER_TAG = "component-layer"; // on every layer inside: this plugin made it
const NAMESPACE = "tokenseed"; // the hidden tags are shared plugin data under this name
const GAP = 24; // between the variants in a set
const PAD = 32; // around them
const SPACE = 120; // between two sets on the page

export type ComponentsResult = { pages: string[]; created: number; updated: number; skipped: string[]; problems: string[] };

// The hidden tags. Earlier versions kept them in the plugin's private data, which is still read.
const getTag = (n: BaseNode, key: string): string => n.getSharedPluginData(NAMESPACE, key) || n.getPluginData(key);
const setTag = (n: BaseNode, key: string, value: string): void => n.setSharedPluginData(NAMESPACE, key, value);

type Main = ComponentNode | ComponentSetNode;
type Ctx = {
  vars: Map<string, Variable>;
  styles: Map<string, TextStyle>;
  effects: Map<string, EffectStyle>;
  icons: Map<string, ComponentNode>;
  swaps: Map<string, ComponentNode>; // the default icon of each icon property of the component being drawn
  made: Map<string, Main>; // the plugin's components in this file, by name
};
// What a layer needs from its component's properties. Filled once the properties exist.
type Link = { node: SceneNode; field: "characters" | "visible" | "mainComponent" | "slotContentId"; prop: string; slot?: Frame };

export async function writeComponents(spec: Spec, choices: ComponentChoices): Promise<ComponentsResult> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const theme = collections.find((c) => c.name === "Theme");
  const appearance = collections.find((c) => c.name === "Appearance");
  if (!theme || !appearance) throw new Error("This file has no Theme and Appearance tokens. Generate them first.");
  const all = await figma.variables.getLocalVariablesAsync();
  const vars = new Map<string, Variable>();
  for (const v of all) if (v.variableCollectionId === theme.id || v.variableCollectionId === appearance.id) vars.set(v.name, v);
  const styles = new Map((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));

  const planFor = (c: ComponentChoices) => buildComponents(spec, c, { variables: vars.keys(), textStyles: styles.keys() });
  let plan = planFor(choices);
  const problems = [...plan.problems];
  if (plan.sets.length === 0) return { pages: [], created: 0, updated: 0, skipped: [], problems };

  const ctx: Ctx = { vars, styles, effects: new Map(), icons: new Map(), swaps: new Map(), made: new Map() };
  await findMade(ctx);
  const renamed = choices.components.some((c) => c === "Segmented control" || c === "Tabs") && renameSegmented(ctx, plan);
  // No double components: one the user made already is left alone, and the plugin makes none.
  const theirs = await findTheirs();
  const skip = alreadyThere(spec, plan.sets.map((s) => s.name).filter((n) => !ctx.made.has(n)), theirs.keys());
  const skipped = [...skip].filter(([name]) => componentNames(spec).includes(name)).map(([name, own]) => `${name} was skipped: your file already has "${own}" on the page "${theirs.get(own)}".`);
  // Planned again without them, so no icon or shadow style is made only for a skipped component.
  if (skip.size) plan = planFor({ ...choices, components: choices.components.filter((c) => !skip.has(c)) });
  if (plan.sets.length === 0) return { pages: [], created: 0, updated: 0, skipped, problems };

  const layers = (l: Layer): Layer[] => (l.kind === "frame" ? [l, ...l.children.flatMap(layers)] : [l]);
  const used = new Set(plan.sets.flatMap((s) => s.variants.flatMap((v) => layers(v.root))).flatMap((l) => (l.kind === "text" ? [l.style] : [])));
  await loadStyleFonts(used, styles, all, theme, problems);

  if (renamed) relabelSegments(ctx);

  // Only the pages this run needs, in the order of the spec.
  // A component that is already in the file keeps the page it is on.
  const needed = new Set<string>(), home = new Map<string, PageNode>();
  for (const { name } of plan.sets) {
    const page = pageAround(ctx.made.get(name));
    if (page && getTag(page, PAGE_TAG) !== OLD_PAGE) { await page.loadAsync(); home.set(name, page); } else needed.add(name);
  }
  if (plan.icons.some((n) => { const page = pageAround(ctx.made.get(`Icon/${n}`)); return !page || getTag(page, PAGE_TAG) === OLD_PAGE; })) needed.add(ICONS_PAGE);
  const pageOf = await preparePages(plan.pages, needed, problems);
  for (const [name, page] of home) pageOf.set(name, page);

  // The effect styles: found by name and updated, or created.
  const effectStyles = await figma.getLocalEffectStylesAsync();
  for (const e of plan.effectStyles) {
    let s = effectStyles.find((x) => x.name === e.name);
    if (!s) { s = figma.createEffectStyle(); s.name = e.name; }
    s.effects = e.layers.map((l) => shadowEffect(l, vars));
    ctx.effects.set(e.name, s);
  }
  drawIcons(pageOf.get(ICONS_PAGE), plan.icons, ctx);

  const pages = new Set<string>(); // the pages with a chosen component
  let created = 0, updated = 0;
  for (const set of plan.sets) {
    // A problem with one component is reported, and the others are still made.
    try {
      const existing = ctx.made.has(set.name);
      const page = pageOf.get(set.name)!;
      const now = withWhatIsThere(set, (name) => ctx.made.has(name));
      if (now.set.variants.length === 0) throw new Error(`it needs ${now.missing.join(" and ")}, which the plugin has not made in this file.`);
      for (const name of now.missing) problems.push(`${set.name} has no variants with a ${name}, because the plugin has not made ${name} in this file. Choose both, then generate again.`);
      await writeSet(page, now.set, ctx, problems);
      pages.add(page.name);
      // A part made for another component, such as Tab, is not counted: the user did not choose it.
      if (componentNames(spec).includes(set.name)) { if (existing) updated++; else created++; }
    } catch (e) {
      problems.push(`${set.name} was not finished: ${errorText(e)}`);
    }
  }
  setTag(figma.root, FILE_IDS, JSON.stringify(Object.fromEntries([...ctx.made].map(([name, n]) => [name, n.id]))));
  return { pages: [...pages], created, updated, skipped, problems: [...new Set(problems)] };
}

// The page a component is on, also when it is inside a section or a frame.
function pageAround(node: BaseNode | undefined): PageNode | undefined {
  let n: BaseNode | null | undefined = node;
  while (n && n.type !== "PAGE") n = n.parent;
  return n ?? undefined;
}

// Finds the components this plugin made earlier: by the ids saved in the file, then on its own pages.
// One that is on no page was deleted: Figma can still give it by its id, and it must be made again.
async function findMade(ctx: Ctx): Promise<void> {
  let ids: Record<string, string> = {};
  try { ids = JSON.parse(getTag(figma.root, FILE_IDS) || "{}"); } catch { /* unreadable: the pages are searched below */ }
  for (const [name, id] of Object.entries(ids)) {
    const n = await figma.getNodeByIdAsync(id);
    if ((n?.type === "COMPONENT" || n?.type === "COMPONENT_SET") && !n.removed && pageAround(n) && getTag(n, SET_TAG) === name) ctx.made.set(name, n);
  }
  for (const page of figma.root.children.filter((p) => getTag(p, PAGE_TAG))) {
    await page.loadAsync();
    for (const n of page.findAllWithCriteria({ types: ["COMPONENT", "COMPONENT_SET"] })) {
      const tag = getTag(n, SET_TAG);
      if (tag && !ctx.made.has(tag)) ctx.made.set(tag, n);
    }
  }
}

// Tabs had two looks in an earlier version, and the segmented one is a Segmented control now. It is renamed in place, with
// its part and its page, so the instances in the file stay linked. The segmented bar has a background; the underlined one has none.
function renameSegmented(ctx: Ctx, plan: { pages: { name: string; components: string[] }[]; sets: ComponentSet[] }): boolean {
  const bar = ctx.made.get("Tabs"), part = ctx.made.get("Tab");
  if (!bar || !Array.isArray(bar.fills) || bar.fills.length === 0 || ctx.made.has("Segmented control")) return false;
  const pageName = (name: string): string => plan.pages.find((p) => p.components.includes(name))!.name;
  const page = pageAround(bar);
  for (const [node, before, now] of [[part, "Tab", "Segment"], [bar, "Tabs", "Segmented control"]] as [Main | undefined, string, string][]) {
    if (!node) continue;
    ctx.made.delete(before);
    ctx.made.set(now, node);
    setTag(node, SET_TAG, now);
    if (node.name === before) node.name = figmaName(now); // a name given by the user stays
    const about = { Segment: "One option of a segmented control.", "Segmented control": "Picks one of a few options, and applies it right away. Its segments are in a slot." }[now]!;
    if (["One tab of a tab bar.", "Switches between views."].includes(node.description)) node.description = about;
  }
  if (bar.type === "COMPONENT") for (const n of bar.children) {
    const number = /^Tab (\d+)$/.exec(getTag(n, LAYER_TAG))?.[1];
    if (!number) continue;
    if (n.name === `Tab ${number}`) n.name = `Segment ${number}`;
    setTag(n, LAYER_TAG, `Segment ${number}`);
  }
  if (page && getTag(page, PAGE_TAG) === pageName("Tabs")) {
    if (page.name === pageName("Tabs")) page.name = pageName("Segmented control");
    setTag(page, PAGE_TAG, pageName("Segmented control"));
  }
  return true;
}

// The words the plugin wrote in them change too, once the fonts are loaded. Words typed by the user stay.
function relabelSegments(ctx: Ctx): void {
  const bar = ctx.made.get("Segmented control"), part = ctx.made.get("Segment");
  for (const [key, d] of Object.entries(part?.componentPropertyDefinitions ?? {})) if (d.type === "TEXT" && d.defaultValue === "Tab") part!.editComponentProperty(key, { defaultValue: "Segment" });
  if (bar?.type === "COMPONENT") for (const n of bar.children) if (n.type === "INSTANCE") {
    for (const [key, p] of Object.entries(n.componentProperties)) {
      const number = p.type === "TEXT" ? /^Tab (\d+)$/.exec(String(p.value))?.[1] : undefined;
      if (number) n.setProperties({ [key]: `Segment ${number}` });
    }
  }
}

// The components the user made, on any page: each name, with the page it is on. The plugin's own are left out.
async function findTheirs(): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  for (const page of figma.root.children) {
    await page.loadAsync();
    for (const n of page.findAllWithCriteria({ types: ["COMPONENT", "COMPONENT_SET"] })) {
      if (n.parent?.type !== "COMPONENT_SET" && !getTag(n, SET_TAG) && !found.has(n.name)) found.set(n.name, page.name);
    }
  }
  return found;
}

// The page of each component: the one made before, a page with the same name, or a new one.
// A new page goes next to the plugin's other component pages, in the order of the spec.
async function preparePages(defs: { name: string; components: string[] }[], needed: Set<string>, problems: string[]): Promise<Map<string, PageNode>> {
  const find = (name: string): PageNode | undefined =>
    figma.root.children.find((p) => getTag(p, PAGE_TAG) === name) ?? figma.root.children.find((p) => p.name === name);
  const pageOf = new Map<string, PageNode>();
  let before: PageNode | undefined; // the closest page that comes earlier in the spec
  let refused = false;
  for (const def of defs) {
    let page = find(def.name);
    if (!page && def.components.some((c) => needed.has(c))) {
      try {
        page = figma.createPage();
        page.name = def.name;
        const after = before ? undefined : defs.map((d) => find(d.name)).find((p) => p && p !== page);
        if (before) figma.root.insertChild(figma.root.children.indexOf(before) + 1, page);
        else if (after) figma.root.insertChild(figma.root.children.indexOf(after), page);
      } catch (e) {
        // Figma limits the number of pages on some plans: the component goes on the page before it.
        if (!before) throw new Error(`Figma did not allow a new page for the components: ${errorText(e)}`);
        page = before;
        refused = true;
      }
    }
    if (!page) continue;
    if (def.components.some((c) => needed.has(c))) {
      if (page !== before) setTag(page, PAGE_TAG, def.name);
      await page.loadAsync();
      for (const c of def.components) pageOf.set(c, page);
    }
    before = page;
  }
  if (refused) problems.push("Figma did not allow a new page for every component, so some share a page. Your Figma plan may limit the pages in a file.");
  return pageOf;
}

// Moves a component off the single "Components" page that an earlier version made. Anywhere else, it stays where it is.
function leaveOldPage(node: Main, page: PageNode): void {
  if (node.parent?.type !== "PAGE" || node.parent === page || getTag(node.parent, PAGE_TAG) !== OLD_PAGE) return;
  const y = nextY(page);
  page.appendChild(node);
  node.x = 0;
  node.y = y;
}

// The lowest point on the page, where the next new component goes.
function nextY(page: PageNode): number {
  return page.children.length ? Math.max(...page.children.map((n) => n.y + n.height)) + SPACE : 0;
}

// ---------- Icons ----------

// Each icon is a small component, so it can be swapped in a button. One that is already there is kept as it is.
// With no page, every icon is in the file already.
function drawIcons(page: PageNode | undefined, names: string[], ctx: Ctx): void {
  if (page) makeIcons(page, names, ctx);
  for (const n of names) ctx.icons.set(n, ctx.made.get(`Icon/${n}`) as ComponentNode);
}

function makeIcons(page: PageNode, names: string[], ctx: Ctx): void {
  const top = nextY(page);
  let x = 0;
  for (const n of names) { // icons that come from the old page go in one row
    const icon = ctx.made.get(`Icon/${n}`);
    if (!icon) continue;
    const from = icon.parent;
    leaveOldPage(icon, page);
    if (icon.parent !== from) { icon.x = x; icon.y = top; x += 24 + GAP; }
  }
  const missing = names.filter((n) => ctx.made.get(`Icon/${n}`)?.type !== "COMPONENT");
  const y = missing.length ? nextY(page) : 0;
  missing.forEach((name, i) => {
    const c = figma.createComponent();
    c.name = figmaName(`Icon/${name}`);
    c.resize(24, 24);
    c.fills = [];
    page.appendChild(c);
    c.x = i * (24 + GAP);
    c.y = y;
    try {
      const svg = figma.createNodeFromSvg(`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="${ICONS[name]}" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
      c.appendChild(svg); // Figma puts a new node on the page that is open, which may be another one
      // The lines become one filled shape named "vector", so a swapped icon keeps the color of the one it replaces.
      const shapes = svg.findAllWithCriteria({ types: ["VECTOR"] }).map((v) => {
        const outline = v.outlineStroke();
        if (!outline) return v;
        c.appendChild(outline);
        return outline;
      });
      const shape = figma.flatten(shapes, c);
      shape.name = "vector";
      if (!svg.removed) svg.remove();
      shape.constraints = { horizontal: "SCALE", vertical: "SCALE" };
      if (ctx.vars.has("color/icon/default")) shape.fills = [paint(ctx, "color/icon/default", shape)];
    } catch (e) {
      c.remove(); // no half-made icon stays behind
      throw e;
    }
    setTag(c, SET_TAG, `Icon/${name}`);
    ctx.made.set(`Icon/${name}`, c);
  });
}

// ---------- One component: its variants, its properties and its place on the page ----------

async function writeSet(page: PageNode, def: ComponentSet, ctx: Ctx, problems: string[]): Promise<void> {
  const single = def.variants.length === 1 && Object.keys(def.variants[0].props).length === 0;
  const old = ctx.made.get(def.name);
  const fresh: SceneNode[] = []; // what this run added, removed again if it fails
  let y = 0;
  await checkSlots(old, def, ctx); // before anything changes
  if (old?.type === "COMPONENT_SET" && (def.added || def.retired)) await updateVariants(old, def, problems);
  const extra = old ? extraProps(old, def.variants[0].props) : {};
  for (const [k, v] of Object.entries(def.retired ?? {})) if (k in extra) extra[k] = v; // a size in use kept the property: the plugin's variants are the Medium ones
  ctx.swaps.clear();
  if (old) {
    for (const [key, d] of Object.entries(old.componentPropertyDefinitions)) {
      if (d.type !== "INSTANCE_SWAP") continue;
      const icon = await figma.getNodeByIdAsync(String(d.defaultValue));
      if (icon?.type === "COMPONENT") ctx.swaps.set(key.split("#")[0], icon);
    }
    if (old.name === def.name) old.name = figmaName(def.name); // from before the names were in PascalCase
  }
  const inSet = old?.type === "COMPONENT_SET" ? old.children.filter((c): c is ComponentNode => c.type === "COMPONENT") : [];
  if (old) leaveOldPage(old, page);
  else y = nextY(page);
  try {
    const links: Link[] = [];
    const nodes: ComponentNode[] = [];
    for (const v of def.variants) {
      const props = { ...v.props, ...extra };
      const name = Object.keys(props).length ? variantName(props) : figmaName(def.name);
      let node = old?.type === "COMPONENT" ? old : inSet.find((c) => sameVariant(c.name, props));
      if (!node) {
        node = figma.createComponent();
        fresh.push(node);
        node.name = name;
        (old?.type === "COMPONENT_SET" ? old : page).appendChild(node); // in the set at once, so a slot shares its property
      }
      await drawFrame(node, v.root, ctx, links);
      nodes.push(node);
    }
    let owner: Main;
    if (old?.type === "COMPONENT_SET") {
      for (const n of nodes) if (n.parent !== old) old.appendChild(n);
      owner = old;
    } else if (single) owner = nodes[0];
    else {
      owner = figma.combineAsVariants(nodes, page);
      fresh.push(owner);
      owner.cornerRadius = PAD;
      owner.fills = [paint(ctx, "color/elevation/surface/canvas/default", owner)]; // so a set can be looked at in dark mode too
    }
    if (!old) {
      owner.name = figmaName(def.name);
      owner.description = def.description;
      owner.x = 0;
      owner.y = y;
    }
    setTag(owner, SET_TAG, def.name);
    linkProperties(owner, def, links, ctx);
    if (old && owner.type === "COMPONENT_SET") await orderProperties(owner, def);
    if (owner.type === "COMPONENT_SET" && !single) arrange(owner, def, nodes);
    await linkClicks(def, nodes);
    ctx.made.set(def.name, owner);
  } catch (e) {
    for (const n of fresh.reverse()) if (!n.removed) n.remove();
    throw e;
  }
}

// Brings the variants of an earlier version up to date, before anything else reads the set: Figma does not allow variants
// with and without a property in one set.
// - added: a property that is new. "State=Hover" becomes "Label position=Outside, State=Hover".
// - states: "State=Typing" becomes "Filled=On, State=Focus".
// - retired: a property that is gone, such as Size. Its other values are removed when the plugin made them and nobody uses
//   them, and then the property goes too. If one has to stay, the property stays with it.
// A run that failed halfway may have left two variants with the same values: of the two, the one nobody uses goes.
async function updateVariants(set: ComponentSetNode, def: ComponentSet, problems: string[]): Promise<void> {
  const added = def.added ?? {}, retired = def.retired ?? {};
  const own = Object.keys(def.variants[0].props);
  // A value State had before the added properties becomes what it means now. A variant that has those properties is up to date.
  const today = (p: Record<string, string>): Record<string, string> => {
    const now = def.states?.[p.State];
    return now && !Object.keys(now).some((k) => k !== "State" && k in p) ? { ...p, ...now } : p;
  };
  const list = (set.children as ComponentNode[]).map((node) => ({ node, props: { ...retired, ...added, ...today(propsOf(node.name)) } as Record<string, string> }));
  const hadRetired = Object.keys(retired).some((k) => (set.children as ComponentNode[]).some((n) => k in propsOf(n.name)));
  const used = async (n: ComponentNode): Promise<boolean> => (await n.getInstancesAsync()).length > 0;
  const drop = (v: (typeof list)[number]): void => { list.splice(list.indexOf(v), 1); v.node.remove(); };

  for (const v of [...list]) {
    const twin = list.includes(v) && list.find((o) => o !== v && sameVariant(variantName(o.props), v.props));
    if (!twin) continue;
    if (!(await used(twin.node))) drop(twin);
    else if (!(await used(v.node))) drop(v);
    else throw new Error(`two variants stand for ${variantName(v.props)}, and both are in use. Delete one of them, then generate again.`);
  }

  if (hadRetired) {
    const gone = (p: Record<string, string>): boolean => Object.keys(retired).some((k) => p[k] !== retired[k]);
    // With a property of the user's own, the sizes are part of their design: all of them stay.
    const theirs = list.some((v) => Object.keys(v.props).some((k) => !own.includes(k) && !(k in retired)));
    if (!theirs) {
      const old = list.filter((v) => gone(v.props));
      const published = old.length > 0 && (await isPublished(set));
      let kept = 0;
      for (const v of old) {
        const now = { ...v.props };
        for (const k of Object.keys(retired)) delete now[k];
        const ours = def.variants.some((d) => sameVariant(variantName(d.props), now)) && v.node.children.every((n) => getTag(n, LAYER_TAG));
        if (ours && !published && !(await used(v.node))) drop(v); else kept++;
      }
      if (kept) problems.push(`${def.name} has one size now. ${kept} variant(s) in other sizes stay in the file, because they are in use, published, or changed by you.`);
    }
    if (list.some((v) => gone(v.props))) { for (const v of list) rename(v); return; }
  }
  for (const v of list) {
    for (const k of Object.keys(retired)) delete v.props[k];
    rename(v);
  }
  function rename({ node, props }: (typeof list)[number]): void {
    if (!sameVariant(node.name, props)) node.name = variantName(props);
  }
}

// Whether the component is in a library that other files use. When Figma cannot tell, it counts as published.
async function isPublished(set: Main): Promise<boolean> {
  try { return (await set.getPublishStatusAsync()) !== "UNPUBLISHED"; } catch { return true; }
}

// "Size=Small, State=Hover" as { Size: "Small", State: "Hover" }.
const propsOf = (name: string): Record<string, string> => Object.fromEntries(name.split(", ").map((p) => p.split("=") as [string, string]));

// Prototype clicks, such as a field that goes to Focus. A variant that already has an interaction keeps its own.
async function linkClicks(def: ComponentSet, nodes: ComponentNode[]): Promise<void> {
  const find = (props: Record<string, string>): ComponentNode | undefined => nodes[def.variants.findIndex((v) => sameVariant(variantName(v.props), props))];
  for (const { from, to, seconds } of def.clicks ?? []) {
    const node = find(from), target = find(to);
    if (!node || !target || node.reactions.length) continue;
    await node.setReactionsAsync([{
      trigger: { type: "ON_CLICK" },
      actions: [{ type: "NODE", destinationId: target.id, navigation: "CHANGE_TO", transition: { type: "SMART_ANIMATE", easing: { type: "EASE_OUT" }, duration: seconds }, preserveScrollPosition: false }],
    }]);
  }
}

// Variant properties the user added to a component, with their default value.
// The plugin's own variants are the ones that have those values.
function extraProps(owner: Main, own: Record<string, string>): Record<string, string> {
  const extra: Record<string, string> = {};
  if (owner.type === "COMPONENT_SET") for (const [key, d] of Object.entries(owner.componentPropertyDefinitions)) {
    if (d.type === "VARIANT" && !(key in own)) extra[key] = String(d.defaultValue);
  }
  return extra;
}

// Whether a variant's name, such as "Size=Small, State=Hover", has exactly these values, in any order.
function sameVariant(name: string, props: Record<string, string>): boolean {
  return name.split(", ").sort().join() === variantName(props).split(", ").sort().join();
}

// Whether an instance is part of one of the plugin's own components or already deleted, so it is not used in a design.
function inOwnComponent(n: InstanceNode): boolean {
  if (n.id.startsWith("I")) return false; // inside another instance
  for (let p: BaseNode | null = n.parent; p; p = p.parent) {
    if (p.type === "INSTANCE") return false; // in the slot of a copy: a copy also shows its component's tag
    if (p.type === "PAGE") return false;
    if (getTag(p, SET_TAG)) return true;
  }
  return true; // on no page: Figma still lists the rows of a deleted copy
}

const isSlot = (n: SceneNode | undefined): boolean => (n?.type as string | undefined) === "SLOT";

// Before a slot is made and filled. An error here leaves the component as it is.
// - The components that go in it must be in the file, in the variants it needs.
// - What a component had before it had a slot moves into it, when it is what the slot is for: copies keep their text.
// - Otherwise it is replaced, as in a menu made of Menu items, or loses its text properties, as in a card. Text typed in a copy would be lost with it, so a component
//   that is used in a design or published is not changed.
async function checkSlots(old: Main | undefined, def: ComponentSet, ctx: Ctx): Promise<void> {
  // A slot inside a group, as in a dialog, is an addition that replaces nothing.
  for (const slot of def.variants[0].root.children) {
    if (slot.kind !== "frame" || !slot.slotFor) continue;
    if (old?.type === "COMPONENT" && old.children.some((n) => isSlot(n) && getTag(n, LAYER_TAG) === slot.name)) continue;
    if (slot.slotFor !== ANYTHING && old?.type === "COMPONENT" && (await partsForSlot(old, slot, ctx)).length) continue;
    for (const l of slot.children) {
      const main = l.kind === "use" ? ctx.made.get(l.set) : undefined;
      if (l.kind !== "use" || l.optional || main?.type !== "COMPONENT_SET") continue;
      const wanted = { ...l.variant, ...extraProps(main, l.variant) };
      if (!main.children.some((c) => sameVariant(c.name, wanted))) throw new Error(`the ${l.set} component in this file is from an earlier version. Choose ${l.set} too, then generate again.`);
    }
    if (old?.type === "COMPONENT" && (!(await old.getInstancesAsync()).every(inOwnComponent) || (await isPublished(old)))) {
      throw new Error("it is used in a design or published, and the text typed there would be lost with the new version. It stays as it is. To get the new one, delete those copies and unpublish it, then generate again.");
    }
  }
}

// The instances directly in a component that belong in its slot: segments in a segmented control, also ones the user added.
async function partsForSlot(node: FrameNode | ComponentNode, slot: Frame, ctx: Ctx): Promise<InstanceNode[]> {
  const parts: InstanceNode[] = [];
  if (slot.slotFor === ANYTHING) return parts;
  for (const n of node.children) {
    if (n.type !== "INSTANCE") continue;
    const main = await n.getMainComponentAsync();
    if (main && (main.parent ?? main) === ctx.made.get(slot.slotFor!)) parts.push(n);
  }
  return parts;
}

// Makes an empty slot. Figma describes a slot as a frame with another type name, so it is drawn like one.
// Figma gives it a property of its own. linkProperties replaces that one, so every variant shares one in the right place.
function makeSlot(parent: FrameNode | ComponentNode, slot: Frame, links: Link[]): FrameNode {
  let owner: BaseNode = parent;
  while (owner.type !== "COMPONENT") owner = owner.parent!;
  const node = owner.createSlot() as unknown as FrameNode;
  if (parent !== owner) parent.appendChild(node);
  node.name = slot.name;
  setTag(node, LAYER_TAG, slot.name);
  links.push({ node, field: "slotContentId", prop: slot.slotProp ?? slot.name, slot });
  return node;
}

// Figma allows no properties on what is inside a slot. Before layers move into one, their links go, and the text properties
// the plugin made for them too. The words stay.
function unlink(owner: ComponentNode, parts: SceneNode[], slot: Frame): void {
  const texts = new Set(allLayers(slot).flatMap((l) => (l.kind === "text" ? [l.name] : [])));
  for (const [key, d] of Object.entries(owner.componentPropertyDefinitions)) if (d.type === "TEXT" && texts.has(key.split("#")[0])) owner.deleteComponentProperty(key);
  for (const n of parts.flatMap((p) => ("findAll" in p && p.type !== "INSTANCE" ? [p, ...p.findAll((x) => !x.id.startsWith("I"))] : [p]))) {
    if (Object.keys(n.componentPropertyReferences ?? {}).length) n.componentPropertyReferences = {};
  }
}

// Puts the properties of a component made earlier in the right order. Figma cannot move a property, so they are removed and
// made again with the same default values. An instance would lose what was typed in it, so this is done only when the
// component is not published and is used nowhere but inside the plugin's own components, where the values are put back.
async function orderProperties(owner: ComponentSetNode, def: ComponentSet): Promise<void> {
  const nameOf = (key: string): string => key.split("#")[0];
  const wanted = propertyOrder(def);
  const defs = Object.entries(owner.componentPropertyDefinitions).filter(([k, d]) => d.type !== "VARIANT" && wanted.includes(nameOf(k)));
  const place = ([k]: (typeof defs)[number]): number => wanted.indexOf(nameOf(k));
  const right = [...defs].sort((a, b) => place(a) - place(b));
  if (right.every((d, i) => d === defs[i])) return;
  if (defs.some(([, d]) => Object.keys(d.boundVariables ?? {}).length)) return; // the user linked a default value to a variable

  const variants = owner.children.filter((c): c is ComponentNode => c.type === "COMPONENT");
  const instances = (await Promise.all(variants.map((v) => v.getInstancesAsync()))).flat();
  if (!instances.every(inOwnComponent) || (await isPublished(owner))) return;

  // What the instances and the layers have now.
  const keysNow = new Set(defs.map(([k]) => k));
  const typed = instances.map((node) => ({ node, values: Object.entries(node.componentProperties).filter(([k, p]) => keysNow.has(k) && p.type !== "SLOT").map(([k, p]) => [k, p.value] as const) }));
  const linked = variants.flatMap((v) => v.findAll((n) => !n.id.startsWith("I")))
    .map((node) => ({ node, refs: Object.entries(node.componentPropertyReferences ?? {}) as [string, string][] }))
    .filter(({ refs }) => refs.some(([, key]) => keysNow.has(key)));

  const keys = new Map<string, string>(); // old key -> new key
  for (const [k] of defs) owner.deleteComponentProperty(k);
  for (const [k, d] of right) {
    keys.set(k, owner.addComponentProperty(nameOf(k), d.type, d.type === "SLOT" ? "" : (d.defaultValue as string | boolean), {
      ...(d.preferredValues?.length ? { preferredValues: d.preferredValues } : {}),
      ...(d.type === "SLOT" && d.slotSettings ? { slotSettings: d.slotSettings } : {}),
    }));
  }
  for (const { node, refs } of linked) node.componentPropertyReferences = Object.fromEntries(refs.map(([field, key]) => [field, keys.get(key) ?? key]));
  for (const { node, values } of typed) node.setProperties(Object.fromEntries(values.map(([k, value]) => [keys.get(k)!, value])));
}

// Adds the properties a component needs and does not have yet, and connects the layers to them.
function linkProperties(owner: Main, def: ComponentSet, links: Link[], ctx: Ctx): void {
  const known = new Map(Object.keys(owner.componentPropertyDefinitions).map((k) => [k.split("#")[0], k]));
  const byNode = new Map<SceneNode, NonNullable<SceneNode["componentPropertyReferences"]>>();
  const order = propertyOrder(def);
  const unused = new Set<string>(); // the properties Figma made for new slots
  for (const { node, field, prop, slot } of [...links].sort((a, b) => order.indexOf(a.prop) - order.indexOf(b.prop))) {
    let key = known.get(prop);
    if (!key) {
      if (field === "characters") key = owner.addComponentProperty(prop, "TEXT", (node as TextNode).characters);
      else if (field === "visible") key = owner.addComponentProperty(prop, "BOOLEAN", def.toggles[prop] ?? true);
      else if (field === "slotContentId") {
        // In a vertical slot, such as the one of a menu, what is added takes the full width.
        const main = ctx.made.get(slot!.slotFor!);
        key = owner.addComponentProperty(prop, "SLOT", "", { ...(main ? { preferredValues: [{ type: main.type, key: main.key }] } : {}), slotSettings: { stretchChildOnInsert: slot!.dir === "VERTICAL" } });
      } else key = owner.addComponentProperty(prop, "INSTANCE_SWAP", ctx.icons.get(getTag(node, "icon"))!.id);
      known.set(prop, key);
    }
    const own = isSlot(node) ? (node.componentPropertyReferences as { slotContentId?: string } | null)?.slotContentId : undefined; // a slot keeps its link
    if (field === "slotContentId" && own && own !== key) unused.add(own);
    byNode.set(node, { ...(own ? { slotContentId: own } : {}), ...byNode.get(node), [field]: key });
  }
  for (const [node, refs] of byNode) node.componentPropertyReferences = refs;
  for (const key of unused) if (key in owner.componentPropertyDefinitions) owner.deleteComponentProperty(key);
}

// Places the variants in a grid: one column per state (the last property), one row per other combination.
function arrange(set: ComponentSetNode, def: ComponentSet, nodes: ComponentNode[]): void {
  const last = Object.keys(def.variants[0].props).slice(-1)[0];
  const columns = [...new Set(def.variants.map((v) => v.props[last]))];
  const rowKey = (p: Record<string, string>): string => variantName({ ...p, [last]: "" });
  const rows = [...new Set(def.variants.map((v) => rowKey(v.props)))];
  const at = (i: number): [number, number] => [columns.indexOf(def.variants[i].props[last]), rows.indexOf(rowKey(def.variants[i].props))];
  const widths = columns.map((_, c) => Math.max(...nodes.filter((_, i) => at(i)[0] === c).map((n) => n.width)));
  const heights = rows.map((_, r) => Math.max(...nodes.filter((_, i) => at(i)[1] === r).map((n) => n.height)));
  const before = (list: number[], n: number): number => list.slice(0, n).reduce((sum, x) => sum + x + GAP, PAD);
  nodes.forEach((n, i) => {
    const [c, r] = at(i);
    n.x = before(widths, c);
    n.y = before(heights, r);
  });
  // Variants that are not part of this run (made by the user, or for a role now turned off) move below, never away.
  let bottom = before(heights, rows.length);
  let right = before(widths, columns.length);
  for (const n of set.children) if (!nodes.includes(n as ComponentNode)) {
    n.x = PAD;
    n.y = bottom;
    bottom += n.height + GAP;
    right = Math.max(right, PAD + n.width + GAP);
  }
  set.resizeWithoutConstraints(right - GAP + PAD, bottom - GAP + PAD);
}

// ---------- Layers: a layer that is already there is updated, and only a missing one is made ----------

// keepContent: the layers inside stay as they are.
async function drawFrame(node: FrameNode | ComponentNode, f: Frame, ctx: Ctx, links: Link[], keepContent = false): Promise<void> {
  node.layoutMode = f.dir;
  node.clipsContent = clipsContent(f);
  node.primaryAxisAlignItems = f.main ?? "MIN";
  node.counterAxisAlignItems = f.cross ?? "CENTER";
  node.fills = f.bg ? [paint(ctx, f.bg, node)] : [];
  node.strokes = f.border ? [paint(ctx, f.border, node)] : [];
  node.strokeAlign = "INSIDE";
  node.strokesIncludedInLayout = false; // a thicker focus border does not move the content
  const width = f.borderWidth;
  bind(node, ["strokeBottomWeight"], ctx, width);
  bind(node, ["strokeTopWeight", "strokeLeftWeight", "strokeRightWeight"], ctx, f.bottomOnly ? undefined : width);
  bind(node, ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"], ctx, f.radius);
  bind(node, ["paddingTop"], ctx, f.pad?.top ?? f.padV);
  bind(node, ["paddingBottom"], ctx, f.pad?.bottom ?? f.padV);
  bind(node, ["paddingLeft"], ctx, f.pad?.left ?? f.padH);
  bind(node, ["paddingRight"], ctx, f.pad?.right ?? f.padH);
  bind(node, ["itemSpacing"], ctx, f.gap);
  await node.setEffectStyleIdAsync(f.effect ? ctx.effects.get(f.effect)!.id : "");
  if (!f.effect) node.effects = [];

  if (!keepContent) await drawContent(node, f, ctx, links);

  // Sizes come last: they depend on the content. A minimum height keeps the size and still lets large text grow.
  node.minHeight = f.minHeight ?? null;
  node.minWidth = f.minWidth ?? null;
  const fixedW = typeof f.width === "number", fixedH = typeof f.height === "number";
  if (fixedW || fixedH) node.resize(fixedW ? (f.width as number) : node.width, fixedH ? (f.height as number) : node.height);
  node.layoutSizingHorizontal = fixedW ? "FIXED" : f.width === "fill" ? "FILL" : "HUG";
  node.layoutSizingVertical = fixedH ? "FIXED" : f.height === "fill" ? "FILL" : "HUG";
  // The ring follows its parent's final size.
  const ring = f.children.find((c) => c.kind === "ring");
  const arrow = f.children.find((c) => c.kind === "arrow");
  if (arrow?.kind === "arrow") placeArrow(node.children.find((n) => getTag(n, LAYER_TAG) === arrow.name) as RectangleNode, node, arrow);
  for (const bar of f.children) if (bar.kind === "bar") placeBar(node.children.find((n) => getTag(n, LAYER_TAG) === bar.name) as FrameNode, node, bar);
  if (ring?.kind === "ring") placeRing(node.children.find((n) => getTag(n, LAYER_TAG) === ring.name) as FrameNode, node, ctx.vars.get(ring.gap)!);
}

async function drawContent(node: FrameNode | ComponentNode, f: Frame, ctx: Ctx, links: Link[]): Promise<void> {
  const wanted = new Set(f.children.map((c) => c.name));
  for (const c of f.children) {
    if (c.kind !== "frame") continue;
    if (!c.slotFor) regroup(node, c, wanted);
    else if (!node.children.some((n) => isSlot(n) && getTag(n, LAYER_TAG) === c.name)) {
      const anything = c.slotFor === ANYTHING;
      if (anything) for (const g of c.children) if (g.kind === "frame") regroup(node, g, wanted);
      const parts = anything ? node.children.filter((n) => c.children.some((l) => l.name === getTag(n, LAYER_TAG))) : await partsForSlot(node, c, ctx);
      if (!parts.length) continue;
      if (anything) unlink(node as ComponentNode, parts, c);
      const slot = makeSlot(node, c, links);
      for (const p of parts) slot.appendChild(p);
      if (anything) await drawFrame(slot, c, ctx, links); // its layers are brought up to date one last time
    }
  }
  // A copy of a progress bar's Bar, put behind it by hand, is its background: it is used as such, so nothing is there twice.
  if (f.children.some((c) => c.kind === "bar" && c.name === "Background") && !node.children.some((n) => getTag(n, LAYER_TAG) === "Background")) {
    const bars = node.children.filter((n) => getTag(n, LAYER_TAG) === "Bar");
    if (bars.length > 1) { bars[0].name = "Background"; setTag(bars[0], LAYER_TAG, "Background"); }
  }
  // Layers from an earlier run that this version does not have any more go. Layers added by the user stay.
  for (const old of [...node.children]) if (getTag(old, LAYER_TAG) && !wanted.has(getTag(old, LAYER_TAG))) old.remove();
  let index = 0;
  for (const child of f.children) {
    const old = node.children.find((n) => getTag(n, LAYER_TAG) === child.name);
    const made = await drawLayer(node, child, old, ctx, links);
    if (!made) continue;
    if (node.children[index] !== made) node.insertChild(Math.min(index, node.children.length - 1), made);
    index++;
  }
}

// A group that is new in this version, around layers that are already there. When the user has put the same layers in a
// group, that group is used, so nothing is there twice. Otherwise the layers move into a new group and keep their text.
function regroup(node: FrameNode | ComponentNode, group: Frame, wanted: Set<string>): void {
  if (node.children.some((n) => getTag(n, LAYER_TAG) === group.name)) return;
  const inside = new Set(group.children.map((c) => c.name));
  const belongs = (n: SceneNode): boolean => inside.has(getTag(n, LAYER_TAG));
  let frame = node.children.find((n): n is FrameNode => n.type === "FRAME" && !getTag(n, LAYER_TAG) && n.children.length > 0 && n.children.every(belongs));
  if (!frame) {
    const loose = node.children.filter((n) => belongs(n) && !wanted.has(getTag(n, LAYER_TAG)));
    if (!loose.length) return;
    frame = figma.createFrame();
    node.appendChild(frame);
    for (const n of loose) frame.appendChild(n);
  }
  frame.name = group.name;
  setTag(frame, LAYER_TAG, group.name);
}

async function drawLayer(parent: FrameNode | ComponentNode, l: Layer, old: SceneNode | undefined, ctx: Ctx, links: Link[]): Promise<SceneNode | null> {
  const tag = <T extends SceneNode>(n: T): T => {
    n.name = l.name;
    setTag(n, LAYER_TAG, l.name);
    return n;
  };
  if (l.kind === "frame" && l.slotFor) {
    // A slot is filled once. After that its content belongs to the user, and only the slot itself is updated.
    const isNew = !isSlot(old);
    const node = isNew ? makeSlot(parent, l, links) : (old as FrameNode);
    await drawFrame(node, l, ctx, links, !isNew);
    if (isNew && l.emptyHeight && !node.children.length) {
      node.resize(node.width, l.emptyHeight);
      node.layoutSizingHorizontal = "FILL";
      node.layoutSizingVertical = "HUG"; // it takes the height of what is put in it
    }
    if (l.shownBy) links.push({ node, field: "visible", prop: l.shownBy });
    return node;
  }
  if (l.kind === "frame") {
    const node = old?.type === "FRAME" ? old : tag(figma.createFrame());
    if (node.parent !== parent) parent.appendChild(node);
    await drawFrame(node, l, ctx, links);
    if (l.shownBy) links.push({ node, field: "visible", prop: l.shownBy });
    return node;
  }
  if (l.kind === "ring") {
    const node = old?.type === "FRAME" ? old : tag(figma.createFrame());
    if (node.parent !== parent) parent.appendChild(node);
    node.layoutPositioning = "ABSOLUTE";
    node.fills = [];
    node.strokes = [paint(ctx, l.border, node)];
    node.strokeAlign = "OUTSIDE";
    bind(node, ["strokeTopWeight", "strokeBottomWeight", "strokeLeftWeight", "strokeRightWeight"], ctx, l.borderWidth);
    bind(node, ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"], ctx, l.radius);
    return node; // drawFrame places it, once the parent has its size
  }
  if (l.kind === "arrow") {
    const node = old?.type === "RECTANGLE" ? old : tag(figma.createRectangle());
    if (node.parent !== parent) parent.appendChild(node);
    node.layoutPositioning = "ABSOLUTE";
    node.fills = [paint(ctx, l.color, node)];
    return node; // drawFrame places it, like the ring
  }
  if (l.kind === "bar") {
    const node = old?.type === "FRAME" ? old : tag(figma.createFrame());
    if (node.parent !== parent) parent.appendChild(node);
    node.layoutPositioning = "ABSOLUTE";
    node.fills = [paint(ctx, l.color, node)];
    bind(node, ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"], ctx, l.radius);
    await node.setEffectStyleIdAsync(l.effect ? ctx.effects.get(l.effect)!.id : "");
    if (!l.effect) node.effects = [];
    return node; // drawFrame places it, like the ring
  }
  if (l.kind === "arc") {
    const node = old?.type === "ELLIPSE" ? old : tag(figma.createEllipse());
    if (node.parent !== parent) parent.appendChild(node);
    drawArc(node, l);
    node.fills = [paint(ctx, l.color, node)];
    return node;
  }
  if (l.kind === "text") return drawText(parent, l, old, ctx, links, tag);
  if (l.kind === "icon") return drawIcon(parent, l, old, ctx, links, tag);

  // An instance of another component. One that is there is kept, with whatever was typed in it.
  const shown = (n: InstanceNode): InstanceNode => {
    if (l.bg) n.fills = [paint(ctx, l.bg, n)];
    if (l.shownBy) links.push({ node: n, field: "visible", prop: l.shownBy });
    return n;
  };
  if (old?.type === "INSTANCE") return shown(old);
  const main = ctx.made.get(l.set);
  if (!main) {
    if (l.optional) return null;
    throw new Error(`the ${l.set} component is missing.`);
  }
  const wanted = { ...l.variant, ...extraProps(main, l.variant) };
  const source = main.type === "COMPONENT_SET" ? main.children.find((c) => sameVariant(c.name, wanted)) : main;
  if (source?.type !== "COMPONENT" && l.optional) return null; // that variant needed a token the file does not have
  if (source?.type !== "COMPONENT") throw new Error(`the ${l.set} component has no variant ${variantName(l.variant)}.`);
  const node = tag(source.createInstance());
  parent.appendChild(node);
  const values: Record<string, string | boolean> = {};
  for (const [key, p] of Object.entries(node.componentProperties)) {
    const name = key.split("#")[0];
    if (l.texts[name] !== undefined) values[key] = l.texts[name];
    else if (l.off?.includes(name)) values[key] = false;
    else if (l.icon && p.type === "INSTANCE_SWAP") values[key] = ctx.icons.get(l.icon)!.id;
  }
  node.setProperties(values);
  if (l.fill) node.layoutSizingHorizontal = "FILL";
  return shown(node);
}

// A ring, or its top quarter, that fills its parent and grows with it.
function drawArc(node: EllipseNode, a: Arc): void {
  node.layoutPositioning = "ABSOLUTE";
  node.constraints = { horizontal: "MIN", vertical: "MIN" };
  node.resize(a.size, a.size);
  node.x = 0;
  node.y = 0;
  node.constraints = { horizontal: "SCALE", vertical: "SCALE" };
  const from = a.quarter ? -Math.PI * 0.75 : 0;
  node.arcData = { startingAngle: from, endingAngle: from + (a.quarter ? Math.PI / 2 : Math.PI * 2), innerRadius: 1 - (a.thickness * 2) / a.size };
  node.opacity = a.opacity ?? 1;
}

// The ring sits outside its parent by the gap on every side, and follows it when it is resized.
function placeRing(ring: FrameNode, parent: FrameNode | ComponentNode, gap: Variable): void {
  const value = gap.resolveForConsumer(parent).value as number;
  ring.constraints = { horizontal: "MIN", vertical: "MIN" };
  ring.resize(parent.width + value * 2, parent.height + value * 2);
  ring.x = -value;
  ring.y = -value;
  ring.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
}

// A part of a progress bar starts at the left and keeps its share when its parent gets wider.
function placeBar(node: FrameNode, parent: FrameNode | ComponentNode, b: Bar): void {
  node.constraints = { horizontal: "MIN", vertical: "MIN" };
  node.resize(parent.width * b.share, parent.height);
  node.x = 0;
  node.y = 0;
  node.constraints = { horizontal: "SCALE", vertical: "STRETCH" };
}

// The arrow: its center is at the middle of its side, a little inside the edge, and stays there when the text gets longer.
function placeArrow(node: RectangleNode, parent: FrameNode | ComponentNode, a: Arrow): void {
  const x = a.side === "left" ? a.inset : a.side === "right" ? parent.width - a.inset : parent.width / 2;
  const y = a.side === "top" ? a.inset : a.side === "bottom" ? parent.height - a.inset : parent.height / 2;
  const turn = Math.SQRT1_2; // the sine and cosine of 45 degrees
  node.constraints = { horizontal: "MIN", vertical: "MIN" };
  node.resize(a.size, a.size);
  node.cornerRadius = a.radius;
  node.relativeTransform = [[turn, -turn, x], [turn, turn, y - a.size * turn]];
  node.constraints = {
    horizontal: a.side === "left" ? "MIN" : a.side === "right" ? "MAX" : "CENTER",
    vertical: a.side === "top" ? "MIN" : a.side === "bottom" ? "MAX" : "CENTER",
  };
}

async function drawText(parent: FrameNode | ComponentNode, l: Words, old: SceneNode | undefined, ctx: Ctx, links: Link[], tag: <T extends SceneNode>(n: T) => T): Promise<TextNode> {
  const style = ctx.styles.get(l.style)!;
  let node: TextNode;
  if (old?.type === "TEXT") node = old; // it keeps the words it has
  else {
    node = figma.createText();
    node.fontName = style.fontName;
    node.characters = l.text;
    tag(node);
    parent.appendChild(node);
  }
  await node.setTextStyleIdAsync(style.id);
  node.fills = [paint(ctx, l.color, node)];
  if (l.fill) { node.layoutSizingHorizontal = "FILL"; node.textAutoResize = "HEIGHT"; }
  if (l.center) node.textAlignHorizontal = "CENTER";
  if (l.prop) links.push({ node, field: "characters", prop: l.prop });
  if (l.shownBy) links.push({ node, field: "visible", prop: l.shownBy });
  return node;
}

function drawIcon(parent: FrameNode | ComponentNode, l: Icon, old: SceneNode | undefined, ctx: Ctx, links: Link[], tag: <T extends SceneNode>(n: T) => T): InstanceNode {
  const node = old?.type === "INSTANCE" ? old : tag(((l.swap && ctx.swaps.get(l.swap)) || ctx.icons.get(l.icon)!).createInstance());
  if (node.parent !== parent) parent.appendChild(node);
  node.resize(l.size, l.size);
  for (const v of node.findAllWithCriteria({ types: ["VECTOR", "BOOLEAN_OPERATION"] })) {
    if (Array.isArray(v.fills) && v.fills.length) v.fills = [paint(ctx, l.color, v)];
    if (v.strokes.length) v.strokes = [paint(ctx, l.color, v)];
  }
  setTag(node, "icon", l.icon);
  if (l.swap) links.push({ node, field: "mainComponent", prop: l.swap });
  if (l.shownBy) links.push({ node, field: "visible", prop: l.shownBy });
  return node;
}

// ---------- Values bound to variables ----------

// The paint also carries the color and opacity the variable has on that layer: with a placeholder, a layer that was already bound
// to the same variable can show the placeholder.
function paint(ctx: Ctx, name: string, node: SceneNode): SolidPaint {
  const variable = ctx.vars.get(name)!;
  const { r, g, b, a = 1 } = variable.resolveForConsumer(node).value as RGB & { a?: number };
  return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r, g, b }, opacity: a }, "color", variable);
}

// Binds a variable, or with no name takes the old one away and goes back to 0.
function bind(node: FrameNode | ComponentNode, fields: (VariableBindableNodeField & keyof FrameNode)[], ctx: Ctx, name: string | undefined): void {
  for (const field of fields) {
    node.setBoundVariable(field, name ? ctx.vars.get(name)! : null);
    if (!name) (node as unknown as Record<string, number>)[field] = 0;
  }
}
