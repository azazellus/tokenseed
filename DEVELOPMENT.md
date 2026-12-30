# Developing Tokenseed

This guide is for people who want to change the plugin's code. To install and use the plugin, see [README.md](README.md).

## Set up

You need two programs.

1. **Node.js**, version 22.6 or newer. Download the LTS version from https://nodejs.org and run the installer.
2. **The Figma desktop app**, from https://www.figma.com/downloads.

Then open a terminal in the project folder and install the project's tools:

```bash
npm install
```

To open a terminal: on a Mac, press Cmd + Space, type `Terminal`, and press Enter. On Windows, press the Windows key, type `PowerShell`, and press Enter. Then go to the folder with `cd`, for example `cd ~/Projects/tokenseed`.

## Build and test

Run these from the project folder.

| Command | What it does |
|---|---|
| `npm run check` | Runs the three commands below in one go, and stops at the first problem. Run it after every code change. The last line must say `All logic tests passed.` |
| `npm test` | Runs the automatic checks. The last line must say `All logic tests passed.` |
| `npm run typecheck` | Checks the code and the tests for mistakes in types. No output means no problems. |
| `npm run build` | Builds `code.js`, the file Figma runs. |

A line that says `ExperimentalWarning` is harmless.

After a rebuild, close and run the plugin again to load the new `code.js`.

`code.js` is kept in the repository so that anyone can load the plugin without building it. Commit it again after changing anything in `src/`.

## The files

```
tokenseed/
├── README.md            ← the guide for people who use the plugin
├── DEVELOPMENT.md       ← this guide
├── ABOUT.md             ← what Tokenseed is, and why it exists
├── LICENSE              ← the MIT License
├── manifest.json        ← tells Figma the plugin's name and files
├── ui.html              ← the plugin window (the form and the report)
├── code.js              ← the built plugin that Figma runs (made by "npm run build")
├── ui-assets/           ← icons used in the window, and the fonts embedded in it (fonts/, with their licenses)
├── publish/             ← the plugin's icon, in two sizes
├── spec/                ← the rules
│   ├── foundations-spec.md   ← the full written specification
│   ├── components-spec.md    ← the written specification of the Figma components
│   ├── tokens.json           ← the same rules in machine-readable form (wins if the two disagree)
│   └── CONVENTIONS.md        ← writing style for editing the spec
├── src/                 ← the program code
│   ├── color.ts         ← color math: HEX and OKLCH conversions, contrast
│   ├── palette.ts       ← builds a 13-step palette and fixes low contrast
│   ├── naming.ts        ← chooses each palette's name from its hue
│   ├── foundations.ts   ← turns the form's inputs into the full plan of variables and checks
│   ├── validate.ts      ← checks HEX values and names
│   ├── mistakes.ts      ← what is wrong in the form, field by field, for the messages in the Edit tab
│   ├── tables.ts        ← describes the color tables
│   ├── color-maps.ts    ← describes the ColorScheme color maps
│   ├── text-styles.ts   ← describes the Android, iOS, and web text styles
│   ├── showcase.ts      ← describes the components showcase
│   ├── components.ts    ← describes the Figma components and their variants
│   ├── selection.ts     ← what Generate tokens writes: the chosen collections and text styles
│   ├── saved-inputs.ts  ← decides which settings the form opens with
│   ├── window-size.ts   ← the limits of the plugin window's size
│   ├── previews.ts      ← works out the real colors of each appearance card in the window
│   ├── font-preview.ts  ← describes the font preview in the window
│   ├── export.ts        ← builds the developer exports (JSON and Kotlin)
│   ├── figma.ts         ← the Figma side: talks to the window and writes the variables
│   ├── shared-figma.ts  ← what the drawing files share: replacing old drawings, frames, texts, fonts, colors
│   ├── modes-figma.ts   ← finds, renames, and adds modes in the file
│   ├── palettes-figma.ts← renames palettes whose name changed
│   ├── tables-figma.ts  ← draws the color tables in Figma
│   ├── text-styles-figma.ts ← writes the text styles in Figma
│   ├── text-style-tables-figma.ts ← draws the text style tables in Figma
│   ├── showcase-figma.ts ← draws the components showcase in Figma
│   ├── components-figma.ts ← makes and updates the components in Figma
│   └── font-preview-figma.ts ← draws the font preview
└── test/
    ├── logic.test.ts    ← automatic checks of all the logic
    ├── node.d.ts        ← tells TypeScript about the parts of Node.js the tests use
    └── tsconfig.json    ← type settings for the tests
```

Files ending in `-figma.ts`, and `figma.ts` itself, are the only ones that touch Figma. Everything else is plain logic, so the tests can check it without Figma.

## What the plugin makes

| Collection | What it holds | Modes |
|---|---|---|
| Primitives | Raw values: 13-step color palettes, sizes, font families and weights, opacities | One (Default) |
| Theme | Roles such as `color/brand/500`, linked to Primitives | One per theme (Main theme, Custom theme, …) |
| Appearance | What designs use, such as `color/bg/brand/bold`, linked to Theme tokens | Light, Dark, and any extra appearances |
| ColorScheme | The same colors with Android (Jetpack Compose) names, such as `primary` | Same as Appearance |

It also makes text styles for Android, iOS, and web, linked to the Theme typography tokens, and draws tables of the colors and text styles, and a components showcase. From the Components tab, it makes Figma components with those tokens.

All the rules live in `spec/`. The plugin follows them exactly.

## Rules for changes

- The rules in `spec/` change only on purpose. Ask before editing them.
- If a test fails, don't skip it. Find out why first.
- Test Figma writes in a separate test file, not in a real design file.

## Common problems

| Problem | What to do |
|---|---|
| `node: command not found` | Node.js is not installed, or the terminal was open during the install. Close and reopen the terminal. |
| `esbuild: command not found` or `tsc: command not found` | Run `npm install` in the project folder. |
| The plugin still shows old behavior | Run `npm run build`, then close and run the plugin again. |
