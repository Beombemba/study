---
name: ATP CBT
description: A members-only 737 written-exam drill bank, set as a flight-crew operations manual with a night binder and a day page.
colors:
  boeing-blue: "#1D5FAD"
  boeing-blue-pressed: "#174F92"
  night-binder: "#0A1424"
  night-sheet: "#0D192C"
  night-card: "#0F1D32"
  night-raised: "#132339"
  night-tab-stock: "#081120"
  night-hover: "#16283F"
  night-hairline: "#1C2F4A"
  night-rule: "#28405F"
  night-signal-blue: "#4A8EE0"
  night-heading-blue: "#93BBEE"
  night-ink: "#E7ECF3"
  night-ink-2: "#A6B4C8"
  night-ink-3: "#7889A2"
  night-correct: "#43C08A"
  night-correct-solid: "#1C7F55"
  night-warning: "#F06A5D"
  night-warning-solid: "#B83227"
  night-caution: "#E8BC45"
  day-desk: "#E6EBF1"
  day-page: "#FFFFFF"
  day-raised: "#F1F4F8"
  day-tab-stock: "#EDF1F6"
  day-hover: "#F3F6FA"
  day-hairline: "#D8E0EA"
  day-rule: "#BDC9D8"
  day-heading-blue: "#164C8C"
  day-ink: "#0D1626"
  day-ink-2: "#435369"
  day-ink-3: "#64758C"
  day-correct: "#16804D"
  day-warning: "#C0352A"
  day-caution: "#8F6600"
  day-caution-wash: "#FBF0D0"
typography:
  display:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "40px"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "24px"
    fontWeight: 900
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  numeral:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "24px"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "tnum"
  question-number:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "30px"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  title:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "17px"
    fontWeight: 900
    letterSpacing: "-0.01em"
  question:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.8
  body:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.85
  meta:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "IBM Plex Sans KR, -apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "11px"
    fontWeight: 800
    letterSpacing: "0.12em"
rounded:
  sm: "4px"
  md: "6px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "30px"
  page-wide: "36px"
components:
  button-primary:
    backgroundColor: "{colors.boeing-blue}"
    textColor: "#FFFFFF"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "12px 18px"
  button-primary-hover:
    backgroundColor: "{colors.boeing-blue-pressed}"
  button-ghost-night:
    backgroundColor: "{colors.night-card}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.sm}"
    padding: "12px 18px"
  icon-button:
    rounded: "{rounded.sm}"
    size: "38px"
  input-night:
    backgroundColor: "{colors.night-card}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.sm}"
    padding: "13px 14px"
  option-night:
    backgroundColor: "{colors.night-card}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.sm}"
    padding: "13px 14px"
  option-index-selected:
    backgroundColor: "{colors.boeing-blue}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    size: "28px"
  option-index-correct-night:
    backgroundColor: "{colors.night-correct-solid}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    size: "28px"
  option-index-wrong-night:
    backgroundColor: "{colors.night-warning-solid}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    size: "28px"
  callout:
    rounded: "{rounded.sm}"
    padding: "11px 14px"
  chapter-tab-rail:
    backgroundColor: "{colors.night-tab-stock}"
    width: "40px"
  chapter-tab-rail-wide:
    width: "168px"
  segment-on:
    backgroundColor: "{colors.boeing-blue}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
---

# Design System: ATP CBT

## Overview

**Creative North Star: "The Flight-Crew Operations Manual"**

The question bank is set as an FCOM. Each 737 chapter is a manual chapter with a heavy numeral and an index tab on the page edge. A chapter you have answered wrongly carries an amber revision bar in the outer margin, the way a revised manual page carries a change bar. Feedback arrives as manual callouts: CAUTION for things to review, WARNING for a wrong answer, a green CORRECT block when you get it right. A running head across the top of every sheet names the manual and the reader (or the revision date on the cover). The screen should read like a document a pilot already trusts. It should not look like a game or a dashboard.

There are two scenes, and they get two material states of the same manual. **Night** is the navy-black binder (default on phones and narrow or touch screens): paper-white ink on deep navy, no large bright fields, and a brighter signal blue for focus and progress so it stays legible in a dark room. **Day** is a white manual page on a cool grey desk (default on hover-and-fine-pointer desktops at 860px and up). It runs ink-dark with Boeing blue at full strength. The reader can switch between them, and the choice is remembered.

The system is dense, flat and ruled. Structure comes from hairline rules, a 2px Boeing-blue rule under the running head and top bar, tabular figures and a restrained IBM Plex weight scale. It never uses fills, gradients, glows or shadows. The question text is the product, so it gets the largest reading size and the most generous line height on any screen.

**Key Characteristics:**
- Two token sets on one structure: `[data-theme=night]` (navy binder) and `[data-theme=day]` (white page on grey desk).
- Boeing blue is the only action colour. Green appears only for correct answers. Amber means CAUTION or weak, red means WARNING or wrong.
- IBM Plex Sans KR throughout, 400 to 700 (IBM Plex Mono for numerals), with tabular figures set on the body.
- Corners are small and square-shouldered: 4px for controls, 6px for containers.
- Hairline borders, 1.5px callout frames and 2px blue structural rules. No gradients, no glow.
- Signature devices: the chapter index tab rail coloured by accuracy, revision bars, heavy chapter numerals, the running head and a docked resume bar.

## Colors

Colours work as manual signals on neutral navy or white stock. Each hue has one job and nothing in the palette is decorative.

### Primary
- **Boeing Blue** (boeing-blue): the action colour in both themes. It fills primary buttons, the selected option index, active segments and tabs, and the hovered rail tab. It is also the 2px rule under the running head and top bar, the flipped flash card's frame, the selection highlight and the checkbox accent. Hover and pressed use Boeing Blue Pressed.
- **Night Signal Blue** (night-signal-blue): night-only lift of the action blue. It is used for focus outlines, input focus borders, progress fills, option hover and selected borders, and the current-question cell. In day, the same roles fall back to Boeing Blue.
- **Heading Blue** (night-heading-blue / day-heading-blue): blue ink for chapter numerals, the question's chapter line, explanation and card-face headers, the "resume" meta text and the NOTE label.

### Secondary (state signals)
- **Correct Green** (night-correct / day-correct; solid night-correct-solid): used only for correct answers and good accuracy (80% or above). It covers the CORRECT callout, the correct option and its filled index, correct cells in the question grid, and green rail tabs and percentages.
- **Warning Red** (night-warning / day-warning; solid night-warning-solid): wrong answers, the WARNING verdict, a failed mock exam, accuracy below 60%, form errors and the wrong-answer-notes link.
- **Caution Amber** (night-caution / day-caution, day wash day-caution-wash): weak spots and things owed review. It covers the CAUTION callout, accuracy from 60% to 79%, revision bars, the wrong-answer count in chapter meta and the stars link. In day, amber text darkens to a bronze so it stays readable on white.

Each state colour has a soft wash at about 7 to 13% alpha (`--okm`, `--badm`, `--warnm`) for callout and option backgrounds. The action blue has one too (`--prim`), used for the selected option and the input focus ring.

### Neutral
- **Night Binder / Night Sheet / Night Card / Night Raised** (night-binder, night-sheet, night-card, night-raised): the four navy stock depths: page background, manual sheet and bars, controls and options, explanation header strip.
- **Night Tab Stock** (night-tab-stock): the darker strip the index tabs sit on.
- **Day Desk / Day Page / Day Raised / Day Tab Stock** (day-desk, day-page, day-raised, day-tab-stock): cool grey desk, white manual page, faint raised strip, tab stock.
- **Hairline / Rule** (night-hairline, night-rule / day-hairline, day-rule): Hairline divides rows. Rule is the stronger border for controls, section heads and callout frames.
- **Ink 1 / 2 / 3** (night-ink, night-ink-2, night-ink-3 / day-ink, day-ink-2, day-ink-3): body text, secondary meta, then quiet labels, running heads and unanswered states.

### Named Rules
**The One Action Colour Rule.** Anything you can press to move forward is Boeing Blue. No other hue fills a primary control.

**The Earned Green Rule.** Green means the answer was correct, or the accuracy is 80% or above. It is never used as a brand, success-banner or decoration colour.

**The Manual Signal Rule.** Amber is CAUTION (review owed, 60 to 79%) and red is WARNING (wrong, below 60%). The 80 / 60 thresholds drive the rail, the chapter percentages and the history chips alike.

**The Dark Room Rule.** Night stays navy end to end. No full-bleed white or bright fields appear in night, and white text sits only on Boeing Blue or the solid state fills.

## Typography

**Display Font:** IBM Plex Sans KR (with -apple-system, Apple SD Gothic Neo, Malgun Gothic)
**Body Font:** IBM Plex Sans KR
**Label Font:** IBM Plex Sans KR, uppercase only for Latin manual labels

**Character:** One Korean grotesque across a wide weight range. Weight 900 does the work a display face would do (chapter numerals, question numbers, titles), and 400 to 600 carry the reading. Figures are tabular everywhere so percentages and counts line up in columns.

### Hierarchy
- **Display** (900, 40px, line-height 1, -0.04em): the cover title only.
- **Question Number** (900, 30px, 34px at 860px and up, -0.03em): the big "Q n / total" numeral heading each question.
- **Headline** (900, 24px, 21px at 420px and below, -0.02em): screen and document titles.
- **Chapter Numeral** (900, 24px, 21px at 420px and below, -0.04em, heading blue, right-aligned in a 44px column): the heavy numeral on every chapter row.
- **Title** (900, 17px): section heads. Volume titles step up to 20px and block heads down to 15px.
- **Question** (600, 17px, 19px at 860px and up, line-height 1.8, pre-wrap, keep-all): question text, the largest reading size.
- **Option** (400, 15.5px, 16.5px at 860px and up, line-height 1.65): answer options. Selected and correct options go to 700.
- **Body** (400, 15px, line-height 1.85): explanations. Chapter names are 15px at 700.
- **Meta** (400 to 600, 12.5px, line-height 1.5, ink-2): counts, dates and secondary facts.
- **Label** (800, 11px, 0.12em, uppercase): running heads and table headers (0.08em). Callout labels CAUTION / WARNING / NOTE / CORRECT are 900 at 0.14em.

### Named Rules
**The Heavy Numeral Rule.** Chapter and question numbers are set at 900 with tight negative tracking and tabular figures. They are the visual anchors of the page, the way chapter numbers are in a manual.

**The Tabular Figures Rule.** `font-variant-numeric: tabular-nums` is set on body and buttons. Do not turn it off for any count, percentage or score.

**The Reading First Rule.** The question text is always the largest non-numeral text on the screen and never drops below 17px.

## Layout

Home is **one manual sheet on a desk**. The sheet is a grid with a minmax(0,1fr) content column plus the index tab rail: a 40px rail with numbers only, widening to 168px with chapter names at 1100px and up. The sheet is capped at 880px, or 1240px from 1100px up. Content padding is 20px, or 36px at 1100px and up. In day the sheet shows white against the grey desk.

Every sheet opens with the **running head**: an 11px uppercase row with the manual title on the left and the reader or revision date on the right, ruled underneath in 2px Boeing blue. Sections are spaced 30px apart, and each section head carries a 1px rule. Chapter rows are ruled lists, not cards. At 1100px and up the home page splits into a 1.7fr / 1fr spread, and the right column is sticky.

Working screens (quiz, exam, cards, weak) use a sticky 56px top bar with a 2px blue bottom rule and a 3px progress line. The question column is capped at 760px with 18px gutters. At 1180px and up a 250px sticky question grid joins on the right. A sticky footer carries the prev / next actions, and on home a **docked resume bar** sits sticky at the bottom of the sheet.

Spacing rhythm: 4 / 6 / 8 / 12px inside components, 12px row padding, 20px page gutter, 24 to 30px between sections. Breakpoints observed: 420px (compact phone), 480px, 860px (desktop type sizes, keyboard hints, day default), 1100px (rail names, spread), 1180px (question grid).

## Elevation & Depth

The system is flat. Depth comes from stock colour (desk, then sheet, then card or raised) and from rules, never from shadows. Only two shadow values exist, and both act as lines rather than lift:

### Shadow Vocabulary
- **Sheet edge** (`box-shadow: 0 0 0 1px var(--bd)`): a 1px hairline ring that separates the manual sheet from the desk.
- **Focus wash** (`box-shadow: 0 0 0 3px var(--prim)`): a soft blue ring around a focused input, paired with a signal-blue border.

Keyboard focus everywhere else is a 2px solid signal-blue outline offset 2px. Overlays are a flat navy scrim, `rgba(4,10,20,.6)`.

### Named Rules
**The Ruled Not Raised Rule.** Separation is a 1px hairline, a 1.5px frame or a 2px blue structural rule. If something needs to feel separate, change the stock colour or add a rule. Do not add a drop shadow.

## Shapes

Corners are small and square-shouldered: 4px on buttons, inputs, options, option indices, callouts, chips, keycaps and question-grid cells, and 6px on containers (lists, the question-grid panel, flash cards, the cover, overlays). Progress bars use a 2px radius. Spinners and the checkbox are the only round forms. Borders are hairlines of 1px. Callout frames and the option index ring are 1.5px. Structural rules (under the running head and top bar) and the current-question cell are 2px. Revision bars are a 3px amber strip outside the content edge. Keycaps get a 2px bottom border so they read as physical keys.

## Components

### Buttons
Compact and confident, with heavy labels on small corners.
- **Shape:** gently squared (4px).
- **Primary:** Boeing Blue fill, white 800-weight 14px label, 12px 18px padding. It darkens to Boeing Blue Pressed on hover and drops 1px on press.
- **Ghost:** card fill with ink text and a 1px rule border. On hover it takes the hover stock and a signal-blue border.
- **Caution:** ghost with amber text, used for review-type actions.
- **Icon button:** 38px square (34px small), card fill, rule border, ink-2 icon. Icons are inline 2px-stroke SVG at 15, 18 or 22px.
- **Disabled:** 35% opacity, not interactive.

### Segments and Tabs
A bordered strip with a 4px corner and 1px internal dividers. The active segment fills Boeing Blue with a white label. Inactive segments use 700-weight ink-2 text on the card stock.

### Inputs
Card fill, 1px rule border, 4px corner, 13px 14px padding, 15px text. On focus the border turns signal blue and gets a 3px blue focus wash. Errors appear in a red-framed block on the red wash.

### Callouts (signature)
A manual note block with a 1.5px frame, 4px corner and 11px 14px padding. It opens with a bold Latin label at 11px, 900, 0.14em.
- **CAUTION:** amber frame, amber wash, amber label. Home uses it for the wrong-answer count.
- **WARNING:** red frame, red wash. Used for the wrong-answer verdict and a failed mock exam.
- **CORRECT:** green frame, green wash. Used for the right-answer verdict, a passed exam and empty states.
- **NOTE:** neutral rule frame with a heading-blue label.

### Quiz Options (signature)
A full-width row: card fill, 1px rule border, 4px corner, 13px 14px padding. A 28px numbered index box with a 1.5px ring sits on the left. On hover the border turns signal blue over the hover stock.
- **is-sel:** signal-blue border, blue wash, 700 weight. The index fills Boeing Blue.
- **is-ok:** green border and wash, 700 weight. The index fills solid green.
- **is-bad:** red border and wash. The index fills solid red.
- **is-dim:** the remaining options at 72% opacity after grading.
After grading, options are locked with `aria-disabled`. An explanation panel follows: a 1px rule box whose raised header strip reads "해설" in heading blue, with 15px / 1.85 body below.

### Chapter Index Tab Rail (signature)
A sticky full-height strip on the right edge of the home sheet, on tab stock with a rule on its left edge. There is one equal-height tab per chapter, split by hairlines. Each tab shows its number at 900, and from 1100px up the chapter name as well (12px, 700, ellipsized). Tabs are tinted by the member's accuracy: green wash at 80% or above, amber wash from 60 to 79%, red wash below 60%, ink-3 when unanswered. On hover a tab fills Boeing Blue. Tapping a tab jumps to the chapter row, which flashes the blue wash. The login cover repeats a static 16-tab rail.

### Chapter Rows and Revision Bars (signature)
A ruled row, not a card. It has three columns: a heavy chapter numeral (44px column), the name with a meta line (question count, amber wrong-answer count, blue resume percentage), and the accuracy figure (15px, 900, tinted by the same thresholds). Small icon buttons for restart and cards sit at the end. A chapter that still has wrong answers carries a **revision bar**: a 3px amber strip in the outer margin, outside the content edge.

### Running Head
An 11px, 800-weight uppercase row with 0.12em tracking in ink-3. The manual title sits left and the member name or revision date right, over a 2px Boeing-blue rule. It appears on every document-type sheet (home, cover, results, cards).

### Docked Resume Bar
A sticky bottom band on the sheet stock with a top rule and safe-area padding. It holds one full-width primary button: a play icon, "이어서 풀기 · set name" (ellipsized), and the progress percentage right-aligned at 85% opacity.

### Question Grid and Keyboard Hints
Square cells in an auto-fill grid with a minimum of 40px, 4px corners and 12px 800-weight figures. Correct cells are green, wrong cells red, answered (exam) cells blue wash, and the current cell has a 2px signal-blue border. On hover-capable screens at 860px and up, a centred hint line shows keycaps for 1 to 4 to select, the arrow keys to move, Enter for next and S to star. Keycaps are on raised stock with a 2px bottom border.

### Flash Cards
A 6px card at least 280px tall that flips 180° in 0.45s. The front has a rule border, and the back a 1.5px Boeing-blue frame. Each face opens with an 11px, 900, 0.12em heading-blue label over a hairline.

## Do's and Don'ts

### Do:
- **Do** define every colour through the theme custom properties so night and day both resolve. A new surface must render correctly under `[data-theme=night]` and `[data-theme=day]`.
- **Do** use Boeing Blue (the `--pri-s` role) for every primary action, and the signal-blue `--pri` role for focus, progress and selected borders.
- **Do** colour accuracy with the 80 / 60 thresholds: green at 80% or above, amber from 60 to 79%, red below 60%.
- **Do** report state as a manual callout (CAUTION / WARNING / NOTE / CORRECT) with a 1.5px frame and its wash.
- **Do** set counts, percentages and numerals with tabular figures. Set chapter and question numerals at 900.
- **Do** separate content with 1px hairlines and 2px blue structural rules, keeping corners at 4px (controls) and 6px (containers).
- **Do** keep the question at 17px or larger with a line height of 1.8, and keep keyboard hints and full keyboard operation on desktop.

### Don't:
- **Don't** use gradients, glows, coloured shadows or drop shadows for elevation. The only shadows are the 1px sheet ring and the 3px input focus wash.
- **Don't** use green for anything except a correct answer or accuracy of 80% or above. Don't use amber or red decoratively.
- **Don't** introduce a second action hue, or fill a primary control with anything other than Boeing Blue.
- **Don't** put large bright fields in the night theme.
- **Don't** wrap chapter rows in cards. Chapters are ruled manual rows with an index tab, not tiles.
- **Don't** use emoji or glyph characters as UI icons. Icons are inline 2px-stroke SVG. Emoji inside question data render unchanged.
- **Don't** add a third typeface. IBM Plex Sans KR covers text; IBM Plex Mono is reserved for index numerals, question numbers, percentages and option keys.
