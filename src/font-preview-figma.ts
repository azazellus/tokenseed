// Draws the font preview (src/font-preview.ts) with Figma, because the plugin window can only show fonts that are
// installed on the computer, and Figma has more. Each line is a temporary text layer: it is exported as an SVG, with
// its letters as shapes, and removed at once.

import { spacingUnit } from "./text-styles.ts";
import type { FontPreviewLine } from "./font-preview.ts";

// The temporary layers that exist right now. If the plugin is closed in that moment, they are removed too.
const temporary = new Set<TextNode>();
figma.on("close", () => { for (const node of temporary) node.remove(); });

const drawn = new Map<string, string>(); // lines already drawn, so going back to a font is immediate

// The line as an SVG in the color of the text around it, or null when its font cannot be used.
export async function drawFontPreview(line: FontPreviewLine): Promise<string | null> {
  if (!line.style) return null;
  const fontName = { family: line.family, style: line.style };
  const key = JSON.stringify(line);
  const known = drawn.get(key);
  if (known) return known;
  try {
    await figma.loadFontAsync(fontName);
  } catch {
    return null;
  }
  const node = figma.createText();
  temporary.add(node);
  try {
    node.name = "Tokenseed font preview";
    node.fontName = fontName;
    node.fontSize = line.fontSize;
    node.lineHeight = { unit: "PIXELS", value: line.lineHeight };
    node.letterSpacing = spacingUnit(line.letterSpacing);
    node.fills = [{ type: "SOLID", color: { r: 0, g: 0, b: 0 } }];
    node.characters = line.text;
    const svg = await node.exportAsync({ format: "SVG_STRING", useAbsoluteBounds: true });
    const colored = svg.replace(/fill="black"/g, 'fill="currentColor"');
    drawn.set(key, colored);
    return colored;
  } finally {
    temporary.delete(node);
    node.remove();
  }
}
