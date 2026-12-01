# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A private study group of airline pilots: first officers and trainees preparing for a type transition or airline entry (B737NG type-rating written exam), mixed with line pilots preparing for checks and qualification exams. They already know aviation vocabulary (systems names, abbreviations like PSEU, FCTM/QRH) and study between duties.

## Product Purpose

ATP CBT is a members-only computer-based-test drill app. It lets the group work through a curated, audited question bank (B737NG type written, ATP subjects, TOEIC vocabulary), grade instantly or exam-style, and keep personal wrong-answer notes, stars, and per-question accuracy so weak spots surface. Success: members pass the written exam with fewer surprises and come back to their weak questions without hunting for them.

## Positioning

The bank is hand-audited by the group itself: answers corrected against source majority, ambiguous ("caution") items flagged and excluded from mock exams by default, made-up distractors archived, and every question carries an explanation written for pilots. The mock exam mirrors the real format (40 questions, 4 options, 70 to pass, chapter-proportional draw).

## Operating Context

Two distinct scenes, confirmed by the owner:
- **Phone:** on public transport or in bed with the lights off before sleep. Short sessions, one-handed, dark room.
- **PC:** seated at a desk, focused sessions, normal room light, keyboard available.
Members log in with an ID/password issued by the admin. Data syncs through Firestore so progress follows the member across devices.

## Capabilities and Constraints

- Single static `index.html` (vanilla JS, template-literal rendering, no build step), Firebase Firestore compat SDK, hosted from the `Beombemba/study` GitHub repo.
- Screens: login, admin, home (stats, question sets, 737 mock exam, chapter list, history), quiz (instant grading), exam mode (submit then grade), mock result, flashcards (aviation + TOEIC vocab), weak questions.
- Question content (text, options, explanations, emoji inside explanations) is data and must render unchanged.
- Korean UI; question text mixes Korean and English system terms.
- Must stay a single file; fonts may load from Google Fonts.

## Brand Commitments

None binding. The owner explicitly allowed changing the name treatment, logo, layout, and theme. Functions and data must stay.

## Evidence on Hand

Real question bank embedded in `index.html` (737: 788 questions in 16 chapters plus new/caution/archive sets), chart images in `charts/`. No testimonials, pass-rate statistics, or member counts exist; none may be invented.

## Product Principles

1. The question is the product: reading the question and options comfortably outranks every decoration.
2. Respect both scenes: a dark room on a phone and a lit desk on a PC are equally first-class.
3. Make weak spots impossible to miss and one tap away.
4. Honest state: progress, correctness, and exam rules are always shown plainly.

## Accessibility & Inclusion

Night use in dark rooms: avoid large bright fields on mobile at night; keep text contrast at AA in both themes. Keyboard operation on PC.
