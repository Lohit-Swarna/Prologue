# Design

Two directions were rendered as pages: [A, Timetable](design/direction-a.html) and
[B, Open book](design/direction-b.html). Run `pnpm install`, then open the files.

**Recommended and in use: A.** The product's main promise is "latest first", and A makes
time the first thing you read. It also shows about twice as many jobs per screen as B. B is
warmer, and its larger mascot suits the interview, so A borrows that scale on that screen only.

## The idea

> A job list you can read like a well-set timetable: when, what, where, and nothing shouting.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `ground` | `#f3f6f4` | `#101a17` | Page |
| `surface` | `#ffffff` | `#182420` | Rows, panels, fields |
| `ink` | `#14231e` | `#e8efeb` | Text |
| `quiet` | `#50625b` | `#a3b5ad` | Secondary text |
| `line` | `#ccd7d2` | `#31433c` | Rules |
| `spruce` | `#0b5a48` | `#7fd0b7` | Links, actions, focus |
| `on-spruce` | `#ffffff` | `#0c1f19` | Text on spruce |
| `marigold` | `#f0b43c` | `#f0b43c` | New since the last visit, and the mascot's folded corner |

Marigold never carries text by itself or any meaning that words do not also give.

## Type

Anek Latin and Anek Devanagari, self-hosted: one family drawn for both scripts, so Hindi is
not an afterthought. Tabular figures for times. Sizes: 14, 16, 18, 22, 30, 44 px. Body text is
16 px on a 1.55 line. Nothing is smaller than 14 px. Lines stay under 65 characters.

## Spacing and shape

A 4 px base: 4, 8, 12, 16, 24, 40, 64. Rows are separated by rules, not boxed into cards.
Corners are 6 px on controls and square on rows. No shadows, except on the phone profile sheet.
Touch targets are at least 44 px.

## Motion

Only to show what changed: 150 ms fades, ease-out. Nothing loops except the mascot's blink
and speaking state. With reduced motion, all of it stops and states change as still pictures.

## Mascot: Dogear

A page with a folded corner and a simple face. It is always called an AI, and never given a
human face, job title or name of a person.

| State | Picture |
|---|---|
| Idle | Eyes open, slow blink |
| Listening | Corner lifts, eyes widen |
| Thinking | Eyes look up |
| Speaking | Mouth moves |

It appears in the header mark, set-up, the interview and empty states. It never appears beside
bad news about a skill, and never reacts with disappointment.

## Words

Short plain sentences. Say what happened and what to do next. No streaks, countdowns, guilt,
urgency or praise that was not earned.
