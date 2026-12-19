# Design system

The look every widget shares, in the style of Apple's own widgets: a black or white background,
one accent colour per widget, big bold numbers, and rings, columns and capsules for data.

Widgets run as a single file with no imports, so each `widget.js` starts with an exact copy of
[`ds.js`](ds.js). Edit `ds.js`, then run `pnpm sync` to update every widget. `pnpm check` fails when
a copy is out of date.

## Tokens

- **Colours:** background, label, secondary label (70%) and tertiary label, each with a light and
  dark value.
- **Accents:** blue, green, orange, pink, purple, red, teal and yellow. Shapes use the iOS system
  colour; text uses a deeper shade in light mode so it keeps 4.5:1 contrast.
- **Type sizes:** caption 13, body 15, title 17, number 28, hero 34.

## Parts

Call `designSystem("blue")` once per widget. It returns:

| Part            | Use                                                          |
| --------------- | ------------------------------------------------------------ |
| `root`          | Props for the widget's outer stack: background, tint, margin |
| `text`          | A line of text in the label colour                           |
| `secondary`     | A label or status line                                       |
| `tertiary`      | Small print: times, units, axis labels                       |
| `hero`          | A big number under its label, with a status line             |
| `ring`          | Progress as a thick ring, with something in its centre       |
| `columns`       | One capsule per day or hour                                  |
| `primaryButton` | The main action, full width                                  |
| `iconButton`    | A round icon button, such as Undo                            |
| `icon`          | A filled icon in the accent colour                           |
| `accent`        | The accent: `fill` for shapes, `text` for words and icons    |
| `track`         | The accent at 20%, for empty parts of rings and columns      |

[`components.json`](components.json) lists the same parts and tokens for agents, and `index.json`
carries them. Keep it in step with `ds.js`; the check fails if they differ.

New parts are added here when a widget needs them, not before.
