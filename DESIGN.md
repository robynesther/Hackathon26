---
name: Hackathon AWS x SEA
description: Un pÃ³ster sobre una retÃ­cula de 80 px, en tinta, papel y rojo SEA.
colors:
  sea-red: "#FF462E"
  ink: "#141414"
  paper: "#FFFFFF"
  grid: "#E4E4E7"
  graphite: "#3A3A3F"
  line: "rgba(20, 20, 20, .35)"
  on-ink-muted: "rgba(255, 255, 255, .78)"
  red-wash: "rgba(255, 70, 46, .12)"
  data-stone: "#8A8A90"
  data-mist: "#CFCFD4"
typography:
  mega:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "clamp(64px, 11.2vw, 172px)"
    fontWeight: 600
    lineHeight: 0.86
    letterSpacing: "-0.02em"
  display:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "clamp(30px, 3.6vw, 56px)"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "clamp(24px, 2.4vw, 34px)"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  quote:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "clamp(22px, 2.4vw, 34px)"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.2
  label-strong:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.3
  lead:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  ui:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.4
  tag:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.06em"
  caption:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.4
  number:
    fontFamily: "Noto Sans Mono, ui-monospace, Menlo, monospace"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1
rounded:
  none: "0"
  circle: "50%"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "20px"
  s-6: "24px"
  s-7: "32px"
  s-8: "40px"
  s-9: "56px"
  cell-mobile: "48px"
  cell-tablet: "64px"
  cell-desktop: "80px"
components:
  button-primary:
    backgroundColor: "{colors.sea-red}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "16px 28px"
    height: "44px"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "16px 28px"
  button-small:
    padding: "12px 20px"
  tag:
    backgroundColor: "{colors.sea-red}"
    textColor: "{colors.ink}"
    typography: "{typography.tag}"
    padding: "6px 12px"
  tag-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  block:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "32px 56px"
  block-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  block-red:
    backgroundColor: "{colors.sea-red}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "48px"
  module-button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    size: "60px"
  module-button-active:
    backgroundColor: "{colors.sea-red}"
---

# Design System: Hackathon AWS x SEA

Implementation lives in `design-system/`: `tokens.css` (values), `components.css` (pieces), `sea.js` (grid snapping, module tracker, ticket memory, countdown) and `index.html`, the living reference. Load Noto Sans and Noto Sans Mono with a `<link>` (400â€“700) before the two stylesheets.

## Overview

A poster pinned to graph paper. The page is white with a visible grid of square cells; every piece of content sits in a straight-edged block whose edges fall on that grid. Black blocks carry titles and weight, one red block per screen carries the quote or the call, white blocks carry everything else. Type speaks in Noto Sans Mono and reads in Noto Sans, the two AWS faces. Only one light theme exists.

**The Whole Cell Rule.** Every block measures whole cells, top to bottom and side to side. Add `.snap` and `sea.js` rounds its height up; place it with `--x` / `--y` in cell columns. If a block ends between two grid lines, it is wrong.

**The Touching Blocks Rule.** Neighbouring blocks touch and share their hairline. Space between blocks is measured in cells (one or two), never in pixels.

## Colors

### Primary
- **SEA red** (`sea-red`): the only accent. Primary button, tags, large figures, icons, the one loud block per screen. Text on it is always ink (5.4:1).

### Neutral
- **Ink** (`ink`): all text, black blocks, control borders, the 2 px rule under the nav.
- **Paper** (`paper`): page and block ground.
- **Grid** (`grid`): only the background grid lines; never a fill or a border.
- **Graphite** (`graphite`): secondary text on paper (11.3:1).
- **Hairline** (`line`): the 1 px outline of a block. Decorative; controls use ink instead so they reach 3:1.
- **On-ink muted** (`on-ink-muted`): secondary text inside a black block.
- **Data stone / mist** (`data-stone`, `data-mist`) and **red wash** (`red-wash`): charts only. One series in red, the rest in stone and mist; the area under a red line uses the wash.

### Named Rules
**The No Red On Black Rule.** Red never sits on ink: inside a black block, figures, tags, icons and bullets turn white. (Client direction, 24 Nov.)
**The Small Red Text Rule.** Red text on paper is only 3.4:1, so it appears only at 24 px and up (figures, the stamp) or as an icon. Small red labels are written as a red tag with ink text instead.

## Typography

**Display font:** Noto Sans Mono (400â€“700). **Body font:** Noto Sans (400â€“700).

### Hierarchy
- **Mega** (600, 64â€“172 px, 0.86): one poster word per page at most ("Como SEA."); 44â€“104 px on phones.
- **Display** (500, 30â€“56 px, 1.1): the page's h1, inside the black title block.
- **Headline** (500, 24â€“34 px, 1.15): section h2.
- **Quote** (700, 22â€“34 px, 1.2): the line inside a red block ("Red Bull gratis.").
- **Title** (500, 22 px) and **Label strong** (700, 18 px): h3 and h4, fact titles, module names.
- **Lead** (18 px), **Body** (16 px, 1.55), **Small** (15 px): reading text in Noto Sans; measure capped at 34em.
- **UI** (700, 15 px mono): nav links, small buttons, footer links.
- **Tag** (700, 12 px mono, uppercase, +0.06em): tags only.
- **Number** (700, 40 px mono, tabular): module numbers, KPI figures (30â€“44 px), the countdown (40â€“68 px).

### Named Rules
**The Speak and Read Rule.** Mono speaks (headings, figures, buttons, navigation); Sans reads (paragraphs, lists, hints). A paragraph longer than one line never goes in mono.
**The Tabular Figures Rule.** Every number that can change is set with tabular numerals so live figures do not jump.

## Layout

The page draws a grid of square cells: 48 px on phones, 64 px from 816 px, 80 px from 1328 px. The content column is 16 cells wide from 1072 px (1024 or 1280 px), 12 cells from 816 px (768 px), and fluid with a 16 px margin on phones. With an even cell count the column's centre falls on a grid line, so the grid aligns without JS; on phones `sea.js` shifts the grid to the column's left edge.

Sections open with two cells of air (`.sec`), one for the first section (`.sec--tight`); never more than two. Inside a block, spacing uses the 4â€“56 px scale; side padding is 20 / 40 / 56 px by breakpoint. On phones every block stacks full-width with one cell between them so the grid shows.

Composition is placement, not cards in rows: blocks are offset across cells (the title block centred over 8 cells, a red quote block hanging off the left, the main block overlapping both rows), as in the hero of the challenge page.

## Elevation & Depth

Flat. Blocks never cast shadows. The only shadow in the system is the button lift: on hover or keyboard focus a button moves 5 px up-left and leaves a hard 5 px offset shadow (ink under a red button, red under an ink button, white on black or red grounds). On press it snaps back flat. Inputs and checkboxes show a hard 3 px grid-coloured offset on hover. This is a poster world; the hard shadow is its one gesture, not a depth system.

## Shapes

Square corners everywhere (0). The only circles are the six module buttons and the ticket stub's notches. Blocks use a 1 px hairline drawn inside their edge, so two touching blocks share one line. Controls use a 2 px ink border; error fields a 3 px red one.

## Components

### Buttons
- **Primary**: red ground, ink mono 16 px bold, 16 Ã— 28 px padding, 44 px minimum height. Copy is a verb plus object, optionally followed by a typographic arrow ("ApÃºntate â†’").
- **Dark**: ink ground, white text, red lift shadow. The secondary action.
- **Small**: 12 Ã— 20 px, 15 px; nav and checklist rows.
- **States**: hover/focus lift; pressed flat; disabled transparent with a 2 px dashed outline and graphite text; sending shows a blinking ink square before the label (`aria-busy`). On touch devices the lift is off.
- On a red block the action is the dark button; on a black block, the red one.

### Chips
- **Tag**: red ground, ink 12 px uppercase mono. Carries facts (place, condition, date), never a section name.
- **Dark tag**: ink ground, white text. Inside black blocks, tags turn white with ink text.
- **Pending tag**: dashed hairline, sentence case, for facts not confirmed yet ("Hora por confirmar") or example data.

### Cards / Containers
- **Block** (paper, ink, red): the only container. 32 px top/bottom padding, side padding by breakpoint, 12 px gap between children. Never nested: split a block into two touching blocks instead.
- **Band**: a one-cell-tall centred row (footer credit line, links bar).

### Inputs / Fields
- Label always visible above the field, 14 px bold mono. Hint under the field in graphite.
- Text input and select: 48 px tall, 2 px ink border, square, 16 px body text; focus shows the 3 px red outline offset by 2 px.
- Error: 3 px red border, message under its own field in ink with a red square bullet; the first invalid field takes focus.
- Checkbox: the 28 px ticket square, red with an ink check when ticked.

### Navigation
Fixed white bar, one cell tall, 2 px ink rule underneath. Brand at left in bold mono; links in 15 px bold mono, current page underlined (2 px, 6 px offset); the red small button at right. On phones only the brand and the button stay.

### Module tracker (signature)
Six numbered circles on the grid (2 px ink ring, mono numeral). Hover, focus or tap fills one red and scales it to 1.08; the panel below fades in that module's number, name and line. Arrow keys move between numbers. Content is the six real modules of the challenge.

### Live figures
Countdown in mono 40â€“68 px with small unit letters; KPI grid of 2 or 4 cells split by hairlines; share bars and a single red line chart with a washed area and mono axes.

### Ticket
A checklist shaped like a ticket: a white list block with ruled rows (checkbox, step, action button) and a stub separated by a dashed ink line with round notches, holding a rotated red stamp counting completed steps. Progress persists in localStorage.

## Do's and Don'ts

### Do:
- **Do** give every block `.snap` (or place it on explicit grid rows) so it measures whole cells.
- **Do** keep one loud red element per screen: one red button or one red block.
- **Do** put the plain fact first: date, place, what you build, what you get.
- **Do** theme browser surfaces: red selection with ink text, red caret, red focus ring (ink inside red blocks, white inside black ones).
- **Do** respect reduced motion: every transition drops to zero.

### Don't:
- **Don't** put red text, icons or bullets on ink.
- **Don't** round corners or use soft, blurred shadows.
- **Don't** put a small label above a heading; facts belong in a tag.
- **Don't** nest a block inside a block or leave more than two empty cells between blocks.
- **Don't** set paragraphs in mono or use white text on red.
