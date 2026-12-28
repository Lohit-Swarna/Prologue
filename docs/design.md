# Design

![Jobs that fit an example resume](design/home.png)

The first two directions, "Timetable" and "Open book", were rejected by the owner as generic.
This one replaces them. It follows references the owner chose (a calm assistant workspace and a
chat-led interview tool) for their qualities, not their look: a floating frame, one confident
headline, a large input as the centre of the page, soft depth and a mascot with character.

## The idea

> A quiet workspace that opens on one good question, with real jobs already on the desk.

## Colour

Neutral and slightly warm, so the few colours mean something. Tokens are in
`apps/web/src/styles.css`, once, with a light and a dark value each.

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#f1f1ee` | `#0c0c0c` | Behind the frame |
| `sheet` | `#ffffff` | `#171716` | Panels |
| `soft` | `#f5f5f2` | `#222220` | Hover, selected, quiet fills |
| `ink` | `#161613` | `#f4f3ee` | Text and main buttons |
| `quiet` | `#66655f` | `#a7a59c` | Secondary text |
| `mint` | `#dff3d8` | `#24401f` | Career stage |
| `dawn` | `#ffd9c7` | `#5a2f1f` | New jobs, warnings |

The orange gradient belongs to the mascot alone. Company tiles take one of eight pale tints from
the company's name. Colour is never the only sign of anything.

## Type

Hedvig Letters Serif for headlines, Instrument Sans for everything else, Anek Devanagari for
Hindi. All are self-hosted. Headlines are 36 to 56 px, set tight. Body text is 16 px, and nothing
is smaller than 14 px.

## Shape, spacing and motion

- Panels 28 px, rows 20 px, tiles 14 px, controls fully round. A 4 px spacing base.
- One soft shadow, for things that float: the side panel, the search box, job details, the phone bar.
- Job rows have no boxes. A row fills softly on hover and when it is open.
- 150 ms colour changes only. The mascot blinks. With reduced motion, nothing moves.
- Touch targets are at least 44 px.

## Layout

- **Desktop:** a floating side panel and a main sheet. Opening a job folds the headline away and
  puts the details beside the list.
- **Phone:** a floating bar at the bottom. Filters and skills scroll sideways, so the first job is
  visible without scrolling. Job details fill the screen.

## Mascot: Dogear

A page with a folded corner and two eyes. Always called an AI, never given a human face, job title
or person's name. Idle blinks; listening opens the eyes wide; thinking looks up; speaking moves.
It never appears beside bad news about a skill, and never shows disappointment.

## Words

Short plain sentences. Say what happened and what to do next. No streaks, countdowns, guilt,
urgency or unearned praise.
