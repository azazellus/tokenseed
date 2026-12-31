// The font preview under the font dropdowns of the plugin window: one title and one line of text.
// They follow two real text styles (tokens.json, textStyles), with the weights Generate tokens would use.
// Pure functions, no Figma API: src/font-preview-figma.ts draws what this file describes.

import { closestWeight, standardWeights } from "./foundations.ts";
import type { Spec } from "./foundations.ts";
import type { Spacing } from "./text-styles.ts";

export type FontPreviewLine = {
  kind: "title" | "text";
  text: string;
  family: string;
  style: string | null; // the font's own weight name, or null when the font is not available
  fontSize: number;
  lineHeight: number;
  letterSpacing: Spacing;
};

// fontStyles: the non-italic styles of every font available in Figma.
export function fontPreviewLines(
  spec: Spec, fonts: { fontFamily: string; titleFontFamily?: string; titleWeight?: string }, fontStyles: Record<string, string[]>,
): FontPreviewLine[] {
  const line = (kind: FontPreviewLine["kind"], styleName: string, text: string, family: string): FontPreviewLine => {
    const row = (spec.textStyles.groups.web as any[]).find((r) => r.name === styleName);
    const weights = standardWeights(spec, fontStyles[family]);
    return {
      kind, text, family,
      style: closestWeight(spec, weights, row.weight === "default" ? fonts.titleWeight || spec.inputs.titleFontWeights.default : row.weight) ?? null,
      fontSize: row.size, lineHeight: row.lineHeight, letterSpacing: row.letterSpacing,
    };
  };
  const family = fonts.fontFamily.trim();
  // The title is the sample of the text style tables. The line of text has its own words.
  return [
    line("title", "h4", spec.textStyles.tables.sample, fonts.titleFontFamily?.trim() || family),
    line("text", "body/medium", spec.textStyles.tables.previewText, family),
  ];
}
