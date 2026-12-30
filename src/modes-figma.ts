// Figma modes of the four collections (foundations-spec.md section 5.8). Figma API only, no logic of
// the spec: it finds which existing mode belongs to each planned theme or appearance, renames a mode in
// place when its theme or appearance was renamed, adds missing modes, and reports modes nobody uses.
// It never deletes a mode.

import type { Inputs, Plan, ReportEntry } from "./foundations.ts";

// Stored on each collection: which Figma mode belongs to which theme or appearance.
// A theme or appearance keeps its key when renamed, so its mode is found again and renamed in place.
const MODE_KEYS = "mode-keys";

// The collections this plugin makes. Everything else in the file belongs to the user.
export const OUR_COLLECTIONS = ["Primitives", "Theme", "Appearance", "ColorScheme"];

// One planned mode and the existing Figma mode it maps to (none yet when it will be added).
export type ModeMatch = { collection: string; name: string; key: string; modeId?: string; added?: boolean };

// The key of every planned mode: Light and Dark by name, themes and extra appearances by the key the
// form gives them (so a rename keeps the key), or by name when the form sent none.
function plannedModes(plan: Plan, inputs: Inputs): { collection: string; name: string; key: string }[] {
  const out: { collection: string; name: string; key: string }[] = [];
  for (const c of plan.collections) {
    c.modes.forEach((name, i) => {
      let key = name;
      if (c.name === "Theme") key = inputs.themeKeys?.[i] || name;
      // ColorScheme has the same modes as Appearance, with the same keys (section 3.5).
      // The extra appearances are the last modes, in the order of the inputs.
      const extras = inputs.extraAppearances ?? [];
      if (c.name === "Appearance" || c.name === "ColorScheme") key = extras[i - (c.modes.length - extras.length)]?.key || name;
      out.push({ collection: c.name, name, key });
    });
  }
  return out;
}

function storedKeys(col: VariableCollection | undefined): Record<string, string> {
  try {
    return col ? JSON.parse(col.getPluginData(MODE_KEYS) || "{}") : {};
  } catch {
    return {};
  }
}

// Finds the existing mode of each planned mode: first the mode stored for its key (it may have been
// renamed since), then a mode with its name. Every key is looked up before any name, so a theme never takes
// by name a mode that belongs to another theme. Reads only; nothing is renamed or added here.
export function matchModes(plan: Plan, inputs: Inputs, collections: VariableCollection[]): ModeMatch[] {
  const used = new Set<string>();
  const found: ModeMatch[] = plannedModes(plan, inputs);
  const look = (isIt: (mode: { modeId: string; name: string }, m: ModeMatch, col: VariableCollection) => boolean): void => {
    for (const m of found) {
      const col = collections.find((c) => c.name === m.collection);
      if (!col || m.modeId) continue;
      m.modeId = col.modes.find((x) => !used.has(x.modeId) && isIt(x, m, col))?.modeId;
      if (m.modeId) used.add(m.modeId);
    }
  };
  look((mode, m, col) => mode.modeId === storedKeys(col)[m.key]);
  look((mode, m) => mode.name === m.name);
  return found;
}

// Every existing mode of the four collections that no planned mode maps to. Left alone.
export function findOrphanModes(modes: ModeMatch[], collections: VariableCollection[]): ReportEntry[] {
  const matched = new Set(modes.map((m) => m.modeId));
  const out: ReportEntry[] = [];
  for (const col of collections) {
    if (!OUR_COLLECTIONS.includes(col.name)) continue;
    // A new collection's untouched "Mode 1" is reused, so it is not an orphan.
    if (col.modes.length === 1 && col.modes[0].name === "Mode 1") continue;
    for (const m of col.modes) {
      if (matched.has(m.modeId)) continue;
      out.push({
        check: "orphan_mode",
        severity: "warning",
        collection: col.name,
        token: "",
        mode: m.name,
        expected: "in inputs",
        actual: "not in inputs",
        message: `The mode "${m.name}" is not in the inputs. Left untouched; the plugin never deletes modes. You can delete it in Figma.`,
      });
    }
  }
  return out;
}

// A renamed mode cannot take a name that another mode of the collection keeps. A mode of this plan does not
// keep it: planned names are all different, so it gets another name in the same run (two themes can swap names).
// Checked before anything is written, so nothing changes when it fails.
export function checkRenames(modes: ModeMatch[], collections: VariableCollection[]): void {
  const planned = new Set(modes.map((m) => m.modeId));
  for (const m of modes) {
    const col = collections.find((x) => x.name === m.collection);
    const clash = col?.modes.find((x) => x.name === m.name && x.modeId !== m.modeId && !planned.has(x.modeId));
    if (m.modeId && clash) {
      throw new Error(`Cannot rename a mode to "${m.name}" in ${m.collection}: another mode already has that name. Rename or delete it in Figma first. Nothing was changed.`);
    }
  }
}

// Adds every collection and mode the plan needs, before anything else is written (section 5.8). A Figma plan can
// limit the number of modes, and only adding one tells. If Figma refuses, the empty modes and collections added
// here are taken away again, so the file is as it was. createCollection makes a new, empty collection.
// Returns the collections, and the modes with the id of the Figma mode each one now has.
export function addMissingModes(
  modes: ModeMatch[], collections: VariableCollection[], createCollection: (name: string) => VariableCollection,
): { modes: ModeMatch[]; collections: VariableCollection[] } {
  const all = [...collections];
  const undo: (() => void)[] = [];
  const out: ModeMatch[] = [];
  let current = modes[0];
  try {
    for (const m of modes) {
      current = m;
      let col = all.find((c) => c.name === m.collection);
      if (!col) {
        const made = createCollection(m.collection);
        undo.push(() => made.remove());
        all.push(made);
        col = made;
      }
      if (m.modeId) { out.push(m); continue; }
      // A new collection starts with one mode called "Mode 1": the first planned mode takes it (renamed later).
      const first = !out.some((x) => x.collection === m.collection);
      if (first && col.modes.length === 1 && col.modes[0].name === "Mode 1") {
        out.push({ ...m, modeId: col.modes[0].modeId });
        continue;
      }
      // Another mode may still have this name until it is renamed, so the new one gets its final name later.
      const taken = col.modes.some((x) => x.name === m.name);
      const owner = col;
      const modeId = owner.addMode(taken ? temporaryName(owner, m.name) : m.name);
      undo.push(() => owner.removeMode(modeId));
      out.push({ ...m, modeId, added: true });
    }
  } catch (e) {
    for (const step of undo.reverse()) step();
    throw new Error(
      `Figma did not allow adding the mode "${current.name}" to the ${current.collection} collection. ` +
      `Your Figma plan may limit the number of modes per collection. Use fewer themes or appearances. Nothing was changed. (${e instanceof Error ? e.message : e})`,
    );
  }
  return { modes: out, collections: all };
}

// A name no mode of the collection has, for a mode that waits for its planned name: "Dark theme (new)".
function temporaryName(col: VariableCollection, name: string): string {
  let free = `${name} (new)`;
  for (let n = 2; col.modes.some((x) => x.name === free); n++) free = `${name} (new ${n})`;
  return free;
}

// Gives every mode of a collection its planned name (section 5.8). Returns mode name -> mode id, and stores
// each key's mode id.
export function nameModes(col: VariableCollection, wanted: ModeMatch[]): Record<string, string> {
  const ids: Record<string, string> = {};
  const keys = storedKeys(col);
  const modeOf = (m: ModeMatch) => col.modes.find((x) => x.modeId === m.modeId)!;
  // Two modes never share a name on the way. A mode that gives its name to another one first gets a
  // temporary name, and then every planned name is free, also when two themes swap names.
  for (const m of wanted) {
    const old = modeOf(m).name;
    if (old !== m.name && wanted.some((x) => x.name === old)) col.renameMode(modeOf(m).modeId, temporaryName(col, m.name));
  }
  for (const m of wanted) {
    const { name, key } = m;
    const mode = modeOf(m);
    if (mode.name !== name) col.renameMode(mode.modeId, name);
    ids[name] = mode.modeId;
    keys[key] = mode.modeId;
  }
  col.setPluginData(MODE_KEYS, JSON.stringify(keys));
  return ids;
}
