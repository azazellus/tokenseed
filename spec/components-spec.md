# Components specification

This specification defines the Figma components the plugin makes from the tokens. The tokens themselves are defined in `foundations-spec.md`.

The machine-readable source for all values is `tokens.json`, under `components`. If the two disagree, `tokens.json` wins and the disagreement is reported.

## 1. Rules

The plugin makes Figma components from the tokens, each on its own page. The user chooses which ones in the Components tab.

- **When.** When the user presses Generate components. The tab asks for the foundation tokens first when the file has none. The plugin reads the variables and text styles in the file, and changes none of them.
- **Pages.** Each component has its own page, named "❖ " and the component, such as "❖ Checkbox". Button and Icon button share "❖ Buttons", Radio button is on "❖ Radio", and the icons are on "❖ Icons". The full list is in `tokens.json`, under `components.pages`. The plugin finds the page it made before (it carries a hidden tag, so it is found even if renamed), or a page with that name, and adds the component below what is there. Otherwise it creates one. A component the user moved to another page stays there. When Figma does not allow more pages, components share a page and the problem is reported.
- **Names.** In Figma a component is named in PascalCase, without spaces, such as IconButton for Icon button. Pages keep normal case.
- **No double components.** When the file already has a component with that name that the plugin did not make, the plugin leaves it alone, makes none, and says so. Spaces, dashes, and capitals do not count, so "InputField" is Input field, and "Radio" is Radio button. A component and its parts are skipped together, such as Tabs and Tab, or Table, Table row, and Table cell.
- **One set for everything.** A component is one component set for every theme and appearance, because its values are variables. No set is made per mode.
- **Tokens.** Every color, padding, gap, corner radius, border width, and text is bound to an Appearance or Theme variable or to a text style. Strokes use `color/border` tokens only. Heights, widths, icon sizes, and the corner radius of a tooltip's arrow are plain values, in `tokens.json` under `components.sizes` and `components.layout`.
- **Updating.** Generating again updates a component in place, so instances stay linked and keep their edits. The words in a component are kept. Values set by the plugin are set back. Components, variants, and layers added by the user are not touched, and no component is deleted. Input field and Select had three sizes in an earlier version: Medium is the one that stays, and a Small or Large variant is removed only when the plugin made it, no instance in the file uses it, and it is not published in a library. Otherwise it stays and is reported. When the user added a variant property to the component, no size is removed. When the user adds a variant property, the plugin updates the variants that have its default value.
- **Order of the properties.** From the first layer to the last, and each Show property right before the text, icon, or slot it shows. Figma cannot move a property, so a component made earlier gets this order by removing its properties and adding them again. That happens only when the component is not published in a library and is used nowhere but inside the plugin's own components. Otherwise the order stays as it is, so no typed text is lost.
- **Missing tokens.** A variant that needs a token that is not in the file, such as danger when danger is turned off, is left out. When a text style of the chosen platform is missing, nothing is made and the problem is reported.

## 2. List of components

| Group | Component | Variants | Properties |
|---|---|---|---|
| Actions | Button | Size (Small, Medium, Large), Style (Brand, Danger), Hierarchy (Primary, Secondary, Ghost), State (Default, Hover, Pressed, Focus, Disabled, Loading) | Show left icon, Left icon, Label, Show right icon, Right icon |
| Actions | Icon button | The same as Button | Icon |
| Forms | Input field, Select | Label position (Outside, Inside), Filled (Off, On), Error (Off, On), State (Default, Hover, Focus, Disabled) | Show label, Label, Value, Show helper, Helper |
| Forms | Text area | Filled (Off, On), Error (Off, On), State (Default, Hover, Focus, Disabled) | Show label, Label, Value, Show helper, Helper |
| Forms | Checkbox, Radio button, Switch | Selected (Off, On), State (Default, Focus, Disabled) | Show label, Label |
| Forms | Slider | Value (0, 25, 50, 75, 100), State (Default, Hover, Focus, Disabled) | Show label, Label, Show value |
| Forms | Chip | Selected (Off, On), State (Default, Hover, Focus, Disabled) | Show left icon, Left icon, Label, Show right icon, Right icon |
| Feedback | Message | Type (Success, Warning, Danger, Info), each with its own icon: a check, an exclamation mark, an x, an i | Title, Body, Show close |
| Feedback | Tag | Type (Neutral, Success, Warning, Danger, Info) | Label |
| Feedback | Badge | Type (Dot, Number), Style (Neutral, Brand, Danger) | Number |
| Feedback | Spinner | Size (Small, Medium, Large) | None |
| Feedback | Progress bar | Value (0, 25, 50, 75, 100) | Show label, Label, Show value |
| Feedback | Dialog | Type (Default, Danger) | Title, Show close, Show body, Body, Show content, Content (a slot), Show cancel |
| Feedback | Tooltip | Position (No arrow, Top, Bottom, Left, Right) | Label |
| Navigation and layout | Segmented control, with its Segment | State (Default, Hover, Focus, Selected) on Segment | Items, a slot. Label on Segment |
| Navigation and layout | Tabs, with its Tab | State (Default, Hover, Focus, Selected) on Tab | Items, a slot. Label on Tab |
| Navigation and layout | Breadcrumb, with its Breadcrumb item | State (Default, Hover, Focus, Current) on Breadcrumb item | Items, a slot. Label on Breadcrumb item |
| Navigation and layout | Pagination, with its Page button | State (Default, Hover, Focus, Selected, Disabled) on Page button | Pages, a slot. Number on Page button |
| Navigation and layout | Accordion, with its Accordion item | Open (Off, On), State (Default, Hover, Focus, Disabled) on Accordion item | Items, a slot. Title and Content, a slot, on Accordion item |
| Navigation and layout | Card | None | Content, a slot |
| Navigation and layout | Avatar | Size (Small, Medium, Large), Content (Initials, Icon) | Initials, Icon |
| Navigation and layout | List item | State (Default, Hover, Selected, Focus, Disabled, Danger), Trailing (None, Chevron, Check, Switch, Tag) | Show icon, Icon, Show avatar, Title, Show description, Description |
| Navigation and layout | Menu | None | Items, a slot |
| Navigation and layout | Table, with its Table row and Table cell | State (Header, Default, Hover, Selected) on Table row. Type (Header, Header number, Text, Number, Tag) and Selected (Off, On) on Table cell | Rows, a slot. Cells, a slot, on Table row. Text on Table cell |

The icons are small components named `Icon/{Name}`, such as Icon/ChevronDown, so any icon can be swapped for another component.

## 3. Look

### 3.1 Options

The user chooses the look. The first value is the default, except for text styles, where it is web.

| Option | Values | What it changes |
|---|---|---|
| Shadows and effects | On, Off | On makes the four effect styles in section 3.3 and uses them. Off makes the components flat. |
| Strokes | Thin, Regular | The border width: size/border/sm or size/border/md. Focus borders and the selected underline always use size/border/lg. |
| Text styles | Android, iOS, web | The platform whose text styles the components use. |

The plugin saves the choices in the file.

### 3.2 Sizes

Buttons are 28, 40, and 56 pixels high, fields and selects 40, or 56 with the label inside, and checkboxes and radio buttons 20. A height is a minimum: larger text makes the component taller. In an earlier version a Size option also offered smaller, Compact sizes. A component made with them takes the new sizes when it is generated again. A field is as high as a Medium button, and with the label inside as a Large one, so they line up in a row.

### 3.3 Effect styles

They stack the shadows below. An effect style with the same name is updated.

| Effect style | Used on | Shadows |
|---|---|---|
| shadow/convex | Primary and secondary buttons, Select, Tag, Chip, selected controls, switch knob, progress bar, selected Page button | convex |
| shadow/concave | Input field, Text area, unselected controls, segmented control, slider track, progress bar track | concave |
| shadow/convex+drop | Card, selected segment, slider knob | convex, drop |
| shadow/menu | Menu, Dialog | card |

**Shadows.** Their colors are the Appearance tokens in `color/elevation/shadow`. Their sizes, in pixels:

| Shadow | Layers (x, y, blur, spread) |
|---|---|
| card | Drop shadow color/elevation/shadow/card: 0, 4, 16, 0 |
| convex | Inner shadow color/elevation/shadow/convex/bottom: 0, -4, 8, 0. Inner shadow color/elevation/shadow/convex/top: 0, 4, 8, 0 |
| concave | Inner shadow color/elevation/shadow/concave/bottom: 0, -4, 12, 0. Inner shadow color/elevation/shadow/concave/top: 0, 4, 8, 0 |
| drop | Drop shadow color/elevation/shadow/card: 0, 1, 6, 0 |

> Note: Convex shadows have a light top edge and a darker bottom edge, like a raised button. Concave shadows have a dark top edge and a light bottom edge, like a field pressed into the surface.

## 4. Components in detail

Dialog, List item, Menu, Pagination, and Table use other components that the plugin made.

### 4.1 Button and Icon button

**Loading.** A Button in the Loading state has a spinner in place of its left icon, and an Icon button in place of its icon. The spinner has the color of the icon, with the ring at 30% opacity.

### 4.2 Input field, Text area, and Select

Input field, Text area, and Select share three properties.

- **State** is what the person does: Default, Hover, Focus, or Disabled.
- **Filled** is whether the field has a value. A value that is not filled in is a placeholder, in a subtler color. In a Select, Filled means an option is chosen.
- **Error** is whether something is wrong. The border and the helper text use the danger tokens in every state, and Focus keeps its thicker border. There is no variant with both Error and Disabled.
- **Cursor.** In Focus, an Input field and a Text area show a text cursor of 1 by 20 pixels in `color/icon/default`: before the placeholder, or after the value when Filled is On. A filled value in Focus does not wrap: text longer than the field is cut at its edge. In a Text area, line breaks are typed by hand, and the cursor is on the last line.
- **Earlier versions.** They had one State property with more values. Typing becomes Focus with Filled On, Filled becomes Default with Filled On, and Error becomes Default with Error and Filled On. The variants are renamed in place, so instances stay linked.

**Label inside.** An Input field or a Select with Label position Inside has its label in the field.

- **At rest.** When the field is empty, the label is in the field in the body style, and no value is shown.
- **Raised.** When Filled is On, and in Focus in an Input field, the label is at the top of the field in the helper style, with the value or the cursor below it. A Select has no cursor, so its label moves up only when Filled is On.
- **Height.** 56 pixels.
- **Helper text.** It starts where the label starts, with the same padding as the field.
- **Prototype.** A click on a Default or Hover field changes it to Focus, animated in 0.15 seconds. A variant that already has a prototype interaction keeps its own.

### 4.3 Slider

The knob of a copy cannot be moved in Figma, so Value picks one of five places. The knob is 16 pixels in a track of 24, and stays in the right place at any width. The track is not filled up to the knob. The number shows the Value of the variant, and can be edited directly in a copy. Show label hides the label and the number, and Show value only the number.

### 4.4 Chip

A chip can be clicked, and a Tag only shows a status. It is 32 pixels high. Its icons are hidden until they are turned on.

### 4.5 Badge

A dot of 8 pixels, or a number 16 pixels high, in the middle of the badge, that gets wider with more digits.

### 4.6 Spinner

16, 24, and 40 pixels. Figma shows it still: developers make it turn.

### 4.7 Dialog

The padding is 24 pixels on the left, where the text starts, and 20 on the other sides, where the buttons are. The corner radius is 36. Its buttons are the Button component, and its close button is the Icon button component. Without them in the file, the dialog is made without buttons. The scrim behind a dialog is not part of the component: use `color/elevation/surface/scrim`. Between its text and its buttons it has a slot named Content, for example for a field. The slot is empty and hidden until Show content is on.

### 4.8 Tooltip

Position is where the tooltip is, seen from what it explains. The arrow is on the opposite side. It is a square of 8 pixels, turned by 45 degrees, with its center 1 pixel inside the edge of the tooltip. Its corner radius is 1 pixel, a plain value, because no token is that small.

### 4.9 Segmented control and Tabs

A segmented control picks one of a few options: the selected one is a raised pill in a sunken bar. Tabs switch between views: the selected one is underlined. The segments and the tabs are in a slot named Items, so they can be added, removed, and moved in every copy. Segment and Tab are the suggested content. The plugin fills the slot once, and after that its content is not changed. Segments and tabs that were there before the slot move into it, and copies keep their text. In an earlier version they were one component, Tabs, with a choice of look. A segmented Tabs in the file is renamed in place to SegmentedControl, with its part and its page, so instances stay linked and typed text is kept.

### 4.10 Card

Everything in a card is in one slot named Content, so each copy can hold what it needs. It starts with a title, a text, and a button, when the file has the Button component the plugin made. Figma allows no component properties on what is inside a slot, so the text is edited directly. The plugin fills the slot once, and after that its content is not changed. An earlier card had Title and Body properties. Its content moves into the slot and those properties go, but only when the card is not published and not used in a design. Otherwise it stays as it is and the problem is reported, so no typed text is lost.

### 4.11 Avatar

Sizes of 24, 32, and 40 pixels.

### 4.12 List item

The Switch and Tag variants need those components in the file. Otherwise they are left out and reported. Show avatar needs Avatar. In the Selected state the avatar has `color/bg/selected/soft`, so it stands out from the row. A row is 40 pixels high without a description, and 56 with one. Danger is for an action such as Delete.

### 4.13 Menu

Its rows are List items in a slot named Items, so rows can be added, removed, and moved in every copy. List item is the suggested content, and a row that is added takes the width of the menu. The corner radius is 16 pixels: the 12 of a row plus the 4 of padding, so the corners run parallel. The plugin fills the slot once: after that, its content is not changed. Menu needs List item in the file. Otherwise it is not made, and the problem is reported.

**Earlier menus.** They had rows made with a Menu item component. The plugin does not make Menu item any more, and one that is in the file stays. The rows are replaced by the slot only when the menu is not published and not used in a design. Otherwise the menu stays as it is and the problem is reported, so no typed text is lost.

### 4.14 Progress bar

The track is 8 pixels high. The bar is raised, and the sunken track is a layer behind it, so its shadow does not fall on the bar. The bar keeps its share of the track at any width. The number shows the Value of the variant, and can be edited directly in a copy. Show label hides the label and the number, and Show value only the number.

### 4.15 Breadcrumb

Its items are in a slot named Items. The arrow is part of each item. Current is the page the person is on: it is the last item and has no arrow.

### 4.16 Pagination

Its Page buttons are in a slot named Pages, between two Icon buttons in the Ghost hierarchy. Without Icon button in the file, the pagination is made without them. A Page button is 40 pixels high, like a Medium button, with its number in the middle. The selected one is raised. The pages that are left out are a Page button with three dots.

### 4.17 Accordion

Its items are in a slot named Items. A line separates them, and there is no box around them. When Open is On, an item shows its content in a slot named Content, so each copy can hold what it needs.

### 4.18 Table

The rows are in a slot named Rows, and the cells of each row in a slot named Cells. The corner radius is 16 pixels, and a row is at least 44 pixels high.

- **Columns.** Figma has no columns: to change a width, select the cells of the column in every row and resize them together.
- **Numbers.** Number and Header number are aligned to the right.
- **Selected.** A Table row in the Selected state has cells with Selected On. When the cells of a row were changed by hand, turn on Selected on them too.
- **Tag.** A Tag cell shows the Tag component. Without Tag in the file, the cell is empty until both are generated.

Breadcrumb, Pagination, Accordion, and Table follow the rule for slots: the plugin fills a slot once, and after that its content is not changed.
