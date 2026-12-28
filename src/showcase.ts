// Describes the components showcase (foundations-spec.md section 6.1.4, tokens.json showcase): example
// buttons, a card, form fields, alerts and tags, drawn with the variables and text styles in the file.
// Pure functions, no Figma API: src/showcase-figma.ts draws what this file describes.

import type { Spec } from "./foundations.ts";

// One shadow layer. Its color is an Appearance variable; its sizes are in pixels.
export type ShadowLayer = { type: "DROP_SHADOW" | "INNER_SHADOW"; color: string; x: number; y: number; blur: number; spread: number };

// A frame drawn with variables: every value is a variable name, except the shadow layers' sizes.
export type Box = {
  bg?: string; // fill color
  border?: string; // stroke color
  borderWidth?: string; // stroke weight
  radius: string;
  padV: string; // top and bottom padding
  padH: string; // left and right padding
  gap: string;
  shadow: ShadowLayer[];
};

// A text: what it says, its color variable and its full text style name (such as web/body/medium).
export type Label = { text: string; color: string; style: string };

// The ring around a focused button: its color, its width, and the gap that separates it from the button.
export type Ring = { border: string; borderWidth: string; gap: string };

export type Button = { box: Box; label: Label; ring?: Ring };
export type Field = { label: Label; box: Box; value: Label; helper?: Label };
export type Alert = { box: Box; icon: string; title: Label; body: Label };
export type Tag = { box: Box; label: Label };
export type Card = { box: Box; title: Label; body: Label; divider: string; button?: Button };

// Everything drawn for one text style platform. The same panel is drawn once per theme and appearance.
export type PlatformShowcase = {
  platform: string; // android, ios, web
  heading: { color: string; style: string }; // the section headings in a panel
  buttonRows: { name: string; buttons: Button[] }[];
  card: Card | null;
  fields: Field[];
  alerts: Alert[];
  tags: Tag[];
};

export type Showcase = {
  page: string;
  panel: { background: string; padding: string; gap: string; sectionGap: string };
  platforms: PlatformShowcase[];
  problems: string[]; // platforms with only some of the text styles the showcase needs
};

// What the file holds: the names of its Theme and Appearance variables, and of its text styles.
export type ShowcaseSource = { variables: Iterable<string>; textStyles: Iterable<string> };

// Section names shown in every panel.
export const SECTIONS = { buttons: "Buttons", card: "Card", fields: "Form fields", alerts: "Alerts and tags" };

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function buildShowcase(spec: Spec, source: ShowcaseSource): Showcase {
  const sc = spec.showcase;
  const variables = new Set(source.variables);
  const styles = new Set(source.textStyles);
  const problems: string[] = [];
  // A part is drawn only when every variable it names is in the file (section 6.1.4, missing tokens).
  const has = (...names: (string | undefined)[]): boolean => names.every((n) => n === undefined || variables.has(n));
  const shadowOf = (name: string | undefined): ShadowLayer[] => (name && name !== "none" ? (sc.shadows[name] as ShadowLayer[]) : []);
  const boxNames = (b: Box): (string | undefined)[] => [b.bg, b.border, b.borderWidth, b.radius, b.padV, b.padH, b.gap, ...b.shadow.map((s) => s.color)];

  const platforms: PlatformShowcase[] = [];
  for (const platform of Object.keys(spec.textStyles.groups)) {
    const parts = sc.textStyles[platform] as Record<string, string> | undefined;
    if (!parts) continue;
    const full: Record<string, string> = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, `${platform}/${v}`]));
    const found = Object.values(full).filter((n) => styles.has(n));
    if (found.length === 0) continue; // this platform's text styles were not made: nothing to show, nothing to report
    if (found.length < Object.keys(full).length) {
      const missing = Object.values(full).filter((n) => !styles.has(n));
      problems.push(`The ${platform} showcase was not drawn: the text styles ${missing.join(", ")} are not in the file.`);
      continue;
    }

    // Buttons, row by row. A state uses its row's text and border unless it names its own.
    const b = sc.buttons;
    const button = (row: any, state: any): Button => {
      const border = state.border ?? row.border;
      return {
        box: {
          bg: state.bg, border, borderWidth: border ? b.borderWidth : undefined,
          radius: b.radius, padV: b.paddingVertical, padH: b.paddingHorizontal, gap: b.gap, shadow: shadowOf(state.shadow ?? row.shadow),
        },
        label: { text: state.label, color: state.text ?? row.text, style: full[b.style] },
        ...(state.focused ? { ring: b.focusRing as Ring } : {}),
      };
    };
    const okButton = (x: Button): boolean => has(...boxNames(x.box), x.label.color, x.ring?.border, x.ring?.borderWidth, x.ring?.gap);
    const buttonRows = (b.rows as any[])
      .map((row) => ({ name: row.name as string, buttons: (row.states as any[]).map((st) => button(row, st)).filter(okButton) }))
      .filter((row) => row.buttons.length > 0);

    // The card, with the default state of the button row it names.
    const c = sc.card;
    const cardBox: Box = { bg: c.bg, border: c.border, borderWidth: c.borderWidth, radius: c.radius, padV: c.padding, padH: c.padding, gap: c.gap, shadow: shadowOf(c.shadow) };
    const cardRow = (b.rows as any[]).find((r) => r.name === c.button.row);
    const cardButton = cardRow ? button(cardRow, { ...cardRow.states[0], label: c.button.label }) : undefined;
    const card: Card | null = has(...boxNames(cardBox), c.title.color, c.body.color, c.divider) ? {
      box: cardBox,
      title: { text: c.title.text, color: c.title.color, style: full[c.title.style] },
      body: { text: c.body.text, color: c.body.color, style: full[c.body.style] },
      divider: c.divider,
      button: cardButton && okButton(cardButton) ? cardButton : undefined,
    } : null;

    // Form fields. A state uses the field defaults unless it names its own.
    const f = sc.fields;
    const fields: Field[] = (f.states as any[]).map((st) => {
      const field: Field = {
        label: { text: st.label, color: st.labelColor ?? f.label.color, style: full[f.label.style] },
        box: {
          bg: st.bg ?? f.bg, border: st.border ?? f.border, borderWidth: st.borderWidth ?? f.borderWidth,
          radius: f.radius, padV: f.paddingVertical, padH: f.paddingHorizontal, gap: f.gap, shadow: shadowOf(st.shadow ?? f.shadow),
        },
        value: { text: st.value, color: st.valueColor ?? f.value.color, style: full[f.value.style] },
      };
      if (st.helper) field.helper = { text: st.helper, color: st.helperColor ?? f.helper.color, style: full[f.helper.style] };
      return field;
    }).filter((x) => has(...boxNames(x.box), x.label.color, x.value.color, x.helper?.color));

    // Alerts and tags: one per status role in use. A role turned off has no tokens, so it is left out.
    const a = sc.alerts;
    const byRole = (s: string, role: string): string => s.split("{role}").join(role);
    const alerts: Alert[] = (a.roles as string[]).map((role) => ({
      box: { bg: byRole(a.bg, role), border: byRole(a.border, role), borderWidth: a.borderWidth, radius: a.radius, padV: a.padding, padH: a.padding, gap: a.gap, shadow: [] },
      icon: byRole(a.icon, role),
      title: { text: capital(role), color: byRole(a.title.color, role), style: full[a.title.style] },
      body: { text: byRole(a.body.text, role), color: byRole(a.body.color, role), style: full[a.body.style] },
    })).filter((x) => has(...boxNames(x.box), x.icon, x.title.color, x.body.color));
    const t = sc.tags;
    const tags: Tag[] = (t.roles as string[]).map((role) => ({
      box: { bg: byRole(t.bg, role), radius: t.radius, padV: t.paddingVertical, padH: t.paddingHorizontal, gap: t.gap, shadow: [] },
      label: { text: capital(role), color: byRole(t.text, role), style: full[t.style] },
    })).filter((x) => has(...boxNames(x.box), x.label.color));

    platforms.push({
      platform,
      heading: { color: sc.panel.heading.color, style: full[sc.panel.heading.style] },
      buttonRows, card, fields, alerts, tags,
    });
  }

  return {
    page: sc.page,
    panel: { background: sc.panel.background, padding: sc.panel.padding, gap: sc.panel.gap, sectionGap: sc.panel.sectionGap },
    platforms,
    problems,
  };
}

// Every variable name the showcase uses, so the drawing can look them all up at once.
export function showcaseVariables(s: Showcase): string[] {
  const names = new Set<string>([s.panel.background, s.panel.padding, s.panel.gap, s.panel.sectionGap]);
  const box = (b: Box): void => {
    for (const n of [b.bg, b.border, b.borderWidth, b.radius, b.padV, b.padH, b.gap]) if (n) names.add(n);
    for (const l of b.shadow) names.add(l.color);
  };
  for (const p of s.platforms) {
    names.add(p.heading.color);
    for (const row of p.buttonRows) for (const x of row.buttons) {
      box(x.box); names.add(x.label.color);
      if (x.ring) for (const n of [x.ring.border, x.ring.borderWidth, x.ring.gap]) names.add(n);
    }
    if (p.card) {
      box(p.card.box);
      names.add(p.card.title.color); names.add(p.card.body.color); names.add(p.card.divider);
      if (p.card.button) { box(p.card.button.box); names.add(p.card.button.label.color); }
    }
    for (const x of p.fields) { box(x.box); names.add(x.label.color); names.add(x.value.color); if (x.helper) names.add(x.helper.color); }
    for (const x of p.alerts) { box(x.box); names.add(x.icon); names.add(x.title.color); names.add(x.body.color); }
    for (const x of p.tags) { box(x.box); names.add(x.label.color); }
  }
  return [...names];
}
