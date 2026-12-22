---
name: ATP CBT
description: A members-only pilot question bank where every subject is its own colour space.
colors:
  737-ink: "#2F3FB5"
  737-fill: "#2F3FB5"
  737-fill-pressed: "#2433A0"
  737-ground: "#E8EBFA"
  737-night-ink: "#8D99FF"
  737-night-fill: "#3C4CD2"
  737-night-fill-pressed: "#4A5AE0"
  737-night-ground: "#0E1024"
  737-night-card: "#191C36"
  atp-ink: "#0B7466"
  atp-fill: "#0F7C6E"
  atp-fill-pressed: "#0B6A5E"
  atp-ground: "#E2F1EE"
  atp-night-ink: "#4FD1BC"
  atp-night-fill: "#0F7C6E"
  atp-night-fill-pressed: "#13917F"
  atp-night-ground: "#091614"
  atp-night-card: "#132522"
  tw-ink: "#B02E62"
  tw-fill: "#B4325F"
  tw-fill-pressed: "#992850"
  tw-ground: "#F7E7EE"
  tw-night-ink: "#FF85B0"
  tw-night-fill: "#B4325F"
  tw-night-fill-pressed: "#C83E6E"
  tw-night-ground: "#1A0C13"
  tw-night-card: "#2A1621"
  toeic-ink: "#6236CC"
  toeic-fill: "#6A3FD4"
  toeic-fill-pressed: "#5832B8"
  toeic-ground: "#EEE9FB"
  toeic-night-ink: "#B49BFF"
  toeic-night-fill: "#6A3FD4"
  toeic-night-fill-pressed: "#7A50E2"
  toeic-night-ground: "#110D21"
  toeic-night-card: "#1D1834"
  graphite-ink: "#33415E"
  graphite-fill: "#36486B"
  graphite-fill-pressed: "#2B3A58"
  graphite-ground: "#E7EBF1"
  graphite-night-ink: "#9DB2D8"
  graphite-night-fill: "#4A64A0"
  graphite-night-fill-pressed: "#5873B0"
  graphite-night-ground: "#0D1016"
  graphite-night-card: "#181C26"
  card: "#FFFFFF"
  night-card: "#1A1C2B"
  ink: "#11131F"
  ink-secondary: "#5A5E76"
  ink-tertiary: "#646880"
  night-ink: "#ECEDF4"
  night-ink-secondary: "#A7AAC0"
  night-ink-tertiary: "#8084A0"
  raised: "rgba(17,19,34,.045)"
  night-raised: "rgba(255,255,255,.06)"
  divider: "rgba(17,19,34,.07)"
  night-divider: "rgba(255,255,255,.07)"
  pass-green: "#13804F"
  borderline-amber: "#A86400"
  fail-red: "#D2372C"
  night-pass-green: "#3FCB8A"
  night-borderline-amber: "#F2B53C"
  night-fail-red: "#FF6B5E"
typography:
  display:
    fontFamily: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.04em"
    fontFeature: "\"tnum\", \"ss06\""
  question-number:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  hero-title:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "23px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.03em"
  title:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    letterSpacing: "-0.025em"
  question:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.75
    letterSpacing: "-0.015em"
  body:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 800
    fontFeature: "\"tnum\""
  label:
    fontFamily: "'Pretendard Variable', Pretendard, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  chip: "10px"
  control: "12px"
  option: "16px"
  group: "18px"
  hero: "22px"
  flashcard: "24px"
  cover: "28px"
  pill: "999px"
spacing:
  gutter: "16px"
  row-x: "16px"
  row-y: "14px"
  group-pad: "18px"
  stack: "8px"
  pill-gap: "6px"
  section: "30px"
components:
  button-primary:
    backgroundColor: "{colors.737-fill}"
    textColor: "{colors.card}"
    rounded: "{rounded.control}"
    padding: "12px 18px"
    typography: "{typography.body}"
  button-primary-hover:
    backgroundColor: "{colors.737-fill-pressed}"
  button-ghost:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 18px"
  icon-button:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.pill}"
    size: "40px"
  space-pill:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.pill}"
    padding: "9px 15px"
  space-pill-active:
    backgroundColor: "{colors.737-fill}"
    textColor: "{colors.card}"
  resume-hero:
    backgroundColor: "{colors.737-fill}"
    textColor: "{colors.card}"
    rounded: "{rounded.hero}"
    padding: "20px 20px 18px"
  grouped-list:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.group}"
    padding: "13px 6px 13px 14px"
  answer-option:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.option}"
    padding: "15px 16px"
  input:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "14px 16px"
  segmented-tabs:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.pill}"
    padding: "3px"
---

# Design System: ATP CBT

## Overview

**Creative North Star: "Spaces"**

Every subject is its own colour space, the way Arc gives each workspace a colour. The 737 type written lives in indigo, the ATP subjects in teal, 트리니티 basic training in rose, TOEIC vocabulary in violet, and loose question sets plus the 필기 이전 (carry) tool in graphite. Switching subject re-tints the whole shell in one move: the ground, the primary fills, the progress bars, the focus ring, the selection highlight, even the browser's theme colour. Nothing else in the system carries identity; the space colour does all of it.

Content sits in Apple-style grouped inset lists: white (day) or raised ink (night) groups with generous corners on a soft tint of the current space. Type is Pretendard throughout, heavy 800 for titles and every figure that matters, with tabular numerals everywhere so accuracy columns align. Density is calm and phone-first: one-handed taps, 40px icon targets, rows of 13-15px vertical padding. The system refuses both the generic white-card study app and costume manual styling (binder chrome, printed-manual labels, hairline-only ruling).

Day and night are equal citizens. Night is not an inverted day: each space gets its own deep tinted ground, its own raised card ink, and a lighter, more luminous ink colour so space-coloured text stays readable in a dark room.

**Key Characteristics:**
- One colour per subject; the space colour re-tints the entire shell, day and night.
- Grouped inset lists on a tinted ground; rows divided by a faint inset line, never a hairline grid.
- Pretendard Variable as the only face, 800-weight titles, tabular figures.
- State colours (green, amber, red) only on figures and answer-option states.
- Pills for navigation and filters; 12px controls; 16px options; 18px groups; 22px hero.
- Motion is short and springy (cubic-bezier(.2,.8,.2,1)); press states scale down slightly.

## Colors

A five-space palette over a shared neutral ink, each space defined as a matched day/night set of ink, fill, pressed fill, ground, and (night) card.

### Primary (one per space; only the active space's set is live)
- **Flight-Deck Indigo** (737): the 737 type-rating space and the default when nothing is stored. Day ink and fill are the same saturated indigo; night lifts the ink to a periwinkle and deepens the ground to near-black indigo.
- **Ops Teal** (atp): the five ATP subjects. Day ink is a shade darker than the fill to hold AA on the teal-tinted ground.
- **Trinity Rose** (tw): 트리니티 basic training.
- **Lexicon Violet** (toeic): TOEIC vocabulary and its flash cards.
- **Graphite Blue** (etc and carry): additional question sets and the standalone 필기 이전 tool. The carry page hard-codes this space as its only palette, so it reads as a sibling room of the same house.

Each space exposes four roles: **ink** (space-coloured text, numbers, progress fills, focus ring, caret), **fill** (solid backgrounds behind white text: primary buttons, active pill, resume hero, selected option badge, flash-card back), **fill-pressed** (hover on fills), **ground** (page background and the frosted sticky bars). A fifth role, the **wash**, is the fill at roughly 10% alpha (13-14% at night) and backs selected options, tool icons, and answered exam-grid cells.

### Tertiary (state)
- **Pass Green**: accuracy of 80% and above, correct options, correct grid cells.
- **Borderline Amber**: accuracy 60-79%, and the tinted caution callout.
- **Fail Red**: accuracy under 60%, wrong options, errors, the destructive "기록 삭제" text. Each state colour has a matching low-alpha wash used behind it.

### Neutral
- **Card White / Night Card**: the grouped-list surface. Each night space overrides the card with its own tinted dark (for example the 737 night card is a deep indigo-ink); the generic night card is the fallback.
- **Ink, Ink Secondary, Ink Tertiary**: primary text, meta text and labels, tertiary hints and column headers.
- **Raised**: a 4.5% ink tint (6% white at night) for inputs, segmented-tab tracks, option-number discs, progress-bar tracks.
- **Divider**: a 7% ink line drawn as an inset shadow between rows; a 12% variant outlines ghost buttons.

### Named Rules
**The One Space Rule.** Only the active space's colour appears on a screen. Other spaces show only as the 8px dot on their switcher pill. Never mix two space colours in one view.

**The Figures-Only State Rule.** Green, amber and red mark figures (accuracy, scores, counts that are alarming) and answer-option states. They never colour headings, buttons, row backgrounds, or decoration. Primary actions are always the space fill.

**The Night Ink Rule.** At night, space-coloured text uses the lighter night ink, never the fill. Fills stay saturated so white text on them keeps contrast; text in the space colour lifts toward pastel so it reads on the dark ground.

## Typography

**Display Font:** Pretendard Variable (with Pretendard, -apple-system, Apple SD Gothic Neo, Malgun Gothic, system-ui)
**Body Font:** Pretendard Variable
**Label/Mono Font:** none distinct; the mono variable points at the same face.

**Character:** The Korean product standard, set heavy and tight like Toss: 800-weight titles with negative tracking, 600 for anything tappable, and tabular numerals with `ss06` across the whole document so every count, percentage and question number aligns.

### Hierarchy
- **Display** (800, 32px, 28px under 420px, 38px at 1100px and up, line-height 1.2, -0.04em): the home greeting ("○○님, 오늘도 …부터") and the 38px space-coloured title on the login cover.
- **Question Number** (800, 32px, 36px at 860px and up, line-height 1, space ink): the big number heading each question.
- **Headline** (800, 28px, -0.03em): screen titles.
- **Hero Title** (800, 23px, -0.03em): the set name inside the resume card, single-line with ellipsis.
- **Title** (800, 20px, -0.025em): section heads ("문제집", "단어장"); group titles step down to 18px/700 and 17px/700.
- **Question** (600, 18px, 20px at 860px and up, line-height 1.75): question text, pre-wrapped, Korean keep-all breaking. Explanations drop to 15.5px at line-height 1.8.
- **Body** (400-600, 16px, line-height 1.6): option text (17px on desktop), row names, inputs (16px to stop iOS zoom).
- **Figure** (800, 16px, tabular): right-aligned chapter accuracy, history percentages; stat figures go to 24-28px.
- **Label** (600, 13px, line-height 1.5, ink secondary): meta lines, column headers, run lines. No uppercase, no letterspaced caps.

### Named Rules
**The Tabular Rule.** Every numeral in the product is tabular. Accuracy columns are right-aligned with a fixed minimum width (46px) so figures line up down the list.

**The Heavy Title Rule.** Titles and figures are 800; interactive labels are 600-700; body is 400-600. Nothing lighter than 400 ships.

## Layout

A single centred column: 820px max on content screens (1080px for the home at desktop, with 32px side padding at 1100px and up), 680px for carry, 760px for the question column. Side gutter is 16px everywhere on phones. The home stacks: top bar (brand and icon buttons), sticky frosted space switcher, greeting, resume hero, a horizontal row of quick pills (오답 노트, 자주 틀림, 별표 with counts), then the section with a pill segmented control (목록 / 기록) and the grouped list.

At 1100px the 737 space splits into a two-column spread (1.6fr chapters, minimum 300px sticky side column for the mock exam and tools). At 1180px the question screen adds a 250px sticky question-number grid beside the 760px question column.

Rhythm: 6px between pills, 8px between options and stat tiles, 14px between groups, 30px between sections, 18px inside groups, rows at 13-15px by 14-16px. Sticky bars are 58px tall and frosted with the ground at 82-86% opacity plus an 18px blur; bottom docks respect the safe-area inset.

## Elevation & Depth

Flat and tonal. Depth comes from the card sitting on a tinted ground, not from shadows. The only shadows are functional: inset 1px rings (row dividers, ghost-button outlines, option borders), a 1px-3px lift under the active segmented tab, and a 1.5px inset bottom edge on keyboard hint keys. Sticky bars use frosted translucency instead of drop shadows.

### Shadow Vocabulary
- **Row divider** (`box-shadow: inset 0 1px 0 var(--bd)`): between rows in every grouped list.
- **Ghost ring** (`box-shadow: inset 0 0 0 1px var(--bd2)`): ghost buttons at rest; becomes the space ink on hover.
- **Option ring** (`box-shadow: inset 0 0 0 2px var(--sp)`): selected option; swaps to green or red on grading.
- **Tab lift** (`box-shadow: 0 1px 3px rgba(17,19,34,.12)`): the active segment in a pill segmented control.

### Named Rules
**The Tint-Not-Shadow Rule.** Separate surfaces by tint (ground vs card vs raised), never by drop shadow. A new surface that seems to need a shadow needs a different tint step instead.

## Shapes

Soft, nested radii that grow with the size of the object: 10px for small chips (tool icons, question-grid cells), 12px for controls (buttons, inputs, callouts, inner chapter lists), 16px for answer options and the carry primary button, 18px for grouped lists and stat tiles, 22px for the resume hero, 24px for flash cards, 28px for the login cover. Navigation, filters, icon buttons, progress bars and the space switcher are full pills (999px). No sharp corners and no visible borders on surfaces; outlines are drawn as inset rings.

## Components

### Buttons
Solid, confident, colour-of-the-space.
- **Shape:** gently rounded controls (12px); inside group action rows they become pills.
- **Primary:** space fill with white 15px/700 text, 12px by 18px padding.
- **Hover / Focus:** hover darkens to the pressed fill; press scales to 0.97; focus is a 2.5px space-ink outline at 2px offset.
- **Ghost:** card background with a 1px inset ring; ring turns space ink on hover.
- **Icon button:** 40px (34px small) circular card with secondary ink, turning space ink on hover; scales to 0.94 on press.
- **Destructive:** isolated at the bottom of its section with a 28px gap, ghost style with red text.

### Chips
- **Space switcher pill:** card background, 14.5px/700 secondary ink, an 8px dot in the space's own colour. Active pill fills with the space colour, white text, white dot. The external carry link sits last with a chevron.
- **Quick pill:** card background, label plus an 800 space-ink count.
- **Segmented tabs:** a raised pill track (3px inset) with 13.5px/600 segments; the active segment is a card with the tab lift.
- **Filter seg:** card pills; pressed state is the space fill with white text.

### Cards / Containers
- **Corner Style:** 18px for groups and stat tiles.
- **Background:** card on the tinted ground.
- **Shadow Strategy:** none; see Elevation.
- **Border:** none.
- **Internal Padding:** 18px for blocks; 13-16px rows inside lists.

### Inputs / Fields
- **Style:** raised tint, no border, 12px radius, 14px by 16px padding, 16px text, tertiary-ink placeholder.
- **Focus:** background lifts to card and a 2px space-ink ring appears.
- **Error:** a red-washed 12px block with 13.5px/600 red text.

### Navigation
- **Space switcher:** sticky at top, frosted ground, horizontally scrollable pills without a scrollbar.
- **Top bar (quiz, exam, cards):** 58px frosted bar with a 3px true-length progress line in space ink along its bottom; 16px/700 title with ellipsis; counts at 14px/700.

### Resume Hero (signature)
The primary action on home. A full-width space-fill card (22px radius), white text: a small label, the set name at 23px/800, a 6px white progress bar on a 24% white track whose width is the true completion, and a footer with "done / total · %" and a play icon. Hover darkens to the pressed fill; press scales to 0.985.

### Chapter Row (signature)
A three-column grid: right-aligned space-ink number (17px/800), name (16px/600) with meta beneath, and a right-aligned accuracy figure (16px/800) tinted green, amber or red by score, or a dash when unattempted. On hover the other rows dim to 62%; on press the others dim to 55% and the pressed row scales to 0.99, so the focused row lifts while the rest recede.

### Answer Option (signature)
A 16px-radius card with a 28px circular number disc on the raised tint. Hover draws a 1.5px space-ink ring; selection draws a 2px ring, the space wash, and fills the disc with the space colour. Grading swaps to green or red ring, wash and disc (dark text on the disc at night); unchosen options dim to 60%.

### Flash Card
24px-radius card that flips in 3D over 0.5s; the front is the card surface, the back is the space fill with white text.

## Do's and Don'ts

### Do:
- **Do** drive every identity colour from the active space's tokens (ink, fill, pressed fill, ground, wash) so a space switch re-tints everything at once.
- **Do** define every new space as a full day and night set, with a lighter night ink and a tinted night ground and card.
- **Do** put content in grouped inset lists (18px) on the tinted ground, rows separated by a 7% inset line.
- **Do** set titles and important figures at 800 in Pretendard with tabular numerals, right-aligning accuracy columns.
- **Do** draw progress bars at true proportion, 6px tall, full pill, space ink on the raised track.
- **Do** use pills (999px) for navigation, filters and icon buttons; 12px for controls; 16px for options.
- **Do** transition the ground colour over 0.45s and use the view transition for a space switch, with a reduced-motion fallback that removes it.

### Don't:
- **Don't** use green, amber or red on anything but figures, answer-option states, and their washes.
- **Don't** show two space colours in one view; other spaces appear only as switcher dots.
- **Don't** separate surfaces with drop shadows or hairline borders; use tint steps and inset row lines.
- **Don't** add a second typeface, uppercase letterspaced labels, or proportional numerals.
- **Don't** put large bright fields on screen at night; the night ground is always the deep tinted dark.
- **Don't** bring back manual costume devices: binder chrome, printed-manual CAUTION/WARNING plates, or hairline-only ruling.

## Exception: role colours on the normal-procedure page (normal/)

The owner asked for this page to read like the team's integrated Excel workbook, so it breaks the One Space Rule for roles only:
- CAPT = red (`--ca`), F/O = amber (`--fo`), ATC · cabin · ground = neutral grey (`--exT`), phase rows = teal band (`--sec`/`--secT`).
- Memo badges: manual-confirmed = green (`--ok`), practice tip = grey, differs from manual = violet (`--dif`).
- The space blue stays for controls, navigation and focus. Each role colour has a day and a night value.
- Hiding lines is always opt-in ("내 대사 가리기"); the page opens with everything visible.
