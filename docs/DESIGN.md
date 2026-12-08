# SwiftParcel: Design brief (dashboard redesign)

## Taken from the reference, and not taken

The reference is a clinic operations overview. Four of its principles carry over:

1. **Modules are separated by lines, not boxes.** Full-width horizontal rules and one vertical rule split the page into regions; content sits directly on the canvas.
2. **Generous whitespace.** Modules have 32–40px of padding, rows are tall, and there is one idea per module.
3. **A quiet shell.** A slim icon rail on the left, a top bar with the page title and the user, and one dark pill-shaped primary action.
4. **Scannable rows.** Each row has an identity on the left, a status pill, a few facts, and a row action on the right.

Not taken: the green gradient bar chart, the radial "trends" chart, the decorative avatars and the generic hospital-dashboard stat hero.

## Subject and the one bold element

Parcel status in SwiftParcel is a real sequence: **booked → in transit → out for delivery → delivered**. The memorable element is the **journey track**, a four-step line drawn in every parcel row. Each step fills in as agents advance the parcel. It takes the place of the reference's bar chart, but it carries information instead of decoration. Everything around it stays quiet.

## Tokens

| Token | Value | Use |
|---|---|---|
| Canvas | `#FFFFFF` | page background |
| Mist | `#F5F6F8` | input fills, rail, hover rows |
| Line | `#E4E7EC` | every module divider |
| Ink | `#1F2329` | text, primary button |
| Slate | `#646B76` | secondary text |
| High-vis amber | `#F2A900` | brand tile, active nav marker, current step on the journey track |

Status colours, required by the brief, appear as a coloured dot inside a neutral pill:
- booked: blue `#2F6FD6`
- in transit: orange `#E07B00`
- out for delivery: purple `#7A4CC2`
- delivered: green `#1F9254`
- cancelled: grey `#8A919C`

**Type:** **Onest** for everything, at weights 400, 500, 600 and 700. Tracking IDs use the same family with tabular figures and a little extra letter-spacing, not a monospace face.
- Scale: 13 / 15 / 17 / 22 / 30 / 44.
- Labels are sentence case. No all-caps eyebrows.

**Shape:**
- Inputs and row buttons have an 8px radius.
- Primary actions and status pills are fully rounded.
- Modules have no radius, because they are not boxes.
- No shadows and no gradients.

## Layouts

```
Shell (desktop)                         Shell (mobile ≤ 760px)
┌────┬──────────────────────────────┐   ┌──────────────────────┐
│ ▣  │ Page title        [user ▾]   │   │ Page title    [user] │
│    ├──────────────────────────────┤   ├──────────────────────┤
│ ◻  │  module                      │   │ module               │
│ ◻  ├───────────────┬──────────────┤   ├──────────────────────┤
│    │  module       │  module      │   │ module               │
│ ⎋  │               │              │   ├──────────────────────┤
└────┴───────────────┴──────────────┘   │  ◻    ◻    ◻    ⎋    │  ← bottom tab bar
                                        └──────────────────────┘
My parcels:   [ latest parcel + big journey track | three small stats ]
              ───────────────────────────────────────────────────────
              Your parcels · count        [status filter]
              row: ID / destination | journey track | weight · service | ₹charge | pill | Cancel

Book:         [ form (left, 3/5) | estimate breakdown + total (right, 2/5) ]

Staff panel:  [ status counts strip ]
              [ parcel queue rows with "Mark …" | hubs list ]
              [ accounts table (admin only) ]
```

Content is left-aligned; numbers are right-aligned in their columns.

## Plan review (revisions made)

- **Big numeric hero:** my first idea for My parcels was "a big count of parcels" like the reference's "86". That is the generic stat-hero default, so I replaced it with the latest parcel and its journey track, and made the stats a small secondary strip.
- **Accent colour:** my first accent was a blue. Blue/purple is the banned AI default, so I chose high-vis amber, taken from courier vests and parcel tape.
- **Data typeface:** my first draft used monospace for data, which is a listed tell. Tabular figures in Onest do the same job.

## Motion

There is one orchestrated moment on load, plus feedback that answers the user's own actions. Nothing loops.

- **Page load / route change:** the whole page settles as one unit (380ms fade and an 8px rise), not section by section. Then each journey track fills step by step, 120ms apart, like the parcel moving along its route.
- **Login:** headline, text, journey track (drawing itself), rate card, then form, in sequence.
- **Controls:**
  - Buttons, inputs and rail links ease their colours over 180ms.
  - Secondary buttons lift 1px on hover; every button scales to 97% when pressed.
  - Inputs get a soft focus ring, and the rail's active marker grows in.
- **Feedback:**
  - The estimate ticks when its value changes.
  - The booking confirmation and alerts slide in.
  - A newly advanced status fills its step.
  - Status pills fade to their new colour.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, every animation and transition is effectively turned off.
