"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));

  // spec/tokens.json
  var tokens_default = {
    version: "1.54.0",
    description: "Source of truth for the design foundations specification (foundations-spec.md). Palette HEX values are user inputs and palette names come from primitives.paletteNaming; this file defines the rules, inputs, Theme mappings, alpha tokens, Appearance mappings, and ColorScheme mappings.",
    collections: {
      Primitives: { modes: ["Default"] },
      Theme: {
        firstModeName: "Main theme",
        customModeName: "Custom theme",
        modeCount: "input:numberOfThemes",
        modeNames: "input:themeNames"
      },
      Appearance: {
        modes: ["Light", "Dark"],
        requiredModes: ["Light"],
        optionalModes: { Dark: "input:includeDark" },
        extraModes: "input:extraAppearances"
      },
      ColorScheme: {
        modesFrom: "Appearance",
        description: "Same modes as Appearance: Light, Dark when included, and every extra appearance, each with the same base, canvas step, and text fill step."
      },
      modeRules: {
        rename: "When a theme or an extra appearance is renamed, the plugin renames its existing Figma mode in place, so its values and any layer that uses it are kept. It never creates a second mode for a renamed one.",
        removed: "A mode that the inputs no longer list (a removed theme, Dark, or extra appearance) is never deleted. It is reported as orphan_mode."
      }
    },
    primitives: {
      steps: [950, 900, 850, 800, 700, 600, 500, 400, 300, 200, 150, 100, 50],
      targetL: {
        "950": 0.16,
        "900": 0.189,
        "850": 0.22,
        "800": 0.251,
        "700": 0.323,
        "600": 0.412,
        "500": 0.519,
        "400": 0.638,
        "300": 0.754,
        "200": 0.852,
        "150": 0.915,
        "100": 0.95,
        "50": 0.976
      },
      chromaMultiplier: {
        "50": 0.3,
        "100": 0.43,
        "150": 0.55,
        "200": 0.68,
        "300": 0.87,
        "400": 1,
        "500": 0.93,
        "600": 0.76,
        "700": 0.56,
        "800": 0.323,
        "850": 0.192,
        "900": 0.154,
        "950": 0.135
      },
      anchorChromaReference: {
        description: "A brand anchored at one of these steps divides its chroma by this value, not by chromaMultiplier, to find its chroma at step 400 (section 5.5). The steps lighter than the brand then do not get more saturated because the darkest multipliers are low.",
        "800": 0.38,
        "850": 0.32,
        "900": 0.28,
        "950": 0.27
      },
      minChroma: 0.01,
      hueRounding: 1,
      neutralTint: {
        description: "A theme's neutral palette tinted with the hue of its neutral color (inputs.neutralColor). Each step keeps the OKLCH L of the same Color/Gray step and takes the neutral color's OKLCH hue, rounded to one decimal, with the chroma chroma \xD7 fade[step] \xD7 the green factor. Only the hue matters: the saturation of the neutral color is not used. Each step is gamut-clamped like other palettes.",
        chroma: 0.0155,
        fade: {
          description: "Share of chroma at each step: a bell that peaks at 500 and 600, with almost no tint near white and little near black.",
          steps: {
            "50": 0.06,
            "100": 0.13,
            "150": 0.26,
            "200": 0.5,
            "300": 0.75,
            "400": 0.92,
            "500": 1,
            "600": 1,
            "700": 0.78,
            "800": 0.45,
            "850": 0.35,
            "900": 0.27,
            "950": 0.2
          }
        },
        greenDip: {
          description: "At the same chroma a greenish gray looks more colorful than other grays, so green hues get less tint. With d the distance in degrees between the neutral's OKLCH hue and center (around the circle), the green factor is 1 - depth \xD7 (1 + cos(\u03C0 \xD7 d / halfWidth)) / 2 when d is below halfWidth, and 1 otherwise.",
          center: 150,
          halfWidth: 55,
          depth: 0.35
        },
        naming: {
          description: "Names for tinted neutral palettes: Color/{Name}/{step}. Single words only. Like primitives.paletteNaming, but with 24 names, one every 15 degrees of HSL hue, starting at 0 degrees.",
          hueSpace: "HSL hue of the neutral color, in degrees from 0 to 360.",
          rangeWidth: 15,
          names: [
            "Rosewood",
            "Clay",
            "Taupe",
            "Sand",
            "Khaki",
            "Lichen",
            "Moss",
            "Sage",
            "Celadon",
            "Eucalyptus",
            "Willow",
            "Agave",
            "Glacier",
            "Mist",
            "Slate",
            "Steel",
            "Flint",
            "Storm",
            "Smoke",
            "Heather",
            "Mauve",
            "Thistle",
            "Quartz",
            "Cameo"
          ],
          nameRule: "Name n (from 0) covers the HSL hues from n*15-7.5 up to, but not including, n*15+7.5.",
          achromatic: {
            palette: "Gray"
          },
          order: "Neutral colors are named theme by theme, in theme order.",
          shareWithinDegrees: 1,
          shareRule: "A neutral color whose hue is within shareWithinDegrees of a tinted neutral already named uses that palette.",
          freeNameRule: "Otherwise it takes the name of its range, or the nearest free name in the list, as in primitives.paletteNaming. When all names are taken, generation stops as missing_input."
        }
      },
      brandAnchor: {
        description: "Where the brand color sits in its palette (section 5.2 steps 1 and 3). The brand HEX is always kept exactly.",
        closest: "The brand sits at the step whose targetL is closest to the brand's OKLCH L. Ties go to the darker step.",
        move: "When the brand fails the contrastPairs minimum with a Gray background at that step, it moves one step away from that background, to a step with no pairing: dark text on a light background (500, 700) moves one step lighter (500 to 400, 700 to 600); light text on a dark background (300, 150) moves one step darker (300 to 400, 150 to 200).",
        respace: "After a move, the brand is darker or lighter than its new step's targetL. Usually only its two neighbours on each side change; every other step keeps its targetL. Each re-spaced step takes its chroma from chromaMultiplier at its new L, with no chromaCeiling, so a gamut clamp at its targetL is not carried over. Toward that shift, the first neighbour keeps the usual targetL gap from the brand, and the second goes halfway between it and the next step. On the other side, the two neighbours are spaced evenly between the brand and the next step. A brand that moved from 500 to 400 uses respaceFrom500To400 on the other side instead. The re-spaced steps still meet every contrast minimum, but do not chase targets and report no contrast_target warning.",
        respaceFrom500To400: {
          description: "For a brand that moved from 500 to 400: each listed step sits at this fraction of the way from the brand's L to the targetL of step 100, which stays fixed.",
          fractions: { "300": 0.325, "200": 0.619, "150": 0.845 }
        }
      },
      chromaCeiling: {
        description: "The highest OKLCH chroma a generated step of a brand palette may have, for every hue. Status and custom palettes use hueOnlyPalette.chromaTable instead. Steps not listed have no ceiling. The brand anchor (the brand HEX itself) and the steps re-spaced around a moved anchor (brandAnchor.respace) are exempt. The contrast adjustment (section 5.4) never raises chroma above it.",
        steps: { "300": 0.14, "400": 0.18 }
      },
      hueShift: {
        description: "Moves the hue of a brand, status or custom palette from step to step (section 5.5). A curve has three points; each sits on a step and moves the hue there by its shift.",
        points: 3,
        defaultSteps: [50, 500, 950],
        maxDegrees: 60,
        rule: "The points go from light to dark, each on its own step. Between two points the shift goes evenly, step by step, from one to the other. Steps past the first or the last point take that point's shift. A step's hue is the color's OKLCH hue plus its shift, from 0 to 360, rounded to one decimal. The chroma of the step is taken at its own hue, and the contrast adjustment runs after the shift.",
        brandRule: "In a brand palette the middle point is always the anchor step with a shift of 0, so the brand color keeps its exact HEX. A light or dark point that would reach or cross the anchor moves to the step next to it on its own side. With no step left on that side (an anchor at 50 or 950), the point is not used.",
        gamutRule: "In a brand palette, a step whose hue is shifted stops at the largest chroma inside sRGB at its new hue. This limit is part of the rule, so it is not reported as a gamut clamp."
      },
      hueOnlyPalette: {
        description: "Status and custom palettes take only the hue of the supplied HEX (section 5.3). They have no anchor step. Each step uses its target L (targetL) and the chroma chromaTable percent \xD7 the largest in-sRGB chroma at that L and hue \xD7 the saturation factor, then minChroma, the gamut clamp and the contrast adjustment. They have no chroma ceiling (chromaCeiling is for brand palettes).",
        saturationFactors: { "1": 0.28, "2": 0.46, "3": 0.64, "4": 0.82, "5": 1, "6": 1.16, "7": 1.32, "8": 1.48, "9": 1.64, "10": 1.8 },
        chromaTable: {
          description: "Each step's chroma as a percent of the largest chroma inside sRGB at the step's target L and the palette's OKLCH hue. Rows are OKLCH hues in degrees. A hue between two rows takes, at every step, the linear blend of the two rows by hue distance, going around the circle (between 350 and 27 through 0). The contrast adjustment (section 5.4) never raises a step's chroma above its value from this table.",
          percent: {
            "27": { "50": 98, "100": 98, "150": 100, "200": 100, "300": 91, "400": 63, "500": 70, "600": 73, "700": 66, "800": 53, "850": 36, "900": 30, "950": 26 },
            "50": { "50": 98, "100": 98, "150": 100, "200": 100, "300": 84, "400": 92, "500": 100, "600": 100, "700": 94, "800": 79, "850": 55, "900": 47, "950": 45 },
            "90": { "50": 78, "100": 82, "150": 82, "200": 83, "300": 93, "400": 99, "500": 100, "600": 98, "700": 94, "800": 98, "850": 98, "900": 98, "950": 92 },
            "125": { "50": 52, "100": 48, "150": 43, "200": 58, "300": 76, "400": 98, "500": 100, "600": 98, "700": 91, "800": 80, "850": 58, "900": 50, "950": 48 },
            "145": { "50": 48, "100": 52, "150": 52, "200": 48, "300": 57, "400": 78, "500": 91, "600": 95, "700": 86, "800": 67, "850": 46, "900": 39, "950": 38 },
            "160": { "50": 48, "100": 60, "150": 62, "200": 62, "300": 72, "400": 82, "500": 91, "600": 98, "700": 91, "800": 89, "850": 64, "900": 56, "950": 53 },
            "185": { "50": 58, "100": 62, "150": 58, "200": 62, "300": 78, "400": 90, "500": 97, "600": 98, "700": 92, "800": 98, "850": 81, "900": 72, "950": 68 },
            "210": { "50": 68, "100": 70, "150": 72, "200": 68, "300": 82, "400": 98, "500": 100, "600": 98, "700": 92, "800": 98, "850": 83, "900": 75, "950": 71 },
            "255": { "50": 83, "100": 83, "150": 87, "200": 100, "300": 98, "400": 79, "500": 88, "600": 91, "700": 82, "800": 64, "850": 44, "900": 37, "950": 33 },
            "280": { "50": 98, "100": 98, "150": 100, "200": 100, "300": 95, "400": 79, "500": 56, "600": 51, "700": 46, "800": 36, "850": 25, "900": 20, "950": 18 },
            "310": { "50": 98, "100": 98, "150": 100, "200": 98, "300": 80, "400": 59, "500": 56, "600": 58, "700": 53, "800": 43, "850": 30, "900": 24, "950": 22 },
            "350": { "50": 98, "100": 98, "150": 100, "200": 99, "300": 77, "400": 58, "500": 68, "600": 71, "700": 65, "800": 51, "850": 35, "900": 29, "950": 26 }
          }
        },
        shiftNotice: {
          description: "When no step of the palette a status or custom color uses is within maxDistance of the supplied HEX (Euclidean distance in OKLab), the color is reported as hue_only_shift (warning), naming the closest step. The plugin form shows the same notice next to the color.",
          maxDistance: 0.06
        }
      },
      baseColors: {
        "Color/Black": "#000000",
        "Color/White": "#FFFFFF"
      },
      neutralPalette: {
        name: "Gray",
        createdWhen: "Something uses it: a theme with no tinted neutral (neutralTint), or a color with no hue (paletteNaming.achromatic). Otherwise it is not created.",
        steps: {
          "950": "#0D0D0D",
          "900": "#141414",
          "850": "#1D1D1D",
          "800": "#242424",
          "700": "#303030",
          "600": "#4D4D4D",
          "500": "#696969",
          "400": "#8C8C8C",
          "300": "#B1B1B1",
          "200": "#C7C7C7",
          "150": "#E3E3E3",
          "100": "#F1F1F1",
          "50": "#F9F9F9"
        }
      },
      paletteNaming: {
        description: "Palette names are never typed by the user. The plugin names each palette from the hue of the supplied HEX. The user never sees or edits these names in the form.",
        hueSpace: "HSL hue of the supplied HEX, in degrees from 0 to 360. Only used for naming; palettes are still generated in OKLCH (section 5.5).",
        rangeWidth: 6,
        names: [
          "Red",
          "Scarlet",
          "Vermilion",
          "Cinnabar",
          "Persimmon",
          "Orange",
          "Tangerine",
          "Apricot",
          "Amber",
          "Gold",
          "Yellow",
          "Citron",
          "Pear",
          "Lime",
          "Chartreuse",
          "Apple",
          "Leaf",
          "Grass",
          "Clover",
          "Fern",
          "Green",
          "Shamrock",
          "Malachite",
          "Emerald",
          "Mint",
          "Jade",
          "Seafoam",
          "Viridian",
          "Lagoon",
          "Teal",
          "Cyan",
          "Turquoise",
          "Capri",
          "Sky",
          "Cerulean",
          "Azure",
          "Cobalt",
          "Sapphire",
          "Ultramarine",
          "Royal",
          "Blue",
          "Iris",
          "Indigo",
          "Hyacinth",
          "Violet",
          "Amethyst",
          "Purple",
          "Grape",
          "Orchid",
          "Plum",
          "Magenta",
          "Fuchsia",
          "Peony",
          "Mulberry",
          "Hibiscus",
          "Rose",
          "Raspberry",
          "Cerise",
          "Crimson",
          "Carmine"
        ],
        nameRule: "names[i] is centered on hue i \xD7 rangeWidth and covers from 3\xB0 below its center up to, but not including, 3\xB0 above it. Example: Red covers 357\xB0 to 3\xB0, Scarlet 3\xB0 to 9\xB0.",
        achromatic: { rule: "A HEX whose R, G and B are equal (white, black, pure grays) has no hue.", palette: "Gray", result: "The role uses the fixed neutral palette (neutralPalette). No palette is generated for it.", brandRule: "A brand color with no hue is reported as brand_without_hue (warning), because every brand token of its theme is then gray. The plugin form starts with a white brand color, so the notice also tells the user that no brand color was chosen yet." },
        order: "Colors are named theme by theme, in theme order. Within a theme: brand, then success, danger, warning, info (the status roles in use), then the custom roles in their order.",
        shareWithinDegrees: 1,
        shareRule: "A status or custom color first looks at the brand color of its own theme. It uses the brand's palette when their hues are within shareWithinDegrees, in HSL or in OKLCH, and the color has no hue shift or the same one as the brand: the same light and dark points, and no shift at its middle point. Otherwise, a status or custom color whose hue is within shareWithinDegrees of a palette already named (on the hue circle) uses that palette, in any theme. The palette is generated from the first color that made it. Colors share only at the same saturation level, palettes made by a brand color included. They also share only when their hue curves (primitives.hueShift) give the same shift at every step, and a brand palette with a hue shift is otherwise shared only by a brand color with the same HEX and the same light and dark points. A brand color keeps its exact HEX (section 5.2), so it only shares a palette made by a brand color with the same HEX; otherwise it makes its own palette.",
        freeNameRule: "Otherwise the color makes a new palette named by its hue's range. When that name is already taken, it takes the nearest free name on the circle (counted in names). When the two nearest free names are equally far, the one whose center is closer to 240\xB0 (the colder side) is used. When all names are taken, generation stops as missing_input.",
        similarMaxStepDifference: 0.03,
        similarRule: "After the palettes are generated, each palette is compared with every palette made before it in the naming order. When no step differs from the same step of an earlier palette by more than similarMaxStepDifference (OKLab distance, the measure of hueOnlyPalette.shiftNotice), it is reported as similar_palette (warning) against the closest such palette: the two palettes look almost the same. Hues are not compared, because HSL hues are uneven around the circle. The plugin form shows the same notice next to the color. A brand has priority over the other colors, so a palette made by a brand color is never reported.",
        closeToBrandDegrees: 13,
        closeToBrandRule: "A status or custom color whose OKLCH hue is within closeToBrandDegrees of the brand of its own theme is reported as close_to_brand (warning), also when the two share a palette. A color that uses the brand's palette is always reported, and its notice says that it uses the brand's palette. The notice is about the other color, never the brand, and the plugin form shows it next to that color. A color with a hue shift is compared by its hue at step 500. A color with no hue (R, G, and B equal) is left out. A color with this notice gets no similar_palette notice against that brand.",
        rename: "The plugin remembers which color (theme and role) made each palette. When a later run gives that color's palette a new name, and the old name is not used by any palette of the new run, the plugin renames the old palette's variables in place (Color/Old/{step} becomes Color/New/{step}), so layers and aliases that use them are kept. If a variable with the new name already exists, the old palette is not renamed and is reported as orphan_variable. Nothing is deleted."
      },
      contrastPairsRule: "backgroundPalette neutral is the neutral palette of the theme that uses the palette being checked: Color/Gray, or that theme's tinted neutral (neutralTint). A palette used by several themes must meet each pairing against the neutral of every one of them. self is the palette itself. The brand HEX never changes: when the brand fails a self pairing at its own step, the background step of that pairing gets lighter instead (section 5.4 step 2).",
      contrastPairs: [
        { text: 500, background: 100, backgroundPalette: "neutral", minimum: 4.5, target: 4.7 },
        { text: 700, background: 200, backgroundPalette: "neutral", minimum: 7, target: 8 },
        { text: 300, background: 700, backgroundPalette: "neutral", minimum: 4.5, target: 6 },
        { text: 150, background: 700, backgroundPalette: "neutral", minimum: 7, target: 9.5 },
        { text: 500, background: 100, backgroundPalette: "self", minimum: 4.5, target: 4.5 }
      ],
      sizes: [0, 0.5, 1, 2, 4, 6, 8, 12, 14, 16, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96, 112, 128, 152, 256, 512, 1024],
      opacities: [0, 4, 6, 8, 12, 16, 20, 24, 36, 40, 48, 64, 80, 88, 96]
    },
    inputs: {
      numberOfThemes: {
        scope: "global",
        requirement: "mandatory",
        type: "integer",
        minimum: 1,
        maximum: 26
      },
      themeNames: {
        scope: "global",
        requirement: "optional",
        type: "list of string, one per theme",
        default: "collections.Theme.firstModeName for the first theme; collections.Theme.customModeName for the others, numbered from the second: Custom theme, Custom theme 2, Custom theme 3, ...",
        namePattern: "^[A-Za-z0-9]+( [A-Za-z0-9]+)*$",
        unique: true,
        rule: "Theme n is named by the n-th entry. An empty or missing entry uses the default name, with the lowest number that is free. Renaming follows collections.modeRules.rename."
      },
      includeDark: {
        scope: "global",
        requirement: "optional",
        type: "boolean",
        default: true,
        rule: "When false, the Appearance collection has no Dark mode: no Dark values are written and every check in the Dark mode is skipped. darkCanvasStep and darkTextFillStep are then ignored. Dark-based extra appearances are still allowed; they copy the Dark values of appearance.tokens."
      },
      brandColor: {
        scope: "theme",
        requirement: "mandatory",
        type: "hex",
        name: "brand",
        paletteName: "primitives.paletteNaming"
      },
      saturation: {
        scope: "theme",
        requirement: "optional",
        type: "level",
        allowed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        default: 5,
        rule: "Sets the chroma of the theme's brand, status and custom palettes (primitives.hueOnlyPalette.saturationFactors). The brand color itself (the anchor step) and the neutral palettes do not change."
      },
      hueShift: {
        scope: "color",
        requirement: "optional",
        type: "hueCurve",
        default: null,
        rule: "The hue curve of one brand, status or custom color, in one theme: three points, lightest step first, each with a step and a shift in whole degrees (primitives.hueShift). Neutral colors have none. Left out, or with every shift at 0, the hue is constant across the palette. A curve that breaks a rule stops generation as missing_input."
      },
      neutralColor: {
        scope: "theme",
        requirement: "optional",
        type: "hex",
        default: "#808080",
        rule: "Only its hue is used. A HEX whose R, G and B are equal (a plain gray) gives the fixed Color/Gray palette. Any other HEX gives a tinted neutral (primitives.neutralTint), named from primitives.neutralTint.naming.",
        paletteName: "primitives.neutralTint.naming"
      },
      statusRoles: {
        scope: "global",
        requirement: "optional",
        type: "list",
        allowed: ["success", "danger", "warning", "info"],
        default: ["success", "danger", "warning", "info"],
        rule: "Only the listed status roles exist. For a role that is not listed, no status color is asked for and no token is created: no Primitive palette, no Theme color/{role}/... or alpha tokens, no Appearance token whose name or value uses the role (its third name segment is the role, or a value points to color/{role}/...), and no contrast or status check that uses those tokens. Brand and neutral are always present."
      },
      statusColors: {
        scope: "theme",
        requirement: "mandatory for each role in statusRoles",
        type: "hex",
        roles: ["success", "danger", "warning", "info"],
        paletteName: "primitives.paletteNaming"
      },
      fontFamilies: {
        scope: "theme",
        requirement: "mandatory",
        type: "string"
      },
      titleFontFamilies: {
        scope: "theme",
        requirement: "optional",
        type: "string",
        default: "the theme's font family (fontFamilies)",
        rule: "The font of titles: the text styles with font title in textStyles.groups. When it is omitted, titles use the theme's font family, and the title tokens link to the same Primitives as the text tokens."
      },
      titleFontWeights: {
        scope: "theme",
        requirement: "optional",
        type: "weight slot",
        allowed: ["light", "regular", "medium", "semibold", "bold"],
        default: "bold",
        rule: "The weight of all titles in the theme (typography/font-weight/title/default), on every platform. The window lists only the weights that the title font has. When the font does not have the weight, the closest one is used, as for a weight slot (theme.fontWeights)."
      },
      darkCanvasStep: {
        scope: "global",
        requirement: "optional",
        allowed: [950, 900, 850, "black"],
        default: 900
      },
      lightCanvasStep: {
        scope: "global",
        requirement: "optional",
        allowed: ["white", 50],
        default: "white",
        rule: "Applies to Light. See appearance.lightCanvas."
      },
      lightTextFillStep: {
        scope: "global",
        requirement: "optional",
        allowed: [700, 800, 850, 900, 950, "black"],
        default: 900,
        rule: "Applies to Light. See appearance.textFill."
      },
      darkTextFillStep: {
        scope: "global",
        requirement: "optional",
        allowed: [150, 100, 50, "white"],
        default: "white",
        rule: "Applies to Dark. See appearance.textFill."
      },
      customRoles: {
        scope: "global",
        requirement: "optional",
        type: "list of role names",
        default: [],
        namePattern: "^[a-z0-9]+(-[a-z0-9]+)*$",
        unique: true,
        reservedNames: [
          "neutral",
          "brand",
          "success",
          "danger",
          "warning",
          "info",
          "base",
          "disabled",
          "input",
          "selected",
          "focus",
          "inverse",
          "shadow",
          "surface",
          "fixed",
          "link",
          "action"
        ],
        rule: "Each custom role is defined once for the file and gets a color in every theme (customColors). It creates the same tokens and checks as a status color: see theme.customRoles and appearance.customRoles."
      },
      customColors: {
        scope: "theme",
        requirement: "mandatory for each role in customRoles",
        type: "hex",
        paletteName: "primitives.paletteNaming"
      },
      extraAppearances: {
        scope: "global",
        requirement: "optional",
        type: "list of { name, base, canvasStep, textFillStep }",
        default: [],
        defaultName: "Custom appearance",
        namePattern: "^[A-Za-z0-9]+( [A-Za-z0-9]+)*$",
        reservedNames: ["Light", "Dark"],
        unique: true,
        bases: ["Light", "Dark"],
        canvasStep: {
          Light: { allowed: ["white", 50], default: "white" },
          Dark: { allowed: [950, 900, 850, "black"], default: 900 }
        },
        textFillStep: {
          Light: { allowed: [700, 800, 850, 900, 950, "black"], default: 900 },
          Dark: { allowed: [150, 100, 50, "white"], default: "white" }
        },
        rule: "An empty or missing name uses defaultName, numbered like theme names: Custom appearance, Custom appearance 2, Custom appearance 3, ... An extra appearance copies the Light or Dark value of every Appearance token. A Light-based one applies appearance.lightCanvas and a Dark-based one applies appearance.darkCanvas, each with its own canvasStep. Each one also applies appearance.textFill with its own textFillStep. Renaming follows collections.modeRules.rename."
      },
      collections: {
        scope: "global",
        requirement: "optional",
        type: "list",
        allowed: ["Appearance", "ColorScheme"],
        default: ["Appearance", "ColorScheme"],
        alwaysWritten: ["Primitives", "Theme"],
        rule: "Which collections Generate tokens writes, besides Primitives and Theme, which are always written because the other collections link to them. A collection that is not listed is not written and its checks are skipped. Its variables and modes already in the file are left as they are, and are not reported as orphan_variable or orphan_mode. ColorScheme does not need Appearance: it links to Theme. Its color table is drawn from the file, as the file holds it."
      },
      textStylePlatforms: {
        scope: "global",
        requirement: "optional",
        type: "list",
        allowed: ["android", "ios", "web"],
        default: ["android", "ios", "web"],
        rule: "Which text style groups (textStyles.groups) Generate tokens writes. A group that is not listed is not written and its warnings are skipped. Its text styles already in the file are left as they are. With an empty list, no text style is written."
      },
      reservedHueNames: ["Gray", "Black", "White"]
    },
    theme: {
      colorRoles: {
        neutral: { input: "neutralColor", source: "input", default: "Gray", rule: "The theme's neutral palette: Color/Gray, or a tinted neutral (primitives.neutralTint)." },
        brand: { input: "brandColor", source: "input" },
        success: { input: "statusColors.success", source: "input" },
        danger: { input: "statusColors.danger", source: "input" },
        warning: { input: "statusColors.warning", source: "input" },
        info: { input: "statusColors.info", source: "input" }
      },
      colorExpansion: {
        steps: [950, 900, 850, 800, 700, 600, 500, 400, 300, 200, 150, 100, 50],
        pattern: "color/{role}/{step}",
        neutralExtras: { "color/neutral/black": "Color/Black", "color/neutral/white": "Color/White" },
        neutralCount: 15,
        otherRoleCount: 13
      },
      alpha: {
        opacities: [96, 88, 80, 64, 48, 40, 36, 24, 20, 16, 12, 8, 6, 4, 0],
        coloredRoles: ["brand", "success", "danger", "warning", "info"],
        coloredSourceStep: 500,
        coloredNamePattern: "color/{role}/alpha/a{NN}",
        neutralNamePattern: "color/neutral/alpha/{black|white}/a{NN}",
        opacityAssignment: "linked: each alpha token is a composed color with two aliases, its color source and Opacity/{NN} (opacity field), in every theme",
        neutralSource: { black: "Color/Black", white: "Color/White" },
        counts: { perColoredRolePerTheme: 15, neutral: 30, coloredTotalPerTheme: 75 },
        tokens: [
          { name: "color/neutral/alpha/black/a96", colorSource: "Color/Black", opacity: 96 },
          { name: "color/neutral/alpha/black/a88", colorSource: "Color/Black", opacity: 88 },
          { name: "color/neutral/alpha/black/a80", colorSource: "Color/Black", opacity: 80 },
          { name: "color/neutral/alpha/black/a64", colorSource: "Color/Black", opacity: 64 },
          { name: "color/neutral/alpha/black/a48", colorSource: "Color/Black", opacity: 48 },
          { name: "color/neutral/alpha/black/a40", colorSource: "Color/Black", opacity: 40 },
          { name: "color/neutral/alpha/black/a36", colorSource: "Color/Black", opacity: 36 },
          { name: "color/neutral/alpha/black/a24", colorSource: "Color/Black", opacity: 24 },
          { name: "color/neutral/alpha/black/a20", colorSource: "Color/Black", opacity: 20 },
          { name: "color/neutral/alpha/black/a16", colorSource: "Color/Black", opacity: 16 },
          { name: "color/neutral/alpha/black/a12", colorSource: "Color/Black", opacity: 12 },
          { name: "color/neutral/alpha/black/a08", colorSource: "Color/Black", opacity: 8 },
          { name: "color/neutral/alpha/black/a06", colorSource: "Color/Black", opacity: 6 },
          { name: "color/neutral/alpha/black/a04", colorSource: "Color/Black", opacity: 4 },
          { name: "color/neutral/alpha/black/a00", colorSource: "Color/Black", opacity: 0 },
          { name: "color/neutral/alpha/white/a96", colorSource: "Color/White", opacity: 96 },
          { name: "color/neutral/alpha/white/a88", colorSource: "Color/White", opacity: 88 },
          { name: "color/neutral/alpha/white/a80", colorSource: "Color/White", opacity: 80 },
          { name: "color/neutral/alpha/white/a64", colorSource: "Color/White", opacity: 64 },
          { name: "color/neutral/alpha/white/a48", colorSource: "Color/White", opacity: 48 },
          { name: "color/neutral/alpha/white/a40", colorSource: "Color/White", opacity: 40 },
          { name: "color/neutral/alpha/white/a36", colorSource: "Color/White", opacity: 36 },
          { name: "color/neutral/alpha/white/a24", colorSource: "Color/White", opacity: 24 },
          { name: "color/neutral/alpha/white/a20", colorSource: "Color/White", opacity: 20 },
          { name: "color/neutral/alpha/white/a16", colorSource: "Color/White", opacity: 16 },
          { name: "color/neutral/alpha/white/a12", colorSource: "Color/White", opacity: 12 },
          { name: "color/neutral/alpha/white/a08", colorSource: "Color/White", opacity: 8 },
          { name: "color/neutral/alpha/white/a06", colorSource: "Color/White", opacity: 6 },
          { name: "color/neutral/alpha/white/a04", colorSource: "Color/White", opacity: 4 },
          { name: "color/neutral/alpha/white/a00", colorSource: "Color/White", opacity: 0 },
          { name: "color/brand/alpha/a96", role: "brand", opacity: 96 },
          { name: "color/brand/alpha/a88", role: "brand", opacity: 88 },
          { name: "color/brand/alpha/a80", role: "brand", opacity: 80 },
          { name: "color/brand/alpha/a64", role: "brand", opacity: 64 },
          { name: "color/brand/alpha/a48", role: "brand", opacity: 48 },
          { name: "color/brand/alpha/a40", role: "brand", opacity: 40 },
          { name: "color/brand/alpha/a36", role: "brand", opacity: 36 },
          { name: "color/brand/alpha/a24", role: "brand", opacity: 24 },
          { name: "color/brand/alpha/a20", role: "brand", opacity: 20 },
          { name: "color/brand/alpha/a16", role: "brand", opacity: 16 },
          { name: "color/brand/alpha/a12", role: "brand", opacity: 12 },
          { name: "color/brand/alpha/a08", role: "brand", opacity: 8 },
          { name: "color/brand/alpha/a06", role: "brand", opacity: 6 },
          { name: "color/brand/alpha/a04", role: "brand", opacity: 4 },
          { name: "color/brand/alpha/a00", role: "brand", opacity: 0 },
          { name: "color/success/alpha/a96", role: "success", opacity: 96 },
          { name: "color/success/alpha/a88", role: "success", opacity: 88 },
          { name: "color/success/alpha/a80", role: "success", opacity: 80 },
          { name: "color/success/alpha/a64", role: "success", opacity: 64 },
          { name: "color/success/alpha/a48", role: "success", opacity: 48 },
          { name: "color/success/alpha/a40", role: "success", opacity: 40 },
          { name: "color/success/alpha/a36", role: "success", opacity: 36 },
          { name: "color/success/alpha/a24", role: "success", opacity: 24 },
          { name: "color/success/alpha/a20", role: "success", opacity: 20 },
          { name: "color/success/alpha/a16", role: "success", opacity: 16 },
          { name: "color/success/alpha/a12", role: "success", opacity: 12 },
          { name: "color/success/alpha/a08", role: "success", opacity: 8 },
          { name: "color/success/alpha/a06", role: "success", opacity: 6 },
          { name: "color/success/alpha/a04", role: "success", opacity: 4 },
          { name: "color/success/alpha/a00", role: "success", opacity: 0 },
          { name: "color/danger/alpha/a96", role: "danger", opacity: 96 },
          { name: "color/danger/alpha/a88", role: "danger", opacity: 88 },
          { name: "color/danger/alpha/a80", role: "danger", opacity: 80 },
          { name: "color/danger/alpha/a64", role: "danger", opacity: 64 },
          { name: "color/danger/alpha/a48", role: "danger", opacity: 48 },
          { name: "color/danger/alpha/a40", role: "danger", opacity: 40 },
          { name: "color/danger/alpha/a36", role: "danger", opacity: 36 },
          { name: "color/danger/alpha/a24", role: "danger", opacity: 24 },
          { name: "color/danger/alpha/a20", role: "danger", opacity: 20 },
          { name: "color/danger/alpha/a16", role: "danger", opacity: 16 },
          { name: "color/danger/alpha/a12", role: "danger", opacity: 12 },
          { name: "color/danger/alpha/a08", role: "danger", opacity: 8 },
          { name: "color/danger/alpha/a06", role: "danger", opacity: 6 },
          { name: "color/danger/alpha/a04", role: "danger", opacity: 4 },
          { name: "color/danger/alpha/a00", role: "danger", opacity: 0 },
          { name: "color/warning/alpha/a96", role: "warning", opacity: 96 },
          { name: "color/warning/alpha/a88", role: "warning", opacity: 88 },
          { name: "color/warning/alpha/a80", role: "warning", opacity: 80 },
          { name: "color/warning/alpha/a64", role: "warning", opacity: 64 },
          { name: "color/warning/alpha/a48", role: "warning", opacity: 48 },
          { name: "color/warning/alpha/a40", role: "warning", opacity: 40 },
          { name: "color/warning/alpha/a36", role: "warning", opacity: 36 },
          { name: "color/warning/alpha/a24", role: "warning", opacity: 24 },
          { name: "color/warning/alpha/a20", role: "warning", opacity: 20 },
          { name: "color/warning/alpha/a16", role: "warning", opacity: 16 },
          { name: "color/warning/alpha/a12", role: "warning", opacity: 12 },
          { name: "color/warning/alpha/a08", role: "warning", opacity: 8 },
          { name: "color/warning/alpha/a06", role: "warning", opacity: 6 },
          { name: "color/warning/alpha/a04", role: "warning", opacity: 4 },
          { name: "color/warning/alpha/a00", role: "warning", opacity: 0 },
          { name: "color/info/alpha/a96", role: "info", opacity: 96 },
          { name: "color/info/alpha/a88", role: "info", opacity: 88 },
          { name: "color/info/alpha/a80", role: "info", opacity: 80 },
          { name: "color/info/alpha/a64", role: "info", opacity: 64 },
          { name: "color/info/alpha/a48", role: "info", opacity: 48 },
          { name: "color/info/alpha/a40", role: "info", opacity: 40 },
          { name: "color/info/alpha/a36", role: "info", opacity: 36 },
          { name: "color/info/alpha/a24", role: "info", opacity: 24 },
          { name: "color/info/alpha/a20", role: "info", opacity: 20 },
          { name: "color/info/alpha/a16", role: "info", opacity: 16 },
          { name: "color/info/alpha/a12", role: "info", opacity: 12 },
          { name: "color/info/alpha/a08", role: "info", opacity: 8 },
          { name: "color/info/alpha/a06", role: "info", opacity: 6 },
          { name: "color/info/alpha/a04", role: "info", opacity: 4 },
          { name: "color/info/alpha/a00", role: "info", opacity: 0 }
        ]
      },
      typography: {
        "typography/font-family/default": "input:fontFamilies",
        "typography/font-family/title": "input:titleFontFamilies",
        "typography/font-weight/light": "auto:text.light",
        "typography/font-weight/regular": "auto:text.regular",
        "typography/font-weight/medium": "auto:text.medium",
        "typography/font-weight/semibold": "auto:text.semibold",
        "typography/font-weight/bold": "auto:text.bold",
        "typography/font-weight/title/default": "input:titleFontWeights",
        "typography/font-weight/title/light": "auto:title.light",
        "typography/font-weight/title/regular": "auto:title.regular",
        "typography/font-weight/title/medium": "auto:title.medium",
        "typography/font-weight/title/semibold": "auto:title.semibold",
        "typography/font-weight/title/bold": "auto:title.bold"
      },
      fontWeights: {
        description: "The plugin chooses the weights, except the weight of titles, which is an input (inputs.titleFontWeights). The names in theme.typography that start with auto:text or auto:title are weight slots, for the theme's font family and its title font.",
        styles: "the non-italic styles of the font family, as Figma lists them, with the font's own names",
        slotMatch: "A slot uses the style whose name equals the slot name when spaces and letter case are ignored. For example Semi Bold and SemiBold both match semibold. When no style matches any slot, the family's first style is used.",
        rule: "Every style used becomes a Primitive Typography/Font-weight/{Style}. A slot is created when it matches in at least one theme. A theme without a match uses the first weight in textStyles.weightFallback that its font has, or else the family's first style, and the report says so (text_style_weight, a warning). When no slot matches in any theme, only the regular slot is created. A font family with no style in Figma, such as one that is not installed, is a missing_input error."
      },
      renamedTokens: {
        description: "Theme tokens that had another name in earlier versions: old name -> new name. The variable is renamed in place, like appearance.renamedTokens.",
        tokens: { "typography/font-family": "typography/font-family/default" }
      },
      customRoles: {
        description: "For every role in inputs.customRoles: the color expansion color/{role}/{step} (13 tokens) aliased per theme to that theme's customColors palette, and the 15 alpha tokens color/{role}/alpha/a{NN} built like a colored role (theme.alpha.coloredSourceStep, coloredNamePattern, linked opacity).",
        input: "customColors.{role}",
        alpha: true
      },
      size: {
        padding: {
          scope: "GAP",
          values: {
            none: "Size/0",
            "3xs": "Size/2",
            "2xs": "Size/4",
            xs: "Size/6",
            sm: "Size/8",
            md: "Size/12",
            lg: "Size/16",
            xl: "Size/20",
            "2xl": "Size/24",
            "3xl": "Size/28",
            "4xl": "Size/32"
          }
        },
        "border-radius": {
          scope: "CORNER_RADIUS",
          values: {
            none: "Size/0",
            "3xs": "Size/2",
            "2xs": "Size/4",
            xs: "Size/6",
            sm: "Size/8",
            md: "Size/12",
            lg: "Size/16",
            xl: "Size/20",
            "2xl": "Size/24",
            "3xl": "Size/28",
            "4xl": "Size/32",
            "5xl": "Size/36",
            "6xl": "Size/40",
            "7xl": "Size/48",
            "8xl": "Size/64",
            full: "Size/1024"
          }
        },
        border: {
          scope: "STROKE_FLOAT",
          values: { sm: "Size/0-5", md: "Size/1", lg: "Size/2", xl: "Size/4", "2xl": "Size/8" }
        }
      }
    },
    appearance: {
      scopesByCategory: {
        "elevation/surface": ["FRAME_FILL", "SHAPE_FILL"],
        "elevation/shadow": ["EFFECT_COLOR"],
        bg: ["FRAME_FILL", "SHAPE_FILL"],
        text: ["TEXT_FILL"],
        border: ["STROKE_COLOR"],
        icon: ["SHAPE_FILL", "TEXT_FILL"]
      },
      contrastCanvas: "color/elevation/surface/canvas/default",
      order: {
        description: "Order in which Appearance variables are created (and so listed in Figma) and drawn in the tables. Groups follow categories. Inside a group, sub-groups keep their order of first appearance in appearance.tokens, so appearance.tokens lists them in the order to generate: the group's default (color/text/default, color/icon/default, color/border/default, with its subtle or strong variant), then the tokens that name no role, then neutral, brand, selected, success, danger, warning, info. A token directly under its group, such as color/icon/danger, counts as a sub-group of its own. The others belong to their Figma group, so color/text/default is listed with color/text/subtle. A token nested under another token belongs to that token's sub-group. Inside a sub-group, tokens follow emphasis, and tokens without an emphasis come after them in their appearance.tokens order.",
        categories: ["elevation", "bg", "text", "border", "icon"],
        emphasis: ["default", "strong", "subtle", "bolder", "bold", "accent", "soft", "softer", "softest"]
      },
      darkCanvas: {
        description: "The Dark mode values in appearance.tokens are for referenceStep, not for the default canvas step (inputs.darkCanvasStep.default). canvasTokens use color/neutral/{step} in Dark, and every followingToken moves its Dark step lighter by as many steps along primitives.steps as the canvas step is from referenceStep, with black counted as one step darker than 950. With the canvas step black, the following tokens keep the values they have at 950. Each token in belowCanvasTokens is that many steps darker than the canvas, and stops at black.",
        referenceStep: 950,
        belowCanvasTokens: { "color/elevation/surface/canvas/deep": 1, "color/elevation/surface/canvas/deeper": 2 },
        canvasTokens: ["color/bg/base", "color/elevation/surface/canvas/default"],
        followingTokens: [
          "color/bg/brand/softest",
          "color/bg/brand/softer",
          "color/bg/brand/soft",
          "color/bg/danger/softest",
          "color/bg/danger/softer",
          "color/bg/danger/soft",
          "color/bg/info/softest",
          "color/bg/info/softer",
          "color/bg/info/soft",
          "color/bg/neutral/softest",
          "color/bg/neutral/softer",
          "color/bg/neutral/soft",
          "color/bg/selected/softest",
          "color/bg/selected/softer",
          "color/bg/selected/soft",
          "color/bg/success/softest",
          "color/bg/success/softer",
          "color/bg/success/soft",
          "color/bg/warning/softest",
          "color/bg/warning/softer",
          "color/bg/warning/soft",
          "color/elevation/surface/overlay/default",
          "color/elevation/surface/menu",
          "color/elevation/surface/raised",
          "color/elevation/surface/overlay/deep",
          "color/elevation/surface/overlay/deeper",
          "color/bg/container",
          "color/bg/input",
          "color/bg/action/secondary/default",
          "color/bg/action/secondary/hover",
          "color/bg/action/secondary/pressed"
        ],
        customRoleFollowingTokens: ["color/bg/{role}/softest", "color/bg/{role}/softer", "color/bg/{role}/soft"]
      },
      textFill: {
        description: "The step of the main text and icons of an appearance: color/text/default and color/icon/default. The values in appearance.tokens are for the default steps (inputs.lightTextFillStep.default and inputs.darkTextFillStep.default). With another step, both tokens use that neutral step in that mode. No other text or icon token changes, including the strong text of the color roles, except the fixed tokens below. ColorScheme tokens with sameAs follow these tokens as usual.",
        tokens: ["color/icon/default", "color/text/default"],
        fixedTokens: { "color/text/fixed/dark": "Light", "color/text/fixed/light": "Dark", "color/icon/fixed/dark": "Light", "color/icon/fixed/light": "Dark" },
        fixedTokensRule: "Each fixed token is the same Theme token as color/text/default (for icons, color/icon/default) in the named base mode, and keeps it in every mode: it uses the text fill step of that base (inputs.lightTextFillStep or inputs.darkTextFillStep), not the step of the mode it is in."
      },
      lightCanvas: {
        description: "The Light mode values in appearance.tokens are for the default canvas (inputs.lightCanvasStep.default, white). With canvas 50, canvasTokens use color/neutral/50 in Light, and the tokens in valuesByStep.50 take the listed values. No other token changes, and the contrast checks are unchanged.",
        canvasSteps: ["white", 50],
        canvasTokens: ["color/bg/base", "color/elevation/surface/canvas/default"],
        valuesByStep: {
          "50": {
            "color/elevation/surface/menu": "color/neutral/white",
            "color/elevation/surface/raised": "color/neutral/100",
            "color/elevation/surface/canvas/deep": "color/neutral/100",
            "color/elevation/surface/canvas/deeper": "color/neutral/150"
          }
        }
      },
      customRoles: {
        description: "Appearance tokens for every role in inputs.customRoles, with {role} replaced by the role name. They are ordered by appearance.order after the tokens of appearance.tokens in each group. Their contrast checks are contrastRequired (below, with {role} replaced) and statusPairings, exactly like a status role.",
        tokens: {
          "color/bg/{role}/bold": { Light: "color/{role}/500", Dark: "color/{role}/300" },
          "color/bg/{role}/soft": { Light: "color/{role}/150", Dark: "color/{role}/800" },
          "color/bg/{role}/softer": { Light: "color/{role}/100", Dark: "color/{role}/850" },
          "color/bg/{role}/softest": { Light: "color/{role}/50", Dark: "color/{role}/900" },
          "color/text/{role}/strong": { Light: "color/{role}/600", Dark: "color/{role}/200" },
          "color/text/{role}/default": { Light: "color/{role}/500", Dark: "color/{role}/300" },
          "color/border/{role}/default": { Light: "color/{role}/300", Dark: "color/{role}/500" },
          "color/border/{role}/strong": { Light: "color/{role}/400", Dark: "color/{role}/400" },
          "color/icon/{role}": { Light: "color/{role}/500", Dark: "color/{role}/300" }
        },
        contrastRequired: [
          { text: "color/text/{role}/default", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
          { text: "color/text/{role}/strong", background: "color/elevation/surface/canvas/default", minimum: 7 },
          { text: "color/icon/{role}", background: "color/elevation/surface/canvas/default", minimum: 3 }
        ],
        statusPairings: true
      },
      renamedTokens: {
        description: "Appearance tokens that had another name in earlier versions: old name -> new name. In a file that has the old name and not the new one, the plugin renames the variable in place, so layers that use it keep working. customRoleTokens does the same for every custom role.",
        tokens: {
          "color/text/neutral/bolder": "color/text/default",
          "color/text/neutral/bold": "color/text/subtle",
          "color/text/brand/bold": "color/text/brand/default",
          "color/text/selected/bold": "color/text/selected/default",
          "color/text/success/bold": "color/text/success/default",
          "color/text/danger/bold": "color/text/danger/default",
          "color/text/warning/bold": "color/text/warning/default",
          "color/text/info/bold": "color/text/info/default",
          "color/text/brand/bolder": "color/text/brand/strong",
          "color/text/selected/bolder": "color/text/selected/strong",
          "color/text/success/bolder": "color/text/success/strong",
          "color/text/danger/bolder": "color/text/danger/strong",
          "color/text/warning/bolder": "color/text/warning/strong",
          "color/text/info/bolder": "color/text/info/strong",
          "color/icon/neutral/bolder": "color/icon/default",
          "color/icon/neutral/bold": "color/icon/subtle",
          "color/icon/brand/bold": "color/icon/brand/default",
          "color/icon/brand/bolder": "color/icon/brand/strong",
          "color/border/neutral/light": "color/border/default",
          "color/border/neutral/heavy": "color/border/strong",
          "color/border/brand/light": "color/border/brand/default",
          "color/border/brand/heavy": "color/border/brand/strong",
          "color/elevation/surface/canvas": "color/elevation/surface/canvas/default",
          "color/elevation/surface/overlay": "color/elevation/surface/overlay/default",
          "color/bg/action": "color/bg/action/secondary/default",
          "color/border/success": "color/border/success/default",
          "color/border/danger": "color/border/danger/default",
          "color/border/warning": "color/border/warning/default",
          "color/border/info": "color/border/info/default"
        },
        customRoleTokens: { "color/text/{role}/bold": "color/text/{role}/default", "color/text/{role}/bolder": "color/text/{role}/strong", "color/border/{role}": "color/border/{role}/default" }
      },
      descriptions: {
        description: "What each Appearance token is for. The plugin writes it as the Figma variable's description. roleTokens are for every status role and custom role, with {role} replaced by the role name.",
        tokens: {
          "color/elevation/shadow/card": "Shadow under cards. Transparent in Dark.",
          "color/elevation/shadow/convex/top": "Light top edge of raised elements, such as buttons.",
          "color/elevation/shadow/convex/bottom": "Shadow under raised elements, such as buttons.",
          "color/elevation/shadow/concave/top": "Inner top shadow of sunken elements, such as fields.",
          "color/elevation/shadow/concave/bottom": "Light bottom edge of sunken elements, such as fields.",
          "color/elevation/surface/canvas/default": "Main page background.",
          "color/elevation/surface/canvas/deep": "Page area one step deeper than the canvas.",
          "color/elevation/surface/canvas/deeper": "Page area two steps deeper than the canvas.",
          "color/elevation/surface/menu": "Menus and dropdowns. Colored text on it uses the strong variant.",
          "color/elevation/surface/overlay/default": "Dialogs, sheets, and other layers above the page.",
          "color/elevation/surface/overlay/deep": "Area inside an overlay, one step deeper.",
          "color/elevation/surface/overlay/deeper": "Area inside an overlay, two steps deeper.",
          "color/elevation/surface/raised": "Surface raised above the canvas. Colored text on it uses the strong variant.",
          "color/elevation/surface/scrim": "Layer that covers the page behind an overlay.",
          "color/bg/base": "Page background, the same color as the canvas.",
          "color/bg/container": "Background of cards and other containers.",
          "color/bg/disabled": "Background of disabled elements, such as buttons and fields.",
          "color/bg/input": "Background of form fields.",
          "color/bg/action/brand/default": "Primary button background. Text and icons on it use inverse.",
          "color/bg/action/brand/hover": "Primary button background on hover.",
          "color/bg/action/brand/pressed": "Primary button background while pressed.",
          "color/bg/action/secondary/default": "Secondary button background. Text on it uses text/default.",
          "color/bg/action/secondary/hover": "Secondary button background on hover.",
          "color/bg/action/secondary/pressed": "Secondary button background while pressed.",
          "color/bg/action/ghost/hover": "See-through hover background for ghost buttons and list rows. Colored text on it uses the strong variant.",
          "color/bg/action/ghost/pressed": "See-through pressed background for ghost buttons and list rows. Colored text on it uses the strong variant.",
          "color/bg/action/danger/default": "Background of buttons for destructive actions. Text and icons on it use inverse.",
          "color/bg/action/danger/hover": "Destructive button background on hover.",
          "color/bg/action/danger/pressed": "Destructive button background while pressed.",
          "color/bg/neutral/bolder": "Strongest neutral background. Text and icons on it use inverse.",
          "color/bg/neutral/soft": "Gray background, the strongest of the three tints. Colored text on it uses the strong variant.",
          "color/bg/neutral/softer": "Gray background, the middle of the three tints. Colored text on it uses the strong variant.",
          "color/bg/neutral/softest": "Gray background, the faintest of the three tints. Colored text on it uses the strong variant.",
          "color/bg/brand/accent": "Brand color for graphic elements. Not for backgrounds with text.",
          "color/bg/brand/bold": "Solid brand background. Text and icons on it use inverse.",
          "color/bg/brand/soft": "Tinted brand background, the strongest of three. Text on it uses text/brand/strong.",
          "color/bg/brand/softer": "Tinted brand background, the middle of three. Text on it uses text/brand/strong.",
          "color/bg/brand/softest": "Tinted brand background, the faintest of three. Text on it uses text/brand/strong.",
          "color/bg/selected/accent": "Graphic emphasis on selected elements. Not for backgrounds with text.",
          "color/bg/selected/bold": "Solid background of selected elements. Text and icons on it use inverse.",
          "color/bg/selected/soft": "Tinted background of selected elements, the strongest of three. Text on it uses text/selected/strong.",
          "color/bg/selected/softer": "Tinted background of selected elements, the middle of three. Text on it uses text/selected/strong.",
          "color/bg/selected/softest": "Tinted background of selected elements, the faintest of three. Text on it uses text/selected/strong.",
          "color/text/default": "Main text on the canvas and neutral surfaces. Not for colored backgrounds.",
          "color/text/subtle": "Secondary text, such as captions, help text, and placeholders in fields.",
          "color/text/disabled": "Text of disabled elements.",
          "color/text/inverse": "Text on solid colors, such as primary and danger buttons.",
          "color/text/link": "Links in text.",
          "color/text/fixed/dark": "Dark text that stays the same in every appearance.",
          "color/text/fixed/light": "Light text that stays the same in every appearance.",
          "color/text/brand/default": "Brand text on the canvas, cards, overlays, and fields.",
          "color/text/brand/strong": "Brand text on tinted backgrounds, and on raised, menu, and deep surfaces.",
          "color/text/selected/default": "Text of selected elements on the canvas, cards, overlays, and fields.",
          "color/text/selected/strong": "Text of selected elements on tinted backgrounds, and on raised, menu, and deep surfaces.",
          "color/border/default": "Main neutral border, for cards and dividers.",
          "color/border/strong": "Neutral border with more contrast.",
          "color/border/disabled": "Border of disabled elements.",
          "color/border/input/default": "Border of form fields, strong enough to show where the field is.",
          "color/border/input/hover": "Border of form fields on hover.",
          "color/border/focus": "Border of a focused field, or the ring around a focused button, with a 2px gap.",
          "color/border/inverse": "Border in the opposite color of the main text.",
          "color/border/brand/default": "Decorative brand border.",
          "color/border/brand/strong": "Brand border with more contrast.",
          "color/border/selected": "Border of selected elements.",
          "color/icon/default": "Main icons on the canvas and neutral surfaces.",
          "color/icon/subtle": "Secondary icons.",
          "color/icon/disabled": "Icons of disabled elements.",
          "color/icon/inverse": "Icons on solid colors, such as primary and danger buttons.",
          "color/icon/fixed/dark": "Dark icons that stay the same in every appearance.",
          "color/icon/fixed/light": "Light icons that stay the same in every appearance.",
          "color/icon/brand/default": "Brand icons on the canvas, cards, overlays, and fields.",
          "color/icon/brand/strong": "Brand icons next to text/brand/strong, such as on tinted backgrounds.",
          "color/icon/brand/accent": "Brand color for decorative icons."
        },
        roleTokens: {
          "color/bg/{role}/bold": "Solid {role} background. Text and icons on it use inverse.",
          "color/bg/{role}/soft": "Tinted {role} background, the strongest of three. Text on it uses text/{role}/strong.",
          "color/bg/{role}/softer": "Tinted {role} background, such as an alert or a tag. Text on it uses text/{role}/strong.",
          "color/bg/{role}/softest": "Tinted {role} background, the faintest of three. Text on it uses text/{role}/strong.",
          "color/text/{role}/default": "Text in the {role} color, on the canvas, cards, overlays, and fields.",
          "color/text/{role}/strong": "Text in the {role} color, on tinted backgrounds and on raised, menu, and deep surfaces.",
          "color/border/{role}/default": "Decorative {role} border, such as around an alert.",
          "color/border/{role}/strong": "Border in the {role} color that people must notice, such as on a field.",
          "color/icon/{role}": "Icons in the {role} color, such as in an alert."
        }
      },
      alphaDependentTokens: [
        "color/bg/action/ghost/hover",
        "color/bg/action/ghost/pressed",
        "color/bg/disabled",
        "color/border/brand/default",
        "color/border/disabled",
        "color/border/default",
        "color/elevation/shadow/card",
        "color/elevation/shadow/concave/bottom",
        "color/elevation/shadow/concave/top",
        "color/elevation/shadow/convex/bottom",
        "color/elevation/shadow/convex/top",
        "color/elevation/surface/scrim",
        "color/icon/disabled",
        "color/text/disabled"
      ],
      tokens: {
        "color/elevation/shadow/card": { Light: "color/neutral/alpha/black/a12", Dark: "color/neutral/alpha/white/a00" },
        "color/elevation/shadow/convex/top": { Light: "color/neutral/alpha/white/a12", Dark: "color/neutral/alpha/white/a06" },
        "color/elevation/shadow/convex/bottom": { Light: "color/neutral/alpha/black/a04", Dark: "color/neutral/alpha/black/a20" },
        "color/elevation/shadow/concave/top": { Light: "color/neutral/alpha/black/a04", Dark: "color/neutral/alpha/black/a12" },
        "color/elevation/shadow/concave/bottom": { Light: "color/neutral/alpha/white/a48", Dark: "color/neutral/alpha/white/a04" },
        "color/elevation/surface/canvas/default": { Light: "color/neutral/white", Dark: "color/neutral/950" },
        "color/elevation/surface/canvas/deep": { Light: "color/neutral/50", Dark: "color/neutral/black" },
        "color/elevation/surface/canvas/deeper": { Light: "color/neutral/100", Dark: "color/neutral/black" },
        "color/elevation/surface/menu": { Light: "color/neutral/50", Dark: "color/neutral/850" },
        "color/elevation/surface/overlay/default": { Light: "color/neutral/white", Dark: "color/neutral/900" },
        "color/elevation/surface/overlay/deep": { Light: "color/neutral/50", Dark: "color/neutral/950" },
        "color/elevation/surface/overlay/deeper": { Light: "color/neutral/100", Dark: "color/neutral/black" },
        "color/elevation/surface/raised": { Light: "color/neutral/50", Dark: "color/neutral/850" },
        "color/elevation/surface/scrim": { Light: "color/neutral/alpha/black/a48", Dark: "color/neutral/alpha/black/a80" },
        "color/bg/base": { Light: "color/neutral/white", Dark: "color/neutral/950" },
        "color/bg/container": { Light: "color/neutral/white", Dark: "color/neutral/900" },
        "color/bg/disabled": { Light: "color/neutral/alpha/black/a12", Dark: "color/neutral/alpha/white/a16" },
        "color/bg/input": { Light: "color/neutral/white", Dark: "color/neutral/850" },
        "color/bg/action/brand/default": { Light: "color/brand/500", Dark: "color/brand/300" },
        "color/bg/action/brand/hover": { Light: "color/brand/600", Dark: "color/brand/200" },
        "color/bg/action/brand/pressed": { Light: "color/brand/700", Dark: "color/brand/150" },
        "color/bg/action/secondary/default": { Light: "color/neutral/white", Dark: "color/neutral/850" },
        "color/bg/action/secondary/hover": { Light: "color/neutral/50", Dark: "color/neutral/800" },
        "color/bg/action/secondary/pressed": { Light: "color/neutral/100", Dark: "color/neutral/700" },
        "color/bg/action/ghost/hover": { Light: "color/neutral/alpha/black/a04", Dark: "color/neutral/alpha/white/a08" },
        "color/bg/action/ghost/pressed": { Light: "color/neutral/alpha/black/a08", Dark: "color/neutral/alpha/white/a12" },
        "color/bg/action/danger/default": { Light: "color/danger/500", Dark: "color/danger/300" },
        "color/bg/action/danger/hover": { Light: "color/danger/600", Dark: "color/danger/200" },
        "color/bg/action/danger/pressed": { Light: "color/danger/700", Dark: "color/danger/150" },
        "color/bg/neutral/bolder": { Light: "color/neutral/700", Dark: "color/neutral/150" },
        "color/bg/neutral/soft": { Light: "color/neutral/150", Dark: "color/neutral/800" },
        "color/bg/neutral/softer": { Light: "color/neutral/100", Dark: "color/neutral/850" },
        "color/bg/neutral/softest": { Light: "color/neutral/50", Dark: "color/neutral/900" },
        "color/bg/brand/accent": { Light: "color/brand/400", Dark: "color/brand/400" },
        "color/bg/brand/bold": { Light: "color/brand/500", Dark: "color/brand/300" },
        "color/bg/brand/soft": { Light: "color/brand/150", Dark: "color/brand/800" },
        "color/bg/brand/softer": { Light: "color/brand/100", Dark: "color/brand/850" },
        "color/bg/brand/softest": { Light: "color/brand/50", Dark: "color/brand/900" },
        "color/bg/selected/accent": { Light: "color/brand/200", Dark: "color/brand/600" },
        "color/bg/selected/bold": { Light: "color/brand/500", Dark: "color/brand/300" },
        "color/bg/selected/soft": { Light: "color/brand/150", Dark: "color/brand/800" },
        "color/bg/selected/softer": { Light: "color/brand/100", Dark: "color/brand/850" },
        "color/bg/selected/softest": { Light: "color/brand/50", Dark: "color/brand/900" },
        "color/bg/success/bold": { Light: "color/success/500", Dark: "color/success/300" },
        "color/bg/success/soft": { Light: "color/success/150", Dark: "color/success/800" },
        "color/bg/success/softer": { Light: "color/success/100", Dark: "color/success/850" },
        "color/bg/success/softest": { Light: "color/success/50", Dark: "color/success/900" },
        "color/bg/danger/bold": { Light: "color/danger/500", Dark: "color/danger/300" },
        "color/bg/danger/soft": { Light: "color/danger/150", Dark: "color/danger/800" },
        "color/bg/danger/softer": { Light: "color/danger/100", Dark: "color/danger/850" },
        "color/bg/danger/softest": { Light: "color/danger/50", Dark: "color/danger/900" },
        "color/bg/warning/bold": { Light: "color/warning/500", Dark: "color/warning/300" },
        "color/bg/warning/soft": { Light: "color/warning/150", Dark: "color/warning/800" },
        "color/bg/warning/softer": { Light: "color/warning/100", Dark: "color/warning/850" },
        "color/bg/warning/softest": { Light: "color/warning/50", Dark: "color/warning/900" },
        "color/bg/info/bold": { Light: "color/info/500", Dark: "color/info/300" },
        "color/bg/info/soft": { Light: "color/info/150", Dark: "color/info/800" },
        "color/bg/info/softer": { Light: "color/info/100", Dark: "color/info/850" },
        "color/bg/info/softest": { Light: "color/info/50", Dark: "color/info/900" },
        "color/text/default": { Light: "color/neutral/900", Dark: "color/neutral/white" },
        "color/text/subtle": { Light: "color/neutral/500", Dark: "color/neutral/300" },
        "color/text/disabled": { Light: "color/neutral/alpha/black/a24", Dark: "color/neutral/alpha/white/a16" },
        "color/text/inverse": { Light: "color/neutral/white", Dark: "color/neutral/900" },
        "color/text/link": { Light: "color/brand/500", Dark: "color/brand/300" },
        "color/text/fixed/dark": { Light: "color/neutral/900", Dark: "color/neutral/900" },
        "color/text/fixed/light": { Light: "color/neutral/white", Dark: "color/neutral/white" },
        "color/text/brand/default": { Light: "color/brand/500", Dark: "color/brand/300" },
        "color/text/brand/strong": { Light: "color/brand/600", Dark: "color/brand/200" },
        "color/text/selected/default": { Light: "color/brand/500", Dark: "color/brand/300" },
        "color/text/selected/strong": { Light: "color/brand/600", Dark: "color/brand/200" },
        "color/text/success/default": { Light: "color/success/500", Dark: "color/success/300" },
        "color/text/success/strong": { Light: "color/success/600", Dark: "color/success/200" },
        "color/text/danger/default": { Light: "color/danger/500", Dark: "color/danger/300" },
        "color/text/danger/strong": { Light: "color/danger/600", Dark: "color/danger/200" },
        "color/text/warning/default": { Light: "color/warning/500", Dark: "color/warning/300" },
        "color/text/warning/strong": { Light: "color/warning/600", Dark: "color/warning/200" },
        "color/text/info/default": { Light: "color/info/500", Dark: "color/info/300" },
        "color/text/info/strong": { Light: "color/info/600", Dark: "color/info/200" },
        "color/border/default": { Light: "color/neutral/alpha/black/a16", Dark: "color/neutral/alpha/white/a16" },
        "color/border/strong": { Light: "color/neutral/400", Dark: "color/neutral/400" },
        "color/border/disabled": { Light: "color/neutral/alpha/black/a12", Dark: "color/neutral/alpha/white/a08" },
        "color/border/input/default": { Light: "color/neutral/400", Dark: "color/neutral/400" },
        "color/border/input/hover": { Light: "color/neutral/500", Dark: "color/neutral/300" },
        "color/border/focus": { Light: "color/brand/500", Dark: "color/brand/400" },
        "color/border/inverse": { Light: "color/neutral/white", Dark: "color/neutral/950" },
        "color/border/brand/default": { Light: "color/brand/alpha/a36", Dark: "color/brand/alpha/a36" },
        "color/border/brand/strong": { Light: "color/brand/400", Dark: "color/brand/400" },
        "color/border/selected": { Light: "color/brand/400", Dark: "color/brand/400" },
        "color/border/success/default": { Light: "color/success/300", Dark: "color/success/500" },
        "color/border/success/strong": { Light: "color/success/400", Dark: "color/success/400" },
        "color/border/danger/default": { Light: "color/danger/300", Dark: "color/danger/500" },
        "color/border/danger/strong": { Light: "color/danger/400", Dark: "color/danger/400" },
        "color/border/warning/default": { Light: "color/warning/300", Dark: "color/warning/500" },
        "color/border/warning/strong": { Light: "color/warning/400", Dark: "color/warning/400" },
        "color/border/info/default": { Light: "color/info/300", Dark: "color/info/500" },
        "color/border/info/strong": { Light: "color/info/400", Dark: "color/info/400" },
        "color/icon/default": { Light: "color/neutral/900", Dark: "color/neutral/white" },
        "color/icon/subtle": { Light: "color/neutral/500", Dark: "color/neutral/300" },
        "color/icon/disabled": { Light: "color/neutral/alpha/black/a24", Dark: "color/neutral/alpha/white/a16" },
        "color/icon/inverse": { Light: "color/neutral/white", Dark: "color/neutral/900" },
        "color/icon/fixed/dark": { Light: "color/neutral/900", Dark: "color/neutral/900" },
        "color/icon/fixed/light": { Light: "color/neutral/white", Dark: "color/neutral/white" },
        "color/icon/brand/default": { Light: "color/brand/500", Dark: "color/brand/300" },
        "color/icon/brand/strong": { Light: "color/brand/600", Dark: "color/brand/200" },
        "color/icon/brand/accent": { Light: "color/brand/400", Dark: "color/brand/400" },
        "color/icon/success": { Light: "color/success/500", Dark: "color/success/300" },
        "color/icon/danger": { Light: "color/danger/500", Dark: "color/danger/300" },
        "color/icon/warning": { Light: "color/warning/500", Dark: "color/warning/300" },
        "color/icon/info": { Light: "color/info/500", Dark: "color/info/300" }
      },
      contrastRequired: [
        { text: "color/text/subtle", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
        { text: "color/text/default", background: "color/elevation/surface/canvas/default", minimum: 7 },
        { text: "color/text/brand/default", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
        { text: "color/text/brand/strong", background: "color/elevation/surface/canvas/default", minimum: 7 },
        { text: "color/text/brand/strong", background: "color/bg/brand/softest", minimum: 7 },
        { text: "color/text/brand/strong", background: "color/bg/brand/softer", minimum: 7 },
        { text: "color/text/brand/strong", background: "color/bg/brand/soft", minimum: 4.5 },
        { text: "color/text/danger/default", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
        { text: "color/text/danger/strong", background: "color/elevation/surface/canvas/default", minimum: 7 },
        { text: "color/text/info/default", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
        { text: "color/text/info/strong", background: "color/elevation/surface/canvas/default", minimum: 7 },
        { text: "color/text/success/default", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
        { text: "color/text/success/strong", background: "color/elevation/surface/canvas/default", minimum: 7 },
        { text: "color/text/warning/default", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
        { text: "color/text/warning/strong", background: "color/elevation/surface/canvas/default", minimum: 7 },
        { text: "color/text/link", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
        { text: "color/icon/subtle", background: "color/elevation/surface/canvas/default", minimum: 3 },
        { text: "color/icon/default", background: "color/elevation/surface/canvas/default", minimum: 4.5 },
        { text: "color/icon/brand/default", background: "color/elevation/surface/canvas/default", minimum: 3 },
        { text: "color/icon/danger", background: "color/elevation/surface/canvas/default", minimum: 3 },
        { text: "color/icon/info", background: "color/elevation/surface/canvas/default", minimum: 3 },
        { text: "color/icon/success", background: "color/elevation/surface/canvas/default", minimum: 3 },
        { text: "color/icon/warning", background: "color/elevation/surface/canvas/default", minimum: 3 },
        { text: "color/border/focus", background: "color/elevation/surface/canvas/default", minimum: 3 },
        { text: "color/border/input/default", background: "color/elevation/surface/canvas/default", minimum: 3, check: "contrast_target" },
        { text: "color/border/input/default", background: "color/bg/input", minimum: 3, check: "contrast_target" },
        { text: "color/text/inverse", background: "color/bg/action/brand/default", minimum: 4.5 },
        { text: "color/text/inverse", background: "color/bg/action/brand/hover", minimum: 4.5, check: "contrast_target" },
        { text: "color/text/inverse", background: "color/bg/action/brand/pressed", minimum: 4.5, check: "contrast_target" },
        { text: "color/text/inverse", background: "color/bg/action/danger/default", minimum: 4.5 },
        { text: "color/text/inverse", background: "color/bg/action/danger/hover", minimum: 4.5, check: "contrast_target" },
        { text: "color/text/inverse", background: "color/bg/action/danger/pressed", minimum: 4.5, check: "contrast_target" }
      ],
      statusPairings: {
        roles: ["danger", "success", "warning", "info"],
        description: "Contrast checks on the colored backgrounds of each status role and custom role. Text on color/bg/{role}/softest, softer, and soft uses color/text/{role}/strong, never color/text/default: textStrong is its minimum contrast on each. Colored text also uses color/text/{role}/strong on the neutral surfaces in strongTextSurfaces, which share those steps; this is a usage rule, not a check that can stop generation. text and icon are the minimums for color/text/{role}/default and color/icon/{role} on each background in backgrounds.",
        backgrounds: ["softer"],
        text: 4.5,
        icon: 3,
        strongTextSurfaces: [
          "color/bg/neutral/softest",
          "color/bg/neutral/softer",
          "color/bg/neutral/soft",
          "color/elevation/surface/canvas/deep",
          "color/elevation/surface/canvas/deeper",
          "color/elevation/surface/menu",
          "color/elevation/surface/raised",
          "color/elevation/surface/overlay/deep",
          "color/elevation/surface/overlay/deeper"
        ],
        textStrong: { softest: 7, softer: 7, soft: 4.5 }
      }
    },
    colorScheme: {
      description: "Material 3 color roles for Android (Jetpack Compose ColorScheme), in the ColorScheme collection. Parallel to Appearance: same modes, values are aliases to Theme tokens. Token names are the Compose names. Figma type: COLOR. Created in the order of tokens.",
      scopesByKind: { bg: ["FRAME_FILL", "SHAPE_FILL"], content: ["TEXT_FILL", "SHAPE_FILL"], line: ["STROKE_COLOR"] },
      slots: {
        description: "Placeholders in role and in token values. {secondary} is the first custom role (inputs.customRoles), {tertiary} the second. A slot with no custom role is not generated.",
        "{secondary}": 0,
        "{tertiary}": 1
      },
      sameAsRule: "A token with sameAs takes, in every mode, the Theme token that this Appearance token has in that mode, after the canvas and text fill rules (appearance.lightCanvas, appearance.darkCanvas, appearance.textFill). So it always matches the Appearance token. When the Appearance token is not generated (a status role turned off), the ColorScheme token is not generated either.",
      ownRule: "A token with Light and Dark lists its own Theme tokens. Every mode uses the value of its base (Light or Dark). With followsDarkCanvas, the Dark value moves lighter by as many steps as the dark canvas step is from appearance.darkCanvas.referenceStep, like appearance.darkCanvas.followingTokens, but never lighter than followsDarkCanvasLimit. With the step black they keep the values they have at 950.",
      followsDarkCanvasLimit: 600,
      roleRule: "role names the input role a token belongs to. The token is generated only when that role exists: brand always, danger when it is a status role in use, {secondary} and {tertiary} when that custom role exists. A token without role is always generated.",
      descriptionRule: "Each token's description says what the role is for, in this project's words, based on the Compose ColorScheme documentation. The plugin writes it as the Figma variable's description.",
      contrastRule: "Every pair in contrastRequired is checked in every theme and every mode, on the resolved HEX values (section 5.7), like appearance.contrastRequired. A failure is contrast_minimum (error) for collection ColorScheme and stops generation. A pair whose text or background token is not generated (no tertiary, danger turned off) is skipped. documented: the Compose ColorScheme documentation says the text role is used on top of the background role. usage: Material components use the pair, but the documentation does not name it.",
      contrastRequired: [
        { text: "onPrimary", background: "primary", minimum: 4.5, source: "documented" },
        { text: "onSecondary", background: "secondary", minimum: 4.5, source: "documented" },
        { text: "onTertiary", background: "tertiary", minimum: 4.5, source: "documented" },
        { text: "onError", background: "error", minimum: 4.5, source: "documented" },
        { text: "onPrimaryContainer", background: "primaryContainer", minimum: 4.5, source: "documented" },
        { text: "onSecondaryContainer", background: "secondaryContainer", minimum: 4.5, source: "documented" },
        { text: "onTertiaryContainer", background: "tertiaryContainer", minimum: 4.5, source: "documented" },
        { text: "onErrorContainer", background: "errorContainer", minimum: 4.5, source: "documented" },
        { text: "onBackground", background: "background", minimum: 4.5, source: "documented" },
        { text: "onSurface", background: "surface", minimum: 4.5, source: "documented" },
        { text: "onSurfaceVariant", background: "surface", minimum: 4.5, source: "documented" },
        { text: "inverseOnSurface", background: "inverseSurface", minimum: 4.5, source: "documented" },
        { text: "onPrimaryFixed", background: "primaryFixed", minimum: 4.5, source: "documented" },
        { text: "onPrimaryFixed", background: "primaryFixedDim", minimum: 4.5, source: "documented" },
        { text: "onSecondaryFixed", background: "secondaryFixed", minimum: 4.5, source: "documented" },
        { text: "onSecondaryFixed", background: "secondaryFixedDim", minimum: 4.5, source: "documented" },
        { text: "onTertiaryFixed", background: "tertiaryFixed", minimum: 4.5, source: "documented" },
        { text: "onTertiaryFixed", background: "tertiaryFixedDim", minimum: 4.5, source: "documented" },
        { text: "onPrimaryFixedVariant", background: "primaryFixed", minimum: 4.5, source: "usage" },
        { text: "onPrimaryFixedVariant", background: "primaryFixedDim", minimum: 4.5, source: "usage" },
        { text: "onSecondaryFixedVariant", background: "secondaryFixed", minimum: 4.5, source: "usage" },
        { text: "onSecondaryFixedVariant", background: "secondaryFixedDim", minimum: 4.5, source: "usage" },
        { text: "onTertiaryFixedVariant", background: "tertiaryFixed", minimum: 4.5, source: "usage" },
        { text: "onTertiaryFixedVariant", background: "tertiaryFixedDim", minimum: 4.5, source: "usage" },
        { text: "onSurfaceVariant", background: "surfaceVariant", minimum: 4.5, source: "usage" },
        { text: "inversePrimary", background: "inverseSurface", minimum: 4.5, source: "usage" },
        { text: "onSurface", background: "surfaceBright", minimum: 4.5, source: "usage" },
        { text: "onSurfaceVariant", background: "surfaceBright", minimum: 4.5, source: "usage" },
        { text: "onSurface", background: "surfaceDim", minimum: 4.5, source: "usage" },
        { text: "onSurfaceVariant", background: "surfaceDim", minimum: 4.5, source: "usage" },
        { text: "onSurface", background: "surfaceContainerLowest", minimum: 4.5, source: "usage" },
        { text: "onSurfaceVariant", background: "surfaceContainerLowest", minimum: 4.5, source: "usage" },
        { text: "onSurface", background: "surfaceContainerLow", minimum: 4.5, source: "usage" },
        { text: "onSurfaceVariant", background: "surfaceContainerLow", minimum: 4.5, source: "usage" },
        { text: "onSurface", background: "surfaceContainer", minimum: 4.5, source: "usage" },
        { text: "onSurfaceVariant", background: "surfaceContainer", minimum: 4.5, source: "usage" },
        { text: "onSurface", background: "surfaceContainerHigh", minimum: 4.5, source: "usage" },
        { text: "onSurfaceVariant", background: "surfaceContainerHigh", minimum: 4.5, source: "usage" },
        { text: "onSurface", background: "surfaceContainerHighest", minimum: 4.5, source: "usage" },
        { text: "onSurfaceVariant", background: "surfaceContainerHighest", minimum: 4.5, source: "usage" }
      ],
      tokens: [
        { name: "primary", group: "primary", kind: "bg", role: "brand", sameAs: "color/bg/brand/bold", description: "Main accent: the color seen most often across screens and components." },
        { name: "onPrimary", group: "primary", kind: "content", role: "brand", sameAs: "color/text/inverse", description: "Text and icons on primary." },
        { name: "primaryContainer", group: "primary", kind: "bg", role: "brand", sameAs: "color/bg/brand/soft", description: "Softer primary fill for containers." },
        { name: "onPrimaryContainer", group: "primary", kind: "content", role: "brand", sameAs: "color/text/brand/strong", description: "Text and icons on primaryContainer." },
        { name: "inversePrimary", group: "primary", kind: "bg", role: "brand", Light: "color/brand/300", Dark: "color/brand/500", description: "Primary color for places using inverse colors, like a snackbar button." },
        { name: "secondary", group: "secondary", kind: "bg", role: "{secondary}", sameAs: "color/bg/{secondary}/bold", description: "Second accent, to add variety and tell parts of the product apart." },
        { name: "onSecondary", group: "secondary", kind: "content", role: "{secondary}", sameAs: "color/text/inverse", description: "Text and icons on secondary." },
        { name: "secondaryContainer", group: "secondary", kind: "bg", role: "{secondary}", sameAs: "color/bg/{secondary}/soft", description: "Softer secondary fill for containers." },
        { name: "onSecondaryContainer", group: "secondary", kind: "content", role: "{secondary}", sameAs: "color/text/{secondary}/strong", description: "Text and icons on secondaryContainer." },
        { name: "tertiary", group: "tertiary", kind: "bg", role: "{tertiary}", sameAs: "color/bg/{tertiary}/bold", description: "Third accent, to balance the others or draw attention to an element." },
        { name: "onTertiary", group: "tertiary", kind: "content", role: "{tertiary}", sameAs: "color/text/inverse", description: "Text and icons on tertiary." },
        { name: "tertiaryContainer", group: "tertiary", kind: "bg", role: "{tertiary}", sameAs: "color/bg/{tertiary}/soft", description: "Softer tertiary fill for containers." },
        { name: "onTertiaryContainer", group: "tertiary", kind: "content", role: "{tertiary}", sameAs: "color/text/{tertiary}/strong", description: "Text and icons on tertiaryContainer." },
        { name: "background", group: "surface", kind: "bg", sameAs: "color/bg/base", description: "Color behind scrollable content." },
        { name: "onBackground", group: "surface", kind: "content", sameAs: "color/text/default", description: "Text and icons on background." },
        { name: "surface", group: "surface", kind: "bg", sameAs: "color/elevation/surface/canvas/default", description: "Color of component surfaces, such as cards, sheets and menus." },
        { name: "onSurface", group: "surface", kind: "content", sameAs: "color/text/default", description: "Text and icons on surface." },
        { name: "surfaceVariant", group: "surface", kind: "bg", sameAs: "color/bg/neutral/soft", description: "Alternative to surface, for similar uses." },
        { name: "onSurfaceVariant", group: "surface", kind: "content", Light: "color/neutral/600", Dark: "color/neutral/200", description: "Secondary text and icons on surface." },
        { name: "surfaceTint", group: "surface", kind: "bg", role: "brand", sameAs: "color/bg/brand/bold", description: "Tint laid over surface by components with tonal elevation." },
        { name: "inverseSurface", group: "surface", kind: "bg", Light: "color/neutral/700", Dark: "color/neutral/100", description: "Strong contrast with surface, for elements sitting on top of it." },
        { name: "inverseOnSurface", group: "surface", kind: "content", sameAs: "color/text/inverse", description: "Text and icons on inverseSurface." },
        { name: "error", group: "error", kind: "bg", role: "danger", sameAs: "color/bg/danger/bold", description: "Signals errors in components, such as invalid text in a field." },
        { name: "onError", group: "error", kind: "content", role: "danger", sameAs: "color/text/inverse", description: "Text and icons on error." },
        { name: "errorContainer", group: "error", kind: "bg", role: "danger", sameAs: "color/bg/danger/soft", description: "Softer error fill for containers." },
        { name: "onErrorContainer", group: "error", kind: "content", role: "danger", sameAs: "color/text/danger/strong", description: "Text and icons on errorContainer." },
        { name: "outline", group: "outline", kind: "line", sameAs: "color/border/strong", description: "Subtle boundary color that adds contrast for accessibility." },
        { name: "outlineVariant", group: "outline", kind: "line", sameAs: "color/border/default", description: "Decorative boundary color, where strong contrast is not needed." },
        { name: "scrim", group: "outline", kind: "bg", sameAs: "color/elevation/surface/scrim", description: "Color of a scrim that covers content behind a layer." },
        { name: "surfaceBright", group: "surface container", kind: "bg", Light: "color/neutral/white", Dark: "color/neutral/700", followsDarkCanvas: true, description: "Surface variant that is never darker than surface." },
        { name: "surfaceContainer", group: "surface container", kind: "bg", Light: "color/neutral/100", Dark: "color/neutral/850", followsDarkCanvas: true, description: "Surface variant for component containers, such as cards and menus." },
        { name: "surfaceContainerHigh", group: "surface container", kind: "bg", Light: "color/neutral/150", Dark: "color/neutral/800", followsDarkCanvas: true, description: "Surface container with more emphasis than surfaceContainer." },
        { name: "surfaceContainerHighest", group: "surface container", kind: "bg", Light: "color/neutral/200", Dark: "color/neutral/700", followsDarkCanvas: true, description: "Surface container with more emphasis than surfaceContainerHigh." },
        { name: "surfaceContainerLow", group: "surface container", kind: "bg", Light: "color/neutral/50", Dark: "color/neutral/900", followsDarkCanvas: true, description: "Surface container with less emphasis than surfaceContainer." },
        { name: "surfaceContainerLowest", group: "surface container", kind: "bg", sameAs: "color/elevation/surface/canvas/default", description: "Surface container with less emphasis than surfaceContainerLow." },
        { name: "surfaceDim", group: "surface container", kind: "bg", Light: "color/neutral/200", Dark: "color/neutral/950", followsDarkCanvas: true, description: "Surface variant that is always dimmer than surface." },
        { name: "primaryFixed", group: "fixed", kind: "bg", role: "brand", Light: "color/brand/100", Dark: "color/brand/100", description: "Primary fill that keeps the same color in light and dark." },
        { name: "primaryFixedDim", group: "fixed", kind: "bg", role: "brand", Light: "color/brand/200", Dark: "color/brand/200", description: "Stronger version of primaryFixed, the same in light and dark." },
        { name: "onPrimaryFixed", group: "fixed", kind: "content", role: "brand", Light: "color/brand/900", Dark: "color/brand/900", description: "Text and icons on primaryFixed or primaryFixedDim." },
        { name: "onPrimaryFixedVariant", group: "fixed", kind: "content", role: "brand", Light: "color/brand/700", Dark: "color/brand/700", description: "Lower-emphasis version of onPrimaryFixed." },
        { name: "secondaryFixed", group: "fixed", kind: "bg", role: "{secondary}", Light: "color/{secondary}/100", Dark: "color/{secondary}/100", description: "Secondary fill that keeps the same color in light and dark." },
        { name: "secondaryFixedDim", group: "fixed", kind: "bg", role: "{secondary}", Light: "color/{secondary}/200", Dark: "color/{secondary}/200", description: "Stronger version of secondaryFixed, the same in light and dark." },
        { name: "onSecondaryFixed", group: "fixed", kind: "content", role: "{secondary}", Light: "color/{secondary}/900", Dark: "color/{secondary}/900", description: "Text and icons on secondaryFixed or secondaryFixedDim." },
        { name: "onSecondaryFixedVariant", group: "fixed", kind: "content", role: "{secondary}", Light: "color/{secondary}/700", Dark: "color/{secondary}/700", description: "Lower-emphasis version of onSecondaryFixed." },
        { name: "tertiaryFixed", group: "fixed", kind: "bg", role: "{tertiary}", Light: "color/{tertiary}/100", Dark: "color/{tertiary}/100", description: "Tertiary fill that keeps the same color in light and dark." },
        { name: "tertiaryFixedDim", group: "fixed", kind: "bg", role: "{tertiary}", Light: "color/{tertiary}/200", Dark: "color/{tertiary}/200", description: "Stronger version of tertiaryFixed, the same in light and dark." },
        { name: "onTertiaryFixed", group: "fixed", kind: "content", role: "{tertiary}", Light: "color/{tertiary}/900", Dark: "color/{tertiary}/900", description: "Text and icons on tertiaryFixed or tertiaryFixedDim." },
        { name: "onTertiaryFixedVariant", group: "fixed", kind: "content", role: "{tertiary}", Light: "color/{tertiary}/700", Dark: "color/{tertiary}/700", description: "Lower-emphasis version of onTertiaryFixed." }
      ]
    },
    textStyles: {
      description: "Figma text styles made with the variables (section 6.1.3). Each style links its font family and font weight to the Theme typography tokens, so it follows the Theme mode. Styles with font title use titleFamilyToken and titleWeightToken; the others use familyToken and weightToken. The weight default is the title weight the user chose, and emphasized titles are always bold. Size, line height and letter spacing are plain pixel values, except a letter spacing with a % sign, which is a share of the font size. The emphasized variant of a style has the same size and line height, and its name ends in emphasizedSuffix.",
      familyToken: "typography/font-family/default",
      weightToken: "typography/font-weight/{weight}",
      titleFamilyToken: "typography/font-family/title",
      titleWeightToken: "typography/font-weight/title/{weight}",
      emphasizedSuffix: "-emphasized",
      tables: {
        page: "Text styles",
        sample: "Foundation tokens",
        notation: "Pixels",
        descriptions: {
          android: "The Material 3 type scale, with its emphasized variants.",
          ios: "Apple's text styles at the default Dynamic Type size, with their emphasized variants.",
          web: "A scale for the web, with emphasized variants for body, label and caption text."
        }
      },
      weightFallback: {
        description: "A weight token exists only when a font in use has that weight. A style that asks for a missing weight uses the first of these that exists.",
        light: ["regular", "medium", "semibold", "bold"],
        regular: ["medium", "light", "semibold", "bold"],
        medium: ["semibold", "regular", "bold", "light"],
        semibold: ["bold", "medium", "regular", "light"],
        bold: ["semibold", "medium", "regular", "light"]
      },
      groups: {
        android: [
          { name: "display/large", font: "title", size: 57, lineHeight: 64, letterSpacing: -0.2, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "display/medium", font: "title", size: 45, lineHeight: 52, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "display/small", font: "title", size: 36, lineHeight: 44, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "headline/large", font: "title", size: 32, lineHeight: 40, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "headline/medium", font: "title", size: 28, lineHeight: 36, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "headline/small", font: "title", size: 24, lineHeight: 32, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "title/large", font: "title", size: 22, lineHeight: 28, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "title/medium", font: "title", size: 16, lineHeight: 24, letterSpacing: 0.2, weight: "default", emphasized: { letterSpacing: 0.15, weight: "bold" } },
          { name: "title/small", font: "title", size: 14, lineHeight: 20, letterSpacing: 0.1, weight: "default", emphasized: { letterSpacing: 0.1, weight: "bold" } },
          { name: "body/large", size: 16, lineHeight: 24, letterSpacing: 0.5, weight: "regular", emphasized: { letterSpacing: 0.15, weight: "medium" } },
          { name: "body/medium", size: 14, lineHeight: 20, letterSpacing: 0.2, weight: "regular", emphasized: { letterSpacing: 0.25, weight: "medium" } },
          { name: "body/small", size: 12, lineHeight: 16, letterSpacing: 0.4, weight: "regular", emphasized: { letterSpacing: 0.4, weight: "medium" } },
          { name: "label/large", size: 14, lineHeight: 20, letterSpacing: 0.1, weight: "medium", emphasized: { letterSpacing: 0.1, weight: "bold" } },
          { name: "label/medium", size: 12, lineHeight: 16, letterSpacing: 0.5, weight: "medium", emphasized: { letterSpacing: 0.5, weight: "bold" } },
          { name: "label/small", size: 11, lineHeight: 16, letterSpacing: 0.5, weight: "medium", emphasized: { letterSpacing: 0.5, weight: "bold" } }
        ],
        ios: [
          { name: "large-title", font: "title", size: 34, lineHeight: 41, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "title", font: "title", size: 28, lineHeight: 34, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "title2", font: "title", size: 22, lineHeight: 28, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "title3", font: "title", size: 20, lineHeight: 25, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "headline", font: "title", size: 17, lineHeight: 22, letterSpacing: 0, weight: "default", emphasized: { letterSpacing: 0, weight: "bold" } },
          { name: "body", size: 17, lineHeight: 22, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "callout", size: 16, lineHeight: 21, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "subheadline", size: 15, lineHeight: 20, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "footnote", size: 13, lineHeight: 18, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "caption", size: 12, lineHeight: 16, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "caption2", size: 11, lineHeight: 13, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } }
        ],
        web: [
          { name: "display", font: "title", tableSection: "headings", size: 64, lineHeight: 72, letterSpacing: "-3%", weight: "default" },
          { name: "h1", font: "title", tableSection: "headings", size: 48, lineHeight: 56, letterSpacing: "-2%", weight: "default" },
          { name: "h2", font: "title", tableSection: "headings", size: 40, lineHeight: 48, letterSpacing: "-2%", weight: "default" },
          { name: "h3", font: "title", tableSection: "headings", size: 32, lineHeight: 40, letterSpacing: "-2%", weight: "default" },
          { name: "h4", font: "title", tableSection: "headings", size: 28, lineHeight: 36, letterSpacing: "-2%", weight: "default" },
          { name: "h5", font: "title", tableSection: "headings", size: 24, lineHeight: 32, letterSpacing: "-2%", weight: "default" },
          { name: "h6", font: "title", tableSection: "headings", size: 20, lineHeight: 28, letterSpacing: "-1%", weight: "default" },
          { name: "body/large", size: 20, lineHeight: 28, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "body/medium", size: 16, lineHeight: 24, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "body/small", size: 14, lineHeight: 20, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "label/medium", size: 14, lineHeight: 20, letterSpacing: 0, weight: "medium", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "label/small", size: 12, lineHeight: 16, letterSpacing: 0, weight: "medium", emphasized: { letterSpacing: 0, weight: "semibold" } },
          { name: "caption", tableSection: "caption", size: 12, lineHeight: 16, letterSpacing: 0, weight: "regular", emphasized: { letterSpacing: 0, weight: "semibold" } }
        ]
      }
    },
    showcase: {
      description: "Example components drawn with the tokens (section 6.1.4), on their own page, after the color and text style tables and with Update tables. One row per text style platform in the file, one panel per theme and appearance. Every color, padding, gap, radius, border width and text style is bound to a variable or a text style; only the shadow sizes below, icon dots and the widths of the layout are plain values. {role} is replaced by each status role in use.",
      page: "Components showcase",
      textStyles: {
        description: "The text style each part uses, per platform: {platform}/{name}. A platform is drawn only when the file has all of its styles.",
        android: { title: "title/large", body: "body/medium", label: "label/medium", button: "label/large", tag: "label/small", helper: "body/small" },
        ios: { title: "headline", body: "body", label: "subheadline", button: "body-emphasized", tag: "caption-emphasized", helper: "footnote" },
        web: { title: "h5", body: "body/medium", label: "label/medium", button: "label/medium-emphasized", tag: "label/small", helper: "caption" }
      },
      shadows: {
        description: "Shadow sizes in pixels. Their colors are Appearance variables. Inner shadows draw inside the edge, drop shadows below it.",
        card: [
          { type: "DROP_SHADOW", color: "color/elevation/shadow/card", x: 0, y: 4, blur: 16, spread: 0 }
        ],
        convex: [
          { type: "INNER_SHADOW", color: "color/elevation/shadow/convex/bottom", x: 0, y: -4, blur: 8, spread: 0 },
          { type: "INNER_SHADOW", color: "color/elevation/shadow/convex/top", x: 0, y: 4, blur: 8, spread: 0 }
        ],
        concave: [
          { type: "INNER_SHADOW", color: "color/elevation/shadow/concave/bottom", x: 0, y: -4, blur: 12, spread: 0 },
          { type: "INNER_SHADOW", color: "color/elevation/shadow/concave/top", x: 0, y: 4, blur: 8, spread: 0 }
        ],
        drop: [
          { type: "DROP_SHADOW", color: "color/elevation/shadow/card", x: 0, y: 1, blur: 6, spread: 0 }
        ]
      },
      panel: { background: "color/elevation/surface/canvas/default", padding: "size/padding/4xl", gap: "size/padding/4xl", sectionGap: "size/padding/lg", heading: { color: "color/text/subtle", style: "helper" } },
      buttons: {
        paddingVertical: "size/padding/sm",
        paddingHorizontal: "size/padding/lg",
        gap: "size/padding/sm",
        radius: "size/border-radius/full",
        borderWidth: "size/border/md",
        style: "button",
        focusRing: { border: "color/border/focus", borderWidth: "size/border/lg", gap: "size/padding/3xs" },
        rows: [
          { name: "Primary", shadow: "convex", text: "color/text/inverse", states: [
            { label: "Default", bg: "color/bg/action/brand/default" },
            { label: "Hover", bg: "color/bg/action/brand/hover" },
            { label: "Pressed", bg: "color/bg/action/brand/pressed" },
            { label: "Focus", bg: "color/bg/action/brand/default", focused: true }
          ] },
          { name: "Secondary", shadow: "convex", text: "color/text/default", border: "color/border/default", states: [
            { label: "Default", bg: "color/bg/action/secondary/default" },
            { label: "Hover", bg: "color/bg/action/secondary/hover" },
            { label: "Pressed", bg: "color/bg/action/secondary/pressed" }
          ] },
          { name: "Danger", shadow: "convex", text: "color/text/inverse", states: [
            { label: "Default", bg: "color/bg/action/danger/default" },
            { label: "Hover", bg: "color/bg/action/danger/hover" },
            { label: "Pressed", bg: "color/bg/action/danger/pressed" }
          ] },
          { name: "Ghost and disabled", states: [
            { label: "Ghost", text: "color/text/brand/default" },
            { label: "Hover", bg: "color/bg/action/ghost/hover", text: "color/text/brand/strong" },
            { label: "Pressed", bg: "color/bg/action/ghost/pressed", text: "color/text/brand/strong" },
            { label: "Disabled", bg: "color/bg/disabled", text: "color/text/disabled" }
          ] }
        ]
      },
      card: {
        bg: "color/bg/container",
        border: "color/border/default",
        borderWidth: "size/border/md",
        shadow: "card",
        radius: "size/border-radius/lg",
        padding: "size/padding/2xl",
        gap: "size/padding/md",
        divider: "color/border/default",
        title: { text: "Card title", color: "color/text/default", style: "title" },
        body: { text: "Cards group related content on a raised surface.", color: "color/text/subtle", style: "body" },
        button: { label: "Continue", row: "Primary" }
      },
      fields: {
        bg: "color/bg/input",
        border: "color/border/input/default",
        borderWidth: "size/border/md",
        shadow: "concave",
        radius: "size/border-radius/sm",
        paddingVertical: "size/padding/sm",
        paddingHorizontal: "size/padding/md",
        gap: "size/padding/xs",
        label: { color: "color/text/default", style: "label" },
        value: { color: "color/text/subtle", style: "body" },
        helper: { color: "color/text/subtle", style: "helper" },
        states: [
          { label: "Default", value: "Placeholder" },
          { label: "Hover", value: "Placeholder", border: "color/border/input/hover" },
          { label: "Focus", value: "Typing", valueColor: "color/text/default", border: "color/border/focus", borderWidth: "size/border/lg" },
          { label: "Error", value: "Wrong value", valueColor: "color/text/default", border: "color/border/danger/strong", helper: "This field needs a valid value.", helperColor: "color/text/danger/default" },
          { label: "Disabled", value: "Not editable", bg: "color/bg/disabled", border: "color/border/disabled", labelColor: "color/text/disabled", valueColor: "color/text/disabled", shadow: "none" }
        ]
      },
      alerts: {
        roles: ["success", "warning", "danger", "info"],
        bg: "color/bg/{role}/softer",
        border: "color/border/{role}/default",
        borderWidth: "size/border/md",
        icon: "color/icon/{role}",
        radius: "size/border-radius/md",
        padding: "size/padding/md",
        gap: "size/padding/sm",
        title: { color: "color/text/{role}/strong", style: "label" },
        body: { text: "Something to know about this {role} state.", color: "color/text/{role}/strong", style: "body" }
      },
      tags: {
        roles: ["success", "warning", "danger", "info"],
        bg: "color/bg/{role}/softer",
        text: "color/text/{role}/strong",
        style: "tag",
        radius: "size/border-radius/full",
        paddingVertical: "size/padding/3xs",
        paddingHorizontal: "size/padding/sm",
        gap: "size/padding/sm"
      }
    },
    components: {
      description: "Figma components made with the tokens (components-spec.md), each on its own page. The user picks which ones, and three options for their look. Every color, padding, gap, radius, border width and text is bound to a variable or a text style; only the sizes under sizes and layout are plain values, in pixels. One set covers every theme and appearance.",
      naming: "In Figma a component is named in PascalCase, without spaces: Icon button -> IconButton, chevron-down -> Icon/ChevronDown. Pages keep normal case.",
      pages: [
        { name: "\u2756 Buttons", components: ["Button", "Icon button"] },
        { name: "\u2756 Input field", components: ["Input field"] },
        { name: "\u2756 Text area", components: ["Text area"] },
        { name: "\u2756 Select", components: ["Select"] },
        { name: "\u2756 Checkbox", components: ["Checkbox"] },
        { name: "\u2756 Radio", components: ["Radio button"] },
        { name: "\u2756 Switch", components: ["Switch"] },
        { name: "\u2756 Slider", components: ["Slider"] },
        { name: "\u2756 Chip", components: ["Chip"] },
        { name: "\u2756 Message", components: ["Message"] },
        { name: "\u2756 Tag", components: ["Tag"] },
        { name: "\u2756 Badge", components: ["Badge"] },
        { name: "\u2756 Spinner", components: ["Spinner"] },
        { name: "\u2756 Dialog", components: ["Dialog"] },
        { name: "\u2756 Tooltip", components: ["Tooltip"] },
        { name: "\u2756 Menu", components: ["Menu"] },
        { name: "\u2756 Segmented control", components: ["Segment", "Segmented control"] },
        { name: "\u2756 Tabs", components: ["Tab", "Tabs"] },
        { name: "\u2756 Card", components: ["Card"] },
        { name: "\u2756 Avatar", components: ["Avatar"] },
        { name: "\u2756 List item", components: ["List item"] },
        { name: "\u2756 Icons", components: ["Icon"] }
      ],
      groups: [
        { name: "Actions", components: ["Button", "Icon button"] },
        { name: "Forms", components: ["Input field", "Text area", "Select", "Checkbox", "Radio button", "Switch", "Slider", "Chip"] },
        { name: "Feedback", components: ["Message", "Tag", "Badge", "Spinner", "Dialog", "Tooltip"] },
        { name: "Navigation and layout", components: ["Segmented control", "Tabs", "Card", "Avatar", "List item", "Menu"] }
      ],
      options: {
        effects: { label: "Shadows and effects", values: { on: "On", off: "Off" }, default: "on" },
        strokes: { label: "Strokes", values: { thin: "Thin", regular: "Regular" }, default: "thin" },
        platform: { label: "Text styles", values: { android: "Android", ios: "iOS", web: "Web" }, default: "web" }
      },
      effectStyles: {
        description: "The Figma effect styles made when effects is on: style name -> the shadows it stacks (showcase.shadows). A frame with both a stroke and an effect has Clip content on, so the effect does not change the stroke, except a frame with a focus ring.",
        raised: { name: "shadow/convex", shadows: ["convex"] },
        sunken: { name: "shadow/concave", shadows: ["concave"] },
        lifted: { name: "shadow/convex+drop", shadows: ["convex", "drop"] },
        menu: { name: "shadow/menu", shadows: ["card"] }
      },
      strokes: { thin: "size/border/sm", regular: "size/border/md", strong: "size/border/lg" },
      textStyles: {
        description: "The text style each part uses, per platform: {platform}/{name}. The components need all of the chosen platform's styles listed here.",
        android: { buttonSmall: "label/large", button: "label/large", buttonLarge: "body/large-emphasized", label: "label/medium", body: "body/large", helper: "body/small", title: "title/large", tag: "label/small", tab: "label/large" },
        ios: { buttonSmall: "subheadline-emphasized", button: "subheadline-emphasized", buttonLarge: "body-emphasized", label: "subheadline-emphasized", body: "body", helper: "footnote", title: "title3", tag: "caption-emphasized", tab: "subheadline-emphasized" },
        web: { buttonSmall: "label/medium-emphasized", button: "label/medium-emphasized", buttonLarge: "body/large-emphasized", label: "label/medium", body: "body/medium", helper: "caption", title: "h5", tag: "label/small", tab: "label/medium-emphasized" }
      },
      sizes: {
        description: "The heights of buttons and fields, and the size of a checkbox or radio button and of its check. A height is a minimum: a larger text makes the component taller.",
        button: { Small: 28, Medium: 40, Large: 56 },
        field: 40,
        fieldLabelInside: 56,
        control: 20,
        check: 16
      },
      layout: {
        description: "The other plain sizes.",
        buttonIcon: { Small: 16, Medium: 20, Large: 20 },
        iconButtonIcon: { Small: 16, Medium: 20, Large: 24 },
        icon: 20,
        fieldWidth: 240,
        cursorWidth: 1,
        cursorHeight: 20,
        textAreaHeight: 88,
        switchWidth: 40,
        switchHeight: 24,
        switchKnob: 16,
        radioDot: 8,
        messageWidth: 400,
        menuWidth: 240,
        tabHeight: 32,
        cardWidth: 340,
        dialogWidth: 400,
        tooltipArrow: 8,
        listItemWidth: 340,
        listItemHeight: 40,
        sliderWidth: 240,
        sliderHeight: 24,
        sliderKnob: 16,
        chipHeight: 32,
        chipIcon: 16,
        badgeDot: 8,
        badgeNumber: 16,
        emptySlotHeight: 52,
        spinner: { Small: 16, Medium: 24, Large: 40 },
        spinnerThickness: 2,
        avatar: { Small: 24, Medium: 32, Large: 40 },
        avatarIcon: { Small: 16, Medium: 20, Large: 24 }
      },
      focusRing: { border: "color/border/focus", borderWidth: "size/border/lg", gap: "size/padding/3xs" },
      disabled: { bg: "color/bg/disabled", text: "color/text/disabled", icon: "color/icon/disabled", border: "color/border/disabled" },
      button: {
        radius: "size/border-radius/full",
        gap: "size/padding/2xs",
        paddingHorizontal: { Small: "size/padding/md", Medium: "size/padding/lg", Large: "size/padding/xl" },
        styles: { Brand: "brand", Danger: "danger" },
        hierarchies: {
          Primary: { effect: "raised", bg: "color/bg/action/{role}/{state}", border: "color/border/default", text: "color/text/inverse", icon: "color/icon/inverse" },
          Secondary: { effect: "raised", bg: "color/bg/action/secondary/{state}", border: "color/border/default", text: "color/text/{role}/default", activeText: "color/text/{role}/strong" },
          Ghost: { activeBg: "color/bg/action/ghost/{state}", text: "color/text/{role}/default", activeText: "color/text/{role}/strong" }
        }
      },
      field: {
        radius: "size/border-radius/sm",
        paddingHorizontal: "size/padding/md",
        textAreaPaddingVertical: "size/padding/sm",
        gap: "size/padding/xs",
        bg: "color/bg/input",
        label: "color/text/default",
        value: "color/text/subtle",
        filledValue: "color/text/default",
        helper: "color/text/subtle",
        icon: "color/icon/subtle",
        border: { Default: "color/border/input/default", Hover: "color/border/input/hover", Focus: "color/border/focus", Error: "color/border/danger/strong", Disabled: "color/border/disabled" },
        errorHelper: "color/text/danger/default",
        cursor: "color/icon/default",
        labelInside: {
          description: "Input field and Select with Label position Inside. The label rests in the field in the body style, and moves to the top in the helper style when Filled is On, and in an Input field also when State is Focus. The helper text starts where the label does. clickSeconds: how long the change to Focus takes in a prototype.",
          color: "color/text/subtle",
          clickSeconds: 0.15
        }
      },
      control: {
        gap: "size/padding/sm",
        label: "color/text/default",
        off: { bg: "color/bg/input", border: "color/border/input/default", switchBg: "color/bg/neutral/soft", knob: "color/icon/subtle" },
        on: { bg: "color/bg/selected/bold", border: "color/border/default", mark: "color/icon/inverse" },
        checkboxRadius: "size/border-radius/2xs",
        checkboxRingRadius: "size/border-radius/xs",
        roundRadius: "size/border-radius/full",
        switchPadding: "size/padding/2xs"
      },
      slider: {
        label: "color/text/default",
        value: "color/text/subtle",
        gap: "size/padding/xs",
        track: "color/bg/neutral/soft",
        radius: "size/border-radius/sm",
        padding: "size/padding/2xs",
        knob: { Default: "color/bg/action/brand/default", Hover: "color/bg/action/brand/hover", Focus: "color/bg/action/brand/default" },
        knobBorder: "color/border/inverse",
        knobRadius: "size/border-radius/full",
        values: [0, 25, 50, 75, 100]
      },
      chip: {
        radius: "size/border-radius/full",
        paddingHorizontal: "size/padding/md",
        gap: "size/padding/2xs",
        off: { bg: "color/bg/action/secondary/default", hoverBg: "color/bg/action/secondary/hover", border: "color/border/default", text: "color/text/default", icon: "color/icon/default" },
        on: { bg: "color/bg/selected/softer", hoverBg: "color/bg/selected/soft", border: "color/border/selected", text: "color/text/selected/strong", icon: "color/icon/brand/strong" }
      },
      badge: {
        radius: "size/border-radius/full",
        paddingHorizontal: "size/padding/2xs",
        text: "color/text/inverse",
        styles: { Neutral: "color/bg/neutral/bolder", Brand: "color/bg/brand/bold", Danger: "color/bg/danger/bold" }
      },
      spinner: {
        description: "A ring with a quarter in a stronger color. In a Loading button both have the color of its icon, and buttonTrackOpacity is the opacity of the ring.",
        track: "color/bg/neutral/soft",
        arc: "color/icon/brand/default",
        buttonTrackOpacity: 0.3
      },
      message: {
        bg: "color/bg/{role}/softer",
        border: "color/border/{role}/default",
        text: "color/text/{role}/strong",
        icon: "color/icon/{role}",
        radius: "size/border-radius/md",
        padding: "size/padding/md",
        gap: "size/padding/sm",
        icons: { success: "success", warning: "warning", danger: "danger", info: "info" }
      },
      tag: {
        radius: "size/border-radius/full",
        paddingVertical: "size/padding/3xs",
        paddingHorizontal: "size/padding/sm",
        neutral: { bg: "color/bg/neutral/softer", border: "color/border/default", text: "color/text/default" },
        role: { bg: "color/bg/{role}/softer", border: "color/border/{role}/default", text: "color/text/{role}/strong" }
      },
      menu: {
        bg: "color/elevation/surface/menu",
        border: "color/border/default",
        radius: "size/border-radius/lg",
        padding: "size/padding/2xs"
      },
      segmentedControl: {
        text: { Default: "color/text/subtle", Hover: "color/text/default", Focus: "color/text/subtle", Selected: "color/text/selected/default" },
        focusBorder: "color/border/focus",
        border: "color/border/default",
        bg: "color/elevation/surface/overlay/deep",
        radius: "size/border-radius/full",
        padding: "size/padding/2xs",
        gap: "size/padding/2xs",
        partPadding: "size/padding/lg",
        selectedBg: "color/bg/action/secondary/default"
      },
      tabs: {
        text: { Default: "color/text/subtle", Hover: "color/text/default", Focus: "color/text/subtle", Selected: "color/text/selected/default" },
        focusBorder: "color/border/focus",
        border: "color/border/default",
        radius: "size/border-radius/sm",
        partPadding: "size/padding/md",
        selectedBorder: "color/border/selected"
      },
      card: {
        bg: "color/bg/container",
        border: "color/border/default",
        radius: "size/border-radius/lg",
        padding: "size/padding/2xl",
        gap: "size/padding/lg",
        textGap: "size/padding/2xs",
        title: "color/text/default",
        body: "color/text/subtle"
      },
      dialog: {
        bg: "color/elevation/surface/overlay/default",
        border: "color/border/default",
        radius: "size/border-radius/5xl",
        padding: { top: "size/padding/xl", right: "size/padding/xl", bottom: "size/padding/xl", left: "size/padding/2xl" },
        gap: "size/padding/2xl",
        slotGap: "size/padding/lg",
        textGap: "size/padding/none",
        headerGap: "size/padding/md",
        buttonGap: "size/padding/sm",
        title: "color/text/default",
        body: "color/text/subtle",
        types: { Default: "Brand", Danger: "Danger" }
      },
      tooltip: {
        bg: "color/bg/neutral/bolder",
        text: "color/text/inverse",
        radius: "size/border-radius/sm",
        paddingVertical: "size/padding/2xs",
        paddingHorizontal: "size/padding/sm",
        positions: { "No arrow": null, Top: "bottom", Bottom: "top", Left: "right", Right: "left" }
      },
      avatar: {
        radius: "size/border-radius/full",
        border: "color/border/default",
        initials: { bg: "color/bg/brand/softer", text: "color/text/brand/strong" },
        icon: { bg: "color/bg/neutral/softer", icon: "color/icon/subtle" }
      },
      listItem: {
        radius: "size/border-radius/md",
        paddingVertical: "size/padding/sm",
        paddingHorizontal: "size/padding/md",
        gap: "size/padding/md",
        states: {
          Default: { text: "color/text/default", description: "color/text/subtle", icon: "color/icon/default", chevron: "color/icon/subtle" },
          Hover: { bg: "color/bg/action/ghost/hover", text: "color/text/default", description: "color/text/subtle", icon: "color/icon/default", chevron: "color/icon/subtle" },
          Selected: { bg: "color/bg/selected/softer", avatar: "color/bg/selected/soft", text: "color/text/selected/strong", description: "color/text/selected/strong", icon: "color/icon/brand/strong", chevron: "color/icon/brand/strong" },
          Focus: { border: "color/border/focus", text: "color/text/default", description: "color/text/subtle", icon: "color/icon/default", chevron: "color/icon/subtle" },
          Disabled: { text: "color/text/disabled", description: "color/text/disabled", icon: "color/icon/disabled", chevron: "color/icon/disabled" },
          Danger: { text: "color/text/danger/default", description: "color/text/subtle", icon: "color/icon/danger", chevron: "color/icon/danger" }
        }
      }
    },
    validation: {
      reportSchema: {
        check: "string",
        severity: "error | warning",
        collection: "string",
        token: "string",
        mode: "string",
        expected: "string",
        actual: "string | number",
        message: "string"
      },
      checks: {
        error: [
          "missing_input",
          "invalid_hex",
          "unresolved_reference",
          "duplicate_name",
          "naming_grammar",
          "missing_mandatory_token",
          "contrast_minimum",
          "status_pairing"
        ],
        warning: ["contrast_target", "gamut_clamp", "orphan_variable", "orphan_mode", "similar_palette", "close_to_brand", "hue_only_shift", "brand_without_hue", "orphan_text_style", "text_style_emphasis", "text_style_weight"]
      },
      maxAdjustmentsPerPalette: 50
    }
  };

  // src/color.ts
  var HEX_RE = /^#[0-9A-Fa-f]{6}$/;
  function isValidHex(hex) {
    return HEX_RE.test(hex);
  }
  function hexToRgb255(hex) {
    if (!HEX_RE.test(hex)) throw new Error(`invalid_hex: ${hex}`);
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
  }
  function rgb255ToHex(rgb) {
    return "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  function srgbToLinear(v) {
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  function linearToSrgb(c) {
    return c <= 31308e-7 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  }
  function hexToOklch(hex) {
    const [r8, g8, b8] = hexToRgb255(hex);
    const r = srgbToLinear(r8 / 255);
    const g = srgbToLinear(g8 / 255);
    const b = srgbToLinear(b8 / 255);
    const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
    const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
    const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
    const lp = Math.cbrt(l);
    const mp = Math.cbrt(m);
    const sp = Math.cbrt(s);
    const L = 0.2104542553 * lp + 0.793617785 * mp - 0.0040720468 * sp;
    const a = 1.9779984951 * lp - 2.428592205 * mp + 0.4505937099 * sp;
    const bb = 0.0259040371 * lp + 0.7827717662 * mp - 0.808675766 * sp;
    const C2 = Math.hypot(a, bb);
    let H = Math.atan2(bb, a) * 180 / Math.PI;
    if (H < 0) H += 360;
    return { L, C: C2, H };
  }
  function oklchToLinear({ L, C: C2, H }) {
    const a = C2 * Math.cos(H * Math.PI / 180);
    const b = C2 * Math.sin(H * Math.PI / 180);
    const lp = L + 0.3963377774 * a + 0.2158037573 * b;
    const mp = L - 0.1055613458 * a - 0.0638541728 * b;
    const sp = L - 0.0894841775 * a - 1.291485548 * b;
    const l = lp * lp * lp;
    const m = mp * mp * mp;
    const s = sp * sp * sp;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
    ];
  }
  var GAMUT_EPS = 1e-9;
  function inGamut(lch) {
    return oklchToLinear(lch).every((c) => c >= -GAMUT_EPS && c <= 1 + GAMUT_EPS);
  }
  function maxChroma(L, H) {
    let lo = 0;
    let hi = 0.5;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut({ L, C: mid, H })) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  function clampChroma(lch) {
    if (inGamut(lch)) return lch;
    return { L: lch.L, C: maxChroma(lch.L, lch.H), H: lch.H };
  }
  function oklchToHex(lch) {
    const lin = oklchToLinear(lch).map((c) => Math.min(1, Math.max(0, c)));
    return rgb255ToHex(lin.map((c) => Math.round(linearToSrgb(c) * 255)));
  }
  function relativeLuminance(hex) {
    const [r, g, b] = hexToRgb255(hex).map((v) => srgbToLinear(v / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(hexA, hexB) {
    const ya = relativeLuminance(hexA);
    const yb = relativeLuminance(hexB);
    const hi = Math.max(ya, yb);
    const lo = Math.min(ya, yb);
    return (hi + 0.05) / (lo + 0.05);
  }

  // src/palette.ts
  var STEPS = [950, 900, 850, 800, 700, 600, 500, 400, 300, 200, 150, 100, 50];
  var TARGET_L = {
    950: 0.16,
    900: 0.189,
    850: 0.22,
    800: 0.251,
    700: 0.323,
    600: 0.412,
    500: 0.519,
    400: 0.638,
    300: 0.754,
    200: 0.852,
    150: 0.915,
    100: 0.95,
    50: 0.976
  };
  var CHROMA_MULT = {
    50: 0.3,
    100: 0.43,
    150: 0.55,
    200: 0.68,
    300: 0.87,
    400: 1,
    500: 0.93,
    600: 0.76,
    700: 0.56,
    800: 0.323,
    850: 0.192,
    900: 0.154,
    950: 0.135
  };
  var ANCHOR_CHROMA_REFERENCE = { 800: 0.38, 850: 0.32, 900: 0.28, 950: 0.27 };
  var MIN_CHROMA = 0.01;
  var CHROMA_CEILING = { 300: 0.14, 400: 0.18 };
  var SATURATION_FACTORS = { 1: 0.28, 2: 0.46, 3: 0.64, 4: 0.82, 5: 1, 6: 1.16, 7: 1.32, 8: 1.48, 9: 1.64, 10: 1.8 };
  var DEFAULT_SATURATION = 5;
  var CHROMA_TABLE = {
    27: { 50: 98, 100: 98, 150: 100, 200: 100, 300: 91, 400: 63, 500: 70, 600: 73, 700: 66, 800: 53, 850: 36, 900: 30, 950: 26 },
    50: { 50: 98, 100: 98, 150: 100, 200: 100, 300: 84, 400: 92, 500: 100, 600: 100, 700: 94, 800: 79, 850: 55, 900: 47, 950: 45 },
    90: { 50: 78, 100: 82, 150: 82, 200: 83, 300: 93, 400: 99, 500: 100, 600: 98, 700: 94, 800: 98, 850: 98, 900: 98, 950: 92 },
    125: { 50: 52, 100: 48, 150: 43, 200: 58, 300: 76, 400: 98, 500: 100, 600: 98, 700: 91, 800: 80, 850: 58, 900: 50, 950: 48 },
    145: { 50: 48, 100: 52, 150: 52, 200: 48, 300: 57, 400: 78, 500: 91, 600: 95, 700: 86, 800: 67, 850: 46, 900: 39, 950: 38 },
    160: { 50: 48, 100: 60, 150: 62, 200: 62, 300: 72, 400: 82, 500: 91, 600: 98, 700: 91, 800: 89, 850: 64, 900: 56, 950: 53 },
    185: { 50: 58, 100: 62, 150: 58, 200: 62, 300: 78, 400: 90, 500: 97, 600: 98, 700: 92, 800: 98, 850: 81, 900: 72, 950: 68 },
    210: { 50: 68, 100: 70, 150: 72, 200: 68, 300: 82, 400: 98, 500: 100, 600: 98, 700: 92, 800: 98, 850: 83, 900: 75, 950: 71 },
    255: { 50: 83, 100: 83, 150: 87, 200: 100, 300: 98, 400: 79, 500: 88, 600: 91, 700: 82, 800: 64, 850: 44, 900: 37, 950: 33 },
    280: { 50: 98, 100: 98, 150: 100, 200: 100, 300: 95, 400: 79, 500: 56, 600: 51, 700: 46, 800: 36, 850: 25, 900: 20, 950: 18 },
    310: { 50: 98, 100: 98, 150: 100, 200: 98, 300: 80, 400: 59, 500: 56, 600: 58, 700: 53, 800: 43, 850: 30, 900: 24, 950: 22 },
    350: { 50: 98, 100: 98, 150: 100, 200: 99, 300: 77, 400: 58, 500: 68, 600: 71, 700: 65, 800: 51, 850: 35, 900: 29, 950: 26 }
  };
  var TABLE_HUES = Object.keys(CHROMA_TABLE).map(Number).sort((a, b) => a - b);
  var SHIFT_NOTICE_DISTANCE = 0.06;
  var MAX_ADJUSTMENTS = 50;
  var RESPACE_FROM_500_TO_400 = { 300: 0.325, 200: 0.619, 150: 0.845 };
  var L_SEARCH_LIMIT = 0.15;
  var SEARCH_STEP = 1e-3;
  var GRAY_HEX = {
    950: "#0D0D0D",
    900: "#141414",
    850: "#1D1D1D",
    800: "#242424",
    700: "#303030",
    600: "#4D4D4D",
    500: "#696969",
    400: "#8C8C8C",
    300: "#B1B1B1",
    200: "#C7C7C7",
    150: "#E3E3E3",
    100: "#F1F1F1",
    50: "#F9F9F9"
  };
  var NEUTRAL_CHROMA = 0.0155;
  var NEUTRAL_FADE = {
    50: 0.06,
    100: 0.13,
    150: 0.26,
    200: 0.5,
    300: 0.75,
    400: 0.92,
    500: 1,
    600: 1,
    700: 0.78,
    800: 0.45,
    850: 0.35,
    900: 0.27,
    950: 0.2
  };
  var NEUTRAL_GREEN_DIP = { center: 150, halfWidth: 55, depth: 0.35 };
  function neutralGreenFactor(H) {
    const g = NEUTRAL_GREEN_DIP;
    const d = Math.abs((H - g.center + 540) % 360 - 180);
    return d >= g.halfWidth ? 1 : 1 - g.depth * (1 + Math.cos(Math.PI * d / g.halfWidth)) / 2;
  }
  var CONTRAST_PAIRS = [
    { text: 500, bg: 100, bgPalette: "neutral", min: 4.5, target: 4.7 },
    { text: 700, bg: 200, bgPalette: "neutral", min: 7, target: 8 },
    { text: 300, bg: 700, bgPalette: "neutral", min: 4.5, target: 6 },
    { text: 150, bg: 700, bgPalette: "neutral", min: 7, target: 9.5 },
    { text: 500, bg: 100, bgPalette: "self", min: 4.5, target: 4.5 }
  ];
  function minContrast(hex, backgrounds) {
    return Math.min(...backgrounds.map((b) => contrast(hex, b)));
  }
  var r3 = (x) => Math.round(x * 1e3) / 1e3;
  var r1 = (x) => Math.round(x * 10) / 10;
  var r2 = (x) => Math.round(x * 100) / 100;
  function chooseAnchor(L0) {
    let best = STEPS[0];
    let bestD = Infinity;
    for (const s of STEPS) {
      const d = Math.abs(TARGET_L[s] - L0);
      if (d < bestD - 1e-12 || Math.abs(d - bestD) <= 1e-12 && s > best) {
        best = s;
        bestD = d;
      }
    }
    return best;
  }
  function placeAnchor(hex, neutrals = [GRAY_HEX]) {
    const closest = chooseAnchor(hexToOklch(hex).L);
    const i = STEPS.indexOf(closest);
    for (const pair of CONTRAST_PAIRS.filter((x) => x.text === closest && x.bgPalette === "neutral")) {
      if (minContrast(hex, neutrals.map((n) => n[pair.bg])) >= pair.min) continue;
      const darkText = pair.text > pair.bg;
      return { closest, anchor: STEPS[i + (darkText ? 1 : -1)] };
    }
    return { closest, anchor: closest };
  }
  function pairBackgrounds(p, pair) {
    return pair.bgPalette === "self" ? [p.steps[pair.bg].hex] : p.neutrals.map((n) => n[pair.bg]);
  }
  function pairBackgroundLabel(p, pair) {
    const plainGray = p.neutrals.every((n) => n === GRAY_HEX);
    return `${pair.bgPalette === "self" ? p.name : plainGray ? "Gray" : "neutral"} ${pair.bg}`;
  }
  function measure(p, pair) {
    return minContrast(p.steps[pair.text].hex, pairBackgrounds(p, pair));
  }
  function curveChroma(C400, s) {
    var _a;
    return Math.max(Math.min(C400 * CHROMA_MULT[s], (_a = CHROMA_CEILING[s]) != null ? _a : Infinity), MIN_CHROMA);
  }
  function commit(p, s, cand) {
    const clamped = clampChroma(cand);
    if (clamped.C < cand.C - 1e-9) {
      p.warnings.push({
        check: "gamut_clamp",
        step: s,
        message: `Chroma reduced from ${cand.C.toFixed(4)} to ${clamped.C.toFixed(4)} to stay in sRGB.`
      });
    }
    p.steps[s] = { lch: clamped, hex: oklchToHex(clamped) };
  }
  function fixPair(p, pair, threshold, allowChroma) {
    var _a;
    const s = pair.text;
    if (s === p.anchor) return false;
    const cur = p.steps[s].lch;
    const bgs = pairBackgrounds(p, pair);
    const bgL = hexToOklch(bgs[0]).L;
    const dir = cur.L >= bgL ? 1 : -1;
    const others = STEPS.filter((x) => x !== s).map((x) => p.steps[x].lch.L);
    const lower = others.filter((L) => L < cur.L).reduce((a, b) => Math.max(a, b), 0);
    const upper = others.filter((L) => L > cur.L).reduce((a, b) => Math.min(a, b), 1);
    const n = Math.round(L_SEARCH_LIMIT / SEARCH_STEP);
    for (let i = 1; i <= n; i++) {
      const L = r3(cur.L + dir * i * SEARCH_STEP);
      if (L <= lower || L >= upper || L <= 0 || L >= 1) break;
      const cand = clampChroma({ L, C: cur.C, H: cur.H });
      if (minContrast(oklchToHex(cand), bgs) >= threshold) {
        commit(p, s, cand);
        return true;
      }
    }
    if (allowChroma) {
      const cap = p.chromaLimit ? p.chromaLimit[s] : (_a = CHROMA_CEILING[s]) != null ? _a : Infinity;
      const maxC = Math.min(maxChroma(cur.L, cur.H), cap);
      const order = [];
      for (let C2 = r3(cur.C); C2 >= MIN_CHROMA - 1e-9; C2 = r3(C2 - SEARCH_STEP)) order.push(C2);
      for (let C2 = r3(cur.C + SEARCH_STEP); C2 <= maxC; C2 = r3(C2 + SEARCH_STEP)) order.push(C2);
      for (const C2 of order) {
        if (C2 < MIN_CHROMA - 1e-9 || C2 > maxC) continue;
        const cand = { L: cur.L, C: C2, H: cur.H };
        if (minContrast(oklchToHex(cand), bgs) >= threshold) {
          commit(p, s, cand);
          return true;
        }
      }
    }
    return false;
  }
  function lightenOwnBackground(p, pair, threshold) {
    const cur = p.steps[pair.bg].lch;
    const upper = STEPS.filter((x) => p.steps[x].lch.L > cur.L).reduce((a, x) => Math.min(a, p.steps[x].lch.L), 1);
    const n = Math.round(L_SEARCH_LIMIT / SEARCH_STEP);
    for (let i = 1; i <= n; i++) {
      const L = r3(cur.L + i * SEARCH_STEP);
      if (L >= upper) break;
      const cand = clampChroma({ L, C: cur.C, H: cur.H });
      if (contrast(p.steps[pair.text].hex, oklchToHex(cand)) >= threshold) {
        commit(p, pair.bg, cand);
        return true;
      }
    }
    return false;
  }
  function calibrate(p) {
    var _a;
    for (const pair of CONTRAST_PAIRS) {
      const ratio = measure(p, pair);
      if (ratio >= pair.min) continue;
      if (p.adjustments >= MAX_ADJUSTMENTS) {
        p.errors.push({
          check: "contrast_minimum",
          step: pair.text,
          message: `Adjustment cap of ${MAX_ADJUSTMENTS} reached.`,
          expected: `>= ${pair.min}`,
          actual: r2(ratio)
        });
        return;
      }
      const fixed = pair.text === p.anchor && pair.bgPalette === "self" ? lightenOwnBackground(p, pair, pair.min) : fixPair(p, pair, pair.min, true);
      if (fixed) {
        p.adjustments++;
      } else {
        p.errors.push({
          check: "contrast_minimum",
          step: pair.text,
          message: `Step ${pair.text} vs ${pairBackgroundLabel(p, pair)}: minimum ${pair.min} not reachable (measured ${measure(p, pair).toFixed(2)}).`,
          expected: `>= ${pair.min}`,
          actual: r2(measure(p, pair))
        });
      }
    }
    if (p.errors.length > 0) return;
    for (const pair of CONTRAST_PAIRS) {
      const ratio = measure(p, pair);
      if (ratio >= pair.target || ((_a = p.respaced) == null ? void 0 : _a.includes(pair.text))) continue;
      if (p.adjustments < MAX_ADJUSTMENTS && fixPair(p, pair, pair.target, false)) {
        p.adjustments++;
      } else {
        p.warnings.push({
          check: "contrast_target",
          step: pair.text,
          message: `Step ${pair.text} vs ${pairBackgroundLabel(p, pair)}: target ${pair.target} not reached (measured ${measure(p, pair).toFixed(2)}).`,
          expected: `>= ${pair.target}`,
          actual: r2(measure(p, pair))
        });
      }
    }
  }
  var lightToDark = (step) => STEPS.length - 1 - STEPS.indexOf(step);
  function shiftAt(curve, step) {
    if (!(curve == null ? void 0 : curve.length)) return 0;
    const i = lightToDark(step);
    const next = curve.findIndex((p) => lightToDark(p.step) >= i);
    if (next === 0) return curve[0].shift;
    if (next === -1) return curve[curve.length - 1].shift;
    const a = curve[next - 1], b = curve[next];
    return a.shift + (b.shift - a.shift) * (i - lightToDark(a.step)) / (lightToDark(b.step) - lightToDark(a.step));
  }
  function hueAt(H, curve, step) {
    const shift = shiftAt(curve, step);
    return shift === 0 ? H : r1((H + shift + 360) % 360);
  }
  function brandCurve(curve, anchor) {
    if (!(curve == null ? void 0 : curve.length)) return void 0;
    const steps = [...STEPS].reverse();
    const a = lightToDark(anchor);
    const light = curve[0], dark = curve[curve.length - 1];
    const out = [{ step: anchor, shift: 0 }];
    if (a > 0) out.unshift({ step: steps[Math.min(lightToDark(light.step), a - 1)], shift: light.shift });
    if (a < steps.length - 1) out.push({ step: steps[Math.max(lightToDark(dark.step), a + 1)], shift: dark.shift });
    return out;
  }
  function buildPalette(name, hex, neutrals = [GRAY_HEX], saturation = DEFAULT_SATURATION, hueShift) {
    var _a, _b;
    const src = hexToOklch(hex);
    const { closest, anchor } = placeAnchor(hex, neutrals);
    const C400 = src.C / ((_a = ANCHOR_CHROMA_REFERENCE[anchor]) != null ? _a : CHROMA_MULT[anchor]);
    const brandH = r1(src.H);
    const curve = brandCurve(hueShift, anchor);
    const respacedL = anchor === closest ? {} : respacedLightness(closest, anchor, src.L);
    const factor = (_b = SATURATION_FACTORS[saturation]) != null ? _b : 1;
    const chromaLimit = Object.fromEntries(STEPS.map((s) => {
      var _a2;
      return [s, ((_a2 = CHROMA_CEILING[s]) != null ? _a2 : Infinity) * factor];
    }));
    const p = { name, anchor, chromaLimit, steps: {}, warnings: [], errors: [], adjustments: 0, neutrals };
    if (anchor !== closest) p.respaced = Object.keys(respacedL).map(Number);
    const saturated = (L, C5, H) => {
      const C2 = C5 * factor;
      const max = maxChroma(L, H);
      return C2 > max && (C5 <= max || H !== brandH) ? max : C2;
    };
    for (const s of STEPS) {
      const H = hueAt(brandH, curve, s);
      if (s === anchor) {
        p.steps[s] = { lch: { L: src.L, C: src.C, H }, hex: hex.toUpperCase() };
      } else if (s in respacedL) {
        commit(p, s, { L: respacedL[s], C: Math.max(saturated(respacedL[s], C400 * CHROMA_MULT[s], H), MIN_CHROMA), H });
      } else {
        commit(p, s, { L: TARGET_L[s], C: Math.max(saturated(TARGET_L[s], curveChroma(C400, s), H), MIN_CHROMA), H });
      }
    }
    calibrate(p);
    return p;
  }
  function respacedLightness(closest, anchor, brandL) {
    const T = TARGET_L;
    const i = STEPS.indexOf(anchor);
    const shift = brandL < T[anchor] ? -1 : 1;
    const toward = (k) => STEPS[i + k * shift];
    const away = (k) => STEPS[i - k * shift];
    const L = {};
    L[toward(1)] = brandL + (T[toward(1)] - T[anchor]);
    L[toward(2)] = (L[toward(1)] + T[toward(3)]) / 2;
    if (closest === 500 && anchor === 400) {
      for (const s of Object.keys(RESPACE_FROM_500_TO_400).map(Number)) {
        L[s] = brandL + (T[100] - brandL) * RESPACE_FROM_500_TO_400[s];
      }
    } else {
      const gap = (T[away(3)] - brandL) / 3;
      L[away(1)] = brandL + gap;
      L[away(2)] = brandL + 2 * gap;
    }
    return Object.fromEntries(Object.entries(L).map(([s, value]) => [s, r3(value)]));
  }
  function rowChroma(hue, step) {
    return CHROMA_TABLE[hue][step] / 100 * maxChroma(TARGET_L[step], hue);
  }
  function tableChroma(H, step) {
    const hues = TABLE_HUES;
    const h = (H % 360 + 360) % 360;
    let i = hues.findIndex((x) => x > h);
    if (i === -1) i = 0;
    const hi = hues[i];
    const lo = hues[(i - 1 + hues.length) % hues.length];
    const span = (hi - lo + 360) % 360 || 360;
    const t = (h - lo + 360) % 360 / span;
    const C2 = rowChroma(lo, step) * (1 - t) + rowChroma(hi, step) * t;
    return Math.min(C2, maxChroma(TARGET_L[step], h));
  }
  function buildHuePalette(name, hex, neutrals = [GRAY_HEX], saturation = DEFAULT_SATURATION, hueShift) {
    var _a;
    const ownH = r1(hexToOklch(hex).H);
    const factor = (_a = SATURATION_FACTORS[saturation]) != null ? _a : 1;
    const p = { name, anchor: -1, chromaLimit: {}, steps: {}, warnings: [], errors: [], adjustments: 0, neutrals };
    for (const s of STEPS) {
      const H = hueAt(ownH, hueShift, s);
      const C2 = Math.max(Math.min(tableChroma(H, s) * factor, maxChroma(TARGET_L[s], H)), MIN_CHROMA);
      p.chromaLimit[s] = C2;
      commit(p, s, { L: TARGET_L[s], C: C2, H });
    }
    calibrate(p);
    return p;
  }
  function buildNeutralPalette(name, hex) {
    const H = r1(hexToOklch(hex).H);
    const p = { name, anchor: -1, steps: {}, warnings: [], errors: [], adjustments: 0, neutrals: [] };
    const green = neutralGreenFactor(H);
    for (const s of STEPS) {
      commit(p, s, { L: hexToOklch(GRAY_HEX[s]).L, C: NEUTRAL_CHROMA * NEUTRAL_FADE[s] * green, H });
    }
    return p;
  }
  function neutralOf(p) {
    return Object.fromEntries(STEPS.map((s) => [s, p.steps[s].hex]));
  }
  function closestStep(p, hex) {
    const target = lab(hex);
    let best = { step: STEPS[0], hex: p.steps[STEPS[0]].hex, distance: Infinity };
    for (const s of STEPS) {
      const x = lab(p.steps[s].hex);
      const d = Math.hypot(x[0] - target[0], x[1] - target[1], x[2] - target[2]);
      if (d < best.distance) best = { step: s, hex: p.steps[s].hex, distance: d };
    }
    return best;
  }
  function lab(hex) {
    const c = hexToOklch(hex);
    const a = c.H * Math.PI / 180;
    return [c.L, c.C * Math.cos(a), c.C * Math.sin(a)];
  }
  function paletteDifference(p, q) {
    let largest = 0;
    for (const s of STEPS) {
      const x = lab(p.steps[s].hex);
      const y = lab(q.steps[s].hex);
      largest = Math.max(largest, Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]));
    }
    return largest;
  }

  // src/validate.ts
  function validateHex(hex) {
    return isValidHex(hex) ? [] : [{ check: "invalid_hex", message: `"${hex}" is not a #RRGGBB value.` }];
  }
  function nameProblem(names, i, rule) {
    var _a;
    const name = names[i];
    if (!name) return "empty";
    if (!new RegExp(rule.namePattern).test(name)) return "characters";
    if ((_a = rule.reservedNames) == null ? void 0 : _a.includes(name)) return "reserved";
    return names.indexOf(name) === i ? null : "used";
  }

  // src/naming.ts
  function hslHue(hex) {
    const [r, g, b] = hexToRgb255(hex);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max === min) return null;
    const d = max - min;
    let h;
    if (max === r) h = (g - b) / d % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  }
  var capitalize = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  function hueDistance(a, b) {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }
  function rangeIndex(hue, width, count) {
    return Math.floor(hue / width + 0.5) % count;
  }
  function curveKey(c) {
    if (!c.hueShift || c.hueShift.every((p) => p.shift === 0)) return "";
    if (!c.exact) return STEPS.map((s) => shiftAt(c.hueShift, s)).join(" ");
    const outer = [c.hueShift[0], c.hueShift[c.hueShift.length - 1]];
    return outer.every((p) => p.shift === 0) ? "" : `brand ${JSON.stringify(outer)}`;
  }
  function sharesWithBrand(c, brand, maxDegrees) {
    var _a, _b;
    const [a, b] = [hslHue(c.hex), hslHue(brand.hex)];
    if (a === null || b === null || ((_a = c.saturation) != null ? _a : DEFAULT_SATURATION) !== ((_b = brand.saturation) != null ? _b : DEFAULT_SATURATION)) return false;
    if (hueDistance(a, b) > maxDegrees && hueDistance(hexToOklch(c.hex).H, hexToOklch(brand.hex).H) > maxDegrees) return false;
    const curve = c.hueShift;
    if (!curve || curve.every((p) => p.shift === 0)) return true;
    const middle = curve.slice(1, -1);
    return middle.every((p) => p.shift === 0) && curveKey(__spreadProps(__spreadValues({}, c), { exact: true })) === curveKey(brand);
  }
  function assignPaletteNames(naming, achromaticPalette, colors) {
    var _a;
    const names = naming.names;
    const width = naming.rangeWidth;
    const shareWithin = naming.shareWithinDegrees;
    const palettes = [];
    const assignments = [];
    const problems = [];
    const taken = /* @__PURE__ */ new Set();
    const curves = /* @__PURE__ */ new Map();
    for (const c of colors) {
      const hex = c.hex.toUpperCase();
      const hue = hslHue(hex);
      if (hue === null) {
        assignments.push({ source: c.source, hex, palette: achromaticPalette });
        continue;
      }
      const brand = c.exact || c.theme === void 0 ? void 0 : colors.find((x) => x.exact && x.theme === c.theme);
      const brandPalette = brand && palettes.find((p) => p.sources.includes(brand.source));
      if (brand && brandPalette && sharesWithBrand(c, brand, shareWithin)) {
        brandPalette.sources.push(c.source);
        assignments.push({ source: c.source, hex, palette: brandPalette.name });
        continue;
      }
      const level = (_a = c.saturation) != null ? _a : DEFAULT_SATURATION;
      const curve = curveKey(c);
      const same2 = c.exact ? palettes.find((p) => p.exact && p.hex === hex && p.saturation === level && curves.get(p) === curve) : palettes.filter((p) => hueDistance(p.hue, hue) <= shareWithin && p.saturation === level && curves.get(p) === curve).sort((a, b) => hueDistance(a.hue, hue) - hueDistance(b.hue, hue))[0];
      if (same2) {
        same2.sources.push(c.source);
        assignments.push({ source: c.source, hex, palette: same2.name });
        continue;
      }
      const home = rangeIndex(hue, width, names.length);
      let index = -1;
      for (let d = 0; d <= names.length / 2 && index < 0; d++) {
        const sides = [.../* @__PURE__ */ new Set([(home + d) % names.length, (home - d + names.length) % names.length])].filter((i) => !taken.has(names[i])).sort((a, b) => hueDistance(a * width, 240) - hueDistance(b * width, 240));
        if (sides.length > 0) index = sides[0];
      }
      if (index < 0) {
        problems.push(`All ${names.length} palette names are taken, so ${c.label} (${hex}) cannot get a palette.`);
        continue;
      }
      const name = names[index];
      taken.add(name);
      const palette = { name, hex, hue, source: c.source, label: c.label, sources: [c.source], exact: !!c.exact, saturation: level };
      if (curve) palette.hueShift = c.hueShift;
      palettes.push(palette);
      curves.set(palette, curve);
      assignments.push({ source: c.source, hex, palette: name });
    }
    return { assignments, palettes, problems };
  }
  function similarPalettes(palettes, difference, maxDifference) {
    const out = [];
    palettes.forEach((p, i) => {
      if (p.exact) return;
      const near = palettes.slice(0, i).map((q) => ({ q, d: difference(p.name, q.name) })).filter((x) => x.d <= maxDifference).sort((a, b) => a.d - b.d)[0];
      if (!near) return;
      out.push({
        source: p.source,
        label: p.label,
        palette: p.name,
        otherPalette: near.q.name,
        otherLabel: near.q.label,
        difference: near.d,
        message: `${capitalize(p.label)} (${p.hex}) makes a palette that looks almost the same as the one of ${near.q.label} (${near.q.hex}).`,
        note: `Its palette looks almost the same as the one of ${near.q.label}.`
      });
    });
    return out;
  }
  function paletteRenames(previous, palettes, existing) {
    const used = new Set(palettes.map((p) => p.name));
    const renames = {};
    for (const p of palettes) {
      const old = previous[p.source];
      if (!old || old === p.name || used.has(old) || !existing.has(old) || existing.has(p.name)) continue;
      if (Object.keys(renames).includes(old) || Object.values(renames).includes(p.name)) continue;
      renames[old] = p.name;
    }
    return renames;
  }

  // src/selection.ts
  var choosable = (spec) => spec.inputs.collections.allowed;
  function skippedCollections(spec, inputs) {
    var _a;
    const chosen = (_a = inputs == null ? void 0 : inputs.collections) != null ? _a : spec.inputs.collections.default;
    return choosable(spec).filter((c) => !chosen.includes(c));
  }
  function chosenPlatforms(spec, inputs) {
    var _a;
    const chosen = (_a = inputs == null ? void 0 : inputs.textStylePlatforms) != null ? _a : spec.inputs.textStylePlatforms.default;
    return spec.inputs.textStylePlatforms.allowed.filter((p) => chosen.includes(p));
  }
  function unknownChoices(spec, inputs) {
    var _a, _b;
    const allowedCollections = choosable(spec);
    const allowedPlatforms = spec.inputs.textStylePlatforms.allowed;
    return {
      collections: ((_a = inputs == null ? void 0 : inputs.collections) != null ? _a : []).filter((c) => !allowedCollections.includes(c)),
      platforms: ((_b = inputs == null ? void 0 : inputs.textStylePlatforms) != null ? _b : []).filter((p) => !allowedPlatforms.includes(p))
    };
  }
  function tableSourceAfterWrite(plan, fromFile, skipped) {
    return {
      collections: [...plan.collections, ...fromFile.collections.filter((c) => skipped.includes(c.name))],
      variables: [...plan.variables, ...fromFile.variables.filter((v) => skipped.includes(v.collection))]
    };
  }

  // src/foundations.ts
  var COLLECTION_NAMES = ["Primitives", "Theme", "Appearance", "ColorScheme"];
  var isTokenCollection = (name) => COLLECTION_NAMES.includes(name);
  var ROLE_INPUTS = ["brand", "success", "danger", "warning", "info"];
  function canvasStepOf(v) {
    return typeof v === "string" && /^\d+$/.test(v) ? Number(v) : v;
  }
  function appearanceModes(spec, inputs) {
    var _a, _b, _c, _d, _e;
    const si = spec.inputs;
    const xa = si.extraAppearances;
    const extras = (_a = inputs.extraAppearances) != null ? _a : [];
    const extraNames = extraAppearanceNames(spec, extras);
    return [
      { name: "Light", base: "Light", canvasStep: canvasStepOf((_b = inputs.lightCanvasStep) != null ? _b : si.lightCanvasStep.default), textFillStep: canvasStepOf((_c = inputs.lightTextFillStep) != null ? _c : si.lightTextFillStep.default) },
      ...inputs.includeDark !== false ? [{ name: "Dark", base: "Dark", canvasStep: canvasStepOf((_d = inputs.darkCanvasStep) != null ? _d : si.darkCanvasStep.default), textFillStep: canvasStepOf((_e = inputs.darkTextFillStep) != null ? _e : si.darkTextFillStep.default) }] : [],
      ...extras.map((a, i) => {
        var _a2, _b2, _c2, _d2;
        return {
          name: extraNames[i],
          base: a.base,
          canvasStep: canvasStepOf((_b2 = a.canvasStep) != null ? _b2 : (_a2 = xa.canvasStep[a.base]) == null ? void 0 : _a2.default),
          textFillStep: canvasStepOf((_d2 = a.textFillStep) != null ? _d2 : (_c2 = xa.textFillStep[a.base]) == null ? void 0 : _c2.default)
        };
      })
    ];
  }
  function appearanceValueFor(spec, name, value, mode, customRoles) {
    const canvased = canvasValueFor(spec, name, value, mode.base, mode.canvasStep, customRoles);
    return textFillValueFor(spec, name, canvased, mode.textFillStep);
  }
  function textFillValueFor(spec, name, value, step) {
    return spec.appearance.textFill.tokens.includes(name) ? `color/neutral/${step}` : value;
  }
  function canvasValueFor(spec, name, value, base, step, customRoles) {
    var _a, _b, _c, _d;
    const rule = base === "Dark" ? spec.appearance.darkCanvas : spec.appearance.lightCanvas;
    if (rule.canvasTokens.includes(name)) return `color/neutral/${step}`;
    const fixed = (_b = (_a = rule.valuesByStep) == null ? void 0 : _a[String(step)]) == null ? void 0 : _b[name];
    if (fixed) return fixed;
    const below = (_c = rule.belowCanvasTokens) == null ? void 0 : _c[name];
    if (below) {
      const darker = spec.primitives.steps[spec.primitives.steps.indexOf(Number(step)) - below];
      return `color/neutral/${darker != null ? darker : "black"}`;
    }
    const following = [
      ...(_d = rule.followingTokens) != null ? _d : [],
      ...customRoles.flatMap((r) => {
        var _a2;
        return ((_a2 = rule.customRoleFollowingTokens) != null ? _a2 : []).map((t) => t.replace("{role}", r));
      })
    ];
    if (!following.includes(name)) return value;
    return shiftWithDarkCanvas(spec, value, step);
  }
  function shiftWithDarkCanvas(spec, value, step) {
    const steps = spec.primitives.steps;
    if (!steps.includes(step)) return value;
    const shift = steps.indexOf(step) - steps.indexOf(spec.appearance.darkCanvas.referenceStep);
    const m = value.match(/^(.*\/)(\d+|black)$/);
    if (!m || shift === 0) return value;
    const moved = steps[(m[2] === "black" ? -1 : steps.indexOf(Number(m[2]))) + shift];
    return `${m[1]}${moved != null ? moved : "out-of-scale"}`;
  }
  function limitDarkShift(value, limit) {
    const m = value.match(/^(.*\/)(\d+)$/);
    return m && Number(m[2]) < limit ? `${m[1]}${limit}` : value;
  }
  function weightSlotOf(style) {
    return style.replace(/\s+/g, "").toLowerCase();
  }
  function weightSlots(spec) {
    return Object.values(spec.theme.typography).filter((src) => src.startsWith("auto:text.")).map((src) => src.split(".")[1]);
  }
  function standardWeights(spec, available = []) {
    const slots = weightSlots(spec);
    const matching = available.filter((w) => slots.includes(weightSlotOf(w)));
    return matching.length > 0 ? matching : available.slice(0, 1);
  }
  function closestWeight(spec, weights, slot) {
    var _a;
    return (_a = [slot, ...spec.textStyles.weightFallback[slot]].map((s) => weights.find((w) => weightSlotOf(w) === s)).find((w) => w)) != null ? _a : weights[0];
  }
  function severityOf(spec, check) {
    return spec.validation.checks.warning.includes(check) ? "warning" : "error";
  }
  function isAlias(v) {
    return typeof v === "object" && v !== null && "alias" in v;
  }
  function sizeName(v) {
    return `Size/${String(v).replace(".", "-")}`;
  }
  function hueShiftProblem(spec, curve, isBrand) {
    const { points, maxDegrees } = spec.primitives.hueShift;
    const steps = [...spec.primitives.steps].sort((a, b) => a - b);
    if (!Array.isArray(curve) || curve.length !== points) return `A hue shift needs ${points} points.`;
    const used = isBrand ? [curve[0], curve[points - 1]] : curve;
    if (used.some((p) => !steps.includes(p == null ? void 0 : p.step))) return "Every point of a hue shift must be on a step of the palette.";
    if (used.some((p, i) => i > 0 && p.step <= used[i - 1].step)) return "The points of a hue shift must go from light to dark, each on its own step.";
    if (used.some((p) => !Number.isInteger(p.shift) || Math.abs(p.shift) > maxDegrees)) return `A hue shift must be whole degrees from -${maxDegrees} to ${maxDegrees}.`;
    return null;
  }
  function orderedColors(spec, inputs) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i;
    const n = Math.max(0, Math.min((_a = inputs == null ? void 0 : inputs.numberOfThemes) != null ? _a : 0, (_c = (_b = inputs == null ? void 0 : inputs.themes) == null ? void 0 : _b.length) != null ? _c : 0));
    const modes = themeModeNames(spec, n, inputs == null ? void 0 : inputs.themeNames);
    const statusRoles = (_d = inputs == null ? void 0 : inputs.statusRoles) != null ? _d : spec.inputs.statusRoles.default;
    const customRoles = ((_e = inputs == null ? void 0 : inputs.customRoles) != null ? _e : []).map((r) => String(r != null ? r : "").trim());
    const roles = [...ROLE_INPUTS.filter((r) => r === "brand" || statusRoles.includes(r)), ...customRoles];
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = inputs.themes[i];
      for (const role of roles) {
        const h = customRoles.includes(role) ? (_f = t == null ? void 0 : t.custom) == null ? void 0 : _f[role] : t == null ? void 0 : t[role];
        const hex = (_h = (_g = h == null ? void 0 : h.hex) == null ? void 0 : _g.trim().toUpperCase()) != null ? _h : "";
        if (validateHex(hex).length > 0) continue;
        out.push({
          theme: i,
          role,
          hex,
          source: `${((_i = inputs.themeKeys) == null ? void 0 : _i[i]) || modes[i]}|${role}`,
          label: `the ${role} color of ${modes[i]}`,
          exact: role === "brand",
          // only the brand keeps its HEX (section 5.2)
          saturation: t == null ? void 0 : t.saturation,
          // A curve that cannot be used is left out here and reported by the input checks.
          hueShift: (h == null ? void 0 : h.hueShift) && !hueShiftProblem(spec, h.hueShift, role === "brand") ? h.hueShift : void 0
        });
      }
    }
    return out;
  }
  function colorsCloseToBrand(colors, maxDegrees, shares) {
    const hasHue = (hex) => hslHue(hex) !== null;
    const out = [];
    for (const c of colors) {
      const brand = colors.find((x) => x.theme === c.theme && x.exact);
      if (c.exact || !brand || !hasHue(c.hex) || !hasHue(brand.hex)) continue;
      const degrees = hueDistance((hexToOklch(c.hex).H + shiftAt(c.hueShift, 500) + 360) % 360, hexToOklch(brand.hex).H);
      const shared = shares(c.theme, c.role);
      if (degrees > maxDegrees && !shared) continue;
      out.push({
        theme: c.theme,
        role: c.role,
        hex: c.hex,
        label: c.label,
        degrees,
        message: shared ? `The hue of ${c.label} (${c.hex}) is almost the same as the brand color (${brand.hex}), so it uses the brand's palette.` : `The hue of ${c.label} (${c.hex}) is close to the brand color (${brand.hex}), so the two may be hard to tell apart.`,
        note: shared ? "It uses the brand's palette, because the two colors have almost the same hue." : "Its hue is close to the brand color, so the two may be hard to tell apart."
      });
    }
    return out;
  }
  function namePalettes(spec, inputs) {
    var _a, _b, _c;
    const colors = orderedColors(spec, inputs);
    const result = assignPaletteNames(spec.primitives.paletteNaming, spec.primitives.neutralPalette.name, colors);
    const n = Math.max(0, Math.min((_a = inputs == null ? void 0 : inputs.numberOfThemes) != null ? _a : 0, (_c = (_b = inputs == null ? void 0 : inputs.themes) == null ? void 0 : _b.length) != null ? _c : 0));
    const modes = themeModeNames(spec, n, inputs == null ? void 0 : inputs.themeNames);
    const neutralColors = Array.from({ length: n }, (_, i) => {
      var _a2, _b2, _c2, _d;
      const hex = ((_c2 = (_b2 = (_a2 = inputs.themes[i]) == null ? void 0 : _a2.neutral) == null ? void 0 : _b2.hex) == null ? void 0 : _c2.trim().toUpperCase()) || spec.inputs.neutralColor.default;
      return {
        theme: i,
        hex: validateHex(hex).length > 0 ? spec.inputs.neutralColor.default : hex,
        source: `${((_d = inputs.themeKeys) == null ? void 0 : _d[i]) || modes[i]}|neutral`,
        label: `the neutral color of ${modes[i]}`
      };
    });
    const neutralNaming = assignPaletteNames(spec.primitives.neutralTint.naming, spec.primitives.neutralPalette.name, neutralColors);
    const neutralBuilt = neutralNaming.palettes.map((p) => buildNeutralPalette(p.name, p.hex));
    const neutralNameOf = (i) => {
      var _a2, _b2;
      return (_b2 = (_a2 = neutralNaming.assignments.find((a) => {
        var _a3;
        return a.source === ((_a3 = neutralColors[i]) == null ? void 0 : _a3.source);
      })) == null ? void 0 : _a2.palette) != null ? _b2 : spec.primitives.neutralPalette.name;
    };
    const neutralStepsOf = (i) => {
      const tinted = neutralBuilt.find((p) => p.name === neutralNameOf(i));
      return tinted ? neutralOf(tinted) : GRAY_HEX;
    };
    const neutralsFor = (p) => {
      const themesUsing = [...new Set(colors.filter((c) => p.sources.includes(c.source)).map((c) => c.theme))];
      const names = [...new Set(themesUsing.map(neutralNameOf))];
      return names.map((name) => neutralStepsOf(themesUsing.find((i) => neutralNameOf(i) === name)));
    };
    const paletteOf = (theme, role) => {
      var _a2;
      const c = colors.find((x) => x.theme === theme && x.role === role);
      return c ? (_a2 = result.assignments.find((a) => a.source === c.source)) == null ? void 0 : _a2.palette : void 0;
    };
    const built = result.palettes.map((p) => p.exact ? buildPalette(p.name, p.hex, neutralsFor(p), p.saturation, p.hueShift) : buildHuePalette(p.name, p.hex, neutralsFor(p), p.saturation, p.hueShift));
    const byName = (name) => built.find((p) => p.name === name);
    const build = () => built;
    const similar = similarPalettes(
      result.palettes,
      (a, b) => paletteDifference(byName(a), byName(b)),
      spec.primitives.paletteNaming.similarMaxStepDifference
    ).map((s) => {
      const c = colors.find((x) => x.source === s.source);
      return __spreadProps(__spreadValues({}, s), { theme: c.theme, role: c.role });
    });
    const closeToBrand = colorsCloseToBrand(
      colors,
      spec.primitives.paletteNaming.closeToBrandDegrees,
      (theme, role) => paletteOf(theme, role) === paletteOf(theme, "brand")
    );
    const similarOthers = similar.filter((s) => !(s.otherPalette === paletteOf(s.theme, "brand") && closeToBrand.some((c) => c.theme === s.theme && c.role === s.role)));
    return __spreadProps(__spreadValues({}, result), { similar: similarOthers, closeToBrand, paletteOf, build, colors, neutralNaming, neutralBuilt, neutralNameOf, neutralStepsOf });
  }
  function hueOnlyShifts(naming, built) {
    const out = [];
    for (const c of naming.colors) {
      if (c.exact) continue;
      const name = naming.paletteOf(c.theme, c.role);
      const p = built.find((x) => x.name === name);
      if (!p) continue;
      const near = closestStep(p, c.hex);
      if (near.distance > SHIFT_NOTICE_DISTANCE) {
        out.push({ theme: c.theme, role: c.role, label: c.label, hex: c.hex, palette: p.name, step: near.step, stepHex: near.hex, distance: near.distance });
      }
    }
    return out;
  }
  function buildPlan(spec, inputs) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
    const report = [];
    const skipped = skippedCollections(spec, inputs);
    const add = (check, collection, token, mode, expected, actual, message) => {
      if (skipped.includes(collection) && check !== "missing_input") return;
      report.push({ check, severity: severityOf(spec, check), collection, token, mode, expected, actual, message });
    };
    const hasErrors = () => report.some((r) => r.severity === "error");
    const stop = () => ({ ok: false, collections: [], variables: [], report, manifest: [] });
    const n = inputs == null ? void 0 : inputs.numberOfThemes;
    const { minimum, maximum } = spec.inputs.numberOfThemes;
    if (!Number.isInteger(n) || n < minimum || n > maximum) {
      add(
        "missing_input",
        "Theme",
        "numberOfThemes",
        "Global",
        `${minimum} to ${maximum}`,
        String(n),
        `Number of themes must be a whole number from ${minimum} to ${maximum}.`
      );
      return stop();
    }
    const themeModes = themeModeNames(spec, n, inputs.themeNames);
    themeModes.forEach((name, i) => {
      const problem = nameProblem(themeModes, i, spec.inputs.themeNames);
      if (problem === "characters") {
        add(
          "missing_input",
          "Theme",
          `theme ${i + 1} name`,
          "Global",
          "letters, numbers and single spaces",
          name,
          `"${name}" is not a valid theme name.`
        );
      } else if (problem) {
        add("missing_input", "Theme", `theme ${i + 1} name`, "Global", "unique theme name", name, `"${name}" is used by more than one theme.`);
      }
    });
    themeModes.forEach((name, i) => {
      var _a2, _b2;
      const level = (_b2 = (_a2 = inputs.themes) == null ? void 0 : _a2[i]) == null ? void 0 : _b2.saturation;
      if (level !== void 0 && !spec.inputs.saturation.allowed.includes(level)) {
        add("missing_input", "Theme", "saturation", name, spec.inputs.saturation.allowed.join(", "), String(level), `Saturation must be a whole level from 1 to 10.`);
      }
    });
    const checkHue = (h, label2, mode) => {
      var _a2, _b2;
      const hex = (_b2 = (_a2 = h == null ? void 0 : h.hex) == null ? void 0 : _a2.trim().toUpperCase()) != null ? _b2 : "";
      if (!hex) add("missing_input", "Primitives", label2, mode, "#RRGGBB", "", `The ${label2} needs a HEX value.`);
      else for (const p of validateHex(hex)) add(p.check, "Primitives", label2, mode, "#RRGGBB", hex, p.message);
      const problem = (h == null ? void 0 : h.hueShift) ? hueShiftProblem(spec, h.hueShift, label2 === "brand color") : null;
      if (problem) add("missing_input", "Primitives", `${label2} hue shift`, mode, "three points, light to dark", JSON.stringify(h == null ? void 0 : h.hueShift), problem);
    };
    const themes = [];
    for (let i = 0; i < n; i++) {
      const t = (_a = inputs.themes) == null ? void 0 : _a[i];
      const mode = themeModes[i];
      if (!t) {
        add("missing_input", "Theme", "theme inputs", mode, "inputs for this theme", "", `${mode} has no inputs.`);
        continue;
      }
      themes.push(t);
    }
    const sr = spec.inputs.statusRoles;
    const statusRoles = (_b = inputs.statusRoles) != null ? _b : sr.default;
    for (const r of statusRoles) {
      if (!sr.allowed.includes(r)) {
        add("missing_input", "Theme", "statusRoles", "Global", sr.allowed.join(", "), String(r), `"${r}" is not a status role.`);
      }
    }
    const inactiveRoles = sr.allowed.filter((r) => !statusRoles.includes(r));
    const cr = spec.inputs.customRoles;
    const customRoles = ((_c = inputs.customRoles) != null ? _c : []).map((r) => String(r != null ? r : "").trim());
    customRoles.forEach((r, i) => {
      const label2 = `custom color ${i + 1}`;
      const problem = nameProblem(customRoles, i, cr);
      if (problem === "empty" || problem === "characters") {
        add(
          "missing_input",
          "Theme",
          label2,
          "Global",
          "lowercase letters, numbers and single hyphens",
          r,
          r ? `"${r}" is not a valid color role name. Use lowercase letters and numbers, with single hyphens between them.` : `The ${label2} needs a role name.`
        );
      } else if (problem === "reserved") {
        add("missing_input", "Theme", label2, "Global", `not ${cr.reservedNames.join(", ")}`, r, `"${r}" is already used by the spec.`);
      } else if (problem === "used") {
        add("missing_input", "Theme", label2, "Global", "unique role name", r, `"${r}" is used by more than one custom color.`);
      }
    });
    const activeRoles = ROLE_INPUTS.filter((r) => r === "brand" || statusRoles.includes(r));
    const colorOf = (t, role) => {
      var _a2;
      return customRoles.includes(role) ? (_a2 = t.custom) == null ? void 0 : _a2[role] : t[role];
    };
    themes.forEach((t, i) => {
      var _a2, _b2;
      for (const role of [...activeRoles, ...customRoles]) checkHue(colorOf(t, role), `${role} color`, themeModes[i]);
      if ((_b2 = (_a2 = t.neutral) == null ? void 0 : _a2.hex) == null ? void 0 : _b2.trim()) checkHue(t.neutral, "neutral color", themeModes[i]);
    });
    const titleFamilyOf = (t) => {
      var _a2, _b2;
      return ((_a2 = t.titleFontFamily) == null ? void 0 : _a2.trim()) || ((_b2 = t.fontFamily) != null ? _b2 : "").trim();
    };
    const slots = weightSlots(spec);
    const chooseWeights = (fonts) => {
      const weights = fonts.map((font) => standardWeights(spec, font.available));
      const match = (slot, i) => weights[i].find((w) => weightSlotOf(w) === slot);
      const matched = slots.filter((slot) => fonts.some((_, i) => match(slot, i)));
      const created = matched.length > 0 ? matched : ["regular"];
      const styleFor = (slot, i) => closestWeight(spec, weights[i], slot);
      return { fonts, weights, match, created, styleFor };
    };
    const textWeights = chooseWeights(themes.map((t) => {
      var _a2;
      return { family: ((_a2 = t.fontFamily) != null ? _a2 : "").trim(), available: t.availableWeights };
    }));
    const titleWeights = chooseWeights(themes.map((t) => {
      var _a2;
      return ((_a2 = t.titleFontFamily) == null ? void 0 : _a2.trim()) ? { family: titleFamilyOf(t), available: t.availableTitleWeights } : { family: titleFamilyOf(t), available: t.availableWeights, sameAsText: true };
    }));
    themes.forEach((t, i) => {
      var _a2;
      if (!((_a2 = t.fontFamily) == null ? void 0 : _a2.trim())) {
        add("missing_input", "Theme", "font family", themeModes[i], "font family name", "", `${themeModes[i]} needs a font family.`);
      }
    });
    for (const [kind, label2] of [[textWeights, "font family"], [titleWeights, "title font family"]]) {
      kind.fonts.forEach((font, i) => {
        if (!font.family || font.sameAsText) return;
        if (kind.weights[i].length === 0) {
          add(
            "missing_input",
            "Theme",
            label2,
            themeModes[i],
            "a font installed on this computer",
            font.family,
            `${font.family} has no styles in Figma. Install it, or choose another ${label2} for ${themeModes[i]}.`
          );
          return;
        }
        const replaced = kind.created.filter((slot) => !kind.match(slot, i));
        if (replaced.length === 0) return;
        const list = replaced.map((slot) => `${kind.styleFor(slot, i)} for ${slot}`).join(", ");
        add(
          "text_style_weight",
          "Theme",
          label2,
          themeModes[i],
          replaced.join(", "),
          kind.weights[i].join(", "),
          `${font.family} does not have every weight, so ${themeModes[i]} uses ${list}.`
        );
      });
    }
    const titleWeightOf = (t) => t.titleWeight || spec.inputs.titleFontWeights.default;
    themes.forEach((t, i) => {
      const slot = titleWeightOf(t);
      if (!slots.includes(slot)) {
        add("missing_input", "Theme", "title weight", themeModes[i], slots.join(", "), slot, `"${slot}" is not a title weight.`);
      } else if (t.titleWeight && titleWeights.weights[i].length > 0 && !titleWeights.match(slot, i)) {
        add(
          "text_style_weight",
          "Theme",
          "title weight",
          themeModes[i],
          slot,
          titleWeights.weights[i].join(", "),
          `${titleFamilyOf(t)} has no ${slot} weight, so titles in ${themeModes[i]} use ${titleWeights.styleFor(slot, i)}.`
        );
      }
    });
    const includeDark = inputs.includeDark !== false;
    const lightStep = canvasStepOf((_d = inputs.lightCanvasStep) != null ? _d : spec.inputs.lightCanvasStep.default);
    if (!spec.inputs.lightCanvasStep.allowed.includes(lightStep)) {
      const allowed = spec.inputs.lightCanvasStep.allowed.join(", ");
      add("missing_input", "Appearance", "lightCanvasStep", "Global", allowed, String(lightStep), `Light canvas step must be one of ${allowed}.`);
    }
    const darkStep = canvasStepOf((_e = inputs.darkCanvasStep) != null ? _e : spec.inputs.darkCanvasStep.default);
    if (includeDark && !spec.inputs.darkCanvasStep.allowed.includes(darkStep)) {
      const allowed = spec.inputs.darkCanvasStep.allowed.join(", ");
      add("missing_input", "Appearance", "darkCanvasStep", "Global", allowed, String(darkStep), `Dark canvas step must be one of ${allowed}.`);
    }
    const lightFill = canvasStepOf((_f = inputs.lightTextFillStep) != null ? _f : spec.inputs.lightTextFillStep.default);
    if (!spec.inputs.lightTextFillStep.allowed.includes(lightFill)) {
      const allowed = spec.inputs.lightTextFillStep.allowed.join(", ");
      add("missing_input", "Appearance", "lightTextFillStep", "Global", allowed, String(lightFill), `Light text fill step must be one of ${allowed}.`);
    }
    const darkFill = canvasStepOf((_g = inputs.darkTextFillStep) != null ? _g : spec.inputs.darkTextFillStep.default);
    if (includeDark && !spec.inputs.darkTextFillStep.allowed.includes(darkFill)) {
      const allowed = spec.inputs.darkTextFillStep.allowed.join(", ");
      add("missing_input", "Appearance", "darkTextFillStep", "Global", allowed, String(darkFill), `Dark text fill step must be one of ${allowed}.`);
    }
    const xa = spec.inputs.extraAppearances;
    const extraNames = [];
    const filledNames = extraAppearanceNames(spec, (_h = inputs.extraAppearances) != null ? _h : []);
    ((_i = inputs.extraAppearances) != null ? _i : []).forEach((a, i) => {
      var _a2, _b2;
      const label2 = `extra appearance ${i + 1}`;
      const name = filledNames[i];
      const problem = nameProblem(filledNames, i, xa);
      if (problem === "characters") {
        add(
          "missing_input",
          "Appearance",
          label2,
          "Global",
          "letters, numbers and single spaces",
          name,
          `"${name}" is not a valid appearance name.`
        );
      } else if (problem) {
        add("missing_input", "Appearance", label2, "Global", "unique, not Light or Dark", name, `"${name}" is already an appearance.`);
      }
      const rule = xa.canvasStep[a == null ? void 0 : a.base];
      if (!rule) {
        add("missing_input", "Appearance", label2, "Global", xa.bases.join(" or "), String(a == null ? void 0 : a.base), `The base of "${name}" must be Light or Dark.`);
        return;
      }
      const step = canvasStepOf((_a2 = a.canvasStep) != null ? _a2 : rule.default);
      if (!rule.allowed.includes(step)) {
        add(
          "missing_input",
          "Appearance",
          label2,
          "Global",
          rule.allowed.join(", "),
          String(step),
          `The canvas of "${name}" must be one of ${rule.allowed.join(", ")}.`
        );
      }
      const fillRule = xa.textFillStep[a.base];
      const fill2 = canvasStepOf((_b2 = a.textFillStep) != null ? _b2 : fillRule.default);
      if (!fillRule.allowed.includes(fill2)) {
        add(
          "missing_input",
          "Appearance",
          label2,
          "Global",
          fillRule.allowed.join(", "),
          String(fill2),
          `The text fill of "${name}" must be one of ${fillRule.allowed.join(", ")}.`
        );
      }
      extraNames.push(name);
    });
    const unknown = unknownChoices(spec, inputs);
    for (const c of unknown.collections) {
      add("missing_input", "Collections", "collections", "Global", spec.inputs.collections.allowed.join(", "), c, `"${c}" is not a collection that can be chosen.`);
    }
    for (const p of unknown.platforms) {
      add("missing_input", "Text styles", "textStylePlatforms", "Global", spec.inputs.textStylePlatforms.allowed.join(", "), p, `"${p}" is not a text style platform.`);
    }
    if (hasErrors()) return stop();
    const naming = namePalettes(spec, inputs);
    for (const p of [...naming.problems, ...naming.neutralNaming.problems]) {
      add("missing_input", "Primitives", "palette names", "Default", "a free palette name", "none left", p);
    }
    for (const c of naming.colors.filter((x) => x.role === "brand" && hslHue(x.hex) === null)) {
      add(
        "brand_without_hue",
        "Primitives",
        `Color/${naming.paletteOf(c.theme, c.role)}`,
        themeModes[c.theme],
        "a brand color with a hue",
        c.hex,
        `${c.label.charAt(0).toUpperCase()}${c.label.slice(1)} (${c.hex}) has no hue, so its palette is plain gray. If you have not chosen a brand color yet, choose one.`
      );
    }
    for (const s of naming.similar) {
      add(
        "similar_palette",
        "Primitives",
        `Color/${s.palette}`,
        themeModes[s.theme],
        `a step more than ${spec.primitives.paletteNaming.similarMaxStepDifference} from Color/${s.otherPalette}`,
        `largest step difference ${s.difference.toFixed(3)}`,
        s.message
      );
    }
    for (const c of naming.closeToBrand) {
      add(
        "close_to_brand",
        "Primitives",
        `Color/${naming.paletteOf(c.theme, c.role)}`,
        themeModes[c.theme],
        `more than ${spec.primitives.paletteNaming.closeToBrandDegrees}\xB0 from the brand's hue`,
        `${c.degrees.toFixed(1)}\xB0`,
        c.message
      );
    }
    if (hasErrors()) return stop();
    const palettes = naming.build();
    for (const h of hueOnlyShifts(naming, palettes)) {
      add(
        "hue_only_shift",
        "Primitives",
        `Color/${h.palette}`,
        themeModes[h.theme],
        `a step within ${SHIFT_NOTICE_DISTANCE} of ${h.hex}`,
        `step ${h.step} ${h.stepHex}`,
        `Only the hue of ${h.label} (${h.hex}) is used. Its palette is closer to ${h.stepHex} (step ${h.step}).`
      );
    }
    for (const p of [...palettes, ...naming.neutralBuilt]) {
      for (const f of [...p.errors, ...p.warnings]) {
        const token = f.step !== void 0 ? `Color/${p.name}/${f.step}` : `Color/${p.name}`;
        if (f.check === "gamut_clamp") {
          add(f.check, "Primitives", token, "Default", "inside sRGB", "chroma reduced", f.message);
        } else {
          add(f.check, "Primitives", token, "Default", (_j = f.expected) != null ? _j : "", (_k = f.actual) != null ? _k : "", f.message);
        }
      }
    }
    if (hasErrors()) return stop();
    const vars = [];
    const primMode = spec.collections.Primitives.modes[0];
    const baseModes = spec.collections.Appearance.modes.filter((m) => includeDark || m !== "Dark");
    const appModes = [...baseModes, ...extraNames];
    const everyTheme = (v) => Object.fromEntries(themeModes.map((m) => [m, v]));
    const prim = (name, type, value, scopes = []) => {
      vars.push({ collection: "Primitives", name, type, scopes, values: { [primMode]: value } });
    };
    for (const [name, hex] of Object.entries(spec.primitives.baseColors)) prim(name, "COLOR", hex);
    const gray = spec.primitives.neutralPalette;
    const usesGray = [...naming.neutralNaming.assignments, ...naming.assignments].some((a) => a.palette === gray.name);
    if (usesGray) for (const step of spec.primitives.steps) prim(`Color/${gray.name}/${step}`, "COLOR", gray.steps[String(step)]);
    for (const p of [...naming.neutralBuilt, ...palettes]) {
      for (const step of spec.primitives.steps) prim(`Color/${p.name}/${step}`, "COLOR", p.steps[step].hex);
    }
    for (const v of spec.primitives.sizes) prim(sizeName(v), "FLOAT", v);
    const families = [.../* @__PURE__ */ new Set([...themes.map((t) => t.fontFamily.trim()), ...themes.map(titleFamilyOf)])];
    for (const f of families) prim(`Typography/Font-family/${f}`, "STRING", f);
    const usedWeights = [.../* @__PURE__ */ new Set([...textWeights.weights.flat(), ...titleWeights.weights.flat()])];
    for (const w of usedWeights) prim(`Typography/Font-weight/${w}`, "STRING", w);
    for (const o of spec.primitives.opacities) prim(`Opacity/${o}`, "FLOAT", o, ["OPACITY"]);
    const paletteFor = (role, i) => role === "neutral" ? naming.neutralNameOf(i) : naming.paletteOf(i, role);
    const theme = (name, type, values, scopes = [], alpha = false) => {
      vars.push(__spreadValues({ collection: "Theme", name, type, scopes, values }, alpha ? { alpha } : {}));
    };
    const exp = spec.theme.colorExpansion;
    const neutralExtra = (name) => theme(name, "COLOR", everyTheme({ alias: exp.neutralExtras[name] }));
    for (const role of [...Object.keys(spec.theme.colorRoles), ...customRoles]) {
      if (inactiveRoles.includes(role)) continue;
      if (role === "neutral") neutralExtra("color/neutral/black");
      for (const step of exp.steps) {
        const name = exp.pattern.replace("{role}", role).replace("{step}", String(step));
        theme(name, "COLOR", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Color/${paletteFor(role, i)}/${step}` }])));
      }
      if (role === "neutral") neutralExtra("color/neutral/white");
    }
    const al = spec.theme.alpha;
    const customAlpha = customRoles.flatMap((role) => al.opacities.map((o) => ({
      name: al.coloredNamePattern.replace("{role}", role).replace("{NN}", String(o).padStart(2, "0")),
      role,
      opacity: o
    })));
    for (const t of [...al.tokens, ...customAlpha]) {
      if (t.role && inactiveRoles.includes(t.role)) continue;
      const values = Object.fromEntries(themeModes.map((m, i) => {
        var _a2;
        return [
          m,
          {
            alias: (_a2 = t.colorSource) != null ? _a2 : `Color/${paletteFor(t.role, i)}/${spec.theme.alpha.coloredSourceStep}`,
            opacityAlias: `Opacity/${t.opacity}`
          }
        ];
      }));
      theme(t.name, "COLOR", values, [], true);
    }
    for (const [name, src] of Object.entries(spec.theme.typography)) {
      if (src === "input:fontFamilies") {
        theme(name, "STRING", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Typography/Font-family/${themes[i].fontFamily.trim()}` }])));
      } else if (src === "input:titleFontFamilies") {
        theme(name, "STRING", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Typography/Font-family/${titleFamilyOf(themes[i])}` }])));
      } else if (src === "input:titleFontWeights") {
        theme(name, "STRING", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Typography/Font-weight/${titleWeights.styleFor(titleWeightOf(themes[i]), i)}` }])));
      } else if (src.startsWith("auto:")) {
        const [kind, slot] = src.slice("auto:".length).split(".");
        const chosen = kind === "title" ? titleWeights : textWeights;
        if (!chosen.created.includes(slot)) continue;
        theme(name, "STRING", Object.fromEntries(themeModes.map((m, i) => [m, { alias: `Typography/Font-weight/${chosen.styleFor(slot, i)}` }])));
      }
    }
    for (const [category, group] of Object.entries(spec.theme.size)) {
      for (const [variant, target] of Object.entries(group.values)) {
        theme(`size/${category}/${variant}`, "FLOAT", everyTheme({ alias: target }), [group.scope]);
      }
    }
    const categories = Object.keys(spec.appearance.scopesByCategory).sort((a, b) => b.length - a.length);
    const scopesFor = (name) => {
      const rest = name.replace(/^color\//, "");
      const cat = categories.find((c) => rest.startsWith(c + "/"));
      return cat ? spec.appearance.scopesByCategory[cat] : [];
    };
    const usesInactiveRole = (name) => {
      const map = spec.appearance.tokens[name];
      return inactiveRoles.some((r) => name.split("/")[2] === r || Object.values(map).some((target) => target.startsWith(`color/${r}/`)));
    };
    const appMaps = /* @__PURE__ */ new Map();
    for (const name of Object.keys(spec.appearance.tokens)) {
      if (!usesInactiveRole(name)) appMaps.set(name, spec.appearance.tokens[name]);
    }
    for (const role of customRoles) {
      for (const [tpl, map] of Object.entries(spec.appearance.customRoles.tokens)) {
        appMaps.set(tpl.replace("{role}", role), { Light: map.Light.replace("{role}", role), Dark: map.Dark.replace("{role}", role) });
      }
    }
    const appNames = [...appMaps.keys()];
    const modeBases = appearanceModes(spec, inputs);
    const fixedText = spec.appearance.textFill.fixedTokens;
    const baseTextFill = {
      Light: canvasStepOf((_l = inputs.lightTextFillStep) != null ? _l : spec.inputs.lightTextFillStep.default),
      Dark: canvasStepOf((_m = inputs.darkTextFillStep) != null ? _m : spec.inputs.darkTextFillStep.default)
    };
    const descriptions = new Map(Object.entries(spec.appearance.descriptions.tokens));
    for (const role of [...spec.appearance.statusPairings.roles, ...customRoles]) {
      for (const [name, words] of Object.entries(spec.appearance.descriptions.roleTokens)) {
        descriptions.set(name.replace("{role}", role), words.split("{role}").join(role));
      }
    }
    for (const name of appearanceOrder(spec, appNames)) {
      const map = appMaps.get(name);
      const values = {};
      const fixedBase = fixedText[name];
      for (const m of modeBases) {
        values[m.name] = {
          alias: fixedBase ? `color/neutral/${baseTextFill[fixedBase]}` : appearanceValueFor(spec, name, map[m.base], m, customRoles)
        };
      }
      vars.push({ collection: "Appearance", name, type: "COLOR", scopes: scopesFor(name), values, description: descriptions.get(name) });
    }
    const cs = spec.colorScheme;
    const appearanceVar = new Map(vars.filter((v) => v.collection === "Appearance").map((v) => [v.name, v]));
    const slotRole = (r) => r in cs.slots ? customRoles[cs.slots[r]] : r;
    const fill = (text2) => text2.replace(/\{(secondary|tertiary)\}/g, (slot) => {
      var _a2;
      return (_a2 = slotRole(slot)) != null ? _a2 : slot;
    });
    for (const t of cs.tokens) {
      if (t.role) {
        const role = slotRole(t.role);
        if (!role || inactiveRoles.includes(role)) continue;
      }
      const values = {};
      if (t.sameAs) {
        const source = appearanceVar.get(fill(t.sameAs));
        if (!source) continue;
        for (const m of modeBases) values[m.name] = source.values[m.name];
      } else {
        for (const m of modeBases) {
          const own = fill(t[m.base]);
          values[m.name] = { alias: t.followsDarkCanvas && m.base === "Dark" ? limitDarkShift(shiftWithDarkCanvas(spec, own, m.canvasStep), cs.followsDarkCanvasLimit) : own };
        }
      }
      vars.push({ collection: "ColorScheme", name: t.name, type: "COLOR", scopes: cs.scopesByKind[t.kind], values, description: t.description });
    }
    const collections = [
      { name: "Primitives", modes: [primMode] },
      { name: "Theme", modes: themeModes },
      { name: "Appearance", modes: appModes },
      { name: "ColorScheme", modes: appModes }
    ];
    const byName = {
      Primitives: /* @__PURE__ */ new Map(),
      Theme: /* @__PURE__ */ new Map(),
      Appearance: /* @__PURE__ */ new Map(),
      ColorScheme: /* @__PURE__ */ new Map()
    };
    for (const v of vars) {
      if (byName[v.collection].has(v.name)) {
        add("duplicate_name", v.collection, v.name, "", "unique name", v.name, "This name is used more than once.");
      }
      byName[v.collection].set(v.name, v);
      if (!followsGrammar(v)) {
        add("naming_grammar", v.collection, v.name, "", "naming pattern of the spec", v.name, "This name breaks the naming rules.");
      }
    }
    const targetOf = {
      Primitives: null,
      Theme: "Primitives",
      Appearance: "Theme",
      ColorScheme: "Theme"
    };
    for (const v of vars) {
      const modes = collections.find((c) => c.name === v.collection).modes;
      for (const m of modes) {
        const val = v.values[m];
        if (val === void 0) {
          add("missing_mandatory_token", v.collection, v.name, m, "a value", "none", `No value in mode ${m}.`);
          continue;
        }
        if (!isAlias(val)) continue;
        const target = targetOf[v.collection];
        if (!target || !byName[target].has(val.alias)) {
          add(
            "unresolved_reference",
            v.collection,
            v.name,
            m,
            `${target != null ? target : "no alias"}: ${val.alias}`,
            "not found",
            `Cannot resolve ${val.alias}.`
          );
        }
        if (val.opacityAlias !== void 0 && !byName.Primitives.has(val.opacityAlias)) {
          add(
            "unresolved_reference",
            v.collection,
            v.name,
            m,
            `Primitives: ${val.opacityAlias}`,
            "not found",
            `Cannot resolve ${val.opacityAlias}.`
          );
        }
      }
    }
    for (const name of appNames) {
      if (!byName.Appearance.has(name)) {
        add("missing_mandatory_token", "Appearance", name, "", "present", "missing", "Mandatory Appearance token is missing.");
      }
    }
    if (hasErrors()) return stop();
    const alphaDependent = spec.appearance.alphaDependentTokens;
    const resolveAppearance = (name, themeIdx, appMode) => {
      if (alphaDependent.includes(name)) return null;
      const a = byName.Appearance.get(name).values[appMode];
      const t = byName.Theme.get(a.alias);
      if (t.alpha) return null;
      return resolveTheme(t, themeIdx);
    };
    const resolveScheme = (v, themeIdx, mode) => {
      const t = byName.Theme.get(v.values[mode].alias);
      return t.alpha ? null : resolveTheme(t, themeIdx);
    };
    const resolveTheme = (t, themeIdx) => {
      const p = t.values[themeModes[themeIdx]];
      return byName.Primitives.get(p.alias).values[primMode];
    };
    const contrastByToken = /* @__PURE__ */ new Map();
    const modeLabel = (i, m) => n === 1 ? m : `${themeModes[i]} / ${m}`;
    const checkPair = (fg, bg, minimum2, check, i, m) => {
      if (!byName.Appearance.has(fg) || !byName.Appearance.has(bg)) return;
      const fgHex = resolveAppearance(fg, i, m);
      const bgHex = resolveAppearance(bg, i, m);
      if (!fgHex || !bgHex) return;
      const ratio = contrast(fgHex, bgHex);
      const rounded = Math.round(ratio * 100) / 100;
      const key = `${fg}|${m}`;
      if (!contrastByToken.has(key)) contrastByToken.set(key, []);
      contrastByToken.get(key).push({ against: bg, theme: themeModes[i], minimum: minimum2, ratio: rounded, pass: ratio >= minimum2 });
      if (ratio < minimum2) {
        add(check, "Appearance", fg, modeLabel(i, m), `>= ${minimum2}`, rounded, `Minimum contrast not met against ${bg}.`);
      }
    };
    const contrastPairs = [
      ...spec.appearance.contrastRequired,
      ...customRoles.flatMap((role) => spec.appearance.customRoles.contrastRequired.map((p) => __spreadProps(__spreadValues({}, p), {
        text: p.text.replace("{role}", role),
        background: p.background.replace("{role}", role)
      })))
    ];
    for (let i = 0; i < n; i++) {
      for (const m of appModes) {
        for (const pair of contrastPairs) {
          checkPair(pair.text, pair.background, pair.minimum, (_n = pair.check) != null ? _n : "contrast_minimum", i, m);
        }
        const sp = spec.appearance.statusPairings;
        for (const role of [...sp.roles.filter((r) => !inactiveRoles.includes(r)), ...customRoles]) {
          for (const bgName of sp.backgrounds) {
            const bg = `color/bg/${role}/${bgName}`;
            checkPair(`color/text/${role}/default`, bg, sp["text"], "status_pairing", i, m);
            checkPair(`color/icon/${role}`, bg, sp["icon"], "status_pairing", i, m);
          }
          for (const [bgName, minimum2] of Object.entries(sp.textStrong)) {
            checkPair(`color/text/${role}/strong`, `color/bg/${role}/${bgName}`, minimum2, "status_pairing", i, m);
          }
        }
      }
    }
    for (let i = 0; i < n; i++) {
      for (const m of appModes) {
        for (const pair of spec.colorScheme.contrastRequired) {
          const fg = byName.ColorScheme.get(pair.text);
          const bg = byName.ColorScheme.get(pair.background);
          if (!fg || !bg) continue;
          const fgHex = resolveScheme(fg, i, m);
          const bgHex = resolveScheme(bg, i, m);
          if (!fgHex || !bgHex) continue;
          const ratio = contrast(fgHex, bgHex);
          const rounded = Math.round(ratio * 100) / 100;
          const key = `${pair.text}|${m}`;
          if (!contrastByToken.has(key)) contrastByToken.set(key, []);
          contrastByToken.get(key).push({ against: pair.background, theme: themeModes[i], minimum: pair.minimum, ratio: rounded, pass: ratio >= pair.minimum });
          if (ratio < pair.minimum) {
            add(
              "contrast_minimum",
              "ColorScheme",
              pair.text,
              modeLabel(i, m),
              `>= ${pair.minimum}`,
              rounded,
              `Minimum contrast not met against ${pair.background}.`
            );
          }
        }
      }
    }
    if (hasErrors()) return stop();
    const manifest = [];
    for (const v of vars) {
      for (const [mode, value] of Object.entries(v.values)) {
        const entry = { collection: v.collection, name: v.name, type: v.type, value, scopes: v.scopes, mode };
        if (v.type === "COLOR" && !v.alpha) {
          if (v.collection === "Primitives") entry.resolved_hex = value;
          if (v.collection === "Theme") entry.resolved_hex = resolveTheme(v, themeModes.indexOf(mode));
          if (v.collection === "Appearance" || v.collection === "ColorScheme") {
            const perTheme = themeModes.map((_, i) => v.collection === "Appearance" ? resolveAppearance(v.name, i, mode) : resolveScheme(v, i, mode));
            if (perTheme.every((h) => h !== null)) {
              entry.resolved_hex = n === 1 ? perTheme[0] : Object.fromEntries(themeModes.map((t, i) => [t, perTheme[i]]));
            }
          }
        }
        const c = contrastByToken.get(`${v.name}|${mode}`);
        if (c) entry.contrast = c;
        manifest.push(entry);
      }
    }
    const written = (collection) => !skipped.includes(collection);
    return {
      ok: true,
      collections: collections.filter((c) => written(c.name)),
      variables: vars.filter((v) => written(v.collection)),
      report,
      manifest: manifest.filter((e) => written(e.collection)),
      palettes: [...naming.neutralNaming.palettes, ...naming.palettes]
    };
  }
  function appearanceOrder(spec, names) {
    const { categories, emphasis } = spec.appearance.order;
    const specNames = Object.keys(spec.appearance.tokens);
    const reference = [...specNames, ...names.filter((n) => !specNames.includes(n))];
    const pos = new Map(reference.map((n, i) => [n, i]));
    const up = (n) => n.split("/").slice(0, -1).join("/");
    const subGroupOf = (n) => {
      if (n.split("/").length <= 3) return n;
      return pos.has(up(n)) ? subGroupOf(up(n)) : up(n);
    };
    const firstOfSubGroup = /* @__PURE__ */ new Map();
    for (const n of reference) if (!firstOfSubGroup.has(subGroupOf(n))) firstOfSubGroup.set(subGroupOf(n), pos.get(n));
    const rank = (list, x) => list.includes(x) ? list.indexOf(x) : list.length;
    const key = (n) => {
      const parts = n.split("/");
      const own = subGroupOf(n) === n ? -1 : rank(emphasis, parts[parts.length - 1]);
      return [rank(categories, parts[1]), firstOfSubGroup.get(subGroupOf(n)), own, pos.get(n)];
    };
    const keys = new Map(names.map((n) => [n, key(n)]));
    return [...names].sort((a, b) => {
      const ka = keys.get(a), kb = keys.get(b);
      for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
      return 0;
    });
  }
  function appearanceRenames(spec, customRoles, namesInFile) {
    const rule = spec.appearance.renamedTokens;
    const all = __spreadValues({}, rule.tokens);
    for (const role of customRoles) {
      for (const [from, to] of Object.entries(rule.customRoleTokens)) all[from.replace("{role}", role)] = to.replace("{role}", role);
    }
    const inFile = new Set(namesInFile);
    return Object.fromEntries(Object.entries(all).filter(([from, to]) => inFile.has(from) && !inFile.has(to)));
  }
  function themeRenames(spec, namesInFile) {
    const inFile = new Set(namesInFile);
    return Object.fromEntries(Object.entries(spec.theme.renamedTokens.tokens).filter(([from, to]) => inFile.has(from) && !inFile.has(to)));
  }
  function themeModeNames(spec, n, names = []) {
    const t = spec.collections.Theme;
    const wanted = Array.from({ length: n }, (_, i) => names[i]);
    return fillDefaultNames(wanted, (i) => i === 0 ? t.firstModeName : t.customModeName);
  }
  function extraAppearanceNames(spec, extras) {
    return fillDefaultNames(extras.map((a) => a == null ? void 0 : a.name), () => spec.inputs.extraAppearances.defaultName);
  }
  function fillDefaultNames(names, defaultOf) {
    const used = new Set(names.map((x) => x == null ? void 0 : x.trim()).filter(Boolean));
    return names.map((x, i) => {
      const typed = x == null ? void 0 : x.trim();
      if (typed) return typed;
      const base = defaultOf(i);
      let name = base;
      for (let k = 2; used.has(name); k++) name = `${base} ${k}`;
      used.add(name);
      return name;
    });
  }
  function followsGrammar(v) {
    const parts = v.name.split("/");
    if (parts.some((p) => p.length === 0 || p.trim() !== p)) return false;
    if (v.collection === "Primitives") return ["Color", "Size", "Typography", "Opacity"].includes(parts[0]);
    const lower = parts.every((p) => /^[a-z0-9-]+$/.test(p));
    if (v.collection === "Theme") return lower && ["color", "typography", "size"].includes(parts[0]);
    if (v.collection === "ColorScheme") return parts.length === 1 && /^[a-z][A-Za-z]*$/.test(parts[0]);
    return lower && parts[0] === "color" && ["elevation", "bg", "text", "border", "icon"].includes(parts[1]);
  }

  // src/previews.ts
  var alphaHex = (percent) => Math.round(percent / 100 * 255).toString(16).padStart(2, "0").toUpperCase();
  function appearancePreviews(spec, inputs, neutral, brand) {
    const black = spec.primitives.baseColors["Color/Black"];
    const white = spec.primitives.baseColors["Color/White"];
    const hexOf = (alias) => {
      const alpha = alias.match(/^color\/neutral\/alpha\/(black|white)\/a(\d+)$/);
      if (alpha) return (alpha[1] === "black" ? black : white) + alphaHex(Number(alpha[2]));
      if (alias === "color/neutral/black") return black;
      if (alias === "color/neutral/white") return white;
      const step = alias.match(/^color\/(neutral|brand)\/(\d+)$/);
      return step ? (step[1] === "neutral" ? neutral : brand)[step[2]] : "";
    };
    return appearanceModes(spec, inputs).map((mode) => {
      const color = (name) => hexOf(appearanceValueFor(spec, name, spec.appearance.tokens[name][mode.base], mode, []));
      return {
        canvas: color("color/bg/base"),
        input: color("color/bg/input"),
        border: color("color/border/default"),
        icon: color("color/icon/default"),
        text: color("color/text/default"),
        textBold: color("color/text/subtle"),
        brandBolder: color("color/text/brand/strong"),
        brandBold: color("color/text/brand/default"),
        softNeutral: color("color/bg/neutral/softest"),
        softBrand: color("color/bg/brand/softest")
      };
    });
  }
  var STAR_LIGHT_UP_TO = 300;
  var STAR_DARK_STEP = 600;
  function brandStar(anchor, hexes) {
    if (!(anchor in hexes)) return null;
    return anchor <= STAR_LIGHT_UP_TO ? { step: anchor, color: hexes[String(STAR_DARK_STEP)] } : { step: anchor };
  }

  // src/mistakes.ts
  function fontMistake(spec, family, fontStyles2) {
    if (!family) return "Choose a font.";
    if (standardWeights(spec, fontStyles2[family]).length > 0) return null;
    return `${family} is not installed on this computer. Install it, or choose another font.`;
  }
  function findMistakes(spec, inputs, fontStyles2, colorNames = ((_a) => (_a = inputs.customRoles) != null ? _a : [])()) {
    var _a2, _b, _c;
    const found = [];
    const rules = spec.inputs;
    const statusRoles = (_a2 = inputs.statusRoles) != null ? _a2 : rules.statusRoles.default;
    const customRoles = (_b = inputs.customRoles) != null ? _b : [];
    inputs.themes.forEach((t, theme) => {
      var _a3, _b2, _c2, _d, _e, _f;
      for (const role of ["brand", "neutral", ...statusRoles, ...customRoles]) {
        const color = customRoles.includes(role) ? (_a3 = t.custom) == null ? void 0 : _a3[role] : t[role];
        const hex = (_c2 = (_b2 = color == null ? void 0 : color.hex) == null ? void 0 : _b2.trim().toUpperCase()) != null ? _c2 : "";
        if (!hex && role === "neutral") continue;
        if (!hex) found.push({ field: "color", theme, role, text: "This color is empty. Type a HEX value, such as #48A13F." });
        else if (validateHex(hex).length > 0) found.push({ field: "color", theme, role, text: "This is not a color. Type a HEX value, such as #48A13F." });
      }
      const font = fontMistake(spec, (_e = (_d = t.fontFamily) == null ? void 0 : _d.trim()) != null ? _e : "", fontStyles2);
      if (font) found.push({ field: "font", theme, text: font });
      const title = ((_f = t.titleFontFamily) == null ? void 0 : _f.trim()) ? fontMistake(spec, t.titleFontFamily.trim(), fontStyles2) : null;
      if (title) found.push({ field: "title font", theme, text: title });
    });
    const names = colorNames.map((n) => n.trim());
    names.forEach((name, i) => {
      const problem = nameProblem(names, i, rules.customRoles);
      if (!problem) return;
      const isColor = ["brand", "neutral", ...rules.statusRoles.allowed].includes(name);
      found.push({ field: "color name", role: customRoles[i], text: problem === "empty" ? "Give this color a name." : problem === "characters" ? "A color name can only have lowercase letters, numbers and single hyphens." : problem === "reserved" && !isColor ? `\u201C${name}\u201D is already used by other tokens. Choose a different name.` : `\u201C${name}\u201D is already the name of another color. Choose a different one.` });
    });
    const themeNames = themeModeNames(spec, inputs.themes.length, inputs.themeNames);
    themeNames.forEach((name, theme) => {
      const problem = nameProblem(themeNames, theme, rules.themeNames);
      if (problem) found.push({ field: "theme name", theme, text: problem === "characters" ? "A theme name can only have letters, numbers and single spaces. Press Rename to change it." : `\u201C${name}\u201D is already the name of another theme. Press Rename to change it.` });
    });
    const modeNames = extraAppearanceNames(spec, (_c = inputs.extraAppearances) != null ? _c : []);
    modeNames.forEach((name, mode) => {
      const problem = nameProblem(modeNames, mode, rules.extraAppearances);
      if (problem) found.push({ field: "color mode name", mode, text: problem === "characters" ? "A color mode name can only have letters, numbers and single spaces." : name === "Dark" && inputs.includeDark === false ? "\u201CDark\u201D is kept for the Dark color mode. Choose a different name." : `\u201C${name}\u201D is already the name of another color mode.` });
    });
    return found;
  }

  // src/font-preview.ts
  function fontPreviewLines(spec, fonts, fontStyles2) {
    var _a;
    const line = (kind, styleName, text2, family2) => {
      var _a2;
      const row2 = spec.textStyles.groups.web.find((r) => r.name === styleName);
      const weights = standardWeights(spec, fontStyles2[family2]);
      return {
        kind,
        text: text2,
        family: family2,
        style: (_a2 = closestWeight(spec, weights, row2.weight === "default" ? fonts.titleWeight || spec.inputs.titleFontWeights.default : row2.weight)) != null ? _a2 : null,
        fontSize: row2.size,
        lineHeight: row2.lineHeight,
        letterSpacing: row2.letterSpacing
      };
    };
    const family = fonts.fontFamily.trim();
    return [
      line("title", "h4", spec.textStyles.tables.sample, ((_a = fonts.titleFontFamily) == null ? void 0 : _a.trim()) || family),
      line("text", "body/medium", spec.showcase.card.body.text, family)
    ];
  }

  // src/text-styles.ts
  var spacingUnit = (s) => typeof s === "string" ? { unit: "PERCENT", value: parseFloat(s) } : { unit: "PIXELS", value: s };
  var warning = (check, token, expected, actual, message) => ({ check, severity: "warning", collection: "Text styles", token, mode: "", expected, actual, message });
  function buildTextStyles(spec, plan, platforms = Object.keys(spec.textStyles.groups)) {
    var _a, _b;
    const ts = spec.textStyles;
    if (platforms.length === 0) return { styles: [], report: [] };
    const inCollection = (collection) => new Map(plan.variables.filter((v) => v.collection === collection).map((v) => [v.name, v]));
    const themeVariables = inCollection("Theme");
    const primitives = inCollection("Primitives");
    const kindOf = (row2) => row2.font === "title" ? "title" : "text";
    const familyTokenOf = (kind) => kind === "title" ? ts.titleFamilyToken : ts.familyToken;
    const tokenOf = (kind, weight) => (kind === "title" ? ts.titleWeightToken : ts.weightToken).replace("{weight}", weight);
    const themeModes = (_b = (_a = plan.collections.find((c) => c.name === "Theme")) == null ? void 0 : _a.modes) != null ? _b : [];
    const textOf = (token, mode) => {
      const alias = themeVariables.get(token).values[mode].alias;
      return Object.values(primitives.get(alias).values)[0];
    };
    if (!themeVariables.has(ts.familyToken)) return { styles: [], report: [] };
    const styles = [];
    const report = [];
    for (const [group, rows] of Object.entries(ts.groups)) {
      if (!platforms.includes(group)) continue;
      let sameAsNormal = 0;
      for (const row2 of rows) {
        const kind = kindOf(row2);
        const define = (name, letterSpacing, asked) => {
          var _a2;
          const weight = [asked, ...(_a2 = ts.weightFallback[asked]) != null ? _a2 : []].find((w) => themeVariables.has(tokenOf(kind, w)));
          const weightToken = tokenOf(kind, weight);
          const familyToken = familyTokenOf(kind);
          styles.push({
            name,
            fontSize: row2.size,
            lineHeight: row2.lineHeight,
            letterSpacing,
            familyToken,
            weightToken,
            fonts: themeModes.map((m) => ({ family: textOf(familyToken, m), style: textOf(weightToken, m) }))
          });
          return weight;
        };
        const full = `${group}/${row2.name}`;
        const normal = define(full, row2.letterSpacing, row2.weight);
        if (!row2.emphasized) continue;
        const emphasized = define(full + ts.emphasizedSuffix, row2.emphasized.letterSpacing, row2.emphasized.weight);
        if (emphasized === normal && kindOf(row2) === "text") sameAsNormal++;
      }
      if (sameAsNormal > 0) {
        report.push(warning(
          "text_style_emphasis",
          group,
          "emphasized variants heavier than their normal style",
          `${sameAsNormal} the same`,
          `${sameAsNormal} emphasized text style(s) in ${group} look the same as their normal style, because the font does not have every weight.`
        ));
      }
    }
    return { styles, report };
  }
  function findOrphanTextStyles(spec, namesInFile) {
    const ts = spec.textStyles;
    const groups = Object.entries(ts.groups);
    const made = new Set(groups.flatMap(([group, rows]) => rows.flatMap((r) => [
      `${group}/${r.name}`,
      ...r.emphasized ? [`${group}/${r.name}${ts.emphasizedSuffix}`] : []
    ])));
    return namesInFile.filter((name) => groups.some(([g]) => name.startsWith(`${g}/`)) && !made.has(name)).map((name) => warning(
      "orphan_text_style",
      name,
      "made by the plugin",
      "not made by the plugin",
      "This text style is not one the plugin makes. It was left untouched; the plugin never deletes text styles."
    ));
  }
  var shortNumber = (n) => String(Math.round(n * 100) / 100);
  function buildTextStyleTables(spec, live) {
    const ts = spec.textStyles;
    const byName = new Map(live.map((s) => [s.name, s]));
    const tables = [];
    for (const [group, rows] of Object.entries(ts.groups)) {
      const sections = [];
      for (const row2 of rows) {
        const part = row2.name.includes("/") ? row2.name.split("/")[0] : row2.tableSection;
        const sectionName = part ? `${group}/${part}` : group;
        const found = [`${group}/${row2.name}`, `${group}/${row2.name}${ts.emphasizedSuffix}`].map((name) => byName.get(name)).filter((s) => !!s);
        if (found.length === 0) continue;
        let section = sections.find((x) => x.name === sectionName);
        if (!section) sections.push(section = { name: sectionName, rows: [] });
        section.rows.push(...found);
      }
      const count = sections.reduce((n, x) => n + x.rows.length, 0);
      if (count > 0) tables.push({ group, count, description: ts.tables.descriptions[group], sections });
    }
    return tables;
  }

  // src/font-preview-figma.ts
  var temporary = /* @__PURE__ */ new Set();
  figma.on("close", () => {
    for (const node of temporary) node.remove();
  });
  var drawn = /* @__PURE__ */ new Map();
  async function drawFontPreview(line) {
    if (!line.style) return null;
    const fontName = { family: line.family, style: line.style };
    const key = JSON.stringify(line);
    const known = drawn.get(key);
    if (known) return known;
    try {
      await figma.loadFontAsync(fontName);
    } catch (e) {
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

  // src/saved-inputs.ts
  function fileHasTokens(collectionOfEachVariable) {
    return collectionOfEachVariable.some(isTokenCollection);
  }
  function readSavedInputs(text2) {
    try {
      return text2 ? JSON.parse(text2) : null;
    } catch (e) {
      return null;
    }
  }
  function inputsToShow(hasTokens, fileInputs, olderInputs) {
    var _a;
    if (!hasTokens) return null;
    return (_a = fileInputs != null ? fileInputs : olderInputs) != null ? _a : null;
  }

  // src/window-size.ts
  var WINDOW_SIZE = {
    defaultWidth: 1280,
    // the width of the design
    defaultHeight: 880,
    minWidth: 680,
    maxWidth: 1280,
    minHeight: 480,
    // A window taller than the screen would hide the resize handle in its corner.
    maxHeight: 1200
  };
  var keepInside = (value, min, max, fallback) => typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
  function clampWindowSize(width, height) {
    const s = WINDOW_SIZE;
    return {
      width: keepInside(width, s.minWidth, s.maxWidth, s.defaultWidth),
      height: keepInside(height, s.minHeight, s.maxHeight, s.defaultHeight)
    };
  }

  // src/tables.ts
  var WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
  function countWord(n) {
    var _a;
    return (_a = WORDS[n]) != null ? _a : String(n);
  }
  function listOf(items) {
    var _a;
    return items.length <= 1 ? (_a = items[0]) != null ? _a : "" : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
  }
  function isDarkContext(spec, byKey, themeMode, appMode) {
    const hex = canvasHex(spec, byKey, themeMode, appMode);
    if (hex) return relativeLuminance(hex) < 0.18;
    return appMode === "Dark";
  }
  function canvasHex(spec, byKey, themeMode, appMode) {
    let name = spec.appearance.contrastCanvas;
    for (let link = 0; link < 8; link++) {
      const appearance = byKey.get(`Appearance|${name}`);
      const theme = byKey.get(`Theme|${name}`);
      const primitive = byKey.get(`Primitives|${name}`);
      const value = appearance ? appearance.values[appMode] : theme ? theme.values[themeMode] : primitive ? Object.values(primitive.values)[0] : void 0;
      if (typeof value === "string") return isValidHex(value) ? value : null;
      if (!value || typeof value !== "object") return null;
      name = value.alias;
    }
    return null;
  }
  function parentPath(name) {
    const parts = name.split("/");
    return parts.length > 1 ? parts.slice(0, -1).join("/") : name;
  }
  function firstTwo(name) {
    return name.split("/").slice(0, 2).join("/");
  }
  function groupBy(vars, key, row2) {
    const groups = [];
    for (const v of vars) {
      const k = key(v);
      let g = groups.find((x) => x.name === k);
      if (!g) groups.push(g = { name: k, rows: [] });
      g.rows.push(row2(v));
    }
    return groups;
  }
  var aliasOf = (v, mode) => {
    const val = v.values[mode];
    return typeof val === "object" ? val.alias : void 0;
  };
  var opacityAliasOf = (v, mode) => {
    const val = v.values[mode];
    return typeof val === "object" ? val.opacityAlias : void 0;
  };
  function buildTables(spec, source) {
    var _a;
    const has = (c) => source.collections.some((x) => x.name === c);
    const modesOf = (c) => {
      var _a2, _b;
      return (_b = (_a2 = source.collections.find((x) => x.name === c)) == null ? void 0 : _a2.modes) != null ? _b : [];
    };
    const colors = (c) => source.variables.filter((v) => v.collection === c && v.type === "COLOR");
    const prim = colors("Primitives");
    const primMode = modesOf("Primitives")[0];
    const ramps = new Set(prim.map((v) => v.name.split("/")).filter((p) => p.length === 3).map((p) => p[1])).size;
    const primitives = {
      collection: "Primitives",
      count: prim.length,
      description: "The source palettes. Absolute color values before semantic meaning.",
      modesLabel: "EXPLICIT MODE",
      modes: primMode,
      notation: "HEX",
      info: `${ramps} tonal ramps \xD7 ${spec.primitives.steps.length} steps, plus Black and White. Token names retain their source capitalization. Swatches are bound to the original Primitives variables in ${primMode} mode.`,
      nameHeader: "FULL TOKEN NAME",
      columns: ["VALUE", "HEX"],
      groups: groupBy(prim, (v) => parentPath(v.name), (v) => ({ name: v.name, cells: [{ dark: false }] }))
    };
    const themeModes = modesOf("Theme");
    const many = themeModes.length > 1;
    const theme = {
      collection: "Theme",
      count: colors("Theme").length,
      description: themeModes.length === 2 ? "Semantic palettes, compared side by side across both themes." : many ? `Semantic palettes, compared side by side across all ${themeModes.length} themes.` : "Semantic palettes, each role resolved to its Primitive.",
      modesLabel: many ? "EXPLICIT MODES" : "EXPLICIT MODE",
      modes: themeModes.join(" / "),
      notation: "Primitive color token, primitive opacity token (optional)",
      info: (many ? `Each row is one source variable. The ${countWord(themeModes.length).toLowerCase()} columns resolve that same variable in ${listOf(themeModes)}. ` : `Each row is one source variable, resolved in ${(_a = themeModes[0]) != null ? _a : "the first theme"}. `) + "Arrows show exact alias targets; literal alpha colors retain their source opacity. Swatches sit on a light neutral substrate.",
      nameHeader: "TOKEN NAME AND DESCRIPTION",
      columns: themeModes.map((m) => m.toUpperCase()),
      groups: groupBy(colors("Theme"), (v) => firstTwo(v.name), (v) => ({
        name: v.name,
        cells: themeModes.map((m) => ({
          themeMode: m,
          dark: false,
          ref: aliasOf(v, m),
          // Alpha tokens: the opacity link actually stored on the variable.
          opacityRef: opacityAliasOf(v, m)
        }))
      }))
    };
    const appModes = modesOf("Appearance");
    const contexts = themeModes.flatMap((t) => appModes.map((a) => ({ t, a })));
    const byKey = new Map(source.variables.map((v) => [`${v.collection}|${v.name}`, v]));
    const darkOf = new Map(contexts.map(({ t, a }) => [`${t}|${a}`, isDarkContext(spec, byKey, t, a)]));
    const appVars = appearanceOrder(spec, colors("Appearance").map((v) => v.name)).map((n) => byKey.get(`Appearance|${n}`));
    const appGroups = groupBy(appVars, (v) => firstTwo(v.name), (v) => ({
      name: v.name,
      cells: contexts.map(({ t, a }) => ({ themeMode: t, appMode: a, dark: darkOf.get(`${t}|${a}`), ref: aliasOf(v, a) }))
    }));
    const appearance = {
      collection: "Appearance",
      count: colors("Appearance").length,
      description: "Application roles across every theme and appearance combination.",
      modesLabel: "EXPLICIT MODES",
      modes: appModes.join(" / "),
      notation: "Theme color token",
      info: `${countWord(contexts.length)} contexts per token. Read each alias chain from Mode \u2192 Theme \u2192 Primitives; every value and bound swatch uses the same explicit theme and appearance. Identical values are repeated so no combination is implicit. Literal colors are labeled directly.`,
      nameHeader: "TOKEN NAME AND DESCRIPTION",
      columns: contexts.map(({ t, a }) => `${t} ${a}`.toUpperCase()),
      groups: appGroups
    };
    const csModes = modesOf("ColorScheme");
    const csContexts = themeModes.flatMap((t) => csModes.map((a) => ({ t, a })));
    const csSpec = spec.colorScheme.tokens;
    const rank = (name) => {
      const i = csSpec.findIndex((x) => x.name === name);
      return i < 0 ? csSpec.length : i;
    };
    const csVars = [...colors("ColorScheme")].sort((a, b) => rank(a.name) - rank(b.name));
    const colorScheme = {
      collection: "ColorScheme",
      count: csVars.length,
      description: "Material 3 color roles for Android (Jetpack Compose ColorScheme), across every theme and appearance.",
      modesLabel: "EXPLICIT MODES",
      modes: csModes.join(" / "),
      notation: "Theme color token",
      info: `${countWord(csContexts.length)} contexts per token. Names are the Compose names. Read each alias chain from Mode \u2192 Theme \u2192 Primitives; roles that match an Appearance token use the same Theme token in every mode.`,
      nameHeader: "TOKEN NAME AND DESCRIPTION",
      columns: csContexts.map(({ t, a }) => `${t} ${a}`.toUpperCase()),
      groups: groupBy(csVars, (v) => {
        var _a2, _b;
        return (_b = (_a2 = csSpec.find((x) => x.name === v.name)) == null ? void 0 : _a2.group) != null ? _b : "other";
      }, (v) => ({
        name: v.name,
        cells: csContexts.map(({ t, a }) => {
          var _a2;
          return {
            themeMode: t,
            appMode: a,
            dark: (_a2 = darkOf.get(`${t}|${a}`)) != null ? _a2 : isDarkContext(spec, byKey, t, a),
            ref: aliasOf(v, a)
          };
        })
      }))
    };
    return [primitives, theme, appearance, colorScheme].filter((t) => has(t.collection));
  }

  // src/export.ts
  var EXPORT_VERSION = 1;
  function exportName(name, options) {
    let parts = name.split("/");
    if (!options.keepColorPrefix && parts[0] === "color") parts = parts.slice(1);
    const words = parts.flatMap((p) => p.split("-")).filter(Boolean);
    const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
    switch (options.naming) {
      case "dot":
        return parts.join(".");
      case "pascal":
        return words.map(cap).join("");
      case "camel":
        return words.map((w, i) => i === 0 ? w : cap(w)).join("");
      case "kebab":
        return "--" + words.join("-");
    }
  }
  function tokenResolver(source) {
    const byName = (c) => new Map(source.variables.filter((v) => v.collection === c).map((v) => [v.name, v]));
    const prim = byName("Primitives");
    const theme = byName("Theme");
    const primValue = (name) => {
      var _a, _b;
      return Object.values((_b = (_a = prim.get(name)) == null ? void 0 : _a.values) != null ? _b : {})[0];
    };
    const primHex = (name) => {
      const value = primValue(name);
      return typeof value === "string" && /^#[0-9A-F]{6}([0-9A-F]{2})?$/i.test(value) ? value.toUpperCase() : null;
    };
    const valueHex = (value, linked) => {
      if (typeof value === "string") return value.toUpperCase();
      if (!value || typeof value !== "object") return null;
      const base = value.alias.startsWith("#") ? value.alias.toUpperCase() : linked(value.alias);
      if (!base || value.opacityAlias === void 0 && value.opacity === void 0) return base;
      const opacity = value.opacityAlias === void 0 ? value.opacity : primValue(value.opacityAlias);
      if (typeof opacity !== "number") return null;
      const own = base.length === 9 ? parseInt(base.slice(7), 16) / 255 : 1;
      const digits = Math.round(Math.min(100, Math.max(0, opacity)) / 100 * own * 255).toString(16).padStart(2, "0").toUpperCase();
      return base.slice(0, 7) + (digits === "FF" ? "" : digits);
    };
    return (value, themeMode) => valueHex(value, (name) => {
      var _a;
      return valueHex((_a = theme.get(name)) == null ? void 0 : _a.values[themeMode], primHex);
    });
  }
  function buildAppearanceExport(source, options) {
    const problems = [];
    const data = { version: EXPORT_VERSION, themes: {} };
    const modesOf = (c) => {
      var _a, _b;
      return (_b = (_a = source.collections.find((x) => x.name === c)) == null ? void 0 : _a.modes) != null ? _b : [];
    };
    const themeModes = modesOf("Theme");
    const appModes = modesOf("Appearance");
    if (appModes.length === 0) return { data, problems: ["There is no Appearance collection in this file. Generate tokens first."] };
    if (themeModes.length === 0) return { data, problems: ["There is no Theme collection in this file. Generate tokens first."] };
    const tokenHex = tokenResolver(source);
    const appearance = source.variables.filter((v) => v.collection === "Appearance" && v.type === "COLOR").sort((a, b) => exportName(a.name, options).localeCompare(exportName(b.name, options), "en"));
    const seen = /* @__PURE__ */ new Map();
    const exported = appearance.filter((v) => {
      const key = exportName(v.name, options);
      const other = seen.get(key);
      if (other) {
        problems.push(`${v.name} and ${other} both become "${key}". ${v.name} was left out.`);
        return false;
      }
      seen.set(key, v.name);
      return true;
    });
    for (const t of themeModes) {
      const appearances = {};
      for (const m of appModes) {
        const tokens = {};
        for (const v of exported) {
          const hex = tokenHex(v.values[m], t);
          if (hex) tokens[exportName(v.name, options)] = hex;
          else problems.push(`${v.name} (${t}, ${m}) could not be resolved to a color and was left out.`);
        }
        appearances[m] = tokens;
      }
      data.themes[t] = { appearances };
    }
    return { data, problems };
  }
  function exportFiles(data, split, prefix = "appearance-tokens") {
    if (split === "all") return [{ fileName: `${prefix}.json`, data }];
    const used = /* @__PURE__ */ new Set();
    return Object.entries(data.themes).map(([theme, content]) => {
      const slug = theme.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "theme";
      let fileName = `${prefix}-${slug}.json`;
      for (let n = 2; used.has(fileName); n++) fileName = `${prefix}-${slug}-${n}.json`;
      used.add(fileName);
      return { fileName, data: { version: data.version, themes: { [theme]: content } } };
    });
  }
  function buildColorSchemeExport(source) {
    var _a;
    const problems = [];
    const data = { version: EXPORT_VERSION, themes: {} };
    const dark = {};
    const modesOf = (c) => {
      var _a2, _b;
      return (_b = (_a2 = source.collections.find((x) => x.name === c)) == null ? void 0 : _a2.modes) != null ? _b : [];
    };
    const themeModes = modesOf("Theme");
    const modes = modesOf("ColorScheme");
    if (modes.length === 0) return { data, dark, problems: ["There is no ColorScheme collection in this file. Generate tokens first."] };
    if (themeModes.length === 0) return { data, dark, problems: ["There is no Theme collection in this file. Generate tokens first."] };
    const tokenHex = tokenResolver(source);
    const roles = source.variables.filter((v) => v.collection === "ColorScheme" && v.type === "COLOR");
    for (const t of themeModes) {
      const appearances = {};
      dark[t] = {};
      for (const m of modes) {
        const tokens = {};
        for (const v of roles) {
          const hex = tokenHex(v.values[m], t);
          if (hex) tokens[v.name] = hex;
          else problems.push(`${v.name} (${t}, ${m}) could not be resolved to a color and was left out.`);
        }
        appearances[m] = tokens;
        const surface = (_a = tokens.surface) == null ? void 0 : _a.slice(0, 7);
        dark[t][m] = surface && isValidHex(surface) ? relativeLuminance(surface) < 0.18 : m === "Dark";
      }
      data.themes[t] = { appearances };
    }
    return { data, dark, problems };
  }
  function kotlinWord(text2) {
    return text2.split(/[^A-Za-z0-9]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
  }
  function kotlinColor(hex) {
    const h = hex.replace("#", "").toUpperCase();
    return `Color(0x${h.length === 8 ? h.slice(6) + h.slice(0, 6) : "FF" + h})`;
  }
  var KOTLIN_PACKAGE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/;
  var DEFAULT_KOTLIN_PACKAGE = "com.example.ui.theme";
  function kotlinPackage(packageName, problems) {
    const pkg = packageName.trim();
    if (KOTLIN_PACKAGE.test(pkg)) return pkg;
    problems.push(`"${pkg}" is not a valid Kotlin package name, so ${DEFAULT_KOTLIN_PACKAGE} was used.`);
    return DEFAULT_KOTLIN_PACKAGE;
  }
  function uniqueKotlinFileNames(files) {
    const seen = /* @__PURE__ */ new Set();
    for (const f of files) {
      const base = f.fileName.replace(/\.kt$/, "");
      for (let n = 2; seen.has(f.fileName); n++) f.fileName = `${base}${n}.kt`;
      seen.add(f.fileName);
    }
  }
  function kotlinFiles(exp, split, packageName, knownRoles) {
    const problems = [];
    const pkg = kotlinPackage(packageName, problems);
    const unknown = /* @__PURE__ */ new Set();
    const usedNames = /* @__PURE__ */ new Set();
    const schemesOf = (theme) => Object.entries(exp.data.themes[theme].appearances).map(([mode, tokens]) => {
      var _a;
      const word = `${kotlinWord(theme)}${kotlinWord(mode)}`;
      const base = /^[A-Za-z]/.test(word) ? word : `Scheme${word}`;
      let name = `${base}ColorScheme`;
      for (let n = 2; usedNames.has(name); n++) name = `${base}${n}ColorScheme`;
      usedNames.add(name);
      const args = [];
      for (const [role, hex] of Object.entries(tokens)) {
        if (knownRoles.includes(role)) args.push(`    ${role} = ${kotlinColor(hex)},`);
        else unknown.add(role);
      }
      const fn = ((_a = exp.dark[theme]) == null ? void 0 : _a[mode]) ? "darkColorScheme" : "lightColorScheme";
      return `// ${theme}, ${mode}
val ${name} = ${fn}(
${args.join("\n")}
)
`;
    }).join("\n");
    const header = `// Generated by the Tokenseed Figma plugin from the ColorScheme variables. Do not edit by hand.
package ${pkg}

import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color

`;
    const themes = Object.keys(exp.data.themes);
    const files = split === "all" ? [{ fileName: "ColorSchemes.kt", text: header + themes.map(schemesOf).join("\n") }] : themes.map((t) => ({ fileName: `${kotlinWord(t) || "Theme"}ColorScheme.kt`, text: header + schemesOf(t) }));
    uniqueKotlinFileNames(files);
    for (const role of unknown) problems.push(`${role} is not a Compose ColorScheme role, so it was left out of the Kotlin file.`);
    return { files, problems };
  }
  var KOTLIN_KEYWORDS = /* @__PURE__ */ new Set([
    "as",
    "break",
    "class",
    "continue",
    "do",
    "else",
    "false",
    "for",
    "fun",
    "if",
    "in",
    "interface",
    "is",
    "null",
    "object",
    "package",
    "return",
    "super",
    "this",
    "throw",
    "true",
    "try",
    "typealias",
    "typeof",
    "val",
    "var",
    "when",
    "while"
  ]);
  var APPEARANCE_CLASS = "AppearanceColors";
  function appearanceKotlinFiles(data, split, packageName) {
    const problems = [];
    const pkg = kotlinPackage(packageName, problems);
    const themes = Object.keys(data.themes);
    const sets = themes.flatMap((t) => Object.values(data.themes[t].appearances).map((tokens) => Object.keys(tokens)));
    if (sets.length === 0) return { files: [], problems };
    const everyName = [...new Set(sets.flat())];
    const properties = everyName.filter((name) => {
      if (!/^[a-z][A-Za-z0-9]*$/.test(name) || KOTLIN_KEYWORDS.has(name)) {
        problems.push(`${name} is not a valid Kotlin property name, so it was left out of the Kotlin file.`);
        return false;
      }
      if (!sets.every((names) => names.includes(name))) {
        problems.push(`${name} is missing in at least one theme or appearance, so it was left out of the Kotlin file.`);
        return false;
      }
      return true;
    });
    if (properties.length === 0) {
      problems.push("No Appearance token can be written as a Kotlin property, so no Kotlin file was made.");
      return { files: [], problems };
    }
    const header = (imports) => `// Generated by the Tokenseed Figma plugin from the Appearance variables. Do not edit by hand.
package ${pkg}

${imports.map((i) => `import ${i}
`).join("")}
`;
    const classText = `// One Color per Appearance token. Each theme and appearance is a value of this class.
@Immutable
data class ${APPEARANCE_CLASS}(
${properties.map((p) => `    val ${p}: Color,`).join("\n")}
)
`;
    const usedNames = /* @__PURE__ */ new Set();
    const valuesOf = (theme) => Object.entries(data.themes[theme].appearances).map(([mode, tokens]) => {
      const word = `${kotlinWord(theme)}${kotlinWord(mode)}`;
      const base = /^[A-Za-z]/.test(word) ? word : `Theme${word}`;
      let name = `${base}${APPEARANCE_CLASS}`;
      for (let n = 2; usedNames.has(name); n++) name = `${base}${n}${APPEARANCE_CLASS}`;
      usedNames.add(name);
      return `// ${theme}, ${mode}
val ${name} = ${APPEARANCE_CLASS}(
${properties.map((p) => `    ${p} = ${kotlinColor(tokens[p])},`).join("\n")}
)
`;
    }).join("\n");
    const classImports = ["androidx.compose.runtime.Immutable", "androidx.compose.ui.graphics.Color"];
    const files = split === "all" ? [{ fileName: `${APPEARANCE_CLASS}.kt`, text: header(classImports) + classText + "\n" + themes.map(valuesOf).join("\n") }] : [
      { fileName: `${APPEARANCE_CLASS}.kt`, text: header(classImports) + classText },
      ...themes.map((t) => ({ fileName: `${kotlinWord(t) || "Theme"}${APPEARANCE_CLASS}.kt`, text: header(["androidx.compose.ui.graphics.Color"]) + valuesOf(t) }))
    ];
    uniqueKotlinFileNames(files);
    return { files, problems };
  }

  // src/color-maps.ts
  var MAP_WIDTH = 1872;
  var MAP_HEIGHT = 1272;
  var MAP_BACKGROUND = "surfaceContainer";
  function accentColumn(role, Role, x) {
    const on = `on${Role}`;
    const container = `${role}Container`;
    const onContainer = `on${Role}Container`;
    return [
      { role, labelRole: on, label: Role, x, y: 104, w: 392, h: 102 },
      { role: on, labelRole: role, label: `On ${Role}`, x, y: 206, w: 392, h: 80 },
      { role: container, labelRole: onContainer, label: `${Role} Container`, x, y: 294, w: 392, h: 102 },
      { role: onContainer, labelRole: on, label: `On ${Role} Container`, x, y: 396, w: 392, h: 80 }
    ];
  }
  function fixedColumn(role, Role, x) {
    const fixed = `${role}Fixed`;
    const onFixed = `on${Role}Fixed`;
    return [
      { role: fixed, labelRole: onFixed, label: `${Role}
Fixed`, x, y: 508, w: 196, h: 112 },
      { role: `${role}FixedDim`, labelRole: onFixed, label: `${Role}
Fixed Dim`, x: x + 196, y: 508, w: 196, h: 112 },
      { role: onFixed, labelRole: fixed, label: `On ${Role} Fixed`, x, y: 620, w: 392, h: 72 },
      { role: `on${Role}FixedVariant`, labelRole: fixed, label: `On ${Role} Fixed Variant`, x, y: 692, w: 392, h: 72 }
    ];
  }
  var MAP_BLOCKS = [
    ...accentColumn("primary", "Primary", 128),
    ...accentColumn("secondary", "Secondary", 528),
    ...accentColumn("tertiary", "Tertiary", 928),
    ...accentColumn("error", "Error", 1352),
    ...fixedColumn("primary", "Primary", 128),
    ...fixedColumn("secondary", "Secondary", 528),
    ...fixedColumn("tertiary", "Tertiary", 928),
    // Surfaces.
    { role: "surfaceDim", labelRole: "onSurface", label: "Surface Dim", x: 128, y: 796, w: 397.333, h: 130 },
    { role: "surface", labelRole: "onSurface", label: "Surface", x: 525.333, y: 796, w: 397.333, h: 130 },
    { role: "surfaceBright", labelRole: "onSurface", label: "Surface Bright", x: 922.667, y: 796, w: 397.333, h: 130 },
    { role: "surfaceContainerLowest", labelRole: "onSurface", label: "Surface\nContainer\nLowest", x: 128, y: 934, w: 238.4, h: 146 },
    { role: "surfaceContainerLow", labelRole: "onSurface", label: "Surface\nContainer Low", x: 366.4, y: 934, w: 238.4, h: 146 },
    { role: "surfaceContainer", labelRole: "onSurface", label: "Surface\nContainer", x: 604.8, y: 934, w: 238.4, h: 146 },
    { role: "surfaceContainerHigh", labelRole: "onSurface", label: "Surface\nContainer High", x: 843.2, y: 934, w: 238.4, h: 146 },
    { role: "surfaceContainerHighest", labelRole: "onSurface", label: "Surface\nContainer\nHighest", x: 1081.6, y: 934, w: 238.4, h: 146 },
    // Text and lines on surfaces.
    { role: "onSurface", labelRole: "inverseOnSurface", label: "On Surface", x: 128, y: 1088, w: 298, h: 80 },
    { role: "onSurfaceVariant", labelRole: "inverseOnSurface", label: "On Surface Variant", x: 426, y: 1088, w: 298, h: 80 },
    { role: "outline", labelRole: "inverseOnSurface", label: "Outline", x: 724, y: 1088, w: 298, h: 80 },
    { role: "outlineVariant", labelRole: "onSurface", label: "Outline Variant", x: 1022, y: 1088, w: 298, h: 80 },
    // The right column: surface variant, background, tint, inverse roles and the scrim.
    { role: "surfaceVariant", labelRole: "onSurface", label: "Surface Variant", x: 1352, y: 542, w: 392, h: 72 },
    { role: "background", labelRole: "onBackground", label: "Background", x: 1352, y: 622, w: 392, h: 72 },
    { role: "onBackground", labelRole: "background", label: "On Background", x: 1352, y: 694, w: 392, h: 72 },
    { role: "surfaceTint", labelRole: "inverseOnSurface", label: "Surface Tint", x: 1352, y: 774, w: 392, h: 72 },
    { role: "inverseSurface", labelRole: "inverseOnSurface", label: "Inverse Surface", x: 1352, y: 854, w: 392, h: 72 },
    { role: "inverseOnSurface", labelRole: "onSurface", label: "Inverse On Surface", x: 1352, y: 928, w: 392, h: 72 },
    { role: "inversePrimary", labelRole: "onPrimaryContainer", label: "Inverse Primary", x: 1352, y: 1008, w: 392, h: 72 },
    { role: "scrim", labelRole: "primaryFixed", label: "Scrim", x: 1352, y: 1088, w: 392, h: 80 }
  ];
  function buildColorMaps(source) {
    const modesOf = (c) => {
      var _a, _b;
      return (_b = (_a = source.collections.find((x) => x.name === c)) == null ? void 0 : _a.modes) != null ? _b : [];
    };
    const themes = modesOf("Theme");
    const roles = new Set(source.variables.filter((v) => v.collection === "ColorScheme" && v.type === "COLOR").map((v) => v.name));
    const blocks = MAP_BLOCKS.filter((b) => roles.has(b.role) && roles.has(b.labelRole));
    return themes.flatMap((themeMode) => modesOf("ColorScheme").map((appMode) => ({
      // With one theme the name is the design's; with more, it also says which theme it shows.
      name: themes.length > 1 ? `ColorScheme map - ${themeMode} ${appMode}` : `ColorScheme map - ${appMode}`,
      themeMode,
      appMode,
      blocks
    })));
  }

  // src/shared-figma.ts
  var errorText = (e) => e instanceof Error ? e.message : String(e);
  async function replaceDrawings(o, drawings) {
    var _a;
    let page = (_a = figma.root.children.find((p) => p.getPluginData(o.pageTag) === "1")) != null ? _a : figma.root.children.find((p) => p.name === o.page);
    if (!page) {
      page = figma.createPage();
      page.name = o.page;
    }
    page.setPluginData(o.pageTag, "1");
    await page.loadAsync();
    const old = page.children.filter((n) => n.getPluginData(o.drawingTag) !== "");
    let x = old.length ? Math.min(...old.map((n) => n.x)) : page.children.length ? Math.max(...page.children.map((n) => n.x + n.width)) + 200 : 0;
    const y = old.length ? Math.min(...old.map((n) => n.y)) : 0;
    const drawn2 = [];
    try {
      for (const draw of drawings) {
        const frame2 = await draw(page, (f) => drawn2.push(f));
        frame2.x = x;
        frame2.y = y;
        x += frame2.width + o.gap;
      }
    } catch (e) {
      for (const f of drawn2) if (!f.removed) f.remove();
      throw e;
    }
    for (const n of old) n.remove();
    return page.name;
  }
  function solid(hex, opacity) {
    return __spreadValues({ type: "SOLID", color: hexToRgb(hex) }, opacity !== void 0 ? { opacity } : {});
  }
  function hexToRgb(hex) {
    const [r, g, b] = hexToRgb255(hex);
    return { r: r / 255, g: g / 255, b: b / 255 };
  }
  function colorToHex(c, withAlpha) {
    const channels = [c.r, c.g, c.b, ...withAlpha ? [c.a] : []];
    return "#" + channels.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  function shadowEffect(l, vars) {
    const base = { color: { r: 0, g: 0, b: 0, a: 0.1 }, offset: { x: l.x, y: l.y }, radius: l.blur, spread: l.spread, visible: true, blendMode: "NORMAL" };
    const effect = l.type === "DROP_SHADOW" ? __spreadProps(__spreadValues({}, base), { type: "DROP_SHADOW", showShadowBehindNode: false }) : __spreadProps(__spreadValues({}, base), { type: "INNER_SHADOW" });
    return figma.variables.setBoundVariableForEffect(effect, "color", vars.get(l.color));
  }
  var C = {
    black: "#000000",
    white: "#FFFFFF",
    muted: "#6D6D6D",
    // metadata labels, descriptions, alias lines on Light cells
    mutedDark: "#757575",
    // alias lines on Dark cells
    legendText: "#6A6A6A",
    legendBg: "#F1F1F1",
    divider: "#A2A2A2",
    // used at 24% opacity
    checker: "#D9D9D9"
    // grey squares behind transparent swatches
  };
  function stack(parent, dir, o) {
    var _a;
    const fr = figma.createFrame();
    parent.appendChild(fr);
    fr.name = o.name;
    fr.layoutMode = dir;
    fr.primaryAxisSizingMode = "AUTO";
    fr.counterAxisSizingMode = "AUTO";
    if (o.gap) fr.itemSpacing = o.gap;
    const [t, r, b, l] = (_a = o.pad) != null ? _a : [0, 0, 0, 0];
    if (t) fr.paddingTop = t;
    if (r) fr.paddingRight = r;
    if (b) fr.paddingBottom = b;
    if (l) fr.paddingLeft = l;
    fr.fills = [];
    fr.clipsContent = false;
    return fr;
  }
  function fixedWidth(fr, width) {
    fr.resize(width, 1);
    fr.layoutSizingHorizontal = "FIXED";
    fr.layoutSizingVertical = "HUG";
  }
  function divider(fr, topToo) {
    fr.strokes = [solid(C.divider, 0.24)];
    fr.strokeAlign = "OUTSIDE";
    fr.strokeTopWeight = topToo ? 1 : 0;
    fr.strokeBottomWeight = 1;
    fr.strokeLeftWeight = 0;
    fr.strokeRightWeight = 0;
  }
  function text(parent, chars, font, size, lineHeight, color, width) {
    const t = figma.createText();
    parent.appendChild(t);
    t.fontName = font;
    t.fontSize = size;
    t.characters = chars;
    t.lineHeight = lineHeight === null ? { unit: "AUTO" } : { value: lineHeight, unit: "PIXELS" };
    t.fills = [solid(color)];
    if (width !== void 0) {
      t.resize(width, lineHeight != null ? lineHeight : size);
      t.textAutoResize = "HEIGHT";
    }
    return t;
  }
  async function loadFonts() {
    const pick = async (style) => {
      try {
        await figma.loadFontAsync({ family: "IBM Plex Sans", style });
        return { family: "IBM Plex Sans", style };
      } catch (e) {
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
      body: regular
      // descriptions and info text
    };
  }
  function fontLoader(problems) {
    const loads = /* @__PURE__ */ new Map();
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
  function textIn(byId, id, modeId) {
    var _a;
    const variable = id ? byId.get(id) : void 0;
    if (!variable) return null;
    const value = (_a = variable.valuesByMode[modeId]) != null ? _a : Object.values(variable.valuesByMode)[0];
    if (typeof value === "string") return value;
    return value && typeof value === "object" && "type" in value && value.type === "VARIABLE_ALIAS" ? textIn(byId, value.id, "") : null;
  }
  async function loadStyleFonts(names, styles, all, theme, problems) {
    var _a, _b, _c, _d;
    const load = fontLoader(problems);
    const byId = new Map(all.map((v) => [v.id, v]));
    for (const name of names) {
      const s = styles.get(name);
      if (!await load(s.fontName)) throw new Error(`The font of the text style ${name} is not available.`);
      for (const { modeId } of theme.modes) {
        const family = textIn(byId, (_b = (_a = s.boundVariables) == null ? void 0 : _a.fontFamily) == null ? void 0 : _b.id, modeId);
        const style = textIn(byId, (_d = (_c = s.boundVariables) == null ? void 0 : _c.fontStyle) == null ? void 0 : _d.id, modeId);
        if (family && style) await load({ family, style });
      }
    }
  }

  // src/tables-figma.ts
  var PAGE_NAME = "Color tokens";
  var PAGE_TAG = "color-tokens-page";
  var TABLE_TAG = "color-tokens-table";
  var TABLE_GAP = 120;
  var NAME_W = 320;
  var CELL_W = 320;
  var GAP = 40;
  var SIDE = 16;
  var ROW_H = 64;
  var PRIM_ROW_H = 48;
  var TILE = 40;
  var CHECK = 10;
  async function drawColorTables(tables, maps = []) {
    const ctx = await loadContext();
    const mapFont = maps.length > 0 ? await loadMapFont() : null;
    const page = await replaceDrawings({ page: PAGE_NAME, pageTag: PAGE_TAG, drawingTag: TABLE_TAG, gap: TABLE_GAP }, [
      ...tables.map((t) => (on, made) => drawTable(t, ctx, on, made)),
      // The ColorScheme color maps, in a row to the right of the tables.
      ...maps.map((m) => (on, made) => drawColorMap(m, ctx, on, mapFont, made))
    ]);
    return { page, tables: tables.length };
  }
  async function loadContext() {
    const vars = await figma.variables.getLocalVariablesAsync();
    const cols = await figma.variables.getLocalVariableCollectionsAsync();
    const collectionsById = new Map(cols.map((c) => [c.id, c]));
    return {
      fonts: await loadFonts(),
      byKey: new Map(vars.map((v) => {
        var _a;
        return [`${(_a = collectionsById.get(v.variableCollectionId)) == null ? void 0 : _a.name}|${v.name}`, v];
      })),
      byId: new Map(vars.map((v) => [v.id, v])),
      collections: new Map(cols.map((c) => [c.name, c])),
      collectionsById
    };
  }
  async function loadMapFont() {
    for (const family of ["Roboto", "IBM Plex Sans"]) {
      try {
        const font = { family, style: "Regular" };
        await figma.loadFontAsync(font);
        return font;
      } catch (e) {
      }
    }
    throw new Error("Neither Roboto nor IBM Plex Sans is available to draw the color maps.");
  }
  function drawColorMap(map, ctx, page, font, made) {
    const frame2 = figma.createFrame();
    made(frame2);
    page.appendChild(frame2);
    frame2.name = map.name;
    frame2.resize(MAP_WIDTH, MAP_HEIGHT);
    frame2.clipsContent = true;
    const setMode = (collection, modeName) => {
      const col = ctx.collections.get(collection);
      const mode = col == null ? void 0 : col.modes.find((m) => m.name === modeName);
      if (col && mode) frame2.setExplicitVariableModeForCollection(col, mode.modeId);
    };
    setMode("Theme", map.themeMode);
    setMode("ColorScheme", map.appMode);
    frame2.fills = [roleFill(MAP_BACKGROUND, ctx)];
    for (const b of map.blocks) {
      const block = figma.createFrame();
      frame2.appendChild(block);
      block.name = b.label.replace(/\n/g, " ");
      block.x = b.x;
      block.y = b.y;
      block.resize(b.w, b.h);
      block.clipsContent = true;
      block.fills = [roleFill(b.role, ctx)];
      const label2 = text(block, b.label, font, 28, 34, C.black, b.w - 48);
      label2.name = "Color label";
      label2.x = 24;
      label2.y = 18;
      label2.fills = [roleFill(b.labelRole, ctx)];
    }
    frame2.setPluginData(TABLE_TAG, "ColorScheme map");
    return frame2;
  }
  function roleFill(role, ctx) {
    const variable = ctx.byKey.get(`ColorScheme|${role}`);
    const paint3 = solid(C.white);
    return variable ? figma.variables.setBoundVariableForPaint(paint3, "color", variable) : paint3;
  }
  function drawTable(t, ctx, page, made) {
    const cellCount = t.collection === "Primitives" ? 0 : t.columns.length;
    const contentW = t.collection === "Primitives" ? SIDE + NAME_W + GAP + 120 + GAP + 80 + SIDE : SIDE + NAME_W + cellCount * (GAP + CELL_W) + SIDE;
    const outer = stack(page, "VERTICAL", { name: `${t.collection} color tokens`, gap: 0, pad: [40, 40, 40, 40] });
    made(outer);
    outer.fills = [solid(C.white)];
    outer.cornerRadius = 32;
    fixedWidth(outer, contentW + 80);
    titleBlock(outer, t, ctx);
    for (const g of t.groups) {
      groupHeader(outer, g.name, t, ctx);
      for (const r of g.rows) row(outer, r, t, ctx);
    }
    outer.setPluginData(TABLE_TAG, t.collection);
    return outer;
  }
  function titleBlock(parent, t, ctx) {
    const f = ctx.fonts;
    const block = stack(parent, "VERTICAL", { name: "CollectionTitle", gap: 32, pad: [32, 16, 32, 16] });
    block.layoutSizingHorizontal = "FILL";
    const header = stack(block, "HORIZONTAL", { name: "Collection header", gap: 32 });
    header.layoutSizingHorizontal = "FILL";
    header.primaryAxisAlignItems = "SPACE_BETWEEN";
    header.counterAxisAlignItems = "BASELINE";
    text(header, t.collection, f.bold, 64, null, C.black);
    text(header, `${t.count} tokens`, f.bold, 24, null, C.black);
    text(block, t.description, f.body, 16, 20, C.black);
    const meta = stack(block, "VERTICAL", { name: "Collection specification", gap: 0 });
    meta.layoutSizingHorizontal = "FILL";
    const specRow = stack(meta, "HORIZONTAL", { name: "Collection metadata", gap: 64, pad: [18, 0, 18, 0] });
    specRow.layoutSizingHorizontal = "FILL";
    divider(specRow, true);
    for (const [label2, value] of [["COLLECTION", t.collection], [t.modesLabel, t.modes], ["VALUE NOTATION", t.notation]]) {
      const item = stack(specRow, "VERTICAL", { name: label2, gap: 6 });
      text(item, label2, f.medium, 10, 12, C.muted);
      text(item, value, f.regular, 14, 16, C.black);
    }
    const infoWrap = stack(meta, "VERTICAL", { name: "Info", gap: 16, pad: [18, 0, 18, 0] });
    infoWrap.layoutSizingHorizontal = "FILL";
    text(infoWrap, t.info, f.body, 10, 14, C.black, NAME_W);
  }
  function groupHeader(parent, name, t, ctx) {
    var _a, _b;
    const f = ctx.fonts;
    const block = stack(parent, "VERTICAL", { name: "GroupHeader", gap: 32, pad: [48, 0, 0, 0] });
    block.layoutSizingHorizontal = "FILL";
    const title = stack(block, "HORIZONTAL", { name: "Group title", gap: 8, pad: [8, 16, 8, 16] });
    text(title, name, f.bold, 32, null, C.black);
    const legend = stack(block, "HORIZONTAL", { name: "Legend", gap: GAP, pad: [16, SIDE, 16, SIDE] });
    legend.fills = [solid(C.legendBg)];
    legend.cornerRadius = 8;
    legend.counterAxisAlignItems = "CENTER";
    legend.resize(1, ROW_H);
    legend.layoutSizingHorizontal = "FILL";
    legendText(legend, t.nameHeader, NAME_W, ctx);
    if (t.collection === "Primitives") {
      legendText(legend, t.columns[0], 120, ctx);
      legendText(legend, t.columns[1], 80, ctx);
    } else {
      const firstRow = (_a = t.groups[0]) == null ? void 0 : _a.rows[0];
      for (const [i, col] of t.columns.entries()) {
        const indent = ((_b = firstRow == null ? void 0 : firstRow.cells[i]) == null ? void 0 : _b.dark) ? 24 : 16;
        const wrap = stack(legend, "HORIZONTAL", { name: col, gap: 8, pad: [0, 0, 0, indent] });
        fixedWidth(wrap, CELL_W);
        legendText(wrap, col, CELL_W - indent, ctx);
      }
    }
  }
  function legendText(parent, label2, width, ctx) {
    const t = text(parent, label2, ctx.fonts.medium, 10, 12, C.legendText, width);
    t.letterSpacing = { value: 0.7, unit: "PIXELS" };
  }
  function row(parent, r, t, ctx) {
    const f = ctx.fonts;
    const variable = ctx.byKey.get(`${t.collection}|${r.name}`);
    if (t.collection === "Primitives") {
      const line2 = stack(parent, "HORIZONTAL", { name: r.name, gap: GAP, pad: [0, SIDE, 0, SIDE] });
      line2.counterAxisAlignItems = "CENTER";
      line2.resize(1, PRIM_ROW_H);
      line2.layoutSizingHorizontal = "FILL";
      const rgba = variable ? resolve(variable, /* @__PURE__ */ new Map(), ctx) : null;
      text(line2, r.name, f.medium, 16, 20, C.black, NAME_W);
      swatch(line2, variable, 120, PRIM_ROW_H, rgba);
      text(line2, rgba ? colorToHex(rgba, false) : "\u2014", f.regular, 14, 16, C.black, 80);
      return;
    }
    const perAppearance = t.collection === "Appearance" || t.collection === "ColorScheme";
    const line = stack(parent, "HORIZONTAL", { name: r.name, gap: GAP, pad: [8, perAppearance ? 0 : SIDE, 8, SIDE] });
    line.counterAxisAlignItems = "CENTER";
    line.resize(1, ROW_H);
    line.layoutSizingHorizontal = "FILL";
    divider(line, false);
    const nameCol = stack(line, "VERTICAL", { name: "Token", gap: 4 });
    text(nameCol, r.name, f.medium, 16, 20, C.black, NAME_W);
    if (perAppearance && (variable == null ? void 0 : variable.description)) {
      text(nameCol, variable.description, f.light, 10, 12, C.muted, NAME_W);
    }
    for (const cell of r.cells) swatchCell(line, cell, variable, t, ctx);
  }
  function swatchCell(parent, cell, variable, t, ctx) {
    var _a, _b;
    const f = ctx.fonts;
    const box2 = stack(parent, "HORIZONTAL", {
      name: [cell.themeMode, cell.appMode].filter(Boolean).join(" "),
      gap: 16,
      pad: [8, 8, 8, cell.dark ? 16 : 8]
    });
    box2.counterAxisAlignItems = "CENTER";
    box2.resize(CELL_W, ROW_H);
    if (cell.dark) box2.fills = [solid(C.black)];
    const modes = /* @__PURE__ */ new Map();
    const setMode = (collection, modeName) => {
      const col = ctx.collections.get(collection);
      const mode = col == null ? void 0 : col.modes.find((m) => m.name === modeName);
      if (col && mode) {
        box2.setExplicitVariableModeForCollection(col, mode.modeId);
        modes.set(col.id, mode.modeId);
      }
    };
    setMode("Theme", cell.themeMode);
    setMode("Appearance", cell.appMode);
    setMode("ColorScheme", cell.appMode);
    const rgba = variable ? resolve(variable, modes, ctx) : null;
    swatch(box2, variable, TILE, TILE, rgba);
    const details = stack(box2, "VERTICAL", { name: "Color details", gap: 6 });
    details.layoutSizingHorizontal = "FILL";
    const lines = [];
    if (t.collection === "Theme") {
      lines.push([`\u2192 ${(_a = cell.ref) != null ? _a : "\u2014"}`, f.regular, 14, 16, C.black]);
      if (cell.opacityRef) lines.push([`\u2192 ${cell.opacityRef}`, f.regular, 14, 16, C.black]);
    } else {
      lines.push([rgba ? colorToHex(rgba, true) : "\u2014", f.regular, 14, 16, cell.dark ? C.white : C.black]);
      lines.push([`\u2192 ${(_b = cell.ref) != null ? _b : "\u2014"}`, f.regular, 12, 14, cell.dark ? C.mutedDark : C.muted]);
    }
    for (const [chars, font, size, lh, color] of lines) {
      const tn = text(details, chars, font, size, lh, color);
      tn.textAutoResize = "HEIGHT";
      tn.layoutSizingHorizontal = "FILL";
    }
  }
  function swatch(parent, variable, w, h, rgba) {
    const paint3 = solid(C.white);
    const fill = variable ? figma.variables.setBoundVariableForPaint(paint3, "color", variable) : paint3;
    if (!rgba || rgba.a >= 1) {
      const rect2 = figma.createRectangle();
      parent.appendChild(rect2);
      rect2.name = "#color_tile";
      rect2.resize(w, h);
      rect2.fills = [fill];
      rect2.cornerRadius = 8;
      if (isWhite(rgba)) outline(rect2);
      return;
    }
    const frame2 = figma.createFrame();
    parent.appendChild(frame2);
    frame2.name = "#color_tile";
    frame2.resize(w, h);
    frame2.cornerRadius = 8;
    frame2.clipsContent = true;
    frame2.fills = [solid(C.white)];
    outline(frame2);
    checkerboard(frame2, w, h);
    const rect = figma.createRectangle();
    frame2.appendChild(rect);
    rect.name = "Color";
    rect.resize(w, h);
    rect.fills = [fill];
  }
  var checkerPaths = /* @__PURE__ */ new Map();
  function checkerboard(parent, w, h) {
    const sizeKey = `${w}\xD7${h}`;
    let data = checkerPaths.get(sizeKey);
    if (!data) {
      const squares = [];
      for (let row2 = 0; row2 * CHECK < h; row2++) {
        for (let col = 0; col * CHECK < w; col++) {
          if ((row2 + col) % 2 === 0) continue;
          const x = col * CHECK, y = row2 * CHECK;
          squares.push(`M ${x} ${y} L ${x + CHECK} ${y} L ${x + CHECK} ${y + CHECK} L ${x} ${y + CHECK} Z`);
        }
      }
      data = squares.join(" ");
      checkerPaths.set(sizeKey, data);
    }
    const v = figma.createVector();
    parent.appendChild(v);
    v.name = "Checkerboard";
    v.vectorPaths = [{ windingRule: "NONZERO", data }];
    v.fills = [solid(C.checker)];
    v.strokes = [];
    v.x = 0;
    v.y = 0;
  }
  function outline(node) {
    node.strokes = [solid(C.black, 0.08)];
    node.strokeWeight = 1;
    node.strokeAlign = "INSIDE";
  }
  function resolve(v, modes, ctx, depth = 0) {
    const val = valueIn(v, modes, ctx);
    return val === void 0 || depth > 10 ? null : resolveValue(val, modes, ctx, depth);
  }
  function valueIn(v, modes, ctx) {
    var _a;
    const col = ctx.collectionsById.get(v.variableCollectionId);
    return col ? v.valuesByMode[(_a = modes.get(col.id)) != null ? _a : col.defaultModeId] : void 0;
  }
  function resolveValue(val, modes, ctx, depth) {
    if (typeof val !== "object" || val === null) return null;
    if ("type" in val && val.type === "VARIABLE_ALIAS") {
      const next = ctx.byId.get(val.id);
      return next ? resolve(next, modes, ctx, depth + 1) : null;
    }
    if ("color" in val && "opacity" in val) {
      const base = resolveValue(val.color, modes, ctx, depth + 1);
      const pct = typeof val.opacity === "number" ? val.opacity : resolveNumber(val.opacity, modes, ctx);
      return base && pct !== null ? __spreadProps(__spreadValues({}, base), { a: base.a * (pct / 100) }) : null;
    }
    if ("r" in val) return { r: val.r, g: val.g, b: val.b, a: "a" in val ? val.a : 1 };
    return null;
  }
  function resolveNumber(alias, modes, ctx) {
    let cur = ctx.byId.get(alias.id);
    for (let depth = 0; cur && depth < 10; depth++) {
      const val = valueIn(cur, modes, ctx);
      if (typeof val === "number") return val;
      if (val && typeof val === "object" && "type" in val && val.type === "VARIABLE_ALIAS") cur = ctx.byId.get(val.id);
      else return null;
    }
    return null;
  }
  function isWhite(c) {
    return c !== null && [c.r, c.g, c.b].every((v) => Math.round(v * 255) === 255);
  }

  // src/text-styles-figma.ts
  var same = (a, b) => Math.abs(a - b) < 1e-3;
  function sameNumbers(style, def) {
    const { lineHeight, letterSpacing } = style;
    return same(style.fontSize, def.fontSize) && lineHeight.unit === "PIXELS" && same(lineHeight.value, def.lineHeight) && letterSpacing.unit === spacingUnit(def.letterSpacing).unit && same(letterSpacing.value, spacingUnit(def.letterSpacing).value);
  }
  async function writeTextStyles(defs) {
    var _a, _b, _c, _d, _e;
    const summary = { created: 0, updated: 0, unchanged: 0, problems: [] };
    if (defs.length === 0) return summary;
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const themeId = (_a = collections.find((c) => c.name === "Theme")) == null ? void 0 : _a.id;
    const tokens = new Map((await figma.variables.getLocalVariablesAsync("STRING")).filter((v) => v.variableCollectionId === themeId).map((v) => [v.name, v]));
    const existing = /* @__PURE__ */ new Map();
    for (const style of await figma.getLocalTextStylesAsync()) if (!existing.has(style.name)) existing.set(style.name, style);
    const load = fontLoader(summary.problems);
    let noFont = 0;
    for (const def of defs) {
      try {
        const family = tokens.get(def.familyToken);
        const weight = tokens.get(def.weightToken);
        if (!family || !weight) {
          summary.problems.push(`${def.name}: token not found (${!family ? def.familyToken : def.weightToken}).`);
          continue;
        }
        let style = existing.get(def.name);
        const isNew = !style;
        const linked = !!style && ((_c = (_b = style.boundVariables) == null ? void 0 : _b.fontFamily) == null ? void 0 : _c.id) === family.id && ((_e = (_d = style.boundVariables) == null ? void 0 : _d.fontStyle) == null ? void 0 : _e.id) === weight.id;
        if (linked && sameNumbers(style, def)) {
          summary.unchanged++;
          continue;
        }
        const fontsReady = await Promise.all(def.fonts.map((font) => load(font)));
        if (!fontsReady[0]) {
          noFont++;
          continue;
        }
        if (!style) {
          style = figma.createTextStyle();
          style.name = def.name;
          existing.set(def.name, style);
        }
        if (!linked) style.fontName = def.fonts[0];
        else await figma.loadFontAsync(style.fontName);
        style.fontSize = def.fontSize;
        style.lineHeight = { unit: "PIXELS", value: def.lineHeight };
        style.letterSpacing = spacingUnit(def.letterSpacing);
        style.setBoundVariable("fontFamily", family);
        style.setBoundVariable("fontStyle", weight);
        if (isNew) summary.created++;
        else summary.updated++;
      } catch (e) {
        summary.problems.push(`${def.name}: ${errorText(e)}`);
      }
    }
    if (noFont > 0) summary.problems.push(`${noFont} text style(s) not written, because their font is not available.`);
    return summary;
  }

  // src/text-style-tables-figma.ts
  var PAGE_TAG2 = "text-styles-page";
  var TABLE_TAG2 = "text-styles-table";
  var TABLE_GAP2 = 120;
  var NAME_W2 = 320;
  var SAMPLE_W = 640;
  var SIZE_W = 56;
  var LINE_W = 80;
  var SPACING_W = 96;
  var WEIGHT_W = 96;
  var GAP2 = 40;
  var SIDE2 = 16;
  var describe = (v) => {
    if (v.unit === "AUTO") return "Auto";
    return v.unit === "PERCENT" ? `${shortNumber(v.value)}%` : shortNumber(v.value);
  };
  async function drawTextStyleTables(spec) {
    var _a, _b, _c, _d;
    const ts = spec.textStyles;
    const problems = [];
    const styles = await figma.getLocalTextStylesAsync();
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const collection = collections.find((c) => c.name === "Theme");
    if (!collection) return null;
    const variables = await figma.variables.getLocalVariablesAsync("STRING");
    const byId = new Map(variables.map((v) => [v.id, v]));
    const titleWeight = ts.titleWeightToken.replace("{weight}", "default");
    const chosenWeight = (id) => {
      const names = new Set(collection.modes.map((m) => {
        var _a2;
        return weightSlotOf((_a2 = textIn(byId, id, m.modeId)) != null ? _a2 : "");
      }));
      return names.size === 1 ? [...names][0] : "per theme";
    };
    const live = styles.map((s) => {
      var _a2, _b2, _c2;
      const weightId = (_b2 = (_a2 = s.boundVariables) == null ? void 0 : _a2.fontStyle) == null ? void 0 : _b2.id;
      const token = weightId ? (_c2 = byId.get(weightId)) == null ? void 0 : _c2.name : void 0;
      return {
        id: s.id,
        name: s.name,
        fontSize: s.fontSize,
        lineHeight: describe(s.lineHeight),
        letterSpacing: describe(s.letterSpacing),
        weight: !token ? s.fontName.style : token === titleWeight ? chosenWeight(weightId) : token.split("/").pop()
      };
    });
    const tables = buildTextStyleTables(spec, live);
    if (tables.length === 0) return null;
    const load = fontLoader(problems);
    const inTables = new Set(tables.flatMap((t) => t.sections.flatMap((x) => x.rows.map((r) => r.id))));
    const ready = /* @__PURE__ */ new Map();
    for (const s of styles) {
      if (!inTables.has(s.id)) continue;
      const own = await load(s.fontName);
      for (const { modeId } of collection.modes) {
        const family = textIn(byId, (_b = (_a = s.boundVariables) == null ? void 0 : _a.fontFamily) == null ? void 0 : _b.id, modeId);
        const style = textIn(byId, (_d = (_c = s.boundVariables) == null ? void 0 : _c.fontStyle) == null ? void 0 : _d.id, modeId);
        const inTheme = family && style ? await load({ family, style }) : true;
        ready.set(`${s.id}|${modeId}`, own && inTheme);
      }
    }
    const ctx = {
      fonts: await loadFonts(),
      collection,
      sample: ts.tables.sample,
      available: (id, modeId) => {
        var _a2;
        return (_a2 = ready.get(`${id}|${modeId}`)) != null ? _a2 : false;
      }
    };
    const page = await replaceDrawings(
      { page: ts.tables.page, pageTag: PAGE_TAG2, drawingTag: TABLE_TAG2, gap: TABLE_GAP2 },
      tables.map((t) => (on, made) => drawTable2(t, ctx, on, ts.tables.notation, made))
    );
    return { page, tables: tables.length, problems };
  }
  async function drawTable2(t, ctx, page, notation, made) {
    const f = ctx.fonts;
    const themes = ctx.collection.modes;
    const contentW = SIDE2 + NAME_W2 + themes.length * (GAP2 + SAMPLE_W) + GAP2 + SIZE_W + GAP2 + LINE_W + GAP2 + SPACING_W + GAP2 + WEIGHT_W + SIDE2;
    const outer = stack(page, "VERTICAL", { name: `${t.group} text styles`, gap: 0, pad: [40, 40, 40, 40] });
    made(outer);
    outer.fills = [solid(C.white)];
    outer.cornerRadius = 32;
    fixedWidth(outer, contentW + 80);
    const block = stack(outer, "VERTICAL", { name: "Title", gap: 32, pad: [32, 16, 32, 16] });
    block.layoutSizingHorizontal = "FILL";
    const header = stack(block, "HORIZONTAL", { name: "Header", gap: 32 });
    header.layoutSizingHorizontal = "FILL";
    header.primaryAxisAlignItems = "SPACE_BETWEEN";
    header.counterAxisAlignItems = "BASELINE";
    text(header, t.group, f.bold, 64, null, C.black);
    text(header, `${t.count} styles`, f.bold, 24, null, C.black);
    text(block, t.description, f.body, 16, 20, C.black);
    const meta = stack(block, "HORIZONTAL", { name: "Metadata", gap: 64, pad: [18, 0, 18, 0] });
    meta.layoutSizingHorizontal = "FILL";
    divider(meta, true);
    const modes = themes.map((m) => m.name).join(" / ");
    for (const [label2, value] of [["GROUP", t.group], [themes.length > 1 ? "EXPLICIT MODES" : "EXPLICIT MODE", modes], ["VALUE NOTATION", notation]]) {
      const item = stack(meta, "VERTICAL", { name: label2, gap: 6 });
      text(item, label2, f.medium, 10, 12, C.muted);
      text(item, value, f.regular, 14, 16, C.black);
    }
    const columns = [
      ["FULL STYLE NAME", NAME_W2],
      ...themes.map((m) => [m.name, SAMPLE_W]),
      ["SIZE", SIZE_W],
      ["LINE HEIGHT", LINE_W],
      ["LETTER SPACING", SPACING_W],
      ["WEIGHT", WEIGHT_W]
    ];
    for (const section of t.sections) {
      const head = stack(outer, "VERTICAL", { name: "GroupHeader", gap: 32, pad: [48, 0, 0, 0] });
      head.layoutSizingHorizontal = "FILL";
      const title = stack(head, "HORIZONTAL", { name: "Group title", gap: 8, pad: [8, 16, 8, 16] });
      text(title, section.name, f.bold, 32, null, C.black);
      const legend = stack(head, "HORIZONTAL", { name: "Legend", gap: GAP2, pad: [16, SIDE2, 16, SIDE2] });
      legend.fills = [solid(C.legendBg)];
      legend.cornerRadius = 8;
      legend.counterAxisAlignItems = "CENTER";
      legend.resize(1, 64);
      legend.layoutSizingHorizontal = "FILL";
      for (const [label2, width] of columns) {
        const l = text(legend, label2, f.medium, 10, 12, C.legendText, width);
        l.letterSpacing = { value: 0.7, unit: "PIXELS" };
      }
      for (const r of section.rows) await drawRow(outer, r, ctx);
    }
    outer.setPluginData(TABLE_TAG2, t.group);
    return outer;
  }
  async function drawRow(parent, r, ctx) {
    const f = ctx.fonts;
    const line = stack(parent, "HORIZONTAL", { name: r.name, gap: GAP2, pad: [16, SIDE2, 16, SIDE2] });
    line.counterAxisAlignItems = "CENTER";
    line.layoutSizingHorizontal = "FILL";
    divider(line, false);
    text(line, r.name, f.medium, 16, 20, C.black, NAME_W2);
    for (const theme of ctx.collection.modes) {
      const cell = stack(line, "HORIZONTAL", { name: theme.name, gap: 0 });
      fixedWidth(cell, SAMPLE_W);
      cell.clipsContent = true;
      cell.setExplicitVariableModeForCollection(ctx.collection, theme.modeId);
      if (ctx.available(r.id, theme.modeId)) {
        const sample = text(cell, ctx.sample, f.regular, 16, null, C.black);
        await sample.setTextStyleIdAsync(r.id);
      } else {
        text(cell, "Font not available", f.regular, 14, 16, C.muted);
      }
    }
    text(line, shortNumber(r.fontSize), f.regular, 14, 16, C.black, SIZE_W);
    text(line, r.lineHeight, f.regular, 14, 16, C.black, LINE_W);
    text(line, r.letterSpacing, f.regular, 14, 16, C.black, SPACING_W);
    text(line, r.weight, f.regular, 14, 16, C.black, WEIGHT_W);
  }

  // src/showcase.ts
  var SECTIONS = { buttons: "Buttons", card: "Card", fields: "Form fields", alerts: "Alerts and tags" };
  var capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function buildShowcase(spec, source) {
    const sc = spec.showcase;
    const variables = new Set(source.variables);
    const styles = new Set(source.textStyles);
    const problems = [];
    const has = (...names) => names.every((n) => n === void 0 || variables.has(n));
    const shadowOf = (name) => name && name !== "none" ? sc.shadows[name] : [];
    const boxNames = (b) => [b.bg, b.border, b.borderWidth, b.radius, b.padV, b.padH, b.gap, ...b.shadow.map((s) => s.color)];
    const platforms = [];
    for (const platform of Object.keys(spec.textStyles.groups)) {
      const parts = sc.textStyles[platform];
      if (!parts) continue;
      const full = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, `${platform}/${v}`]));
      const found = Object.values(full).filter((n) => styles.has(n));
      if (found.length === 0) continue;
      if (found.length < Object.keys(full).length) {
        const missing = Object.values(full).filter((n) => !styles.has(n));
        problems.push(`The ${platform} showcase was not drawn: the text styles ${missing.join(", ")} are not in the file.`);
        continue;
      }
      const b = sc.buttons;
      const button2 = (row2, state) => {
        var _a, _b, _c;
        const border = (_a = state.border) != null ? _a : row2.border;
        return __spreadValues({
          box: {
            bg: state.bg,
            border,
            borderWidth: border ? b.borderWidth : void 0,
            radius: b.radius,
            padV: b.paddingVertical,
            padH: b.paddingHorizontal,
            gap: b.gap,
            shadow: shadowOf((_b = state.shadow) != null ? _b : row2.shadow)
          },
          label: { text: state.label, color: (_c = state.text) != null ? _c : row2.text, style: full[b.style] }
        }, state.focused ? { ring: b.focusRing } : {});
      };
      const okButton = (x) => {
        var _a, _b, _c;
        return has(...boxNames(x.box), x.label.color, (_a = x.ring) == null ? void 0 : _a.border, (_b = x.ring) == null ? void 0 : _b.borderWidth, (_c = x.ring) == null ? void 0 : _c.gap);
      };
      const buttonRows = b.rows.map((row2) => ({ name: row2.name, buttons: row2.states.map((st) => button2(row2, st)).filter(okButton) })).filter((row2) => row2.buttons.length > 0);
      const c = sc.card;
      const cardBox = { bg: c.bg, border: c.border, borderWidth: c.borderWidth, radius: c.radius, padV: c.padding, padH: c.padding, gap: c.gap, shadow: shadowOf(c.shadow) };
      const cardRow = b.rows.find((r) => r.name === c.button.row);
      const cardButton = cardRow ? button2(cardRow, __spreadProps(__spreadValues({}, cardRow.states[0]), { label: c.button.label })) : void 0;
      const card = has(...boxNames(cardBox), c.title.color, c.body.color, c.divider) ? {
        box: cardBox,
        title: { text: c.title.text, color: c.title.color, style: full[c.title.style] },
        body: { text: c.body.text, color: c.body.color, style: full[c.body.style] },
        divider: c.divider,
        button: cardButton && okButton(cardButton) ? cardButton : void 0
      } : null;
      const f = sc.fields;
      const fields = f.states.map((st) => {
        var _a, _b, _c, _d, _e, _f, _g;
        const field = {
          label: { text: st.label, color: (_a = st.labelColor) != null ? _a : f.label.color, style: full[f.label.style] },
          box: {
            bg: (_b = st.bg) != null ? _b : f.bg,
            border: (_c = st.border) != null ? _c : f.border,
            borderWidth: (_d = st.borderWidth) != null ? _d : f.borderWidth,
            radius: f.radius,
            padV: f.paddingVertical,
            padH: f.paddingHorizontal,
            gap: f.gap,
            shadow: shadowOf((_e = st.shadow) != null ? _e : f.shadow)
          },
          value: { text: st.value, color: (_f = st.valueColor) != null ? _f : f.value.color, style: full[f.value.style] }
        };
        if (st.helper) field.helper = { text: st.helper, color: (_g = st.helperColor) != null ? _g : f.helper.color, style: full[f.helper.style] };
        return field;
      }).filter((x) => {
        var _a;
        return has(...boxNames(x.box), x.label.color, x.value.color, (_a = x.helper) == null ? void 0 : _a.color);
      });
      const a = sc.alerts;
      const byRole = (s, role) => s.split("{role}").join(role);
      const alerts = a.roles.map((role) => ({
        box: { bg: byRole(a.bg, role), border: byRole(a.border, role), borderWidth: a.borderWidth, radius: a.radius, padV: a.padding, padH: a.padding, gap: a.gap, shadow: [] },
        icon: byRole(a.icon, role),
        title: { text: capital(role), color: byRole(a.title.color, role), style: full[a.title.style] },
        body: { text: byRole(a.body.text, role), color: byRole(a.body.color, role), style: full[a.body.style] }
      })).filter((x) => has(...boxNames(x.box), x.icon, x.title.color, x.body.color));
      const t = sc.tags;
      const tags = t.roles.map((role) => ({
        box: { bg: byRole(t.bg, role), radius: t.radius, padV: t.paddingVertical, padH: t.paddingHorizontal, gap: t.gap, shadow: [] },
        label: { text: capital(role), color: byRole(t.text, role), style: full[t.style] }
      })).filter((x) => has(...boxNames(x.box), x.label.color));
      platforms.push({
        platform,
        heading: { color: sc.panel.heading.color, style: full[sc.panel.heading.style] },
        buttonRows,
        card,
        fields,
        alerts,
        tags
      });
    }
    return {
      page: sc.page,
      panel: { background: sc.panel.background, padding: sc.panel.padding, gap: sc.panel.gap, sectionGap: sc.panel.sectionGap },
      platforms,
      problems
    };
  }
  function showcaseVariables(s) {
    const names = /* @__PURE__ */ new Set([s.panel.background, s.panel.padding, s.panel.gap, s.panel.sectionGap]);
    const box2 = (b) => {
      for (const n of [b.bg, b.border, b.borderWidth, b.radius, b.padV, b.padH, b.gap]) if (n) names.add(n);
      for (const l of b.shadow) names.add(l.color);
    };
    for (const p of s.platforms) {
      names.add(p.heading.color);
      for (const row2 of p.buttonRows) for (const x of row2.buttons) {
        box2(x.box);
        names.add(x.label.color);
        if (x.ring) for (const n of [x.ring.border, x.ring.borderWidth, x.ring.gap]) names.add(n);
      }
      if (p.card) {
        box2(p.card.box);
        names.add(p.card.title.color);
        names.add(p.card.body.color);
        names.add(p.card.divider);
        if (p.card.button) {
          box2(p.card.button.box);
          names.add(p.card.button.label.color);
        }
      }
      for (const x of p.fields) {
        box2(x.box);
        names.add(x.label.color);
        names.add(x.value.color);
        if (x.helper) names.add(x.helper.color);
      }
      for (const x of p.alerts) {
        box2(x.box);
        names.add(x.icon);
        names.add(x.title.color);
        names.add(x.body.color);
      }
      for (const x of p.tags) {
        box2(x.box);
        names.add(x.label.color);
      }
    }
    return [...names];
  }

  // src/showcase-figma.ts
  var PAGE_TAG3 = "showcase-page";
  var SHOWCASE_TAG = "showcase";
  var PANEL_W = 720;
  var PANEL_GAP = 40;
  var DOT = 16;
  var PLATFORM_NAMES = { android: "Android", ios: "iOS", web: "Web" };
  async function drawShowcase(spec) {
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const theme = collections.find((c) => c.name === "Theme");
    const appearance = collections.find((c) => c.name === "Appearance");
    if (!theme || !appearance) return null;
    const all = await figma.variables.getLocalVariablesAsync();
    const vars = /* @__PURE__ */ new Map();
    for (const v of all) if (v.variableCollectionId === theme.id || v.variableCollectionId === appearance.id) vars.set(v.name, v);
    const textStyles = await figma.getLocalTextStylesAsync();
    const styles = new Map(textStyles.map((s) => [s.name, s]));
    const showcase = buildShowcase(spec, { variables: vars.keys(), textStyles: styles.keys() });
    const problems = [...showcase.problems];
    if (showcase.platforms.length === 0) return problems.length ? { page: "", panels: 0, problems } : null;
    for (const name of [...showcaseVariables(showcase), "size/padding/md", "size/padding/2xl"]) if (!vars.has(name)) throw new Error(`Variable not found: ${name}`);
    await loadStyleFonts(new Set(usedStyles(showcase)), styles, all, theme, problems);
    const fonts = await loadFonts();
    const ctx = { vars, styles };
    let panels = 0;
    const page = await replaceDrawings({ page: showcase.page, pageTag: PAGE_TAG3, drawingTag: SHOWCASE_TAG, gap: 0 }, [async (on, made) => {
      var _a, _b;
      const outer = stack(on, "VERTICAL", { name: "Components showcase", gap: 64, pad: [56, 56, 56, 56] });
      made(outer);
      outer.fills = [solid(C.white)];
      outer.cornerRadius = 32;
      text(outer, "Components showcase", fonts.bold, 64, null, C.black);
      for (const p of showcase.platforms) {
        const block = stack(outer, "VERTICAL", { name: (_a = PLATFORM_NAMES[p.platform]) != null ? _a : p.platform, gap: 24 });
        text(block, (_b = PLATFORM_NAMES[p.platform]) != null ? _b : p.platform, fonts.bold, 32, null, C.black);
        const row2 = stack(block, "HORIZONTAL", { name: "Panels", gap: PANEL_GAP });
        for (const t of theme.modes) {
          for (const a of appearance.modes) {
            const column = stack(row2, "VERTICAL", { name: `${t.name} ${a.name}`, gap: 12 });
            const label2 = theme.modes.length > 1 ? `${t.name} \xB7 ${a.name}` : a.name;
            text(column, label2, fonts.medium, 16, 20, C.muted);
            const panel = await drawPanel(column, showcase, p, ctx);
            panel.setExplicitVariableModeForCollection(theme, t.modeId);
            panel.setExplicitVariableModeForCollection(appearance, a.modeId);
            panels++;
          }
        }
      }
      outer.setPluginData(SHOWCASE_TAG, "1");
      return outer;
    }]);
    return { page, panels, problems: [...new Set(problems)] };
  }
  function usedStyles(s) {
    const out = [];
    for (const p of s.platforms) {
      out.push(p.heading.style);
      for (const row2 of p.buttonRows) for (const b of row2.buttons) out.push(b.label.style);
      if (p.card) out.push(p.card.title.style, p.card.body.style, ...p.card.button ? [p.card.button.label.style] : []);
      for (const f of p.fields) out.push(f.label.style, f.value.style, ...f.helper ? [f.helper.style] : []);
      for (const a of p.alerts) out.push(a.title.style, a.body.style);
      for (const t of p.tags) out.push(t.label.style);
    }
    return out;
  }
  async function drawPanel(parent, s, p, ctx) {
    const panel = frame(parent, "Panel", "VERTICAL");
    panel.resize(PANEL_W, 1);
    panel.layoutSizingHorizontal = "FIXED";
    panel.layoutSizingVertical = "HUG";
    panel.cornerRadius = 24;
    panel.clipsContent = true;
    panel.fills = [paint(ctx, s.panel.background)];
    bindNumber(panel, ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"], ctx, s.panel.padding);
    bindNumber(panel, ["itemSpacing"], ctx, s.panel.gap);
    const section = async (name) => {
      const sec = frame(panel, name, "VERTICAL");
      sec.layoutSizingHorizontal = "FILL";
      bindNumber(sec, ["itemSpacing"], ctx, s.panel.sectionGap);
      await label(sec, __spreadValues({ text: name }, p.heading), ctx);
      return sec;
    };
    if (p.buttonRows.length) {
      const sec = await section(SECTIONS.buttons);
      for (const row2 of p.buttonRows) {
        const line = frame(sec, row2.name, "HORIZONTAL");
        bindNumber(line, ["itemSpacing"], ctx, "size/padding/md");
        line.counterAxisAlignItems = "CENTER";
        for (const b of row2.buttons) await button(b.ring ? ringFrame(line, b.ring, b.box.radius, ctx) : line, b.box, b.label, ctx);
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
      for (let i = 0; i < p.fields.length; i += 2) {
        const line = frame(sec, "Fields", "HORIZONTAL");
        line.layoutSizingHorizontal = "FILL";
        bindNumber(line, ["itemSpacing"], ctx, "size/padding/2xl");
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
  var frame = (parent, name, dir) => stack(parent, dir, { name, gap: 0 });
  function box(parent, name, dir, b, ctx) {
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
      f.clipsContent = f.strokes.length > 0;
    }
    return f;
  }
  function ringFrame(parent, r, radius, ctx) {
    const f = frame(parent, "Focus ring", "HORIZONTAL");
    f.strokes = [paint(ctx, r.border)];
    f.strokeAlign = "OUTSIDE";
    bindNumber(f, ["strokeTopWeight", "strokeBottomWeight", "strokeLeftWeight", "strokeRightWeight"], ctx, r.borderWidth);
    bindNumber(f, ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"], ctx, radius);
    bindNumber(f, ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"], ctx, r.gap);
    return f;
  }
  async function button(parent, b, l, ctx) {
    const f = box(parent, l.text, "HORIZONTAL", b, ctx);
    await label(f, l, ctx);
    return f;
  }
  async function label(parent, l, ctx) {
    const style = ctx.styles.get(l.style);
    const t = figma.createText();
    parent.appendChild(t);
    t.fontName = style.fontName;
    t.characters = l.text;
    await t.setTextStyleIdAsync(style.id);
    t.fills = [paint(ctx, l.color)];
    return t;
  }
  function paint(ctx, name) {
    return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", ctx.vars.get(name));
  }
  function bindNumber(node, fields, ctx, name) {
    const v = ctx.vars.get(name);
    for (const field of fields) node.setBoundVariable(field, v);
  }

  // src/components.ts
  var ANYTHING = "anything";
  var clipsContent = (f) => {
    var _a;
    return (_a = f.clip) != null ? _a : !!f.border && !!f.effect && !f.children.some((c) => c.kind === "ring");
  };
  var ICONS = {
    add: "M12 5v14M5 12h14",
    "chevron-down": "M6 9l6 6 6-6",
    check: "M5 12.5l4.5 4.5L19 7.5",
    "chevron-right": "M9 6l6 6-6 6",
    close: "M6 6l12 12M18 6L6 18",
    user: "M16 8a4 4 0 1 1-8 0a4 4 0 0 1 8 0M4.5 20a7.5 7.5 0 0 1 15 0",
    success: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M8 12.3l2.8 2.8 5-5.6",
    danger: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M9 9l6 6M15 9l-6 6",
    warning: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M12 7.5v5.5M12 16.4v.1",
    info: "M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M12 11v5.5M12 7.5v.1"
  };
  var capital2 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  var ROLES = ["success", "warning", "danger", "info"];
  var componentNames = (spec) => spec.components.groups.flatMap((g) => g.components);
  var figmaName = (name) => name.split("/").map((part) => part.split(/[^A-Za-z0-9]+/).map(capital2).join("")).join("/");
  function readChoices(spec, raw) {
    const options = spec.components.options;
    const pick = (key) => {
      const value = raw == null ? void 0 : raw[key];
      return typeof value === "string" && Object.keys(options[key].values).includes(value) ? value : options[key].default;
    };
    const all = componentNames(spec);
    const older = raw == null ? void 0 : raw.tabs;
    const saved = Array.isArray(raw == null ? void 0 : raw.components) && older !== void 0 && older !== "underline" ? raw.components.map((n) => n === "Tabs" ? "Segmented control" : n) : raw == null ? void 0 : raw.components;
    const components = Array.isArray(saved) ? all.filter((n) => saved.includes(n)) : all;
    return { components, effects: pick("effects"), strokes: pick("strokes"), platform: pick("platform") };
  }
  function buildComponents(spec, choices, source) {
    const c = spec.components;
    const variables = new Set(source.variables);
    const textStyles = new Set(source.textStyles);
    const plan = { pages: c.pages, sets: [], effectStyles: [], icons: [], problems: [] };
    const style = Object.fromEntries(
      Object.entries(c.textStyles[choices.platform]).map(([k, v]) => [k, `${choices.platform}/${v}`])
    );
    const missingStyles = [...new Set(Object.values(style).filter((n) => !textStyles.has(n)))];
    if (missingStyles.length) {
      plan.problems.push(`No component was made: the ${c.options.platform.values[choices.platform]} text styles are not all in the file (missing: ${missingStyles.join(", ")}). Generate them first, or choose another platform.`);
      return plan;
    }
    const sizes = c.sizes;
    const lay = c.layout;
    const stroke = c.strokes[choices.strokes];
    const strong = c.strokes.strong;
    const off = c.disabled;
    const effect = (key) => key && choices.effects === "on" ? c.effectStyles[key].name : void 0;
    const ring = (radius) => __spreadProps(__spreadValues({ kind: "ring", name: "Focus ring" }, c.focusRing), { radius });
    const fill = (s, values) => s.replace(/\{(\w+)\}/g, (_, k) => values[k]);
    const words = (name, text2, color, styleKey, more = {}) => __spreadValues({ kind: "text", name, text: text2, color, style: style[styleKey], prop: name }, more);
    const add = (name, description, variants, toggles = {}, more = {}) => {
      const ok = variants.filter((v) => layerVariables(v.root).every((n) => variables.has(n)));
      if (ok.length) plan.sets.push(__spreadProps(__spreadValues({ name, description, toggles }, more), { variants: ok }));
      else plan.problems.push(`${name} was not made: the file does not have the tokens it needs. Update the tokens first.`);
    };
    const spinner = (size, track, arc, opacity) => ({
      kind: "frame",
      name: "Spinner",
      dir: "HORIZONTAL",
      width: size,
      height: size,
      children: [
        { kind: "arc", name: "Track", size, thickness: lay.spinnerThickness, quarter: false, color: track, opacity },
        { kind: "arc", name: "Arc", size, thickness: lay.spinnerThickness, quarter: true, color: arc }
      ]
    });
    const buttons = (iconOnly) => {
      var _a, _b;
      const b = c.button;
      const out = [];
      for (const Size of Object.keys(sizes.button)) for (const [Style, role] of Object.entries(b.styles)) {
        if (!variables.has(`color/bg/action/${role}/default`)) continue;
        for (const [Hierarchy, h] of Object.entries(b.hierarchies)) for (const State of ["Default", "Hover", "Pressed", "Focus", "Disabled", "Loading"]) {
          const loading = State === "Loading";
          const disabled = State === "Disabled";
          const active = State === "Hover" || State === "Pressed";
          const values = { role, state: active ? State.toLowerCase() : "default" };
          const bg = (_a = h.bg) != null ? _a : active ? h.activeBg : void 0;
          const text2 = disabled ? off.text : fill(active && h.activeText ? h.activeText : h.text, values);
          const iconColor = disabled ? off.icon : (_b = h.icon) != null ? _b : text2;
          const border = disabled ? void 0 : h.border;
          const height = sizes.button[Size];
          const styleKey = Size === "Small" ? "buttonSmall" : Size === "Large" ? "buttonLarge" : "button";
          const root = {
            kind: "frame",
            name: "",
            dir: "HORIZONTAL",
            main: "CENTER",
            bg: disabled ? h.bg ? off.bg : void 0 : bg && fill(bg, values),
            border,
            borderWidth: border && stroke,
            radius: b.radius,
            gap: b.gap,
            effect: disabled ? void 0 : effect(h.effect),
            children: iconOnly ? [loading ? spinner(lay.iconButtonIcon[Size], iconColor, iconColor, c.spinner.buttonTrackOpacity) : { kind: "icon", name: "Icon", icon: "add", size: lay.iconButtonIcon[Size], color: iconColor, swap: "Icon" }] : [
              loading ? spinner(lay.buttonIcon[Size], iconColor, iconColor, c.spinner.buttonTrackOpacity) : { kind: "icon", name: "Left icon", icon: "add", size: lay.buttonIcon[Size], color: iconColor, swap: "Left icon", shownBy: "Show left icon" },
              words("Label", "Button", text2, styleKey),
              { kind: "icon", name: "Right icon", icon: "chevron-down", size: lay.buttonIcon[Size], color: iconColor, swap: "Right icon", shownBy: "Show right icon" }
            ]
          };
          if (iconOnly) {
            root.width = height;
            root.height = height;
          } else {
            root.minHeight = height;
            root.padH = b.paddingHorizontal[Size];
          }
          if (State === "Focus") root.children.push(ring(b.radius));
          out.push({ props: { Size, Style, Hierarchy, State }, root });
        }
      }
      return out;
    };
    const looks = [false, true].flatMap((filled) => [false, true].flatMap((error) => ["Default", "Hover", "Focus", "Disabled"].filter((s) => !(error && s === "Disabled")).map((State) => ({ State, filled, error }))));
    const lookProps = (l) => ({ Filled: l.filled ? "On" : "Off", Error: l.error ? "On" : "Off", State: l.State });
    const valueColor = (l) => l.State === "Disabled" ? off.text : l.filled ? c.field.filledValue : c.field.value;
    const fields = (type) => looks.map((l) => {
      const f = c.field, disabled = l.State === "Disabled", area = type === "Text area";
      const value = words("Value", type === "Select" ? "Choose one" : "Placeholder", valueColor(l), "body", { fill: true });
      const box2 = fieldBox(
        l,
        type === "Select" ? "raised" : "sunken",
        type === "Select" ? [value, { kind: "icon", name: "Arrow", icon: "chevron-down", size: lay.icon, color: disabled ? off.icon : f.icon }] : [l.State === "Focus" ? withCursor(value, l.filled, area) : value]
      );
      if (area) {
        box2.height = lay.textAreaHeight;
        box2.cross = "MIN";
        box2.padV = f.textAreaPaddingVertical;
      } else box2.minHeight = sizes.field;
      return {
        props: __spreadValues(__spreadValues({}, type === "Text area" ? {} : { "Label position": "Outside" }), lookProps(l)),
        root: fieldRoot([
          words("Label", "Label", disabled ? off.text : f.label, "label", { fill: true, shownBy: "Show label" }),
          box2,
          words("Helper", "Helper text", helperColor(l), "helper", { fill: true, shownBy: "Show helper" })
        ])
      };
    });
    const insideFields = (type) => looks.map((l) => {
      const f = c.field, select = type === "Select", focus = l.State === "Focus" && !select;
      const value = words("Value", select ? "Choose one" : "Placeholder", valueColor(l), "body", { fill: true });
      const below = focus ? [withCursor(l.filled ? value : void 0, l.filled, false)] : l.filled ? [value] : [];
      const texts = [
        words("Label", "Label", l.State === "Disabled" ? off.text : f.labelInside.color, below.length ? "helper" : "body", { fill: true, shownBy: "Show label" }),
        ...below
      ];
      const box2 = select ? fieldBox(l, "raised", [
        { kind: "frame", name: "Text", dir: "VERTICAL", cross: "MIN", width: "fill", children: texts },
        { kind: "icon", name: "Arrow", icon: "chevron-down", size: lay.icon, color: l.State === "Disabled" ? off.icon : f.icon }
      ]) : fieldBox(l, "sunken", texts);
      if (!select) Object.assign(box2, { dir: "VERTICAL", main: "CENTER", cross: "MIN", gap: void 0 });
      box2.minHeight = sizes.fieldLabelInside;
      return {
        props: __spreadValues({ "Label position": "Inside" }, lookProps(l)),
        root: fieldRoot([box2, {
          // The same padding as the field, so the helper text starts where the label starts.
          kind: "frame",
          name: "Helper line",
          dir: "HORIZONTAL",
          width: "fill",
          padH: f.paddingHorizontal,
          shownBy: "Show helper",
          children: [words("Helper", "Helper text", helperColor(l), "helper", { fill: true })]
        }])
      };
    });
    const fieldHistory = {
      added: { Filled: "Off", Error: "Off" },
      retired: { Size: "Medium" },
      states: { Typing: { Filled: "On", State: "Focus" }, Filled: { Filled: "On", State: "Default" }, Error: { Filled: "On", Error: "On", State: "Default" } }
    };
    const fieldClicks = () => looks.filter((l) => l.State === "Default" || l.State === "Hover").map((l) => {
      const from = __spreadValues({ "Label position": "Inside" }, lookProps(l));
      return { from, to: __spreadProps(__spreadValues({}, from), { State: "Focus" }), seconds: c.field.labelInside.clickSeconds };
    });
    const insideHistory = () => __spreadProps(__spreadValues({}, fieldHistory), { added: __spreadValues({ "Label position": "Outside" }, fieldHistory.added), clicks: fieldClicks() });
    const helperColor = (l) => l.State === "Disabled" ? off.text : l.error ? c.field.errorHelper : c.field.helper;
    const withCursor = (value, filled, area) => {
      const line = spec.textStyles.groups[choices.platform].find((s) => `${choices.platform}/${s.name}` === style.body).lineHeight;
      const cursor = {
        kind: "frame",
        name: "Cursor",
        dir: "HORIZONTAL",
        width: lay.cursorWidth,
        height: line,
        children: [{ kind: "frame", name: "Line", dir: "HORIZONTAL", width: lay.cursorWidth, height: lay.cursorHeight, bg: c.field.cursor, children: [] }]
      };
      return {
        kind: "frame",
        name: "Typed",
        dir: "HORIZONTAL",
        width: "fill",
        cross: !area ? "CENTER" : filled ? "MAX" : "MIN",
        clip: true,
        children: !value ? [cursor] : filled ? [__spreadProps(__spreadValues({}, value), { fill: false }), cursor] : [cursor, value]
      };
    };
    const fieldBox = (l, look, children) => {
      const f = c.field, disabled = l.State === "Disabled";
      return {
        kind: "frame",
        name: "Field",
        dir: "HORIZONTAL",
        width: "fill",
        bg: disabled ? off.bg : f.bg,
        border: l.error ? f.border.Error : f.border[l.State],
        borderWidth: l.State === "Focus" ? strong : stroke,
        radius: f.radius,
        padH: f.paddingHorizontal,
        gap: c.control.gap,
        effect: disabled ? void 0 : effect(look),
        children
      };
    };
    const fieldRoot = (children) => ({ kind: "frame", name: "", dir: "VERTICAL", cross: "MIN", width: lay.fieldWidth, gap: c.field.gap, children });
    const controls = (type) => ["Off", "On"].flatMap((Selected) => ["Default", "Focus", "Disabled"].map((State) => {
      const k = c.control;
      const on = Selected === "On", disabled = State === "Disabled", isSwitch = type === "Switch";
      const mark = disabled ? off.icon : on ? k.on.mark : k.off.knob;
      const dot = (name, size, raised) => ({ kind: "frame", name, dir: "HORIZONTAL", width: size, height: size, bg: mark, radius: k.roundRadius, effect: raised ? effect("raised") : void 0, children: [] });
      const box2 = {
        kind: "frame",
        name: type,
        dir: "HORIZONTAL",
        main: isSwitch ? on ? "MAX" : "MIN" : "CENTER",
        width: isSwitch ? lay.switchWidth : sizes.control,
        height: isSwitch ? lay.switchHeight : sizes.control,
        bg: disabled ? off.bg : on ? k.on.bg : isSwitch ? k.off.switchBg : k.off.bg,
        border: disabled ? off.border : on ? k.on.border : k.off.border,
        borderWidth: stroke,
        radius: type === "Checkbox" ? k.checkboxRadius : k.roundRadius,
        padH: isSwitch ? k.switchPadding : void 0,
        effect: disabled ? void 0 : effect(on ? "raised" : "sunken"),
        children: isSwitch ? [dot("Knob", lay.switchKnob, !disabled)] : !on ? [] : type === "Checkbox" ? [{ kind: "icon", name: "Check", icon: "check", size: sizes.check, color: mark }] : [dot("Dot", lay.radioDot, false)]
      };
      if (State === "Focus") box2.children.push(ring(type === "Checkbox" ? k.checkboxRingRadius : k.roundRadius));
      return {
        props: { Selected, State },
        root: { kind: "frame", name: "", dir: "HORIZONTAL", gap: k.gap, children: [box2, words("Label", "Label", disabled ? off.text : k.label, "body", { shownBy: "Show label" })] }
      };
    }));
    const sliders = () => c.slider.values.flatMap((value) => ["Default", "Hover", "Focus", "Disabled"].map((State) => {
      const s = c.slider, disabled = State === "Disabled", steps = s.values.length - 1;
      const knob = {
        kind: "frame",
        name: "Knob",
        dir: "HORIZONTAL",
        width: lay.sliderKnob,
        height: lay.sliderKnob,
        radius: s.knobRadius,
        bg: disabled ? off.icon : s.knob[State],
        border: disabled ? void 0 : s.knobBorder,
        borderWidth: disabled ? void 0 : strong,
        effect: disabled ? void 0 : effect("lifted"),
        children: State === "Focus" ? [ring(s.knobRadius)] : []
      };
      const track = Array.from({ length: steps }, (_, i) => ({ kind: "frame", name: `Space ${i + 1}`, dir: "HORIZONTAL", width: "fill", height: 1, children: [] }));
      track.splice(s.values.indexOf(value), 0, knob);
      return {
        props: { Value: String(value), State },
        root: {
          kind: "frame",
          name: "",
          dir: "VERTICAL",
          cross: "MIN",
          width: lay.sliderWidth,
          gap: s.gap,
          children: [
            // Show label hides the whole row: with only its texts hidden, Figma would keep the row's height.
            // The number is not a property: a property has one default for every variant, and this one follows Value.
            { kind: "frame", name: "Header", dir: "HORIZONTAL", width: "fill", gap: c.control.gap, shownBy: "Show label", children: [
              words("Label", "Label", disabled ? off.text : s.label, "label", { fill: true }),
              words("Number", String(value), disabled ? off.text : s.value, "label", { prop: void 0, shownBy: "Show value" })
            ] },
            {
              kind: "frame",
              name: "Track",
              dir: "HORIZONTAL",
              width: "fill",
              height: lay.sliderHeight,
              bg: disabled ? off.bg : s.track,
              radius: s.radius,
              padH: s.padding,
              effect: disabled ? void 0 : effect("sunken"),
              children: track
            }
          ]
        }
      };
    }));
    const chips = () => ["Off", "On"].flatMap((Selected) => ["Default", "Hover", "Focus", "Disabled"].map((State) => {
      const h = c.chip, look = Selected === "On" ? h.on : h.off, disabled = State === "Disabled";
      const icon = (name, shape, shownBy) => ({ kind: "icon", name, icon: shape, size: lay.chipIcon, color: disabled ? off.icon : look.icon, swap: name, shownBy });
      return {
        props: { Selected, State },
        root: {
          kind: "frame",
          name: "",
          dir: "HORIZONTAL",
          main: "CENTER",
          minHeight: lay.chipHeight,
          padH: h.paddingHorizontal,
          gap: h.gap,
          radius: h.radius,
          bg: disabled ? off.bg : State === "Hover" ? look.hoverBg : look.bg,
          border: disabled ? off.border : look.border,
          borderWidth: stroke,
          effect: disabled ? void 0 : effect("raised"),
          children: [
            icon("Left icon", "check", "Show left icon"),
            words("Label", "Label", disabled ? off.text : look.text, "tab"),
            icon("Right icon", "close", "Show right icon"),
            ...State === "Focus" ? [ring(h.radius)] : []
          ]
        }
      };
    }));
    const badges = () => ["Dot", "Number"].flatMap((Type) => Object.entries(c.badge.styles).map(([Style, bg]) => ({
      props: { Type, Style },
      root: Type === "Dot" ? { kind: "frame", name: "", dir: "HORIZONTAL", width: lay.badgeDot, height: lay.badgeDot, bg, radius: c.badge.radius, children: [] } : {
        kind: "frame",
        name: "",
        dir: "HORIZONTAL",
        main: "CENTER",
        minWidth: lay.badgeNumber,
        minHeight: lay.badgeNumber,
        bg,
        radius: c.badge.radius,
        padH: c.badge.paddingHorizontal,
        children: [words("Number", "3", c.badge.text, "tag")]
      }
    })));
    const spinners = () => Object.entries(lay.spinner).map(([Size, size]) => ({ props: { Size }, root: __spreadProps(__spreadValues({}, spinner(size, c.spinner.track, c.spinner.arc)), { name: "" }) }));
    const messages = () => ROLES.map((role) => {
      const m = c.message;
      const color = fill(m.text, { role });
      return {
        props: { Type: capital2(role) },
        root: {
          kind: "frame",
          name: "",
          dir: "HORIZONTAL",
          cross: "MIN",
          width: lay.messageWidth,
          bg: fill(m.bg, { role }),
          border: fill(m.border, { role }),
          borderWidth: stroke,
          radius: m.radius,
          padV: m.padding,
          padH: m.padding,
          gap: m.gap,
          children: [
            { kind: "icon", name: "Icon", icon: m.icons[role], size: lay.icon, color: fill(m.icon, { role }) },
            { kind: "frame", name: "Text", dir: "VERTICAL", cross: "MIN", width: "fill", children: [
              words("Title", "Title", color, "label", { fill: true }),
              words("Body", "Something to know.", color, "body", { fill: true })
            ] },
            { kind: "icon", name: "Close", icon: "close", size: lay.icon, color, shownBy: "Show close" }
          ]
        }
      };
    });
    const tags = () => ["neutral", ...ROLES].map((role) => {
      const t = c.tag, look = role === "neutral" ? t.neutral : t.role;
      return {
        props: { Type: capital2(role) },
        root: {
          kind: "frame",
          name: "",
          dir: "HORIZONTAL",
          bg: fill(look.bg, { role }),
          border: fill(look.border, { role }),
          borderWidth: stroke,
          radius: t.radius,
          effect: effect("raised"),
          padV: t.paddingVertical,
          padH: t.paddingHorizontal,
          children: [words("Label", "Label", fill(look.text, { role }), "tag")]
        }
      };
    });
    const row2 = (n, State, Title, Trailing = "None") => ({ kind: "use", name: `Item ${n}`, set: "List item", variant: { State, Trailing }, texts: { Title }, off: ["Show icon", "Show description"], fill: true });
    const menu = () => [{
      props: {},
      root: {
        kind: "frame",
        name: "",
        dir: "VERTICAL",
        cross: "MIN",
        width: lay.menuWidth,
        bg: c.menu.bg,
        border: c.menu.border,
        borderWidth: stroke,
        radius: c.menu.radius,
        padV: c.menu.padding,
        padH: c.menu.padding,
        effect: effect("menu"),
        children: [{ kind: "frame", name: "Items", slotFor: "List item", dir: "VERTICAL", cross: "MIN", width: "fill", gap: c.menu.padding, children: [
          row2(1, "Selected", "Selected", "Check"),
          row2(2, "Default", "Menu item"),
          row2(3, "Default", "Menu item"),
          ...variables.has(c.listItem.states.Danger.text) ? [{ kind: "frame", name: "Divider", dir: "HORIZONTAL", width: "fill", height: 1, border: c.menu.border, borderWidth: stroke, bottomOnly: true, children: [] }, row2(4, "Danger", "Delete")] : []
        ] }]
      }
    }];
    const parts = (name) => ["Default", "Hover", "Focus", "Selected"].map((State) => {
      const segmented = name === "Segment", look = segmented ? c.segmentedControl : c.tabs;
      const selected = State === "Selected";
      const border = State === "Focus" ? look.focusBorder : selected ? segmented ? look.border : look.selectedBorder : void 0;
      return {
        props: { State },
        root: {
          kind: "frame",
          name: "",
          dir: "HORIZONTAL",
          main: "CENTER",
          minHeight: lay.tabHeight,
          padH: look.partPadding,
          bg: selected && segmented ? look.selectedBg : void 0,
          border,
          borderWidth: border && (selected && segmented ? stroke : strong),
          bottomOnly: selected && !segmented,
          radius: selected && !segmented ? void 0 : look.radius,
          effect: selected && segmented ? effect("lifted") : void 0,
          children: [words("Label", name, look.text[State], "tab")]
        }
      };
    });
    const bar = (part) => {
      const segmented = part === "Segment", s = c.segmentedControl;
      return [{
        props: {},
        root: __spreadProps(__spreadValues({
          kind: "frame",
          name: "",
          dir: "HORIZONTAL",
          border: segmented ? s.border : c.tabs.border,
          borderWidth: stroke,
          bottomOnly: !segmented
        }, segmented ? { bg: s.bg, radius: s.radius, padV: s.padding, padH: s.padding, effect: effect("sunken") } : {}), {
          // In a slot, like the rows of a menu.
          children: [{
            kind: "frame",
            name: "Items",
            slotFor: part,
            dir: "HORIZONTAL",
            gap: segmented ? s.gap : void 0,
            children: [1, 2, 3].map((n) => ({ kind: "use", name: `${part} ${n}`, set: part, variant: { State: n === 1 ? "Selected" : "Default" }, texts: { Label: `${part} ${n}` } }))
          }]
        })
      }];
    };
    const card = () => [{
      props: {},
      root: {
        kind: "frame",
        name: "",
        dir: "VERTICAL",
        cross: "MIN",
        width: lay.cardWidth,
        bg: c.card.bg,
        border: c.card.border,
        borderWidth: stroke,
        radius: c.card.radius,
        padV: c.card.padding,
        padH: c.card.padding,
        effect: effect("lifted"),
        // Everything is in one slot. Figma allows no properties on what is inside a slot: the text is edited directly.
        children: [{ kind: "frame", name: "Slot", slotFor: ANYTHING, slotProp: "Content", dir: "VERTICAL", cross: "MIN", width: "fill", gap: c.card.gap, children: [
          { kind: "frame", name: "Content", dir: "VERTICAL", cross: "MIN", width: "fill", gap: c.card.textGap, children: [
            words("Title", "Card title", c.card.title, "title", { fill: true, prop: void 0 }),
            words("Body", "Cards group related content on a raised surface.", c.card.body, "body", { fill: true, prop: void 0 })
          ] },
          { kind: "use", name: "Button", set: "Button", variant: { Size: "Medium", Style: "Brand", Hierarchy: "Primary", State: "Default" }, texts: { Label: "Continue" }, optional: true }
        ] }]
      }
    }];
    const dialogs = () => {
      const d = c.dialog;
      const button2 = (name, Style, Hierarchy, Label, shownBy) => ({ kind: "use", name, set: "Button", variant: { Size: "Medium", Style, Hierarchy, State: "Default" }, texts: { Label }, optional: true, shownBy });
      return Object.entries(d.types).filter(([, Style]) => variables.has(`color/bg/action/${c.button.styles[Style]}/default`)).map(([Type, Style]) => ({
        props: { Type },
        root: {
          kind: "frame",
          name: "",
          dir: "VERTICAL",
          cross: "MIN",
          width: lay.dialogWidth,
          bg: d.bg,
          border: d.border,
          borderWidth: stroke,
          radius: d.radius,
          pad: d.padding,
          gap: d.gap,
          effect: effect("menu"),
          children: [
            { kind: "frame", name: "Main", dir: "VERTICAL", cross: "MIN", width: "fill", gap: d.slotGap, children: [
              { kind: "frame", name: "Content", dir: "VERTICAL", cross: "MIN", width: "fill", gap: d.textGap, children: [
                { kind: "frame", name: "Header", dir: "HORIZONTAL", width: "fill", gap: d.headerGap, children: [
                  words("Title", "Dialog title", d.title, "title", { fill: true }),
                  { kind: "use", name: "Close", set: "Icon button", variant: { Size: "Medium", Style: "Brand", Hierarchy: "Ghost", State: "Default" }, texts: {}, icon: "close", optional: true, shownBy: "Show close" }
                ] },
                words("Body", "Explain what happens next.", d.body, "body", { fill: true, shownBy: "Show body" })
              ] },
              { kind: "frame", name: "Slot", slotFor: ANYTHING, slotProp: "Content", shownBy: "Show content", emptyHeight: lay.emptySlotHeight, dir: "VERTICAL", cross: "MIN", width: "fill", gap: d.slotGap, children: [] }
            ] },
            { kind: "frame", name: "Actions", dir: "HORIZONTAL", main: "MAX", width: "fill", gap: d.buttonGap, children: [
              button2("Cancel", "Brand", "Secondary", "Cancel", "Show cancel"),
              button2("Confirm", Style, "Primary", Type === "Danger" ? "Delete" : "Confirm")
            ] }
          ]
        }
      }));
    };
    const tooltips = () => Object.entries(c.tooltip.positions).map(([Position, side]) => ({
      props: { Position },
      root: {
        kind: "frame",
        name: "",
        dir: "HORIZONTAL",
        bg: c.tooltip.bg,
        radius: c.tooltip.radius,
        padV: c.tooltip.paddingVertical,
        padH: c.tooltip.paddingHorizontal,
        children: [
          ...side ? [{ kind: "arrow", name: "Arrow", side, size: lay.tooltipArrow, color: c.tooltip.bg }] : [],
          words("Label", "Tooltip", c.tooltip.text, "helper")
        ]
      }
    }));
    const avatars = () => Object.keys(lay.avatar).flatMap((Size) => ["Initials", "Icon"].map((Content) => {
      const a = c.avatar, initials = Content === "Initials";
      return {
        props: { Size, Content },
        root: {
          kind: "frame",
          name: "",
          dir: "HORIZONTAL",
          main: "CENTER",
          width: lay.avatar[Size],
          height: lay.avatar[Size],
          bg: initials ? a.initials.bg : a.icon.bg,
          border: a.border,
          borderWidth: stroke,
          radius: a.radius,
          children: [initials ? words("Initials", "AB", a.initials.text, Size === "Large" ? "label" : "tag", {}) : { kind: "icon", name: "Icon", icon: "user", size: lay.avatarIcon[Size], color: a.icon.icon, swap: "Icon" }]
        }
      };
    }));
    const listItems = () => Object.entries(c.listItem.states).flatMap(([State, s]) => ["None", "Chevron", "Check", "Switch", "Tag"].map((Trailing) => {
      const i = c.listItem;
      const trailing = {
        None: [],
        Chevron: [{ kind: "icon", name: "Chevron", icon: "chevron-right", size: lay.icon, color: s.chevron }],
        Check: [{ kind: "icon", name: "Check", icon: "check", size: lay.icon, color: s.icon }],
        Switch: [{ kind: "use", name: "Switch", set: "Switch", variant: { Selected: "On", State: State === "Disabled" ? "Disabled" : "Default" }, texts: {}, off: ["Show label"] }],
        Tag: [{ kind: "use", name: "Tag", set: "Tag", variant: { Type: "Neutral" }, texts: {} }]
      };
      return {
        props: { State, Trailing },
        root: {
          kind: "frame",
          name: "",
          dir: "HORIZONTAL",
          width: lay.listItemWidth,
          minHeight: lay.listItemHeight,
          bg: s.bg,
          border: s.border,
          borderWidth: s.border && strong,
          radius: i.radius,
          padV: i.paddingVertical,
          padH: i.paddingHorizontal,
          gap: i.gap,
          children: [
            { kind: "icon", name: "Icon", icon: "info", size: lay.icon, color: s.icon, swap: "Icon", shownBy: "Show icon" },
            { kind: "use", name: "Avatar", set: "Avatar", variant: { Size: "Medium", Content: "Initials" }, texts: {}, bg: s.avatar, optional: true, shownBy: "Show avatar" },
            { kind: "frame", name: "Text", dir: "VERTICAL", cross: "MIN", width: "fill", children: [
              words("Title", "List item", s.text, "body", { fill: true }),
              words("Description", "Description", s.description, "helper", { fill: true, shownBy: "Show description" })
            ] },
            ...trailing[Trailing]
          ]
        }
      };
    }));
    const fieldToggles = { "Show label": true, "Show helper": true };
    const make = {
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
      Card: () => add("Card", "Groups related content on a raised surface. Its content is in a slot.", card()),
      Dialog: () => add("Dialog", "Asks for a decision before going on. Put color/elevation/surface/scrim behind it.", dialogs(), { "Show close": true, "Show body": true, "Show content": false, "Show cancel": true }),
      Tooltip: () => add("Tooltip", "Explains a control on hover or focus. Position is where the tooltip is; the arrow points at the control.", tooltips()),
      Avatar: () => add("Avatar", "Stands for a person or a team.", avatars()),
      "List item": () => add("List item", "One row of a list, such as a setting or a person.", listItems(), { "Show icon": true, "Show avatar": false, "Show description": true }),
      Menu: () => add("Menu", "A list of actions or choices. Its rows are list items, in a slot.", menu())
    };
    for (const name of componentNames(spec)) if (choices.components.includes(name)) make[name]();
    const layers = plan.sets.flatMap((s) => s.variants.flatMap((v) => allLayers(v.root)));
    const usedEffects = new Set(layers.map((l) => l.kind === "frame" ? l.effect : void 0));
    for (const e of Object.values(c.effectStyles)) {
      if (typeof e === "object" && usedEffects.has(e.name)) plan.effectStyles.push({ name: e.name, layers: e.shadows.flatMap((s) => spec.showcase.shadows[s]) });
    }
    const lost = plan.effectStyles.filter((e) => e.layers.some((l) => !variables.has(l.color)));
    if (lost.length) {
      plan.problems.push(`No component was made: the file does not have the shadow tokens. Update the tokens first, or turn shadows and effects off.`);
      return __spreadProps(__spreadValues({}, plan), { sets: [], effectStyles: [] });
    }
    const usedIcons = new Set(layers.map((l) => l.kind === "icon" || l.kind === "use" ? l.icon : ""));
    plan.icons = Object.keys(ICONS).filter((n) => usedIcons.has(n));
    return plan;
  }
  function allLayers(l) {
    return l.kind === "frame" ? [l, ...l.children.flatMap(allLayers)] : [l];
  }
  function withWhatIsThere(set, has) {
    const missing = /* @__PURE__ */ new Set();
    const variants = set.variants.filter((v) => {
      const lacks = allLayers(v.root).flatMap((l) => l.kind === "use" && !l.optional && !has(l.set) ? [l.set] : []);
      for (const name of lacks) missing.add(name);
      return lacks.length === 0;
    });
    const empty = (l) => l.kind === "frame" && l.children.length > 0 && l.children.every((c) => c.kind === "use" && !has(c.set));
    const trim = (f) => __spreadProps(__spreadValues({}, f), { children: f.children.filter((c) => !empty(c)).map((c) => c.kind === "frame" ? trim(c) : c) });
    return { set: __spreadProps(__spreadValues({}, set), { variants: variants.map((v) => __spreadProps(__spreadValues({}, v), { root: trim(v.root) })) }), missing: [...missing] };
  }
  function layerVariables(root) {
    const names = allLayers(root).flatMap((l) => {
      var _a;
      return l.kind === "frame" ? [l.bg, l.border, l.borderWidth, l.radius, l.padV, l.padH, ...Object.values((_a = l.pad) != null ? _a : {}), l.gap] : l.kind === "ring" ? [l.border, l.borderWidth, l.gap, l.radius] : l.kind === "use" ? [l.bg] : [l.color];
    });
    return [...new Set(names.filter((n) => n !== void 0))];
  }
  function propertyOrder(set) {
    const names = set.variants.flatMap((v) => allLayers(v.root)).flatMap((l) => {
      var _a;
      return [
        "shownBy" in l ? l.shownBy : void 0,
        l.kind === "text" ? l.prop : l.kind === "icon" ? l.swap : l.kind === "frame" && l.slotFor ? (_a = l.slotProp) != null ? _a : l.name : void 0
      ];
    });
    const order = [];
    let last = -1;
    for (const n of names) {
      if (n === void 0) continue;
      const at = order.indexOf(n);
      if (at < 0) order.splice(last + 1, 0, n);
      last = at < 0 ? last + 1 : at;
    }
    return order;
  }
  var variantName = (props) => Object.entries(props).map(([k, v]) => `${k}=${v}`).join(", ");
  function alreadyThere(spec, names, theirs) {
    var _a;
    const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const own = new Map([...theirs].map((n) => [plain(n), n]));
    const chosen = componentNames(spec);
    const skip = /* @__PURE__ */ new Map();
    for (const page of spec.components.pages) {
      const found = (c) => {
        var _a2;
        return (_a2 = own.get(plain(c))) != null ? _a2 : page.components.length === 1 ? own.get(plain(page.name)) : void 0;
      };
      const withParts = page.components.some((c) => !chosen.includes(c));
      const first = page.components.map(found).find((n) => n);
      for (const c of page.components) {
        const match = (_a = found(c)) != null ? _a : withParts ? first : void 0;
        if (match && names.includes(c)) skip.set(c, match);
      }
    }
    return skip;
  }

  // src/components-figma.ts
  var PAGE_TAG4 = "components-page";
  var SET_TAG = "component";
  var ICONS_PAGE = "Icon";
  var OLD_PAGE = "1";
  var FILE_IDS = "component-ids";
  var LAYER_TAG = "component-layer";
  var NAMESPACE = "tokenseed";
  var GAP3 = 24;
  var PAD = 32;
  var SPACE = 120;
  var getTag = (n, key) => n.getSharedPluginData(NAMESPACE, key) || n.getPluginData(key);
  var setTag = (n, key, value) => n.setSharedPluginData(NAMESPACE, key, value);
  async function writeComponents(spec, choices) {
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const theme = collections.find((c) => c.name === "Theme");
    const appearance = collections.find((c) => c.name === "Appearance");
    if (!theme || !appearance) throw new Error("This file has no Theme and Appearance tokens. Generate them first.");
    const all = await figma.variables.getLocalVariablesAsync();
    const vars = /* @__PURE__ */ new Map();
    for (const v of all) if (v.variableCollectionId === theme.id || v.variableCollectionId === appearance.id) vars.set(v.name, v);
    const styles = new Map((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));
    const planFor = (c) => buildComponents(spec, c, { variables: vars.keys(), textStyles: styles.keys() });
    let plan = planFor(choices);
    const problems = [...plan.problems];
    if (plan.sets.length === 0) return { pages: [], created: 0, updated: 0, skipped: [], problems };
    const ctx = { vars, styles, effects: /* @__PURE__ */ new Map(), icons: /* @__PURE__ */ new Map(), swaps: /* @__PURE__ */ new Map(), made: /* @__PURE__ */ new Map() };
    await findMade(ctx);
    const renamed = choices.components.some((c) => c === "Segmented control" || c === "Tabs") && renameSegmented(ctx, plan);
    const theirs = await findTheirs();
    const skip = alreadyThere(spec, plan.sets.map((s) => s.name).filter((n) => !ctx.made.has(n)), theirs.keys());
    const skipped = [...skip].filter(([name]) => componentNames(spec).includes(name)).map(([name, own]) => `${name} was skipped: your file already has "${own}" on the page "${theirs.get(own)}".`);
    if (skip.size) plan = planFor(__spreadProps(__spreadValues({}, choices), { components: choices.components.filter((c) => !skip.has(c)) }));
    if (plan.sets.length === 0) return { pages: [], created: 0, updated: 0, skipped, problems };
    const layers = (l) => l.kind === "frame" ? [l, ...l.children.flatMap(layers)] : [l];
    const used = new Set(plan.sets.flatMap((s) => s.variants.flatMap((v) => layers(v.root))).flatMap((l) => l.kind === "text" ? [l.style] : []));
    await loadStyleFonts(used, styles, all, theme, problems);
    if (renamed) relabelSegments(ctx);
    const needed = /* @__PURE__ */ new Set(), home = /* @__PURE__ */ new Map();
    for (const { name } of plan.sets) {
      const page = pageAround(ctx.made.get(name));
      if (page && getTag(page, PAGE_TAG4) !== OLD_PAGE) {
        await page.loadAsync();
        home.set(name, page);
      } else needed.add(name);
    }
    if (plan.icons.some((n) => {
      const page = pageAround(ctx.made.get(`Icon/${n}`));
      return !page || getTag(page, PAGE_TAG4) === OLD_PAGE;
    })) needed.add(ICONS_PAGE);
    const pageOf = await preparePages(plan.pages, needed, problems);
    for (const [name, page] of home) pageOf.set(name, page);
    const effectStyles = await figma.getLocalEffectStylesAsync();
    for (const e of plan.effectStyles) {
      let s = effectStyles.find((x) => x.name === e.name);
      if (!s) {
        s = figma.createEffectStyle();
        s.name = e.name;
      }
      s.effects = e.layers.map((l) => shadowEffect(l, vars));
      ctx.effects.set(e.name, s);
    }
    drawIcons(pageOf.get(ICONS_PAGE), plan.icons, ctx);
    const pages = /* @__PURE__ */ new Set();
    let created = 0, updated = 0;
    for (const set of plan.sets) {
      try {
        const existing = ctx.made.has(set.name);
        const page = pageOf.get(set.name);
        const now = withWhatIsThere(set, (name) => ctx.made.has(name));
        if (now.set.variants.length === 0) throw new Error(`it needs ${now.missing.join(" and ")}, which the plugin has not made in this file.`);
        for (const name of now.missing) problems.push(`${set.name} has no variants with a ${name}, because the plugin has not made ${name} in this file. Choose both, then generate again.`);
        await writeSet(page, now.set, ctx, problems);
        pages.add(page.name);
        if (componentNames(spec).includes(set.name)) {
          if (existing) updated++;
          else created++;
        }
      } catch (e) {
        problems.push(`${set.name} was not finished: ${errorText(e)}`);
      }
    }
    setTag(figma.root, FILE_IDS, JSON.stringify(Object.fromEntries([...ctx.made].map(([name, n]) => [name, n.id]))));
    return { pages: [...pages], created, updated, skipped, problems: [...new Set(problems)] };
  }
  function pageAround(node) {
    let n = node;
    while (n && n.type !== "PAGE") n = n.parent;
    return n != null ? n : void 0;
  }
  async function findMade(ctx) {
    let ids = {};
    try {
      ids = JSON.parse(getTag(figma.root, FILE_IDS) || "{}");
    } catch (e) {
    }
    for (const [name, id] of Object.entries(ids)) {
      const n = await figma.getNodeByIdAsync(id);
      if (((n == null ? void 0 : n.type) === "COMPONENT" || (n == null ? void 0 : n.type) === "COMPONENT_SET") && !n.removed && pageAround(n) && getTag(n, SET_TAG) === name) ctx.made.set(name, n);
    }
    for (const page of figma.root.children.filter((p) => getTag(p, PAGE_TAG4))) {
      await page.loadAsync();
      for (const n of page.findAllWithCriteria({ types: ["COMPONENT", "COMPONENT_SET"] })) {
        const tag = getTag(n, SET_TAG);
        if (tag && !ctx.made.has(tag)) ctx.made.set(tag, n);
      }
    }
  }
  function renameSegmented(ctx, plan) {
    var _a;
    const bar = ctx.made.get("Tabs"), part = ctx.made.get("Tab");
    if (!bar || !Array.isArray(bar.fills) || bar.fills.length === 0 || ctx.made.has("Segmented control")) return false;
    const pageName = (name) => plan.pages.find((p) => p.components.includes(name)).name;
    const page = pageAround(bar);
    for (const [node, before, now] of [[part, "Tab", "Segment"], [bar, "Tabs", "Segmented control"]]) {
      if (!node) continue;
      ctx.made.delete(before);
      ctx.made.set(now, node);
      setTag(node, SET_TAG, now);
      if (node.name === before) node.name = figmaName(now);
      const about = { Segment: "One option of a segmented control.", "Segmented control": "Picks one of a few options, and applies it right away. Its segments are in a slot." }[now];
      if (["One tab of a tab bar.", "Switches between views."].includes(node.description)) node.description = about;
    }
    if (bar.type === "COMPONENT") for (const n of bar.children) {
      const number = (_a = /^Tab (\d+)$/.exec(getTag(n, LAYER_TAG))) == null ? void 0 : _a[1];
      if (!number) continue;
      if (n.name === `Tab ${number}`) n.name = `Segment ${number}`;
      setTag(n, LAYER_TAG, `Segment ${number}`);
    }
    if (page && getTag(page, PAGE_TAG4) === pageName("Tabs")) {
      if (page.name === pageName("Tabs")) page.name = pageName("Segmented control");
      setTag(page, PAGE_TAG4, pageName("Segmented control"));
    }
    return true;
  }
  function relabelSegments(ctx) {
    var _a, _b;
    const bar = ctx.made.get("Segmented control"), part = ctx.made.get("Segment");
    for (const [key, d] of Object.entries((_a = part == null ? void 0 : part.componentPropertyDefinitions) != null ? _a : {})) if (d.type === "TEXT" && d.defaultValue === "Tab") part.editComponentProperty(key, { defaultValue: "Segment" });
    if ((bar == null ? void 0 : bar.type) === "COMPONENT") {
      for (const n of bar.children) if (n.type === "INSTANCE") {
        for (const [key, p] of Object.entries(n.componentProperties)) {
          const number = p.type === "TEXT" ? (_b = /^Tab (\d+)$/.exec(String(p.value))) == null ? void 0 : _b[1] : void 0;
          if (number) n.setProperties({ [key]: `Segment ${number}` });
        }
      }
    }
  }
  async function findTheirs() {
    var _a;
    const found = /* @__PURE__ */ new Map();
    for (const page of figma.root.children) {
      await page.loadAsync();
      for (const n of page.findAllWithCriteria({ types: ["COMPONENT", "COMPONENT_SET"] })) {
        if (((_a = n.parent) == null ? void 0 : _a.type) !== "COMPONENT_SET" && !getTag(n, SET_TAG) && !found.has(n.name)) found.set(n.name, page.name);
      }
    }
    return found;
  }
  async function preparePages(defs, needed, problems) {
    const find = (name) => {
      var _a;
      return (_a = figma.root.children.find((p) => getTag(p, PAGE_TAG4) === name)) != null ? _a : figma.root.children.find((p) => p.name === name);
    };
    const pageOf = /* @__PURE__ */ new Map();
    let before;
    let refused = false;
    for (const def of defs) {
      let page = find(def.name);
      if (!page && def.components.some((c) => needed.has(c))) {
        try {
          page = figma.createPage();
          page.name = def.name;
          const after = before ? void 0 : defs.map((d) => find(d.name)).find((p) => p && p !== page);
          if (before) figma.root.insertChild(figma.root.children.indexOf(before) + 1, page);
          else if (after) figma.root.insertChild(figma.root.children.indexOf(after), page);
        } catch (e) {
          if (!before) throw new Error(`Figma did not allow a new page for the components: ${errorText(e)}`);
          page = before;
          refused = true;
        }
      }
      if (!page) continue;
      if (def.components.some((c) => needed.has(c))) {
        if (page !== before) setTag(page, PAGE_TAG4, def.name);
        await page.loadAsync();
        for (const c of def.components) pageOf.set(c, page);
      }
      before = page;
    }
    if (refused) problems.push("Figma did not allow a new page for every component, so some share a page. Your Figma plan may limit the pages in a file.");
    return pageOf;
  }
  function leaveOldPage(node, page) {
    var _a;
    if (((_a = node.parent) == null ? void 0 : _a.type) !== "PAGE" || node.parent === page || getTag(node.parent, PAGE_TAG4) !== OLD_PAGE) return;
    const y = nextY(page);
    page.appendChild(node);
    node.x = 0;
    node.y = y;
  }
  function nextY(page) {
    return page.children.length ? Math.max(...page.children.map((n) => n.y + n.height)) + SPACE : 0;
  }
  function drawIcons(page, names, ctx) {
    if (page) makeIcons(page, names, ctx);
    for (const n of names) ctx.icons.set(n, ctx.made.get(`Icon/${n}`));
  }
  function makeIcons(page, names, ctx) {
    const top = nextY(page);
    let x = 0;
    for (const n of names) {
      const icon = ctx.made.get(`Icon/${n}`);
      if (!icon) continue;
      const from = icon.parent;
      leaveOldPage(icon, page);
      if (icon.parent !== from) {
        icon.x = x;
        icon.y = top;
        x += 24 + GAP3;
      }
    }
    const missing = names.filter((n) => {
      var _a;
      return ((_a = ctx.made.get(`Icon/${n}`)) == null ? void 0 : _a.type) !== "COMPONENT";
    });
    const y = missing.length ? nextY(page) : 0;
    missing.forEach((name, i) => {
      const c = figma.createComponent();
      c.name = figmaName(`Icon/${name}`);
      c.resize(24, 24);
      c.fills = [];
      page.appendChild(c);
      c.x = i * (24 + GAP3);
      c.y = y;
      try {
        const svg = figma.createNodeFromSvg(`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="${ICONS[name]}" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
        c.appendChild(svg);
        const shapes = svg.findAllWithCriteria({ types: ["VECTOR"] }).map((v) => {
          const outline2 = v.outlineStroke();
          if (!outline2) return v;
          c.appendChild(outline2);
          return outline2;
        });
        const shape = figma.flatten(shapes, c);
        shape.name = "vector";
        if (!svg.removed) svg.remove();
        shape.constraints = { horizontal: "SCALE", vertical: "SCALE" };
        if (ctx.vars.has("color/icon/default")) shape.fills = [paint2(ctx, "color/icon/default", shape)];
      } catch (e) {
        c.remove();
        throw e;
      }
      setTag(c, SET_TAG, `Icon/${name}`);
      ctx.made.set(`Icon/${name}`, c);
    });
  }
  async function writeSet(page, def, ctx, problems) {
    var _a;
    const single = def.variants.length === 1 && Object.keys(def.variants[0].props).length === 0;
    const old = ctx.made.get(def.name);
    const fresh = [];
    let y = 0;
    await checkSlots(old, def, ctx);
    if ((old == null ? void 0 : old.type) === "COMPONENT_SET" && (def.added || def.retired)) await updateVariants(old, def, problems);
    const extra = old ? extraProps(old, def.variants[0].props) : {};
    for (const [k, v] of Object.entries((_a = def.retired) != null ? _a : {})) if (k in extra) extra[k] = v;
    ctx.swaps.clear();
    if (old) {
      for (const [key, d] of Object.entries(old.componentPropertyDefinitions)) {
        if (d.type !== "INSTANCE_SWAP") continue;
        const icon = await figma.getNodeByIdAsync(String(d.defaultValue));
        if ((icon == null ? void 0 : icon.type) === "COMPONENT") ctx.swaps.set(key.split("#")[0], icon);
      }
      if (old.name === def.name) old.name = figmaName(def.name);
    }
    const inSet = (old == null ? void 0 : old.type) === "COMPONENT_SET" ? old.children.filter((c) => c.type === "COMPONENT") : [];
    if (old) leaveOldPage(old, page);
    else y = nextY(page);
    try {
      const links = [];
      const nodes = [];
      for (const v of def.variants) {
        const props = __spreadValues(__spreadValues({}, v.props), extra);
        const name = Object.keys(props).length ? variantName(props) : figmaName(def.name);
        let node = (old == null ? void 0 : old.type) === "COMPONENT" ? old : inSet.find((c) => sameVariant(c.name, props));
        if (!node) {
          node = figma.createComponent();
          fresh.push(node);
          node.name = name;
          ((old == null ? void 0 : old.type) === "COMPONENT_SET" ? old : page).appendChild(node);
        }
        await drawFrame(node, v.root, ctx, links);
        nodes.push(node);
      }
      let owner;
      if ((old == null ? void 0 : old.type) === "COMPONENT_SET") {
        for (const n of nodes) if (n.parent !== old) old.appendChild(n);
        owner = old;
      } else if (single) owner = nodes[0];
      else {
        owner = figma.combineAsVariants(nodes, page);
        fresh.push(owner);
        owner.cornerRadius = PAD;
        owner.fills = [paint2(ctx, "color/elevation/surface/canvas/default", owner)];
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
  async function updateVariants(set, def, problems) {
    var _a, _b;
    const added = (_a = def.added) != null ? _a : {}, retired = (_b = def.retired) != null ? _b : {};
    const own = Object.keys(def.variants[0].props);
    const today = (p) => {
      var _a2;
      const now = (_a2 = def.states) == null ? void 0 : _a2[p.State];
      return now && !Object.keys(now).some((k) => k !== "State" && k in p) ? __spreadValues(__spreadValues({}, p), now) : p;
    };
    const list = set.children.map((node) => ({ node, props: __spreadValues(__spreadValues(__spreadValues({}, retired), added), today(propsOf(node.name))) }));
    const hadRetired = Object.keys(retired).some((k) => set.children.some((n) => k in propsOf(n.name)));
    const used = async (n) => (await n.getInstancesAsync()).length > 0;
    const drop = (v) => {
      list.splice(list.indexOf(v), 1);
      v.node.remove();
    };
    for (const v of [...list]) {
      const twin = list.includes(v) && list.find((o) => o !== v && sameVariant(variantName(o.props), v.props));
      if (!twin) continue;
      if (!await used(twin.node)) drop(twin);
      else if (!await used(v.node)) drop(v);
      else throw new Error(`two variants stand for ${variantName(v.props)}, and both are in use. Delete one of them, then generate again.`);
    }
    if (hadRetired) {
      const gone = (p) => Object.keys(retired).some((k) => p[k] !== retired[k]);
      const theirs = list.some((v) => Object.keys(v.props).some((k) => !own.includes(k) && !(k in retired)));
      if (!theirs) {
        const old = list.filter((v) => gone(v.props));
        const published = old.length > 0 && await isPublished(set);
        let kept = 0;
        for (const v of old) {
          const now = __spreadValues({}, v.props);
          for (const k of Object.keys(retired)) delete now[k];
          const ours = def.variants.some((d) => sameVariant(variantName(d.props), now)) && v.node.children.every((n) => getTag(n, LAYER_TAG));
          if (ours && !published && !await used(v.node)) drop(v);
          else kept++;
        }
        if (kept) problems.push(`${def.name} has one size now. ${kept} variant(s) in other sizes stay in the file, because they are in use, published, or changed by you.`);
      }
      if (list.some((v) => gone(v.props))) {
        for (const v of list) rename(v);
        return;
      }
    }
    for (const v of list) {
      for (const k of Object.keys(retired)) delete v.props[k];
      rename(v);
    }
    function rename({ node, props }) {
      if (!sameVariant(node.name, props)) node.name = variantName(props);
    }
  }
  async function isPublished(set) {
    try {
      return await set.getPublishStatusAsync() !== "UNPUBLISHED";
    } catch (e) {
      return true;
    }
  }
  var propsOf = (name) => Object.fromEntries(name.split(", ").map((p) => p.split("=")));
  async function linkClicks(def, nodes) {
    var _a;
    const find = (props) => nodes[def.variants.findIndex((v) => sameVariant(variantName(v.props), props))];
    for (const { from, to, seconds } of (_a = def.clicks) != null ? _a : []) {
      const node = find(from), target = find(to);
      if (!node || !target || node.reactions.length) continue;
      await node.setReactionsAsync([{
        trigger: { type: "ON_CLICK" },
        actions: [{ type: "NODE", destinationId: target.id, navigation: "CHANGE_TO", transition: { type: "SMART_ANIMATE", easing: { type: "EASE_OUT" }, duration: seconds }, preserveScrollPosition: false }]
      }]);
    }
  }
  function extraProps(owner, own) {
    const extra = {};
    if (owner.type === "COMPONENT_SET") for (const [key, d] of Object.entries(owner.componentPropertyDefinitions)) {
      if (d.type === "VARIANT" && !(key in own)) extra[key] = String(d.defaultValue);
    }
    return extra;
  }
  function sameVariant(name, props) {
    return name.split(", ").sort().join() === variantName(props).split(", ").sort().join();
  }
  function inOwnComponent(n) {
    if (n.id.startsWith("I")) return false;
    for (let p = n.parent; p; p = p.parent) {
      if (p.type === "INSTANCE") return false;
      if (p.type === "PAGE") return false;
      if (getTag(p, SET_TAG)) return true;
    }
    return true;
  }
  var isSlot = (n) => (n == null ? void 0 : n.type) === "SLOT";
  async function checkSlots(old, def, ctx) {
    for (const slot of def.variants[0].root.children) {
      if (slot.kind !== "frame" || !slot.slotFor) continue;
      if ((old == null ? void 0 : old.type) === "COMPONENT" && old.children.some((n) => isSlot(n) && getTag(n, LAYER_TAG) === slot.name)) continue;
      if (slot.slotFor !== ANYTHING && (old == null ? void 0 : old.type) === "COMPONENT" && (await partsForSlot(old, slot, ctx)).length) continue;
      for (const l of slot.children) {
        const main = l.kind === "use" ? ctx.made.get(l.set) : void 0;
        if (l.kind !== "use" || l.optional || (main == null ? void 0 : main.type) !== "COMPONENT_SET") continue;
        const wanted = __spreadValues(__spreadValues({}, l.variant), extraProps(main, l.variant));
        if (!main.children.some((c) => sameVariant(c.name, wanted))) throw new Error(`the ${l.set} component in this file is from an earlier version. Choose ${l.set} too, then generate again.`);
      }
      if ((old == null ? void 0 : old.type) === "COMPONENT" && (!(await old.getInstancesAsync()).every(inOwnComponent) || await isPublished(old))) {
        throw new Error("it is used in a design or published, and the text typed there would be lost with the new version. It stays as it is. To get the new one, delete those copies and unpublish it, then generate again.");
      }
    }
  }
  async function partsForSlot(node, slot, ctx) {
    var _a;
    const parts = [];
    if (slot.slotFor === ANYTHING) return parts;
    for (const n of node.children) {
      if (n.type !== "INSTANCE") continue;
      const main = await n.getMainComponentAsync();
      if (main && ((_a = main.parent) != null ? _a : main) === ctx.made.get(slot.slotFor)) parts.push(n);
    }
    return parts;
  }
  function makeSlot(parent, slot, links) {
    var _a;
    let owner = parent;
    while (owner.type !== "COMPONENT") owner = owner.parent;
    const node = owner.createSlot();
    if (parent !== owner) parent.appendChild(node);
    node.name = slot.name;
    setTag(node, LAYER_TAG, slot.name);
    links.push({ node, field: "slotContentId", prop: (_a = slot.slotProp) != null ? _a : slot.name, slot });
    return node;
  }
  function unlink(owner, parts, slot) {
    var _a;
    const texts = new Set(allLayers(slot).flatMap((l) => l.kind === "text" ? [l.name] : []));
    for (const [key, d] of Object.entries(owner.componentPropertyDefinitions)) if (d.type === "TEXT" && texts.has(key.split("#")[0])) owner.deleteComponentProperty(key);
    for (const n of parts.flatMap((p) => "findAll" in p && p.type !== "INSTANCE" ? [p, ...p.findAll((x) => !x.id.startsWith("I"))] : [p])) {
      if (Object.keys((_a = n.componentPropertyReferences) != null ? _a : {}).length) n.componentPropertyReferences = {};
    }
  }
  async function orderProperties(owner, def) {
    var _a;
    const nameOf = (key) => key.split("#")[0];
    const wanted = propertyOrder(def);
    const defs = Object.entries(owner.componentPropertyDefinitions).filter(([k, d]) => d.type !== "VARIANT" && wanted.includes(nameOf(k)));
    const place = ([k]) => wanted.indexOf(nameOf(k));
    const right = [...defs].sort((a, b) => place(a) - place(b));
    if (right.every((d, i) => d === defs[i])) return;
    if (defs.some(([, d]) => {
      var _a2;
      return Object.keys((_a2 = d.boundVariables) != null ? _a2 : {}).length;
    })) return;
    const variants = owner.children.filter((c) => c.type === "COMPONENT");
    const instances = (await Promise.all(variants.map((v) => v.getInstancesAsync()))).flat();
    if (!instances.every(inOwnComponent) || await isPublished(owner)) return;
    const keysNow = new Set(defs.map(([k]) => k));
    const typed = instances.map((node) => ({ node, values: Object.entries(node.componentProperties).filter(([k, p]) => keysNow.has(k) && p.type !== "SLOT").map(([k, p]) => [k, p.value]) }));
    const linked = variants.flatMap((v) => v.findAll((n) => !n.id.startsWith("I"))).map((node) => {
      var _a2;
      return { node, refs: Object.entries((_a2 = node.componentPropertyReferences) != null ? _a2 : {}) };
    }).filter(({ refs }) => refs.some(([, key]) => keysNow.has(key)));
    const keys = /* @__PURE__ */ new Map();
    for (const [k] of defs) owner.deleteComponentProperty(k);
    for (const [k, d] of right) {
      keys.set(k, owner.addComponentProperty(nameOf(k), d.type, d.type === "SLOT" ? "" : d.defaultValue, __spreadValues(__spreadValues({}, ((_a = d.preferredValues) == null ? void 0 : _a.length) ? { preferredValues: d.preferredValues } : {}), d.type === "SLOT" && d.slotSettings ? { slotSettings: d.slotSettings } : {})));
    }
    for (const { node, refs } of linked) node.componentPropertyReferences = Object.fromEntries(refs.map(([field, key]) => {
      var _a2;
      return [field, (_a2 = keys.get(key)) != null ? _a2 : key];
    }));
    for (const { node, values } of typed) node.setProperties(Object.fromEntries(values.map(([k, value]) => [keys.get(k), value])));
  }
  function linkProperties(owner, def, links, ctx) {
    var _a, _b;
    const known = new Map(Object.keys(owner.componentPropertyDefinitions).map((k) => [k.split("#")[0], k]));
    const byNode = /* @__PURE__ */ new Map();
    const order = propertyOrder(def);
    const unused = /* @__PURE__ */ new Set();
    for (const { node, field, prop, slot } of [...links].sort((a, b) => order.indexOf(a.prop) - order.indexOf(b.prop))) {
      let key = known.get(prop);
      if (!key) {
        if (field === "characters") key = owner.addComponentProperty(prop, "TEXT", node.characters);
        else if (field === "visible") key = owner.addComponentProperty(prop, "BOOLEAN", (_a = def.toggles[prop]) != null ? _a : true);
        else if (field === "slotContentId") {
          const main = ctx.made.get(slot.slotFor);
          key = owner.addComponentProperty(prop, "SLOT", "", __spreadProps(__spreadValues({}, main ? { preferredValues: [{ type: main.type, key: main.key }] } : {}), { slotSettings: { stretchChildOnInsert: slot.dir === "VERTICAL" } }));
        } else key = owner.addComponentProperty(prop, "INSTANCE_SWAP", ctx.icons.get(getTag(node, "icon")).id);
        known.set(prop, key);
      }
      const own = isSlot(node) ? (_b = node.componentPropertyReferences) == null ? void 0 : _b.slotContentId : void 0;
      if (field === "slotContentId" && own && own !== key) unused.add(own);
      byNode.set(node, __spreadProps(__spreadValues(__spreadValues({}, own ? { slotContentId: own } : {}), byNode.get(node)), { [field]: key }));
    }
    for (const [node, refs] of byNode) node.componentPropertyReferences = refs;
    for (const key of unused) if (key in owner.componentPropertyDefinitions) owner.deleteComponentProperty(key);
  }
  function arrange(set, def, nodes) {
    const last = Object.keys(def.variants[0].props).slice(-1)[0];
    const columns = [...new Set(def.variants.map((v) => v.props[last]))];
    const rowKey = (p) => variantName(__spreadProps(__spreadValues({}, p), { [last]: "" }));
    const rows = [...new Set(def.variants.map((v) => rowKey(v.props)))];
    const at = (i) => [columns.indexOf(def.variants[i].props[last]), rows.indexOf(rowKey(def.variants[i].props))];
    const widths = columns.map((_, c) => Math.max(...nodes.filter((_2, i) => at(i)[0] === c).map((n) => n.width)));
    const heights = rows.map((_, r) => Math.max(...nodes.filter((_2, i) => at(i)[1] === r).map((n) => n.height)));
    const before = (list, n) => list.slice(0, n).reduce((sum, x) => sum + x + GAP3, PAD);
    nodes.forEach((n, i) => {
      const [c, r] = at(i);
      n.x = before(widths, c);
      n.y = before(heights, r);
    });
    let bottom = before(heights, rows.length);
    let right = before(widths, columns.length);
    for (const n of set.children) if (!nodes.includes(n)) {
      n.x = PAD;
      n.y = bottom;
      bottom += n.height + GAP3;
      right = Math.max(right, PAD + n.width + GAP3);
    }
    set.resizeWithoutConstraints(right - GAP3 + PAD, bottom - GAP3 + PAD);
  }
  async function drawFrame(node, f, ctx, links, keepContent = false) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
    node.layoutMode = f.dir;
    node.clipsContent = clipsContent(f);
    node.primaryAxisAlignItems = (_a = f.main) != null ? _a : "MIN";
    node.counterAxisAlignItems = (_b = f.cross) != null ? _b : "CENTER";
    node.fills = f.bg ? [paint2(ctx, f.bg, node)] : [];
    node.strokes = f.border ? [paint2(ctx, f.border, node)] : [];
    node.strokeAlign = "INSIDE";
    node.strokesIncludedInLayout = false;
    const width = f.borderWidth;
    bind(node, ["strokeBottomWeight"], ctx, width);
    bind(node, ["strokeTopWeight", "strokeLeftWeight", "strokeRightWeight"], ctx, f.bottomOnly ? void 0 : width);
    bind(node, ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"], ctx, f.radius);
    bind(node, ["paddingTop"], ctx, (_d = (_c = f.pad) == null ? void 0 : _c.top) != null ? _d : f.padV);
    bind(node, ["paddingBottom"], ctx, (_f = (_e = f.pad) == null ? void 0 : _e.bottom) != null ? _f : f.padV);
    bind(node, ["paddingLeft"], ctx, (_h = (_g = f.pad) == null ? void 0 : _g.left) != null ? _h : f.padH);
    bind(node, ["paddingRight"], ctx, (_j = (_i = f.pad) == null ? void 0 : _i.right) != null ? _j : f.padH);
    bind(node, ["itemSpacing"], ctx, f.gap);
    await node.setEffectStyleIdAsync(f.effect ? ctx.effects.get(f.effect).id : "");
    if (!f.effect) node.effects = [];
    if (!keepContent) await drawContent(node, f, ctx, links);
    node.minHeight = (_k = f.minHeight) != null ? _k : null;
    node.minWidth = (_l = f.minWidth) != null ? _l : null;
    const fixedW = typeof f.width === "number", fixedH = typeof f.height === "number";
    if (fixedW || fixedH) node.resize(fixedW ? f.width : node.width, fixedH ? f.height : node.height);
    node.layoutSizingHorizontal = fixedW ? "FIXED" : f.width === "fill" ? "FILL" : "HUG";
    node.layoutSizingVertical = fixedH ? "FIXED" : f.height === "fill" ? "FILL" : "HUG";
    const ring = f.children.find((c) => c.kind === "ring");
    const arrow = f.children.find((c) => c.kind === "arrow");
    if ((arrow == null ? void 0 : arrow.kind) === "arrow") placeArrow(node.children.find((n) => getTag(n, LAYER_TAG) === arrow.name), node, arrow);
    if ((ring == null ? void 0 : ring.kind) === "ring") placeRing(node.children.find((n) => getTag(n, LAYER_TAG) === ring.name), node, ctx.vars.get(ring.gap));
  }
  async function drawContent(node, f, ctx, links) {
    const wanted = new Set(f.children.map((c) => c.name));
    for (const c of f.children) {
      if (c.kind !== "frame") continue;
      if (!c.slotFor) regroup(node, c, wanted);
      else if (!node.children.some((n) => isSlot(n) && getTag(n, LAYER_TAG) === c.name)) {
        const anything = c.slotFor === ANYTHING;
        if (anything) {
          for (const g of c.children) if (g.kind === "frame") regroup(node, g, wanted);
        }
        const parts = anything ? node.children.filter((n) => c.children.some((l) => l.name === getTag(n, LAYER_TAG))) : await partsForSlot(node, c, ctx);
        if (!parts.length) continue;
        if (anything) unlink(node, parts, c);
        const slot = makeSlot(node, c, links);
        for (const p of parts) slot.appendChild(p);
        if (anything) await drawFrame(slot, c, ctx, links);
      }
    }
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
  function regroup(node, group, wanted) {
    if (node.children.some((n) => getTag(n, LAYER_TAG) === group.name)) return;
    const inside = new Set(group.children.map((c) => c.name));
    const belongs = (n) => inside.has(getTag(n, LAYER_TAG));
    let frame2 = node.children.find((n) => n.type === "FRAME" && !getTag(n, LAYER_TAG) && n.children.length > 0 && n.children.every(belongs));
    if (!frame2) {
      const loose = node.children.filter((n) => belongs(n) && !wanted.has(getTag(n, LAYER_TAG)));
      if (!loose.length) return;
      frame2 = figma.createFrame();
      node.appendChild(frame2);
      for (const n of loose) frame2.appendChild(n);
    }
    frame2.name = group.name;
    setTag(frame2, LAYER_TAG, group.name);
  }
  async function drawLayer(parent, l, old, ctx, links) {
    var _a;
    const tag = (n) => {
      n.name = l.name;
      setTag(n, LAYER_TAG, l.name);
      return n;
    };
    if (l.kind === "frame" && l.slotFor) {
      const isNew = !isSlot(old);
      const node2 = isNew ? makeSlot(parent, l, links) : old;
      await drawFrame(node2, l, ctx, links, !isNew);
      if (isNew && l.emptyHeight && !node2.children.length) {
        node2.resize(node2.width, l.emptyHeight);
        node2.layoutSizingHorizontal = "FILL";
        node2.layoutSizingVertical = "HUG";
      }
      if (l.shownBy) links.push({ node: node2, field: "visible", prop: l.shownBy });
      return node2;
    }
    if (l.kind === "frame") {
      const node2 = (old == null ? void 0 : old.type) === "FRAME" ? old : tag(figma.createFrame());
      if (node2.parent !== parent) parent.appendChild(node2);
      await drawFrame(node2, l, ctx, links);
      if (l.shownBy) links.push({ node: node2, field: "visible", prop: l.shownBy });
      return node2;
    }
    if (l.kind === "ring") {
      const node2 = (old == null ? void 0 : old.type) === "FRAME" ? old : tag(figma.createFrame());
      if (node2.parent !== parent) parent.appendChild(node2);
      node2.layoutPositioning = "ABSOLUTE";
      node2.fills = [];
      node2.strokes = [paint2(ctx, l.border, node2)];
      node2.strokeAlign = "OUTSIDE";
      bind(node2, ["strokeTopWeight", "strokeBottomWeight", "strokeLeftWeight", "strokeRightWeight"], ctx, l.borderWidth);
      bind(node2, ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"], ctx, l.radius);
      return node2;
    }
    if (l.kind === "arrow") {
      const node2 = (old == null ? void 0 : old.type) === "RECTANGLE" ? old : tag(figma.createRectangle());
      if (node2.parent !== parent) parent.appendChild(node2);
      node2.layoutPositioning = "ABSOLUTE";
      node2.fills = [paint2(ctx, l.color, node2)];
      return node2;
    }
    if (l.kind === "arc") {
      const node2 = (old == null ? void 0 : old.type) === "ELLIPSE" ? old : tag(figma.createEllipse());
      if (node2.parent !== parent) parent.appendChild(node2);
      drawArc(node2, l);
      node2.fills = [paint2(ctx, l.color, node2)];
      return node2;
    }
    if (l.kind === "text") return drawText(parent, l, old, ctx, links, tag);
    if (l.kind === "icon") return drawIcon(parent, l, old, ctx, links, tag);
    const shown = (n) => {
      if (l.bg) n.fills = [paint2(ctx, l.bg, n)];
      if (l.shownBy) links.push({ node: n, field: "visible", prop: l.shownBy });
      return n;
    };
    if ((old == null ? void 0 : old.type) === "INSTANCE") return shown(old);
    const main = ctx.made.get(l.set);
    if (!main) {
      if (l.optional) return null;
      throw new Error(`the ${l.set} component is missing.`);
    }
    const wanted = __spreadValues(__spreadValues({}, l.variant), extraProps(main, l.variant));
    const source = main.type === "COMPONENT_SET" ? main.children.find((c) => sameVariant(c.name, wanted)) : main;
    if ((source == null ? void 0 : source.type) !== "COMPONENT" && l.optional) return null;
    if ((source == null ? void 0 : source.type) !== "COMPONENT") throw new Error(`the ${l.set} component has no variant ${variantName(l.variant)}.`);
    const node = tag(source.createInstance());
    parent.appendChild(node);
    const values = {};
    for (const [key, p] of Object.entries(node.componentProperties)) {
      const name = key.split("#")[0];
      if (l.texts[name] !== void 0) values[key] = l.texts[name];
      else if ((_a = l.off) == null ? void 0 : _a.includes(name)) values[key] = false;
      else if (l.icon && p.type === "INSTANCE_SWAP") values[key] = ctx.icons.get(l.icon).id;
    }
    node.setProperties(values);
    if (l.fill) node.layoutSizingHorizontal = "FILL";
    return shown(node);
  }
  function drawArc(node, a) {
    var _a;
    node.layoutPositioning = "ABSOLUTE";
    node.constraints = { horizontal: "MIN", vertical: "MIN" };
    node.resize(a.size, a.size);
    node.x = 0;
    node.y = 0;
    node.constraints = { horizontal: "SCALE", vertical: "SCALE" };
    const from = a.quarter ? -Math.PI * 0.75 : 0;
    node.arcData = { startingAngle: from, endingAngle: from + (a.quarter ? Math.PI / 2 : Math.PI * 2), innerRadius: 1 - a.thickness * 2 / a.size };
    node.opacity = (_a = a.opacity) != null ? _a : 1;
  }
  function placeRing(ring, parent, gap) {
    const value = gap.resolveForConsumer(parent).value;
    ring.constraints = { horizontal: "MIN", vertical: "MIN" };
    ring.resize(parent.width + value * 2, parent.height + value * 2);
    ring.x = -value;
    ring.y = -value;
    ring.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
  }
  function placeArrow(node, parent, a) {
    const x = a.side === "left" ? 0 : a.side === "right" ? parent.width : parent.width / 2;
    const y = a.side === "top" ? 0 : a.side === "bottom" ? parent.height : parent.height / 2;
    const turn = Math.SQRT1_2;
    node.constraints = { horizontal: "MIN", vertical: "MIN" };
    node.resize(a.size, a.size);
    node.relativeTransform = [[turn, -turn, x], [turn, turn, y - a.size * turn]];
    node.constraints = {
      horizontal: a.side === "left" ? "MIN" : a.side === "right" ? "MAX" : "CENTER",
      vertical: a.side === "top" ? "MIN" : a.side === "bottom" ? "MAX" : "CENTER"
    };
  }
  async function drawText(parent, l, old, ctx, links, tag) {
    const style = ctx.styles.get(l.style);
    let node;
    if ((old == null ? void 0 : old.type) === "TEXT") node = old;
    else {
      node = figma.createText();
      node.fontName = style.fontName;
      node.characters = l.text;
      tag(node);
      parent.appendChild(node);
    }
    await node.setTextStyleIdAsync(style.id);
    node.fills = [paint2(ctx, l.color, node)];
    if (l.fill) {
      node.layoutSizingHorizontal = "FILL";
      node.textAutoResize = "HEIGHT";
    }
    if (l.prop) links.push({ node, field: "characters", prop: l.prop });
    if (l.shownBy) links.push({ node, field: "visible", prop: l.shownBy });
    return node;
  }
  function drawIcon(parent, l, old, ctx, links, tag) {
    const node = (old == null ? void 0 : old.type) === "INSTANCE" ? old : tag((l.swap && ctx.swaps.get(l.swap) || ctx.icons.get(l.icon)).createInstance());
    if (node.parent !== parent) parent.appendChild(node);
    node.resize(l.size, l.size);
    for (const v of node.findAllWithCriteria({ types: ["VECTOR", "BOOLEAN_OPERATION"] })) {
      if (Array.isArray(v.fills) && v.fills.length) v.fills = [paint2(ctx, l.color, v)];
      if (v.strokes.length) v.strokes = [paint2(ctx, l.color, v)];
    }
    setTag(node, "icon", l.icon);
    if (l.swap) links.push({ node, field: "mainComponent", prop: l.swap });
    if (l.shownBy) links.push({ node, field: "visible", prop: l.shownBy });
    return node;
  }
  function paint2(ctx, name, node) {
    const variable = ctx.vars.get(name);
    const { r, g, b, a = 1 } = variable.resolveForConsumer(node).value;
    return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r, g, b }, opacity: a }, "color", variable);
  }
  function bind(node, fields, ctx, name) {
    for (const field of fields) {
      node.setBoundVariable(field, name ? ctx.vars.get(name) : null);
      if (!name) node[field] = 0;
    }
  }

  // src/modes-figma.ts
  var MODE_KEYS = "mode-keys";
  function plannedModes(plan, inputs) {
    const out = [];
    for (const c of plan.collections) {
      c.modes.forEach((name, i) => {
        var _a, _b, _c;
        let key = name;
        if (c.name === "Theme") key = ((_a = inputs.themeKeys) == null ? void 0 : _a[i]) || name;
        const extras = (_b = inputs.extraAppearances) != null ? _b : [];
        if (c.name === "Appearance" || c.name === "ColorScheme") key = ((_c = extras[i - (c.modes.length - extras.length)]) == null ? void 0 : _c.key) || name;
        out.push({ collection: c.name, name, key });
      });
    }
    return out;
  }
  function storedKeys(col) {
    try {
      return col ? JSON.parse(col.getPluginData(MODE_KEYS) || "{}") : {};
    } catch (e) {
      return {};
    }
  }
  function matchModes(plan, inputs, collections) {
    const used = /* @__PURE__ */ new Set();
    const found = plannedModes(plan, inputs);
    const look = (isIt) => {
      var _a;
      for (const m of found) {
        const col = collections.find((c) => c.name === m.collection);
        if (!col || m.modeId) continue;
        m.modeId = (_a = col.modes.find((x) => !used.has(x.modeId) && isIt(x, m, col))) == null ? void 0 : _a.modeId;
        if (m.modeId) used.add(m.modeId);
      }
    };
    look((mode, m, col) => mode.modeId === storedKeys(col)[m.key]);
    look((mode, m) => mode.name === m.name);
    return found;
  }
  function findOrphanModes(modes, collections) {
    const matched = new Set(modes.map((m) => m.modeId));
    const out = [];
    for (const col of collections) {
      if (!isTokenCollection(col.name)) continue;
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
          message: `The mode "${m.name}" is not in the inputs. Left untouched; the plugin never deletes modes. You can delete it in Figma.`
        });
      }
    }
    return out;
  }
  function checkRenames(modes, collections) {
    const planned = new Set(modes.map((m) => m.modeId));
    for (const m of modes) {
      const col = collections.find((x) => x.name === m.collection);
      const clash = col == null ? void 0 : col.modes.find((x) => x.name === m.name && x.modeId !== m.modeId && !planned.has(x.modeId));
      if (m.modeId && clash) {
        throw new Error(`Cannot rename a mode to "${m.name}" in ${m.collection}: another mode already has that name. Rename or delete it in Figma first. Nothing was changed.`);
      }
    }
  }
  function addMissingModes(modes, collections, createCollection) {
    const all = [...collections];
    const undo = [];
    const out = [];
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
        if (m.modeId) {
          out.push(m);
          continue;
        }
        const first = !out.some((x) => x.collection === m.collection);
        if (first && col.modes.length === 1 && col.modes[0].name === "Mode 1") {
          out.push(__spreadProps(__spreadValues({}, m), { modeId: col.modes[0].modeId }));
          continue;
        }
        const taken = col.modes.some((x) => x.name === m.name);
        const owner = col;
        const modeId = owner.addMode(taken ? temporaryName(owner, m.name) : m.name);
        undo.push(() => owner.removeMode(modeId));
        out.push(__spreadProps(__spreadValues({}, m), { modeId, added: true }));
      }
    } catch (e) {
      for (const step of undo.reverse()) step();
      throw new Error(
        `Figma did not allow adding the mode "${current.name}" to the ${current.collection} collection. Your Figma plan may limit the number of modes per collection. Use fewer themes or appearances. Nothing was changed. (${errorText(e)})`
      );
    }
    return { modes: out, collections: all };
  }
  function temporaryName(col, name) {
    let free = `${name} (new)`;
    for (let n = 2; col.modes.some((x) => x.name === free); n++) free = `${name} (new ${n})`;
    return free;
  }
  function nameModes(col, wanted) {
    const ids = {};
    const keys = storedKeys(col);
    const modeOf = (m) => col.modes.find((x) => x.modeId === m.modeId);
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

  // src/palettes-figma.ts
  var PALETTE_SOURCES = "palette-sources";
  var STEP_NAME = /^Color\/([^/]+)\/\d+$/;
  function primitivesOf(collections) {
    return collections.find((c) => c.name === "Primitives");
  }
  function storedSources(col) {
    try {
      return col ? JSON.parse(col.getPluginData(PALETTE_SOURCES) || "{}") : {};
    } catch (e) {
      return {};
    }
  }
  function plannedPaletteRenames(plan, existing, collections) {
    const col = primitivesOf(collections);
    if (!col || !plan.palettes) return {};
    const names = /* @__PURE__ */ new Set();
    for (const v of existing) {
      const m = v.variableCollectionId === col.id ? STEP_NAME.exec(v.name) : null;
      if (m) names.add(m[1]);
    }
    return paletteRenames(storedSources(col), plan.palettes, names);
  }
  function renamePalettes(renames, existing, collections) {
    const col = primitivesOf(collections);
    if (!col) return [];
    const done = [];
    for (const [oldName, newName] of Object.entries(renames)) {
      for (const v of existing) {
        const m = v.variableCollectionId === col.id ? STEP_NAME.exec(v.name) : null;
        if (m && m[1] === oldName) v.name = v.name.replace(`Color/${oldName}/`, `Color/${newName}/`);
      }
      done.push(`Palette Color/${oldName} was renamed to Color/${newName}.`);
    }
    return done;
  }
  async function storePaletteSources(plan) {
    const col = primitivesOf(await figma.variables.getLocalVariableCollectionsAsync());
    if (!col || !plan.palettes) return;
    col.setPluginData(PALETTE_SOURCES, JSON.stringify(Object.fromEntries(plan.palettes.map((p) => [p.source, p.name]))));
  }

  // src/figma.ts
  var FILE_INPUTS = "form-inputs";
  var OLDER_STORAGE_KEY = "last-inputs";
  var FILE_COMPONENTS = "component-choices";
  var UI_MODE_KEY = "ui-mode";
  var WINDOW_SIZE_KEY = "window-size";
  figma.showUI(__html__, { width: WINDOW_SIZE.defaultWidth, height: WINDOW_SIZE.defaultHeight });
  figma.clientStorage.getAsync(WINDOW_SIZE_KEY).then((size) => {
    if (!size) return;
    const { width, height } = clampWindowSize(size.width, size.height);
    figma.ui.resize(width, height);
  });
  figma.clientStorage.getAsync(UI_MODE_KEY).then((mode) => {
    if (mode) figma.ui.postMessage({ type: "ui-mode", mode });
  });
  var fontStyles = null;
  async function loadFontStyles() {
    var _a, _b;
    if (fontStyles) return fontStyles;
    const styles = {};
    for (const f of await figma.listAvailableFontsAsync()) {
      if (/italic|oblique/i.test(f.fontName.style)) continue;
      ((_b = styles[_a = f.fontName.family]) != null ? _b : styles[_a] = []).push(f.fontName.style);
    }
    fontStyles = styles;
    return styles;
  }
  async function settingsForThisFile() {
    var _a;
    const variables = await figma.variables.getLocalVariablesAsync();
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const nameOf = new Map(collections.map((c) => [c.id, c.name]));
    const hasTokens = fileHasTokens(variables.map((v) => nameOf.get(v.variableCollectionId)));
    const older = (_a = await figma.clientStorage.getAsync(OLDER_STORAGE_KEY)) != null ? _a : null;
    return { inputs: inputsToShow(hasTokens, readSavedInputs(figma.root.getPluginData(FILE_INPUTS)), older), hasTokens };
  }
  (async () => {
    const { inputs: saved, hasTokens } = await settingsForThisFile();
    const ui = {
      gray: tokens_default.primitives.neutralPalette.steps,
      // swatches of the canvas dropdowns
      lightSteps: tokens_default.inputs.lightCanvasStep.allowed,
      darkSteps: tokens_default.inputs.darkCanvasStep.allowed,
      darkDefault: tokens_default.inputs.darkCanvasStep.default,
      lightFillSteps: tokens_default.inputs.lightTextFillStep.allowed,
      darkFillSteps: tokens_default.inputs.darkTextFillStep.allowed,
      lightFillDefault: tokens_default.inputs.lightTextFillStep.default,
      darkFillDefault: tokens_default.inputs.darkTextFillStep.default,
      steps: [...tokens_default.primitives.steps].sort((a, b) => a - b),
      // palette steps, lightest first
      hueShift: tokens_default.primitives.hueShift,
      // where the hue knobs start, and how far they go
      titleWeights: { allowed: tokens_default.inputs.titleFontWeights.allowed, default: tokens_default.inputs.titleFontWeights.default, fallback: tokens_default.textStyles.weightFallback },
      maxThemes: tokens_default.inputs.numberOfThemes.maximum,
      firstThemeName: tokens_default.collections.Theme.firstModeName,
      // default names
      customThemeName: tokens_default.collections.Theme.customModeName,
      customAppearanceName: tokens_default.inputs.extraAppearances.defaultName,
      components: { groups: tokens_default.components.groups, options: tokens_default.components.options }
      // the Components page
    };
    figma.ui.postMessage({ type: "saved-inputs", inputs: saved != null ? saved : null, hasTokens, componentChoices: savedComponentChoices(), fonts: await loadFontStyles(), ui });
  })().catch((e) => {
    figma.closePlugin(`Tokenseed could not read this file: ${errorText(e)}`);
  });
  figma.ui.onmessage = async (msg) => {
    var _a, _b;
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
    if (msg.type === "names") return previewNames(msg.inputs, msg.colorNames);
    if (msg.type === "font-preview") {
      const fonts = await loadFontStyles();
      const lines = fontPreviewLines(tokens_default, msg, fonts);
      const drawings = await Promise.all(lines.map(async (l) => ({
        kind: l.kind,
        family: l.family,
        text: l.text,
        svg: await drawFontPreview(l).catch(() => null),
        mistake: fontMistake(tokens_default, l.family, fonts)
      })));
      return figma.ui.postMessage({ type: "font-preview-result", id: msg.id, lines: drawings });
    }
    if (msg.type !== "run") return;
    try {
      const fonts = await loadFontStyles();
      const inputs = __spreadProps(__spreadValues({}, msg.inputs), {
        themes: ((_a = msg.inputs.themes) != null ? _a : []).map((t) => {
          var _a2, _b2, _c;
          return __spreadProps(__spreadValues({}, t), {
            availableWeights: fonts[(_a2 = t.fontFamily) == null ? void 0 : _a2.trim()],
            availableTitleWeights: fonts[(_c = (_b2 = t.titleFontFamily) == null ? void 0 : _b2.trim()) != null ? _c : ""]
          });
        })
      });
      const plan = buildPlan(tokens_default, inputs);
      const existing = await figma.variables.getLocalVariablesAsync();
      const collections = await figma.variables.getLocalVariableCollectionsAsync();
      const report = [...plan.report];
      let modes = [];
      let renames = {};
      let tokenRenames = {};
      let themeTokenRenames = {};
      const skipped = skippedCollections(tokens_default, inputs);
      const inChosenCollection = (r) => !skipped.includes(r.collection);
      const textStyles = plan.ok ? buildTextStyles(tokens_default, plan, chosenPlatforms(tokens_default, inputs)) : { styles: [], report: [] };
      if (plan.ok) {
        modes = matchModes(plan, inputs, collections);
        renames = plannedPaletteRenames(plan, existing, collections);
        themeTokenRenames = themeRenames(tokens_default, variablesIn("Theme", existing, collections).map((v) => v.name));
        if (!skipped.includes("Appearance")) {
          tokenRenames = appearanceRenames(tokens_default, (_b = inputs.customRoles) != null ? _b : [], variablesIn("Appearance", existing, collections).map((v) => v.name));
        }
        const renamed = (name) => Object.keys(renames).some((old) => name.startsWith(`Color/${old}/`));
        report.push(
          ...findOrphans(plan, existing, collections).filter((r) => inChosenCollection(r) && !(r.collection === "Primitives" && renamed(r.token)) && !(r.collection === "Theme" && r.token in themeTokenRenames) && !(r.collection === "Appearance" && r.token in tokenRenames)),
          ...findOrphanModes(modes, collections).filter(inChosenCollection),
          ...textStyles.report,
          ...findOrphanTextStyles(tokens_default, (await figma.getLocalTextStylesAsync()).map((s) => s.name))
        );
      }
      let summary = null;
      if (plan.ok && msg.write) {
        checkRenames(modes, collections);
        const ready = addMissingModes(modes, collections, (name) => figma.variables.createVariableCollection(name));
        const renamedPalettes = renamePalettes(renames, existing, collections);
        const renamedTokens = [
          ...renameTokens("Theme", themeTokenRenames, existing, collections),
          ...renameTokens("Appearance", tokenRenames, existing, collections)
        ];
        summary = writePlan(plan, existing, ready.collections, ready.modes);
        summary.renamed = [...renamedPalettes, ...renamedTokens];
        await storePaletteSources(plan);
        try {
          summary.textStyles = await writeTextStyles(textStyles.styles);
          summary.problems.push(...summary.textStyles.problems);
        } catch (e) {
          summary.problems.push(`Text styles were not written: ${errorText(e)}`);
        }
        try {
          const source = skipped.length ? tableSourceAfterWrite(plan, await readLiveVariables(), skipped) : plan;
          summary.tablesPage = (await drawColorTables(buildTables(tokens_default, source), buildColorMaps(source))).page;
        } catch (e) {
          summary.problems.push(`Color tables were not drawn: ${errorText(e)}`);
        }
        const textTables = await drawTextTables();
        summary.textTablesPage = textTables.page;
        summary.problems.push(...textTables.problems);
        const showcase = await drawShowcaseSafely();
        summary.showcasePage = showcase.page;
        summary.problems.push(...showcase.problems);
        summary.problems = [...new Set(summary.problems)];
        figma.root.setPluginData(FILE_INPUTS, JSON.stringify(msg.inputs));
      }
      figma.ui.postMessage({
        type: "result",
        ok: plan.ok,
        wrote: summary !== null,
        summary,
        report,
        manifest: plan.manifest,
        collections: plan.collections,
        variables: plan.variables
      });
      if (summary) figma.notify(`Variables: ${summary.created} created, ${summary.updated} updated, ${summary.unchanged} unchanged.`);
    } catch (e) {
      sendFailure("run", e);
    }
  };
  function sendFailure(action, e) {
    figma.ui.postMessage({ type: "failure", action, message: errorText(e) });
  }
  async function previewNames(inputs, colorNames) {
    var _a;
    let mistakes = [];
    try {
      mistakes = findMistakes(tokens_default, inputs, await loadFontStyles(), colorNames);
      const naming = namePalettes(tokens_default, inputs);
      const built = naming.build();
      const notes = [...naming.closeToBrand, ...naming.similar].map((s) => ({ theme: s.theme, role: s.role, note: s.note }));
      for (const h of hueOnlyShifts(naming, built)) {
        notes.push({ theme: h.theme, role: h.role, note: `Only the hue of this color is used. Its palette will be closer to ${h.stepHex} (step ${h.step}).` });
      }
      const steps = [...tokens_default.primitives.steps].sort((a, b) => a - b);
      const gray = tokens_default.primitives.neutralPalette.steps;
      const palettes = naming.colors.map((c) => {
        const p = built.find((x) => x.name === naming.paletteOf(c.theme, c.role));
        const hexes = steps.map((s) => p ? p.steps[s].hex : gray[String(s)]);
        const star = p ? brandStar(p.anchor, Object.fromEntries(steps.map((s, i) => [s, hexes[i]]))) : null;
        return { theme: c.theme, role: c.role, hexes, star, hasHue: !!p };
      });
      for (let i = 0; i < ((_a = inputs.themes) != null ? _a : []).length; i++) {
        const neutral = naming.neutralStepsOf(i);
        palettes.push({ theme: i, role: "neutral", hexes: steps.map((s) => neutral[s]), star: null, hasHue: false });
      }
      const brandName = naming.paletteOf(0, "brand");
      const brandPalette = built.find((x) => x.name === brandName);
      const brandSteps = Object.fromEntries(steps.map((s) => [s, brandPalette ? brandPalette.steps[s].hex : gray[String(s)]]));
      const previews = appearancePreviews(tokens_default, inputs, naming.neutralStepsOf(0), brandSteps);
      figma.ui.postMessage({ type: "names-result", similar: notes, palettes, previews, mistakes });
    } catch (e) {
      figma.ui.postMessage({ type: "names-result", similar: [], palettes: [], previews: [], mistakes });
    }
  }
  async function drawTextTables() {
    var _a;
    try {
      const drawn2 = await drawTextStyleTables(tokens_default);
      return { page: drawn2 == null ? void 0 : drawn2.page, problems: (_a = drawn2 == null ? void 0 : drawn2.problems) != null ? _a : [] };
    } catch (e) {
      return { problems: [`Text style tables were not drawn: ${errorText(e)}`] };
    }
  }
  async function drawShowcaseSafely() {
    var _a;
    try {
      const drawn2 = await drawShowcase(tokens_default);
      return { page: (drawn2 == null ? void 0 : drawn2.page) || void 0, problems: (_a = drawn2 == null ? void 0 : drawn2.problems) != null ? _a : [] };
    } catch (e) {
      return { problems: [`The components showcase was not drawn: ${errorText(e)}`] };
    }
  }
  async function updateTablesOnly() {
    try {
      const source = await readLiveVariables();
      const names = source.collections.map((c) => c.name);
      const missing = COLLECTION_NAMES.filter((n) => !names.includes(n));
      if (names.length === 0) {
        sendFailure("tables", new Error("No Primitives, Theme or Appearance collection in this file. Generate tokens first."));
        return;
      }
      const result = await drawColorTables(buildTables(tokens_default, source), buildColorMaps(source));
      const textTables = await drawTextTables();
      const showcase = await drawShowcaseSafely();
      const problems = [.../* @__PURE__ */ new Set([...textTables.problems, ...showcase.problems])];
      figma.ui.postMessage({ type: "tables-result", page: result.page, tables: result.tables, missing, textTables: textTables.page, showcase: showcase.page, problems });
      figma.notify("Tables updated.");
    } catch (e) {
      sendFailure("tables", e);
    }
  }
  function savedComponentChoices() {
    try {
      return readChoices(tokens_default, JSON.parse(figma.root.getPluginData(FILE_COMPONENTS) || "null"));
    } catch (e) {
      return readChoices(tokens_default, null);
    }
  }
  async function makeComponents(raw) {
    try {
      const choices = readChoices(tokens_default, raw);
      const result = await writeComponents(tokens_default, choices);
      if (result.created + result.updated > 0) {
        figma.root.setPluginData(FILE_COMPONENTS, JSON.stringify(choices));
        figma.notify(`Components: ${result.created} created, ${result.updated} updated.`);
      }
      figma.ui.postMessage(__spreadValues({ type: "components-result" }, result));
    } catch (e) {
      sendFailure("components", e);
    }
  }
  async function exportTokens(options) {
    var _a, _b, _c;
    try {
      const source = await readLiveVariables(true);
      const split = (_a = options.split) != null ? _a : "all";
      if (options.collection === "colorScheme") {
        const exp = buildColorSchemeExport(source);
        const ok2 = Object.keys(exp.data.themes).length > 0;
        if (options.format === "kotlin") {
          const roles = tokens_default.colorScheme.tokens.map((t) => t.name);
          const k = ok2 ? kotlinFiles(exp, split, (_b = options.kotlinPackage) != null ? _b : "", roles) : { files: [], problems: [] };
          figma.ui.postMessage({ type: "export-result", data: exp.data, files: k.files, problems: [...exp.problems, ...k.problems] });
        } else {
          const files2 = ok2 ? exportFiles(exp.data, split, "colorscheme-tokens") : [];
          figma.ui.postMessage({ type: "export-result", data: exp.data, files: files2, problems: exp.problems });
        }
        return;
      }
      const kotlin = options.format === "kotlin";
      const { data, problems } = buildAppearanceExport(source, kotlin ? __spreadProps(__spreadValues({}, options), { naming: "camel" }) : options);
      const ok = Object.keys(data.themes).length > 0;
      if (kotlin) {
        const k = ok ? appearanceKotlinFiles(data, split, (_c = options.kotlinPackage) != null ? _c : "") : { files: [], problems: [] };
        figma.ui.postMessage({ type: "export-result", data, files: k.files, problems: [...problems, ...k.problems] });
        return;
      }
      const files = ok ? exportFiles(data, split) : [];
      figma.ui.postMessage({ type: "export-result", data, files, problems });
    } catch (e) {
      sendFailure("export", e);
    }
  }
  async function readLiveVariables(keepAlpha = false) {
    var _a, _b, _c;
    const hexOf = (c) => colorToHex(c, keepAlpha && c.a < 1);
    const cols = (await figma.variables.getLocalVariableCollectionsAsync()).filter((c) => isTokenCollection(c.name));
    const all = await figma.variables.getLocalVariablesAsync();
    const nameById = new Map(all.map((v) => [v.id, v.name]));
    const variables = [];
    for (const col of cols) {
      for (const v of all.filter((x) => x.variableCollectionId === col.id)) {
        if (v.resolvedType !== "COLOR" && v.resolvedType !== "FLOAT" && v.resolvedType !== "STRING") continue;
        const values = {};
        for (const m of col.modes) {
          const val = v.valuesByMode[m.modeId];
          if (val && typeof val === "object" && "type" in val && val.type === "VARIABLE_ALIAS") {
            values[m.name] = { alias: (_a = nameById.get(val.id)) != null ? _a : "(library variable)" };
          } else if (val && typeof val === "object" && "color" in val && "opacity" in val) {
            const c = val.color, o = val.opacity;
            const colorName = typeof c === "object" && "type" in c ? (_b = nameById.get(c.id)) != null ? _b : "(library variable)" : hexOf(c);
            values[m.name] = __spreadValues({ alias: colorName }, typeof o === "number" ? { opacity: o } : { opacityAlias: (_c = nameById.get(o.id)) != null ? _c : "(library variable)" });
          } else if (val && typeof val === "object" && "r" in val) {
            values[m.name] = hexOf(val);
          } else if (typeof val === "number" || typeof val === "string") {
            values[m.name] = val;
          }
        }
        variables.push({ collection: col.name, name: v.name, type: v.resolvedType, scopes: [...v.scopes], values });
      }
    }
    const collections = COLLECTION_NAMES.flatMap((name) => {
      const c = cols.find((x) => x.name === name);
      return c ? [{ name, modes: c.modes.map((m) => m.name) }] : [];
    });
    return { collections, variables };
  }
  function variablesIn(collection, existing, collections) {
    var _a;
    const id = (_a = collections.find((c) => c.name === collection)) == null ? void 0 : _a.id;
    return existing.filter((v) => v.variableCollectionId === id);
  }
  function renameTokens(collection, renames, existing, collections) {
    const done = [];
    for (const v of variablesIn(collection, existing, collections)) {
      const to = renames[v.name];
      if (!to) continue;
      done.push(`${collection} token ${v.name} was renamed to ${to}.`);
      v.name = to;
    }
    return done;
  }
  function findOrphans(plan, existing, collections) {
    const planned = new Set(plan.variables.map((v) => `${v.collection}|${v.name}`));
    const nameOf = new Map(collections.map((c) => [c.id, c.name]));
    return existing.filter((v) => isTokenCollection(nameOf.get(v.variableCollectionId))).filter((v) => !planned.has(`${nameOf.get(v.variableCollectionId)}|${v.name}`)).map((v) => {
      var _a;
      return {
        check: "orphan_variable",
        severity: "warning",
        collection: (_a = nameOf.get(v.variableCollectionId)) != null ? _a : "",
        token: v.name,
        mode: "",
        expected: "in manifest",
        actual: "not in manifest",
        message: "Not part of the tokens these settings make. Left untouched; the plugin never deletes variables."
      };
    });
  }
  function writePlan(plan, existing, allCollections, modes) {
    const summary = { created: 0, updated: 0, unchanged: 0, problems: [], renamed: [] };
    const collectionOf = /* @__PURE__ */ new Map();
    const modeIds = /* @__PURE__ */ new Map();
    for (const c of plan.collections) {
      const col = allCollections.find((x) => x.name === c.name);
      collectionOf.set(c.name, col);
      modeIds.set(c.name, nameModes(col, modes.filter((m) => m.collection === c.name)));
    }
    const nameOfCollection = new Map([...collectionOf.values()].map((c) => [c.id, c.name]));
    const byKey = /* @__PURE__ */ new Map();
    for (const v of existing) {
      const col = nameOfCollection.get(v.variableCollectionId);
      if (col) byKey.set(`${col}|${v.name}`, v);
    }
    for (const def of plan.variables) {
      const key = `${def.collection}|${def.name}`;
      let variable = byKey.get(key);
      if (variable && variable.resolvedType !== def.type) {
        summary.problems.push(`${key}: exists as ${variable.resolvedType}, expected ${def.type}. Not changed.`);
        continue;
      }
      const isNew = !variable;
      if (!variable) {
        variable = figma.variables.createVariable(def.name, collectionOf.get(def.collection), def.type);
        byKey.set(key, variable);
      }
      let changed = false;
      if (!sameScopes(variable.scopes, def.scopes)) {
        variable.scopes = def.scopes;
        changed = true;
      }
      if (def.description !== void 0 && variable.description !== def.description) {
        variable.description = def.description;
        changed = true;
      }
      const modes2 = modeIds.get(def.collection);
      for (const [modeName, value] of Object.entries(def.values)) {
        const modeId = modes2[modeName];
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
  function sameScopes(current, wanted) {
    return current.length === wanted.length && wanted.every((s) => current.includes(s));
  }
  function sameValue(current, wanted) {
    var _a, _b;
    if (current === void 0) return false;
    if (typeof wanted !== "object" || wanted === null) return current === wanted;
    if (typeof current !== "object" || current === null) return false;
    const isAliasValue = (v) => "type" in v && v.type === "VARIABLE_ALIAS";
    if (isAliasValue(wanted)) return isAliasValue(current) && current.id === wanted.id;
    if ("opacity" in wanted) {
      if (!("opacity" in current) || !("color" in current)) return false;
      const w = wanted;
      const c = current;
      return sameValue(c.color, w.color) && sameValue(c.opacity, w.opacity);
    }
    if ("r" in wanted && "r" in current) {
      const byte = (x) => Math.round(x * 255);
      const w = wanted, c = current;
      return byte(c.r) === byte(w.r) && byte(c.g) === byte(w.g) && byte(c.b) === byte(w.b) && byte((_a = c.a) != null ? _a : 1) === byte((_b = w.a) != null ? _b : 1);
    }
    return false;
  }
  function toFigmaValue(def, value, byKey) {
    if (typeof value === "object") {
      const target = def.collection === "Appearance" || def.collection === "ColorScheme" ? "Theme" : "Primitives";
      const v = byKey.get(`${target}|${value.alias}`);
      if (!v) return null;
      if (value.opacityAlias === void 0) return figma.variables.createVariableAlias(v);
      const op = byKey.get(`Primitives|${value.opacityAlias}`);
      if (!op) return null;
      return { color: figma.variables.createVariableAlias(v), opacity: figma.variables.createVariableAlias(op) };
    }
    if (def.type === "COLOR") return __spreadProps(__spreadValues({}, hexToRgb(value)), { a: 1 });
    return value;
  }
})();
