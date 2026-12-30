// What is wrong in the form, field by field: the messages the Edit tab shows next to each field.
// The report of the Generate tab finds the same mistakes with the same rules (section 5.1); here each one says which
// field it belongs to, in words for the person filling it in. Pure functions, no Figma API.

import { extraAppearanceNames, standardWeights, themeModeNames } from "./foundations.ts";
import type { HueInput, Inputs, Spec, ThemeInput } from "./foundations.ts";
import { nameProblem, validateHex } from "./validate.ts";

export type Mistake = {
  field: "color" | "color name" | "font" | "title font" | "theme name" | "color mode name";
  theme?: number; // the place of the theme. A color name has none: it is the same in every theme.
  role?: string; // the color, for "color" and "color name"
  mode?: number; // the place among the added color modes, for "color mode name"
  text: string;
};

// A font with no style in Figma cannot be used. fontStyles: the non-italic styles of every font available in Figma.
export function fontMistake(spec: Spec, family: string, fontStyles: Record<string, string[]>): string | null {
  if (!family) return "Choose a font.";
  if (standardWeights(spec, fontStyles[family]).length > 0) return null;
  return `${family} is not installed on this computer. Install it, or choose another font.`;
}

// colorNames: the names of the added colors as they were typed, in the order of inputs.customRoles. The window asks for
// palettes with a stand-in name ("2nd added") while a name cannot be used, so the two lists can differ.
export function findMistakes(
  spec: Spec, inputs: Inputs, fontStyles: Record<string, string[]>, colorNames: string[] = inputs.customRoles ?? [],
): Mistake[] {
  const found: Mistake[] = [];
  const rules = spec.inputs;
  const statusRoles: string[] = inputs.statusRoles ?? rules.statusRoles.default;
  const customRoles = inputs.customRoles ?? [];

  inputs.themes.forEach((t: ThemeInput, theme) => {
    // Colors. The neutral is optional, so an empty one is fine.
    for (const role of ["brand", "neutral", ...statusRoles, ...customRoles]) {
      const color: HueInput | undefined = customRoles.includes(role) ? t.custom?.[role] : (t as any)[role];
      const hex = color?.hex?.trim().toUpperCase() ?? "";
      if (!hex && role === "neutral") continue;
      if (!hex) found.push({ field: "color", theme, role, text: "This color is empty. Type a HEX value, such as #48A13F." });
      else if (validateHex(hex).length > 0) found.push({ field: "color", theme, role, text: "This is not a color. Type a HEX value, such as #48A13F." });
    }
    // Fonts. Without a title font, titles use the font family, which is checked on its own.
    const font = fontMistake(spec, t.fontFamily?.trim() ?? "", fontStyles);
    if (font) found.push({ field: "font", theme, text: font });
    const title = t.titleFontFamily?.trim() ? fontMistake(spec, t.titleFontFamily.trim(), fontStyles) : null;
    if (title) found.push({ field: "title font", theme, text: title });
  });

  // Names of the added colors.
  const names = colorNames.map((n) => n.trim());
  names.forEach((name, i) => {
    const problem = nameProblem(names, i, rules.customRoles);
    if (!problem) return;
    const isColor = ["brand", "neutral", ...rules.statusRoles.allowed].includes(name);
    found.push({ field: "color name", role: customRoles[i], text:
      problem === "empty" ? "Give this color a name."
      : problem === "characters" ? "A color name can only have lowercase letters, numbers and single hyphens."
      : problem === "reserved" && !isColor ? `“${name}” is already used by other tokens. Choose a different name.`
      : `“${name}” is already the name of another color. Choose a different one.` });
  });

  // Names of the themes. An empty name gets a default one, so it is never a mistake.
  const themeNames = themeModeNames(spec, inputs.themes.length, inputs.themeNames);
  themeNames.forEach((name, theme) => {
    const problem = nameProblem(themeNames, theme, rules.themeNames);
    if (problem) found.push({ field: "theme name", theme, text: problem === "characters"
      ? "A theme name can only have letters, numbers and single spaces. Press Rename to change it."
      : `“${name}” is already the name of another theme. Press Rename to change it.` });
  });

  // Names of the added color modes. "Dark" stays reserved when the file has no Dark mode.
  const modeNames = extraAppearanceNames(spec, inputs.extraAppearances ?? []);
  modeNames.forEach((name, mode) => {
    const problem = nameProblem(modeNames, mode, rules.extraAppearances);
    if (problem) found.push({ field: "color mode name", mode, text:
      problem === "characters" ? "A color mode name can only have letters, numbers and single spaces."
      : name === "Dark" && inputs.includeDark === false ? "“Dark” is kept for the Dark color mode. Choose a different name."
      : `“${name}” is already the name of another color mode.` });
  });
  return found;
}
