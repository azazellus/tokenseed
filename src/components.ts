// Describes the Figma components the plugin can make (components-spec.md, tokens.json components):
// each one is a set of variants, and each variant is a small tree of layers. Every color, padding, gap, radius,
// border width and text in a layer is the name of a variable or a text style.
// Pure functions, no Figma API: src/components-figma.ts draws what this file describes.

import type { Spec } from "./foundations.ts";

// What the user chose on the Components page of the window.
export type ComponentChoices = {
  components: string[]; // names from tokens.json components.groups
  effects: string; strokes: string; platform: string; // values from components.options
};

// The size of a layer along one axis: a number of pixels, its content ("hug") or its parent ("fill").
type Size = number | "hug" | "fill";

// A frame. Every value is a variable name, except the plain sizes.
export type Frame = {
  kind: "frame"; name: string; dir: "HORIZONTAL" | "VERTICAL";
  bg?: string; border?: string; borderWidth?: string;
  bottomOnly?: boolean; // the border is drawn on the bottom edge only
  radius?: string; padV?: string; padH?: string; gap?: string;
  pad?: Record<"top" | "right" | "bottom" | "left", string>; // instead of padV and padH, when the sides differ
  effect?: string; // the name of an effect style
  clip?: boolean; // what is larger than the frame is cut at its edge
  shownBy?: string; // the on/off property that shows it
  slotFor?: string; // a slot: its content can be changed in every copy. The component suggested for it, or ANYTHING
  slotProp?: string; // the name of a slot's property, when it is not the name of the frame
  emptyHeight?: number; // the height of a slot that starts empty
  width?: Size; height?: Size; minHeight?: number; minWidth?: number; // default: hug
  main?: "MIN" | "CENTER" | "MAX"; cross?: "MIN" | "CENTER" | "MAX"; // default: MIN and CENTER
  children: Layer[];
};
// A text. center: its words are in the middle of its box. prop: the component property that edits it. shownBy: the on/off property that shows it.
export type Words = { kind: "text"; name: string; text: string; color: string; style: string; fill?: boolean; center?: boolean; prop?: string; shownBy?: string };
// An icon, an instance of one of the ICONS. swap: the component property that replaces it.
export type Icon = { kind: "icon"; name: string; icon: string; size: number; color: string; swap?: string; shownBy?: string };
// The focus ring: it floats around its parent, so a focused component keeps its size.
export type FocusRing = { kind: "ring"; name: string; border: string; borderWidth: string; gap: string; radius: string };
// An instance of another component. optional: left out when that component is not in the file.
// off: its on/off properties that are turned off. icon: the icon it shows. bg: a background of its own here. shownBy: the on/off property that shows it.
export type Use = {
  kind: "use"; name: string; set: string; variant: Record<string, string>; texts: Record<string, string>;
  fill?: boolean; optional?: boolean; off?: string[]; icon?: string; bg?: string; shownBy?: string;
};
// The arrow of a tooltip: a square turned by 45 degrees in the middle of one side. radius: of its corners, in pixels.
// inset: how far its center is inside the edge.
export type Arrow = { kind: "arrow"; name: string; side: "top" | "bottom" | "left" | "right"; size: number; radius: number; inset: number; color: string };
// A ring, or a quarter of one at the top. It fills its parent. opacity: of the whole layer.
export type Arc = { kind: "arc"; name: string; size: number; thickness: number; quarter: boolean; color: string; opacity?: number };
// A part of a progress bar: a share (0 to 1) of its parent's width, at any width. effect: the name of an effect style.
export type Bar = { kind: "bar"; name: string; share: number; color: string; radius: string; effect?: string };
export type Layer = Frame | Words | Icon | FocusRing | Arrow | Arc | Bar | Use;

// A slot that no component is suggested for.
export const ANYTHING = "anything";

export type Variant = { props: Record<string, string>; root: Frame }; // props: { Size: "Small", State: "Hover" }
export type ComponentSet = {
  name: string; description: string;
  toggles: Record<string, boolean>; // on/off properties and their default
  added?: Record<string, string>; // properties a later version added, with the value the older variants stand for
  retired?: Record<string, string>; // properties an earlier version had, with the only value that stays
  states?: Record<string, Record<string, string>>; // values State had before the added properties, with what each one is now
  clicks?: { from: Record<string, string>; to: Record<string, string>; seconds: number }[]; // prototype: a click changes one variant to another
  variants: Variant[]; // one variant with no props: a single component, not a set
};
// One shadow layer. Its color is an Appearance variable; its sizes are in pixels.
export type ShadowLayer = { type: "DROP_SHADOW" | "INNER_SHADOW"; color: string; x: number; y: number; blur: number; spread: number };
export type EffectStyleDef = { name: string; layers: ShadowLayer[] };
export type ComponentPlan = { pages: { name: string; components: string[] }[]; sets: ComponentSet[]; effectStyles: EffectStyleDef[]; icons: string[]; problems: string[] };

// "Clip content" in Figma. A frame with a border and an effect is clipped, or the effect would also change its border.
// The exception is a frame with a focus ring: the ring is outside the frame, so clipping would hide it.
export const clipsContent = (f: Frame): boolean =>
  f.clip ?? (!!f.border && !!f.effect && !f.children.some((c) => c.kind === "ring"));

// The icons, drawn as 2px lines on a 24px square.
export const ICONS: Record<string, string> = {
  add: "M12 5v14M5 12h14",
  "chevron-down": "M6 9l6 6 6-6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  "chevron-right": "M9 6l6 6-6 6",
  "chevron-left": "M15 6l-6 6 6 6",
  "chevron-up": "M6 15l6-6 6 6",
  close: "M6 6l12 12M18 6L6 18",
  user: "M16 8a4 4 0 1 1-8 0a4 4 0 0 1 8 0M4.5 20a7.5 7.5 0 0 1 15 0",
  success: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M8 12.3l2.8 2.8 5-5.6",
  danger: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M9 9l6 6M15 9l-6 6",
  warning: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M12 7.5v5.5M12 16.4v.1",
  info: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M12 11v5.5M12 7.5v.1",
};

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const ROLES = ["success", "warning", "danger", "info"];

// The names of every component on the list, in order.
export const componentNames = (spec: Spec): string[] => (spec.components.groups as { components: string[] }[]).flatMap((g) => g.components);

// The name a component has in Figma: PascalCase, so "Icon button" is IconButton and "Icon/chevron-down" is Icon/ChevronDown.
export const figmaName = (name: string): string =>
  name.split("/").map((part) => part.split(/[^A-Za-z0-9]+/).map(capital).join("")).join("/");

// Any saved or sent choices, made safe: unknown values become the defaults. With none, every component is chosen.
export function readChoices(spec: Spec, raw: Partial<ComponentChoices> | null | undefined): ComponentChoices {
  const options = spec.components.options as Record<string, { values: Record<string, string>; default: string }>;
  const pick = (key: "effects" | "strokes" | "platform"): string => {
    const value = raw?.[key];
    return typeof value === "string" && Object.keys(options[key].values).includes(value) ? value : options[key].default;
  };
  const all = componentNames(spec);
  // Choices saved before Segmented control was a component of its own: Tabs had a look, and "segmented" was the default one.
  const older = (raw as { tabs?: unknown } | null | undefined)?.tabs;
  const saved = Array.isArray(raw?.components) && older !== undefined && older !== "underline"
    ? raw.components.map((n) => (n === "Tabs" ? "Segmented control" : n)) : raw?.components;
  const components = Array.isArray(saved) ? all.filter((n) => saved.includes(n)) : all;
  return { components, effects: pick("effects"), strokes: pick("strokes"), platform: pick("platform") };
}

// source: the names of the file's Theme and Appearance variables, and of its text styles.
export function buildComponents(spec: Spec, choices: ComponentChoices, source: { variables: Iterable<string>; textStyles: Iterable<string> }): ComponentPlan {
  const c = spec.components;
  const variables = new Set(source.variables);
  const textStyles = new Set(source.textStyles);
  const plan: ComponentPlan = { pages: c.pages, sets: [], effectStyles: [], icons: [], problems: [] };

  // The chosen platform's text styles must all be there: without them the texts have nothing to follow.
  const style: Record<string, string> = Object.fromEntries(
    Object.entries(c.textStyles[choices.platform] as Record<string, string>).map(([k, v]) => [k, `${choices.platform}/${v}`]));
  const missingStyles = [...new Set(Object.values(style).filter((n) => !textStyles.has(n)))];
  if (missingStyles.length) {
    plan.problems.push(`No component was made: the ${c.options.platform.values[choices.platform]} text styles are not all in the file (missing: ${missingStyles.join(", ")}). Generate them first, or choose another platform.`);
    return plan;
  }

  const sizes = c.sizes;
  const lay = c.layout;
  const stroke: string = c.strokes[choices.strokes];
  const strong: string = c.strokes.strong;
  const off = c.disabled;
  const effect = (key: string | undefined): string | undefined => (key && choices.effects === "on" ? c.effectStyles[key].name : undefined);
  const ring = (radius: string): FocusRing => ({ kind: "ring", name: "Focus ring", ...c.focusRing, radius });
  const fill = (s: string, values: Record<string, string>): string => s.replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const words = (name: string, text: string, color: string, styleKey: string, more: Partial<Words> = {}): Words =>
    ({ kind: "text", name, text, color, style: style[styleKey], prop: name, ...more });

  const add = (name: string, description: string, variants: Variant[], toggles: Record<string, boolean> = {}, more: Pick<ComponentSet, "added" | "retired" | "states" | "clicks"> = {}): void => {
    // A variant is made only when every variable it names is in the file (a status role can be turned off).
    const ok = variants.filter((v) => layerVariables(v.root).every((n) => variables.has(n)));
    if (ok.length) plan.sets.push({ name, description, toggles, ...more, variants: ok });
    else plan.problems.push(`${name} was not made: the file does not have the tokens it needs. Update the tokens first.`);
  };

  // Figma cannot turn it, so it is drawn still.
  const spinner = (size: number, track: string, arc: string, opacity?: number): Frame => ({
    kind: "frame", name: "Spinner", dir: "HORIZONTAL", width: size, height: size, children: [
      { kind: "arc", name: "Track", size, thickness: lay.spinnerThickness, quarter: false, color: track, opacity },
      { kind: "arc", name: "Arc", size, thickness: lay.spinnerThickness, quarter: true, color: arc },
    ],
  });

  // ---------- Button and icon button: size, style, hierarchy and state ----------
  const buttons = (iconOnly: boolean): Variant[] => {
    const b = c.button;
    const out: Variant[] = [];
    for (const Size of Object.keys(sizes.button)) for (const [Style, role] of Object.entries(b.styles as Record<string, string>)) {
      if (!variables.has(`color/bg/action/${role}/default`)) continue; // this role is turned off: no variant of it, disabled ones included
      for (const [Hierarchy, h] of Object.entries(b.hierarchies as Record<string, any>)) for (const State of ["Default", "Hover", "Pressed", "Focus", "Disabled", "Loading"]) {
        const loading = State === "Loading";
        const disabled = State === "Disabled";
        const active = State === "Hover" || State === "Pressed";
        const values = { role, state: active ? State.toLowerCase() : "default" };
        const bg: string | undefined = h.bg ?? (active ? h.activeBg : undefined);
        const text = disabled ? off.text : fill(active && h.activeText ? h.activeText : h.text, values);
        const iconColor = disabled ? off.icon : h.icon ?? text;
        const border = disabled ? undefined : h.border;
        const height: number = sizes.button[Size];
        const styleKey = Size === "Small" ? "buttonSmall" : Size === "Large" ? "buttonLarge" : "button";
        const root: Frame = {
          kind: "frame", name: "", dir: "HORIZONTAL", main: "CENTER",
          bg: disabled ? (h.bg ? off.bg : undefined) : bg && fill(bg, values),
          border, borderWidth: border && stroke, radius: b.radius, gap: b.gap,
          effect: disabled ? undefined : effect(h.effect),
          children: iconOnly
            ? [loading ? spinner(lay.iconButtonIcon[Size], iconColor, iconColor, c.spinner.buttonTrackOpacity) : { kind: "icon", name: "Icon", icon: "add", size: lay.iconButtonIcon[Size], color: iconColor, swap: "Icon" }]
            : [
              loading ? spinner(lay.buttonIcon[Size], iconColor, iconColor, c.spinner.buttonTrackOpacity) : { kind: "icon", name: "Left icon", icon: "add", size: lay.buttonIcon[Size], color: iconColor, swap: "Left icon", shownBy: "Show left icon" },
              words("Label", "Button", text, styleKey),
              { kind: "icon", name: "Right icon", icon: "chevron-down", size: lay.buttonIcon[Size], color: iconColor, swap: "Right icon", shownBy: "Show right icon" },
            ],
        };
        if (iconOnly) { root.width = height; root.height = height; } else { root.minHeight = height; root.padH = b.paddingHorizontal[Size]; }
        if (State === "Focus") root.children.push(ring(b.radius));
        out.push({ props: { Size, Style, Hierarchy, State }, root });
      }
    }
    return out;
  };

  // ---------- Input field, text area and select ----------
  // State is what the person does, Filled is whether there is a value, and Error is whether something is wrong.
  // A disabled field is not checked, so there is no Error with Disabled.
  type Look = { State: string; filled: boolean; error: boolean };
  const looks: Look[] = [false, true].flatMap((filled) => [false, true].flatMap((error) =>
    ["Default", "Hover", "Focus", "Disabled"].filter((s) => !(error && s === "Disabled")).map((State) => ({ State, filled, error }))));
  const lookProps = (l: Look): Record<string, string> => ({ Filled: l.filled ? "On" : "Off", Error: l.error ? "On" : "Off", State: l.State });
  const valueColor = (l: Look): string => (l.State === "Disabled" ? off.text : l.filled ? c.field.filledValue : c.field.value);

  const fields = (type: "Input field" | "Text area" | "Select"): Variant[] => looks.map((l) => {
    const f = c.field, disabled = l.State === "Disabled", area = type === "Text area";
    const value = words("Value", type === "Select" ? "Choose one" : "Placeholder", valueColor(l), "body", { fill: true });
    const box = fieldBox(l, type === "Select" ? "raised" : "sunken",
      type === "Select" ? [value, { kind: "icon", name: "Arrow", icon: "chevron-down", size: lay.icon, color: disabled ? off.icon : f.icon }]
        : [l.State === "Focus" ? withCursor(value, l.filled, area) : value]);
    if (area) { box.height = lay.textAreaHeight; box.cross = "MIN"; box.padV = f.textAreaPaddingVertical; } else box.minHeight = sizes.field;
    return {
      props: { ...(type === "Text area" ? {} : { "Label position": "Outside" }), ...lookProps(l) } as Record<string, string>,
      root: fieldRoot([
        words("Label", "Label", disabled ? off.text : f.label, "label", { fill: true, shownBy: "Show label" }),
        box,
        words("Helper", "Helper text", helperColor(l), "helper", { fill: true, shownBy: "Show helper" }),
      ]),
    };
  });
  // The label inside: it rests in an empty field like a placeholder, and moves to the top, smaller, to make room for the value.
  // A select has no cursor to make room for, so its label only moves when an option is chosen.
  const insideFields = (type: "Input field" | "Select"): Variant[] => looks.map((l) => {
    const f = c.field, select = type === "Select", focus = l.State === "Focus" && !select;
    const value = words("Value", select ? "Choose one" : "Placeholder", valueColor(l), "body", { fill: true });
    const below: Layer[] = focus ? [withCursor(l.filled ? value : undefined, l.filled, false)] : l.filled ? [value] : [];
    const texts: Layer[] = [
      words("Label", "Label", l.State === "Disabled" ? off.text : f.labelInside.color, below.length ? "helper" : "body", { fill: true, shownBy: "Show label" }),
      ...below,
    ];
    const box = select ? fieldBox(l, "raised", [
      { kind: "frame", name: "Text", dir: "VERTICAL", cross: "MIN", width: "fill", children: texts },
      { kind: "icon", name: "Arrow", icon: "chevron-down", size: lay.icon, color: l.State === "Disabled" ? off.icon : f.icon },
    ]) : fieldBox(l, "sunken", texts);
    if (!select) Object.assign(box, { dir: "VERTICAL", main: "CENTER", cross: "MIN", gap: undefined });
    box.minHeight = sizes.fieldLabelInside;
    return {
      props: { "Label position": "Inside", ...lookProps(l) },
      root: fieldRoot([box, {
        // The same padding as the field, so the helper text starts where the label starts.
        kind: "frame", name: "Helper line", dir: "HORIZONTAL", width: "fill", padH: f.paddingHorizontal, shownBy: "Show helper",
        children: [words("Helper", "Helper text", helperColor(l), "helper", { fill: true })],
      }]),
    };
  });
  // What the fields made by an earlier version become.
  const fieldHistory = {
    added: { Filled: "Off", Error: "Off" }, retired: { Size: "Medium" },
    states: { Typing: { Filled: "On", State: "Focus" }, Filled: { Filled: "On", State: "Default" }, Error: { Filled: "On", Error: "On", State: "Default" } },
  };
  // A click on a field with the label inside takes it to Focus.
  const fieldClicks = (): ComponentSet["clicks"] => looks.filter((l) => l.State === "Default" || l.State === "Hover").map((l) => {
    const from = { "Label position": "Inside", ...lookProps(l) };
    return { from, to: { ...from, State: "Focus" }, seconds: c.field.labelInside.clickSeconds };
  });
  // Label position came later: the fields made before it have their label outside.
  const insideHistory = () => ({ ...fieldHistory, added: { "Label position": "Outside", ...fieldHistory.added }, clicks: fieldClicks() });
  const helperColor = (l: Look): string => (l.State === "Disabled" ? off.text : l.error ? c.field.errorHelper : c.field.helper);
  // A line with the text cursor: after a value, or before a placeholder. In a text area it is on the last line of the value.
  // The cursor stands in a box as tall as a line of text, so it is centered on that line.
  const withCursor = (value: Words | undefined, filled: boolean, area: boolean): Frame => {
    const line = (spec.textStyles.groups[choices.platform] as { name: string; lineHeight: number }[]).find((s) => `${choices.platform}/${s.name}` === style.body)!.lineHeight;
    const cursor: Frame = {
      kind: "frame", name: "Cursor", dir: "HORIZONTAL", width: lay.cursorWidth, height: line,
      children: [{ kind: "frame", name: "Line", dir: "HORIZONTAL", width: lay.cursorWidth, height: lay.cursorHeight, bg: c.field.cursor, children: [] }],
    };
    return {
      kind: "frame", name: "Typed", dir: "HORIZONTAL", width: "fill", cross: !area ? "CENTER" : filled ? "MAX" : "MIN", clip: true,
      children: !value ? [cursor] : filled ? [{ ...value, fill: false }, cursor] : [cursor, value],
    };
  };
  const fieldBox = (l: Look, look: string, children: Layer[]): Frame => {
    const f = c.field, disabled = l.State === "Disabled";
    return {
      kind: "frame", name: "Field", dir: "HORIZONTAL", width: "fill",
      bg: disabled ? off.bg : f.bg, border: l.error ? f.border.Error : f.border[l.State], borderWidth: l.State === "Focus" ? strong : stroke, radius: f.radius,
      padH: f.paddingHorizontal, gap: c.control.gap, effect: disabled ? undefined : effect(look), children,
    };
  };
  const fieldRoot = (children: Layer[]): Frame => ({ kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.fieldWidth, gap: c.field.gap, children });

  // ---------- Checkbox, radio button and switch ----------
  const controls = (type: "Checkbox" | "Radio button" | "Switch"): Variant[] => ["Off", "On"].flatMap((Selected) => ["Default", "Focus", "Disabled"].map((State) => {
    const k = c.control;
    const on = Selected === "On", disabled = State === "Disabled", isSwitch = type === "Switch";
    const mark: string = disabled ? off.icon : on ? k.on.mark : k.off.knob;
    const dot = (name: string, size: number, raised: boolean): Frame =>
      ({ kind: "frame", name, dir: "HORIZONTAL", width: size, height: size, bg: mark, radius: k.roundRadius, effect: raised ? effect("raised") : undefined, children: [] });
    const box: Frame = {
      kind: "frame", name: type, dir: "HORIZONTAL", main: isSwitch ? (on ? "MAX" : "MIN") : "CENTER",
      width: isSwitch ? lay.switchWidth : sizes.control, height: isSwitch ? lay.switchHeight : sizes.control,
      bg: disabled ? off.bg : on ? k.on.bg : isSwitch ? k.off.switchBg : k.off.bg,
      border: disabled ? off.border : on ? k.on.border : k.off.border, borderWidth: stroke,
      radius: type === "Checkbox" ? k.checkboxRadius : k.roundRadius, padH: isSwitch ? k.switchPadding : undefined,
      effect: disabled ? undefined : effect(on ? "raised" : "sunken"),
      children: isSwitch ? [dot("Knob", lay.switchKnob, !disabled)]
        : !on ? []
        : type === "Checkbox" ? [{ kind: "icon", name: "Check", icon: "check", size: sizes.check, color: mark }]
        : [dot("Dot", lay.radioDot, false)],
    };
    if (State === "Focus") box.children.push(ring(type === "Checkbox" ? k.checkboxRingRadius : k.roundRadius));
    return {
      props: { Selected, State },
      root: { kind: "frame", name: "", dir: "HORIZONTAL", gap: k.gap, children: [box, words("Label", "Label", disabled ? off.text : k.label, "body", { shownBy: "Show label" })] },
    };
  }));

  // ---------- Slider, chip, badge and spinner ----------
  // The knob has four equal spaces around it, so it is at exactly 0, 25, 50, 75 or 100% at any width.
  const sliders = (): Variant[] => (c.slider.values as number[]).flatMap((value) => ["Default", "Hover", "Focus", "Disabled"].map((State): Variant => {
    const s = c.slider, disabled = State === "Disabled", steps = s.values.length - 1;
    const knob: Frame = {
      kind: "frame", name: "Knob", dir: "HORIZONTAL", width: lay.sliderKnob, height: lay.sliderKnob, radius: s.knobRadius,
      bg: disabled ? off.icon : s.knob[State], border: disabled ? undefined : s.knobBorder, borderWidth: disabled ? undefined : strong,
      effect: disabled ? undefined : effect("lifted"), children: State === "Focus" ? [ring(s.knobRadius)] : [],
    };
    const track: Layer[] = Array.from({ length: steps }, (_, i): Frame => ({ kind: "frame", name: `Space ${i + 1}`, dir: "HORIZONTAL", width: "fill", height: 1, children: [] }));
    track.splice(s.values.indexOf(value), 0, knob);
    return {
      props: { Value: String(value), State },
      root: {
        kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.sliderWidth, gap: s.gap, children: [
          // Show label hides the whole row: with only its texts hidden, Figma would keep the row's height.
          // The number is not a property: a property has one default for every variant, and this one follows Value.
          { kind: "frame", name: "Header", dir: "HORIZONTAL", width: "fill", gap: c.control.gap, shownBy: "Show label", children: [
            words("Label", "Label", disabled ? off.text : s.label, "label", { fill: true }),
            words("Number", String(value), disabled ? off.text : s.value, "label", { prop: undefined, shownBy: "Show value" }),
          ] },
          { kind: "frame", name: "Track", dir: "HORIZONTAL", width: "fill", height: lay.sliderHeight, bg: disabled ? off.bg : s.track, radius: s.radius, padH: s.padding,
            effect: disabled ? undefined : effect("sunken"), children: track },
        ],
      },
    };
  }));
  const chips = (): Variant[] => ["Off", "On"].flatMap((Selected) => ["Default", "Hover", "Focus", "Disabled"].map((State): Variant => {
    const h = c.chip, look = Selected === "On" ? h.on : h.off, disabled = State === "Disabled";
    const icon = (name: string, shape: string, shownBy: string): Icon => ({ kind: "icon", name, icon: shape, size: lay.chipIcon, color: disabled ? off.icon : look.icon, swap: name, shownBy });
    return {
      props: { Selected, State },
      root: {
        kind: "frame", name: "", dir: "HORIZONTAL", main: "CENTER", minHeight: lay.chipHeight, padH: h.paddingHorizontal, gap: h.gap, radius: h.radius,
        bg: disabled ? off.bg : State === "Hover" ? look.hoverBg : look.bg, border: disabled ? off.border : look.border, borderWidth: stroke,
        effect: disabled ? undefined : effect("raised"),
        children: [icon("Left icon", "check", "Show left icon"), words("Label", "Label", disabled ? off.text : look.text, "tab"), icon("Right icon", "close", "Show right icon"),
          ...(State === "Focus" ? [ring(h.radius)] : [])],
      },
    };
  }));
  const badges = (): Variant[] => ["Dot", "Number"].flatMap((Type) => Object.entries(c.badge.styles as Record<string, string>).map(([Style, bg]): Variant => ({
    props: { Type, Style },
    root: Type === "Dot"
      ? { kind: "frame", name: "", dir: "HORIZONTAL", width: lay.badgeDot, height: lay.badgeDot, bg, radius: c.badge.radius, children: [] }
      : { kind: "frame", name: "", dir: "HORIZONTAL", main: "CENTER", minWidth: lay.badgeNumber, minHeight: lay.badgeNumber, bg, radius: c.badge.radius, padH: c.badge.paddingHorizontal,
        children: [words("Number", "3", c.badge.text, "tag", { fill: true, center: true })] },
  })));
  const spinners = (): Variant[] => Object.entries(lay.spinner as Record<string, number>).map(([Size, size]) => ({ props: { Size }, root: { ...spinner(size, c.spinner.track, c.spinner.arc), name: "" } }));

  // ---------- Messages and tags ----------
  const messages = (): Variant[] => ROLES.map((role) => {
    const m = c.message;
    const color = fill(m.text, { role });
    return {
      props: { Type: capital(role) },
      root: {
        kind: "frame", name: "", dir: "HORIZONTAL", cross: "MIN", width: lay.messageWidth,
        bg: fill(m.bg, { role }), border: fill(m.border, { role }), borderWidth: stroke, radius: m.radius, padV: m.padding, padH: m.padding, gap: m.gap,
        children: [
          { kind: "icon", name: "Icon", icon: m.icons[role], size: lay.icon, color: fill(m.icon, { role }) },
          { kind: "frame", name: "Text", dir: "VERTICAL", cross: "MIN", width: "fill", children: [
            words("Title", "Title", color, "label", { fill: true }), words("Body", "Something to know.", color, "body", { fill: true })] },
          { kind: "icon", name: "Close", icon: "close", size: lay.icon, color, shownBy: "Show close" },
        ],
      },
    };
  });
  const tags = (): Variant[] => ["neutral", ...ROLES].map((role) => {
    const t = c.tag, look = role === "neutral" ? t.neutral : t.role;
    return {
      props: { Type: capital(role) },
      root: { kind: "frame", name: "", dir: "HORIZONTAL", bg: fill(look.bg, { role }), border: fill(look.border, { role }), borderWidth: stroke, radius: t.radius, effect: effect("raised"), padV: t.paddingVertical, padH: t.paddingHorizontal,
        children: [words("Label", "Label", fill(look.text, { role }), "tag")] },
    };
  });

  // ---------- Menu, segmented control, tabs and card ----------
  // The rows are list items in a slot, so rows can be added, removed and moved in every copy of the menu.
  const row = (n: number, State: string, Title: string, Trailing = "None"): Use =>
    ({ kind: "use", name: `Item ${n}`, set: "List item", variant: { State, Trailing }, texts: { Title }, off: ["Show icon", "Show description"], fill: true });
  const menu = (): Variant[] => [{
    props: {},
    root: {
      kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.menuWidth, bg: c.menu.bg, border: c.menu.border, borderWidth: stroke,
      radius: c.menu.radius, padV: c.menu.padding, padH: c.menu.padding, effect: effect("menu"),
      children: [{ kind: "frame", name: "Items", slotFor: "List item", dir: "VERTICAL", cross: "MIN", width: "fill", gap: c.menu.padding, children: [
        row(1, "Selected", "Selected", "Check"), row(2, "Default", "Menu item"), row(3, "Default", "Menu item"),
        ...(variables.has(c.listItem.states.Danger.text) ? [{ kind: "frame", name: "Divider", dir: "HORIZONTAL", width: "fill", height: 1, border: c.menu.border, borderWidth: stroke, bottomOnly: true, children: [] } as Frame, row(4, "Danger", "Delete")] : []),
      ] }],
    },
  }];
  // A segmented control has its selected part raised in a sunken bar. Tabs have theirs underlined.
  const parts = (name: "Segment" | "Tab"): Variant[] => ["Default", "Hover", "Focus", "Selected"].map((State) => {
    const segmented = name === "Segment", look = segmented ? c.segmentedControl : c.tabs;
    const selected = State === "Selected";
    const border: string | undefined = State === "Focus" ? look.focusBorder : selected ? (segmented ? look.border : look.selectedBorder) : undefined;
    return {
      props: { State },
      root: {
        kind: "frame", name: "", dir: "HORIZONTAL", main: "CENTER", minHeight: lay.tabHeight, padH: look.partPadding,
        bg: selected && segmented ? look.selectedBg : undefined,
        border, borderWidth: border && (selected && segmented ? stroke : strong), bottomOnly: selected && !segmented,
        radius: selected && !segmented ? undefined : look.radius, effect: selected && segmented ? effect("lifted") : undefined,
        children: [words("Label", name, look.text[State], "tab")],
      },
    };
  });
  const bar = (part: "Segment" | "Tab"): Variant[] => {
    const segmented = part === "Segment", s = c.segmentedControl;
    return [{
      props: {},
      root: {
        kind: "frame", name: "", dir: "HORIZONTAL", border: segmented ? s.border : c.tabs.border, borderWidth: stroke, bottomOnly: !segmented,
        ...(segmented ? { bg: s.bg, radius: s.radius, padV: s.padding, padH: s.padding, effect: effect("sunken") } : {}),
        // In a slot, like the rows of a menu.
        children: [{ kind: "frame", name: "Items", slotFor: part, dir: "HORIZONTAL", gap: segmented ? s.gap : undefined,
          children: [1, 2, 3].map((n): Use => ({ kind: "use", name: `${part} ${n}`, set: part, variant: { State: n === 1 ? "Selected" : "Default" }, texts: { Label: `${part} ${n}` } })) }],
      },
    }];
  };
  const card = (): Variant[] => [{
    props: {},
    root: {
      kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.cardWidth, bg: c.card.bg, border: c.card.border, borderWidth: stroke,
      radius: c.card.radius, padV: c.card.padding, padH: c.card.padding, effect: effect("lifted"),
      // Everything is in one slot. Figma allows no properties on what is inside a slot: the text is edited directly.
      children: [{ kind: "frame", name: "Slot", slotFor: ANYTHING, slotProp: "Content", dir: "VERTICAL", cross: "MIN", width: "fill", gap: c.card.gap, children: [
        { kind: "frame", name: "Content", dir: "VERTICAL", cross: "MIN", width: "fill", gap: c.card.textGap, children: [
          words("Title", "Card title", c.card.title, "title", { fill: true, prop: undefined }),
          words("Body", "Cards group related content on a raised surface.", c.card.body, "body", { fill: true, prop: undefined }),
        ] },
        { kind: "use", name: "Button", set: "Button", variant: { Size: "Medium", Style: "Brand", Hierarchy: "Primary", State: "Default" }, texts: { Label: "Continue" }, optional: true },
      ] }],
    },
  }];

  // ---------- Dialog, tooltip, avatar and list item ----------
  const dialogs = (): Variant[] => {
    const d = c.dialog;
    const button = (name: string, Style: string, Hierarchy: string, Label: string, shownBy?: string): Use =>
      ({ kind: "use", name, set: "Button", variant: { Size: "Medium", Style, Hierarchy, State: "Default" }, texts: { Label }, optional: true, shownBy });
    return Object.entries(d.types as Record<string, string>).filter(([, Style]) => variables.has(`color/bg/action/${c.button.styles[Style]}/default`)).map(([Type, Style]) => ({
      props: { Type },
      root: {
        kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.dialogWidth, bg: d.bg, border: d.border, borderWidth: stroke,
        radius: d.radius, pad: d.padding, gap: d.gap, effect: effect("menu"),
        children: [
          { kind: "frame", name: "Main", dir: "VERTICAL", cross: "MIN", width: "fill", gap: d.slotGap, children: [{ kind: "frame", name: "Content", dir: "VERTICAL", cross: "MIN", width: "fill", gap: d.textGap, children: [
            { kind: "frame", name: "Header", dir: "HORIZONTAL", width: "fill", gap: d.headerGap, children: [
              words("Title", "Dialog title", d.title, "title", { fill: true }),
              { kind: "use", name: "Close", set: "Icon button", variant: { Size: "Medium", Style: "Brand", Hierarchy: "Ghost", State: "Default" }, texts: {}, icon: "close", optional: true, shownBy: "Show close" },
            ] },
            words("Body", "Explain what happens next.", d.body, "body", { fill: true, shownBy: "Show body" }),
          ] },
          { kind: "frame", name: "Slot", slotFor: ANYTHING, slotProp: "Content", shownBy: "Show content", emptyHeight: lay.emptySlotHeight, dir: "VERTICAL", cross: "MIN", width: "fill", gap: d.slotGap, children: [] },
          ] },
          { kind: "frame", name: "Actions", dir: "HORIZONTAL", main: "MAX", width: "fill", gap: d.buttonGap, children: [
            button("Cancel", "Brand", "Secondary", "Cancel", "Show cancel"),
            button("Confirm", Style, "Primary", Type === "Danger" ? "Delete" : "Confirm"),
          ] },
        ],
      },
    }));
  };
  // Position is where the tooltip is, seen from what it explains: the arrow is on the opposite side.
  const tooltips = (): Variant[] => Object.entries(c.tooltip.positions as Record<string, Arrow["side"] | null>).map(([Position, side]) => ({
    props: { Position },
    root: {
      kind: "frame", name: "", dir: "HORIZONTAL", bg: c.tooltip.bg, radius: c.tooltip.radius, padV: c.tooltip.paddingVertical, padH: c.tooltip.paddingHorizontal,
      children: [
        ...(side ? [{ kind: "arrow", name: "Arrow", side, size: lay.tooltipArrow, radius: lay.tooltipArrowRadius, inset: lay.tooltipArrowInset, color: c.tooltip.bg } as Arrow] : []),
        words("Label", "Tooltip", c.tooltip.text, "helper"),
      ],
    },
  }));
  const avatars = (): Variant[] => Object.keys(lay.avatar).flatMap((Size) => ["Initials", "Icon"].map((Content): Variant => {
    const a = c.avatar, initials = Content === "Initials";
    return {
      props: { Size, Content },
      root: {
        kind: "frame", name: "", dir: "HORIZONTAL", main: "CENTER", width: lay.avatar[Size], height: lay.avatar[Size],
        bg: initials ? a.initials.bg : a.icon.bg, border: a.border, borderWidth: stroke, radius: a.radius,
        children: [initials ? words("Initials", "AB", a.initials.text, Size === "Large" ? "label" : "tag", {})
          : { kind: "icon", name: "Icon", icon: "user", size: lay.avatarIcon[Size], color: a.icon.icon, swap: "Icon" }],
      },
    };
  }));
  const listItems = (): Variant[] => Object.entries(c.listItem.states as Record<string, any>).flatMap(([State, s]) => ["None", "Chevron", "Check", "Switch", "Tag"].map((Trailing): Variant => {
    const i = c.listItem;
    const trailing: Record<string, Layer[]> = {
      None: [],
      Chevron: [{ kind: "icon", name: "Chevron", icon: "chevron-right", size: lay.icon, color: s.chevron }],
      Check: [{ kind: "icon", name: "Check", icon: "check", size: lay.icon, color: s.icon }],
      Switch: [{ kind: "use", name: "Switch", set: "Switch", variant: { Selected: "On", State: State === "Disabled" ? "Disabled" : "Default" }, texts: {}, off: ["Show label"] }],
      Tag: [{ kind: "use", name: "Tag", set: "Tag", variant: { Type: "Neutral" }, texts: {} }],
    };
    return {
      props: { State, Trailing },
      root: {
        kind: "frame", name: "", dir: "HORIZONTAL", width: lay.listItemWidth, minHeight: lay.listItemHeight, bg: s.bg, border: s.border, borderWidth: s.border && strong,
        radius: i.radius, padV: i.paddingVertical, padH: i.paddingHorizontal, gap: i.gap,
        children: [
          { kind: "icon", name: "Icon", icon: "info", size: lay.icon, color: s.icon, swap: "Icon", shownBy: "Show icon" },
          { kind: "use", name: "Avatar", set: "Avatar", variant: { Size: "Medium", Content: "Initials" }, texts: {}, bg: s.avatar, optional: true, shownBy: "Show avatar" },
          { kind: "frame", name: "Text", dir: "VERTICAL", cross: "MIN", width: "fill", children: [
            words("Title", "List item", s.text, "body", { fill: true }), words("Description", "Description", s.description, "helper", { fill: true, shownBy: "Show description" })] },
          ...trailing[Trailing],
        ],
      },
    };
  }));

  // ---------- Progress bar, breadcrumb, pagination, accordion and table ----------
  const progressBars = (): Variant[] => (c.progressBar.values as number[]).map((value): Variant => {
    const p = c.progressBar;
    return {
      props: { Value: String(value) },
      root: {
        kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.progressWidth, gap: p.gap, children: [
          // As in a slider: Show label hides the whole row, and the number is not a property because it follows Value.
          { kind: "frame", name: "Header", dir: "HORIZONTAL", width: "fill", gap: c.control.gap, shownBy: "Show label", children: [
            words("Label", "Label", p.label, "label", { fill: true }),
            words("Number", `${value}%`, p.value, "label", { prop: undefined, shownBy: "Show value" }),
          ] },
          { kind: "frame", name: "Track", dir: "HORIZONTAL", width: "fill", height: lay.progressHeight, radius: p.radius, children: [
            // The sunken background is a layer behind the bar: an inner shadow on the track would also fall on the bar.
            ...(value < 100 ? [{ kind: "bar", name: "Background", share: 1, color: p.track, radius: p.radius, effect: effect("sunken") } as Bar] : []),
            ...(value > 0 ? [{ kind: "bar", name: "Bar", share: value / 100, color: p.bar, radius: p.radius, effect: effect("raised") } as Bar] : []),
          ] },
        ],
      },
    };
  });
  const breadcrumbItems = (): Variant[] => ["Default", "Hover", "Focus", "Current"].map((State): Variant => {
    const b = c.breadcrumb, focus = State === "Focus";
    return {
      props: { State },
      root: { kind: "frame", name: "", dir: "HORIZONTAL", gap: b.gap, children: [
        { kind: "frame", name: "Link", dir: "HORIZONTAL", bg: State === "Hover" ? b.hoverBg : undefined, border: focus ? b.focusBorder : undefined, borderWidth: focus ? strong : undefined,
          radius: b.radius, padV: b.paddingVertical, padH: b.paddingHorizontal, children: [words("Label", "Page", b.text[State], "label")] },
        // The page the person is on is the last one, so nothing comes after it.
        ...(State === "Current" ? [] : [{ kind: "icon", name: "Arrow", icon: "chevron-right", size: lay.breadcrumbIcon, color: b.icon } as Icon]),
      ] },
    };
  });
  const breadcrumb = (): Variant[] => [{
    props: {},
    root: { kind: "frame", name: "", dir: "HORIZONTAL", children: [{ kind: "frame", name: "Items", slotFor: "Breadcrumb item", dir: "HORIZONTAL", gap: c.breadcrumb.gap,
      children: ["Home", "Section", "Subsection", "Page"].map((Label, i, list): Use => ({ kind: "use", name: `Item ${i + 1}`, set: "Breadcrumb item", variant: { State: i === list.length - 1 ? "Current" : "Default" }, texts: { Label } })) }] },
  }];
  const pageButtons = (): Variant[] => ["Default", "Hover", "Focus", "Selected", "Disabled"].map((State): Variant => {
    const p = c.pagination, selected = State === "Selected", focus = State === "Focus";
    return {
      props: { State },
      root: {
        kind: "frame", name: "", dir: "HORIZONTAL", main: "CENTER", minWidth: sizes.button.Medium, minHeight: sizes.button.Medium, padH: p.paddingHorizontal, radius: p.radius,
        bg: selected ? p.selected.bg : State === "Hover" ? p.hoverBg : undefined,
        border: focus ? p.focusBorder : selected ? p.selected.border : undefined, borderWidth: focus ? strong : selected ? stroke : undefined,
        effect: selected ? effect("raised") : undefined,
        children: [words("Number", "1", State === "Disabled" ? off.text : selected ? p.selected.text : p.text, "button", { fill: true, center: true })],
      },
    };
  });
  const pagination = (): Variant[] => {
    const arrow = (name: string, icon: string): Use =>
      ({ kind: "use", name, set: "Icon button", variant: { Size: "Medium", Style: "Brand", Hierarchy: "Ghost", State: "Default" }, texts: {}, icon, optional: true });
    return [{
      props: {},
      root: { kind: "frame", name: "", dir: "HORIZONTAL", gap: c.pagination.gap, children: [
        arrow("Previous", "chevron-left"),
        { kind: "frame", name: "Pages", slotFor: "Page button", dir: "HORIZONTAL", gap: c.pagination.gap,
          children: ["1", "2", "3", "…", "12"].map((n, i): Use => ({ kind: "use", name: `Page ${i + 1}`, set: "Page button", variant: { State: n === "2" ? "Selected" : "Default" }, texts: { Number: n } })) },
        arrow("Next", "chevron-right"),
      ] },
    }];
  };
  const accordionItems = (): Variant[] => ["Off", "On"].flatMap((Open) => ["Default", "Hover", "Focus", "Disabled"].map((State): Variant => {
    const a = c.accordion, disabled = State === "Disabled", focus = State === "Focus";
    return {
      props: { Open, State },
      root: {
        kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.accordionWidth, padV: a.itemPadding, border: a.border, borderWidth: stroke, bottomOnly: true,
        children: [
          { kind: "frame", name: "Header", dir: "HORIZONTAL", width: "fill", minHeight: lay.accordionHeaderHeight, bg: State === "Hover" ? a.hoverBg : undefined,
            border: focus ? a.focusBorder : undefined, borderWidth: focus ? strong : undefined, radius: a.radius, padV: a.paddingVertical, padH: a.paddingHorizontal, gap: a.gap, children: [
              words("Title", "Title", disabled ? off.text : a.title, "label", { fill: true }),
              { kind: "icon", name: "Arrow", icon: Open === "On" ? "chevron-up" : "chevron-down", size: lay.icon, color: disabled ? off.icon : a.icon },
            ] },
          ...(Open === "On" ? [{ kind: "frame", name: "Slot", slotFor: ANYTHING, slotProp: "Content", dir: "VERTICAL", cross: "MIN", width: "fill", pad: a.contentPadding, gap: a.contentGap,
            children: [words("Body", "The content of this section.", disabled ? off.text : a.body, "body", { fill: true, prop: undefined })] } as Frame] : []),
        ],
      },
    };
  }));
  const accordion = (): Variant[] => [{
    props: {},
    root: { kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.accordionWidth, children: [{ kind: "frame", name: "Items", slotFor: "Accordion item", dir: "VERTICAL", cross: "MIN", width: "fill",
      children: [1, 2, 3].map((n): Use => ({ kind: "use", name: `Item ${n}`, set: "Accordion item", variant: { Open: n === 1 ? "On" : "Off", State: "Default" }, texts: { Title: `Section ${n}` }, fill: true })) }] },
  }];
  // Numbers are on the right, with their header. Only the cells of a body row can be selected.
  const tableCells = (): Variant[] => [["Header", "Off"], ["Header number", "Off"], ...["Text", "Number", "Tag"].flatMap((t) => [[t, "Off"], [t, "On"]])].map(([Type, Selected]): Variant => {
    const t = c.table, header = Type.startsWith("Header"), right = Type === "Number" || Type === "Header number";
    const color: string = header ? t.headerText : Selected === "On" ? t.selectedText : t.text;
    return {
      props: { Type, Selected },
      root: {
        kind: "frame", name: "", dir: "HORIZONTAL", main: right ? "MAX" : "MIN", width: lay.tableCellWidth, minHeight: lay.tableRowHeight, padV: t.paddingVertical, padH: t.paddingHorizontal,
        children: [Type === "Tag" ? { kind: "use", name: "Tag", set: "Tag", variant: { Type: "Neutral" }, texts: {}, optional: true }
          : words("Text", "Text", color, header ? "label" : "body", { fill: !right })],
      },
    };
  });
  const tableRows = (): Variant[] => Object.entries(c.table.rows as Record<string, string | null>).map(([State, bg]): Variant => {
    const header = State === "Header";
    const cells: [string, string][] = header ? [["Header", "Header"], ["Header", "Header"], ["Header", "Header"], ["Header number", "Number"]] : [["Text", "Text"], ["Text", "Text"], ["Tag", ""], ["Number", "100"]];
    return {
      props: { State },
      root: { kind: "frame", name: "", dir: "HORIZONTAL", width: lay.tableWidth, bg: bg ?? undefined, border: c.table.border, borderWidth: stroke, bottomOnly: true, children: [
        { kind: "frame", name: "Cells", slotFor: "Table cell", dir: "HORIZONTAL", width: "fill",
          children: cells.map(([Type, Text], i): Use => ({ kind: "use", name: `Cell ${i + 1}`, set: "Table cell", variant: { Type, Selected: State === "Selected" ? "On" : "Off" }, texts: { Text }, fill: true })) },
      ] },
    };
  });
  const table = (): Variant[] => [{
    props: {},
    root: {
      kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.tableWidth, bg: c.table.bg, border: c.table.border, borderWidth: stroke, radius: c.table.radius, clip: true,
      children: [{ kind: "frame", name: "Rows", slotFor: "Table row", dir: "VERTICAL", cross: "MIN", width: "fill",
        children: ["Header", "Default", "Default", "Default"].map((State, i): Use => ({ kind: "use", name: `Row ${i + 1}`, set: "Table row", variant: { State }, texts: {}, fill: true })) }],
    },
  }];

  // The chosen ones, in the order of the list. A component used inside another comes before it.
  const fieldToggles = { "Show label": true, "Show helper": true };
  const make: Record<string, () => void> = {
    Button: () => add("Button", "Starts an action. Use one primary button per view.", buttons(false), { "Show left icon": false, "Show right icon": false }),
    "Icon button": () => add("Icon button", "A button with only an icon. Give it a name for screen readers.", buttons(true)),
    "Input field": () => add("Input field", "One line of text.", [...fields("Input field"), ...insideFields("Input field")], fieldToggles, insideHistory()),
    "Text area": () => add("Text area", "Several lines of text.", fields("Text area"), fieldToggles, fieldHistory),
    Select: () => add("Select", "Opens a list to choose from.", [...fields("Select"), ...insideFields("Select")], fieldToggles, insideHistory()),
    Checkbox: () => add("Checkbox", "Turns a choice on or off, alone or in a list.", controls("Checkbox"), { "Show label": true }),
    "Radio button": () => add("Radio button", "Picks one choice from a list.", controls("Radio button"), { "Show label": true }),
    Switch: () => add("Switch", "Turns a setting on or off right away.", controls("Switch"), { "Show label": true }),
    Slider: () => add("Slider", "Picks a value from a range.", sliders(), { "Show label": true, "Show value": true }),
    Chip: () => add("Chip", "A choice or a filter that can be turned on and off.", chips(), { "Show left icon": false, "Show right icon": false }),
    Badge: () => add("Badge", "A count or a dot on an icon, an avatar or a tab.", badges()),
    Spinner: () => add("Spinner", "Shows that something is loading. It turns in the app, not in Figma.", spinners()),
    "Progress bar": () => add("Progress bar", "Shows how much of a task is done.", progressBars(), { "Show label": true, "Show value": true }),
    Message: () => add("Message", "Tells people about a result or a problem.", messages(), { "Show close": true }),
    Tag: () => add("Tag", "A short label for a status or a category.", tags()),
    "Segmented control": () => {
      add("Segment", "One option of a segmented control.", parts("Segment"));
      if (plan.sets.some((s) => s.name === "Segment")) add("Segmented control", "Picks one of a few options, and applies it right away. Its segments are in a slot.", bar("Segment"));
    },
    Tabs: () => {
      add("Tab", "One tab of a tab bar.", parts("Tab"));
      if (plan.sets.some((s) => s.name === "Tab")) add("Tabs", "Switches between views. Its tabs are in a slot.", bar("Tab"));
    },
    Breadcrumb: () => {
      add("Breadcrumb item", "One page of a breadcrumb. Current is the page the person is on.", breadcrumbItems());
      if (plan.sets.some((s) => s.name === "Breadcrumb item")) add("Breadcrumb", "Shows where a page is, with links to the pages above it. Its items are in a slot.", breadcrumb());
    },
    Pagination: () => {
      add("Page button", "One page of a pagination.", pageButtons());
      if (plan.sets.some((s) => s.name === "Page button")) add("Pagination", "Moves between the pages of a long list. Its pages are in a slot.", pagination());
    },
    Accordion: () => {
      add("Accordion item", "One section of an accordion. Its content is in a slot.", accordionItems());
      if (plan.sets.some((s) => s.name === "Accordion item")) add("Accordion", "Sections that open and close. Its items are in a slot.", accordion());
    },
    Table: () => {
      add("Table cell", "One cell of a table row.", tableCells());
      if (plan.sets.some((s) => s.name === "Table cell")) add("Table row", "One row of a table. Its cells are in a slot.", tableRows());
      if (plan.sets.some((s) => s.name === "Table row")) add("Table", "Shows data in rows and columns. Its rows are in a slot.", table());
    },
    Card: () => add("Card", "Groups related content on a raised surface. Its content is in a slot.", card()),
    Dialog: () => add("Dialog", "Asks for a decision before going on. Put color/elevation/surface/scrim behind it.", dialogs(), { "Show close": true, "Show body": true, "Show content": false, "Show cancel": true }),
    Tooltip: () => add("Tooltip", "Explains a control on hover or focus. Position is where the tooltip is; the arrow points at the control.", tooltips()),
    Avatar: () => add("Avatar", "Stands for a person or a team.", avatars()),
    "List item": () => add("List item", "One row of a list, such as a setting or a person.", listItems(), { "Show icon": true, "Show avatar": false, "Show description": true }),
    Menu: () => add("Menu", "A list of actions or choices. Its rows are list items, in a slot.", menu()),
  };
  for (const name of componentNames(spec)) if (choices.components.includes(name)) make[name]();

  // Only the effect styles and icons that the components use.
  const layers = plan.sets.flatMap((s) => s.variants.flatMap((v) => allLayers(v.root)));
  const usedEffects = new Set(layers.map((l) => (l.kind === "frame" || l.kind === "bar" ? l.effect : undefined)));
  for (const e of Object.values(c.effectStyles as Record<string, any>)) {
    if (typeof e === "object" && usedEffects.has(e.name)) plan.effectStyles.push({ name: e.name, layers: (e.shadows as string[]).flatMap((s) => spec.components.shadows[s] as ShadowLayer[]) });
  }
  // An effect style whose color tokens are not in the file cannot be made.
  const lost = plan.effectStyles.filter((e) => e.layers.some((l) => !variables.has(l.color)));
  if (lost.length) {
    plan.problems.push(`No component was made: the file does not have the shadow tokens. Update the tokens first, or turn shadows and effects off.`);
    return { ...plan, sets: [], effectStyles: [] };
  }
  const usedIcons = new Set(layers.map((l) => (l.kind === "icon" || l.kind === "use" ? l.icon : "")));
  plan.icons = Object.keys(ICONS).filter((n) => usedIcons.has(n));
  return plan;
}

// A layer and everything inside it.
export function allLayers(l: Layer): Layer[] {
  return l.kind === "frame" ? [l, ...l.children.flatMap(allLayers)] : [l];
}

// A component as it can be made now. has: whether the plugin's component with that name is in the file.
// - A variant that is about another component, such as a list item with a Switch, needs that component.
// - An optional one is only left out, and a frame that would be empty without it goes too.
export function withWhatIsThere(set: ComponentSet, has: (name: string) => boolean): { set: ComponentSet; missing: string[] } {
  const missing = new Set<string>();
  const variants = set.variants.filter((v) => {
    const lacks = allLayers(v.root).flatMap((l) => (l.kind === "use" && !l.optional && !has(l.set) ? [l.set] : []));
    for (const name of lacks) missing.add(name);
    return lacks.length === 0;
  });
  const empty = (l: Layer): boolean => l.kind === "frame" && l.children.length > 0 && l.children.every((c) => c.kind === "use" && !has(c.set));
  const trim = (f: Frame): Frame => ({ ...f, children: f.children.filter((c) => !empty(c)).map((c) => (c.kind === "frame" ? trim(c) : c)) });
  return { set: { ...set, variants: variants.map((v) => ({ ...v, root: trim(v.root) })) }, missing: [...missing] };
}

// Every variable name a layer and the layers inside it use.
export function layerVariables(root: Layer): string[] {
  const names = allLayers(root).flatMap((l) =>
    l.kind === "frame" ? [l.bg, l.border, l.borderWidth, l.radius, l.padV, l.padH, ...Object.values(l.pad ?? {}), l.gap]
      : l.kind === "ring" ? [l.border, l.borderWidth, l.gap, l.radius]
      : l.kind === "bar" ? [l.color, l.radius]
      : l.kind === "use" ? [l.bg] : [l.color]);
  return [...new Set(names.filter((n): n is string => n !== undefined))];
}

// The order of a component's properties, variants aside: from its first layer to its last, and each on/off property
// right before the text, icon or slot it shows.
export function propertyOrder(set: ComponentSet): string[] {
  const names = set.variants.flatMap((v) => allLayers(v.root)).flatMap((l) => [
    "shownBy" in l ? l.shownBy : undefined,
    l.kind === "text" ? l.prop : l.kind === "icon" ? l.swap : l.kind === "frame" && l.slotFor ? l.slotProp ?? l.name : undefined,
  ]);
  // Every variant lists its own layers, so a name found in a later variant only goes after the ones before it.
  const order: string[] = [];
  let last = -1;
  for (const n of names) {
    if (n === undefined) continue;
    const at = order.indexOf(n);
    if (at < 0) order.splice(last + 1, 0, n);
    last = at < 0 ? last + 1 : at;
  }
  return order;
}

// The name Figma shows for a variant: "Size=Small, State=Hover".
export const variantName = (props: Record<string, string>): string => Object.entries(props).map(([k, v]) => `${k}=${v}`).join(", ");

// The components the user made themselves already, so the plugin makes no second one (components-spec.md).
// Spaces, dashes and capitals do not count: "InputField" is Input field. A component alone on its page also goes by the
// page's name: "Radio" is Radio button. A component and the parts made for it (Tabs and Tab) are skipped together.
// Gives each component to skip, with the name of the user's own one.
export function alreadyThere(spec: Spec, names: string[], theirs: Iterable<string>): Map<string, string> {
  const plain = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const own = new Map([...theirs].map((n) => [plain(n), n]));
  const chosen = componentNames(spec);
  const skip = new Map<string, string>();
  for (const page of spec.components.pages as { name: string; components: string[] }[]) {
    const found = (c: string): string | undefined => own.get(plain(c)) ?? (page.components.length === 1 ? own.get(plain(page.name)) : undefined);
    const withParts = page.components.some((c) => !chosen.includes(c));
    const first = page.components.map(found).find((n) => n);
    for (const c of page.components) {
      const match = found(c) ?? (withParts ? first : undefined);
      if (match && names.includes(c)) skip.set(c, match);
    }
  }
  return skip;
}
