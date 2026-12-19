# Awesome Claude Widgets

Base components for building Home Screen and Lock Screen widgets in the Claude app on iPhone and
iPad, and ready-made widgets built from them.

- **Base components:** [`design-system/`](design-system/) holds the parts (hero numbers, rings,
  columns, buttons) and the theme tokens (8 accents, type sizes, colours). [`components.json`](design-system/components.json) lists them for agents.
- **Widgets:** finished examples in [`widgets/`](widgets/), each made from those parts. See the
  [gallery](https://themonk-dev.github.io/awesome-claude-widgets/gallery/).

With the skill added, Claude uses a ready-made widget when one fits, and builds a new one from the
same parts when none does.

## Add a widget

First add the awesome-widgets skill, once. In the Claude app on your iPhone or iPad, send:

```
Add this skill: https://raw.githubusercontent.com/themonk-dev/awesome-claude-widgets/main/skills/awesome-widgets/SKILL.md
```

Skills need code execution, so turn on **Code execution and file creation** in **Settings** >
**Capabilities** if it's off.

<!-- Screenshot of adding the skill goes here. -->

Then ask for a widget in the Claude app on your iPhone or iPad, by name or in your own words, like
"add a water tracker widget". If the catalog has it, Claude copies the finished widget as it is.
If not, it offers to build a new one in the same style. You
need iOS 26.4 or later and the latest Claude app.

<!-- widgets:start -->

| Widget                                  | What it shows                                                                     | Ask Claude                     |
| --------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------ |
| [Water Glasses](widgets/water-glasses/) | Glasses of water today against a daily goal, with a ring that fills as you drink. | `Add the Water Glasses widget` |

<!-- widgets:end -->

## Layout

```
index.json      components and every widget with its links, built by pnpm index
widgets/<name>/ code, widget.json, sample states, renders and screenshots
design-system/  base components and theme tokens (ds.js, components.json)
skills/         awesome-widgets skill: finds, installs or builds a widget
gallery/        static preview page for GitHub Pages
scripts/        check, design system sync and index build
```

## Contributing

You need Node 24 and pnpm (`corepack enable` picks the pinned version).

```sh
pnpm install
pnpm verify   # format check, lint and widget check
```

- Describe a widget in the `about` block of its `widget.json`: a one-line summary, tags, what each
  size shows, the constants people can change and where its data goes.
- Real iPhone screenshots go in `screenshots/<render>.png`, `.jpg` or `.jpeg` (up to 1 MB), named
  like the render they replace, such as `medium.png`. The index and gallery show them in place of the render.
- When you change the skill, bump its version in both places in `SKILL.md`. `index.json` carries
  it, and the skill tells people with an older copy to add it again.
- `pnpm index` rebuilds `index.json` and the table above. A pre-commit hook runs it for you when a
  commit touches a widget, the design system or the skill, and `pnpm check` fails if either is out of date.
  `pnpm install` turns the hook on.
- When you add or change a part in `ds.js`, list it in `design-system/components.json`. The check
  fails if the two differ.
- `pnpm sync` copies `design-system/ds.js` into every widget after you change it.
- A widget that reads a connector or your location can only use hosts listed in
  `scripts/reviewed-hosts.json`. A maintainer adds a host there after checking it.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`,
  `docs:`, `chore:`, `ci:`.

Widgets use made-up sample data only. Never commit real mail, calendar or personal data.

## License

[MIT](LICENSE). Icon names refer to [Phosphor Icons](https://phosphoricons.com) (MIT), which the
renders include.
