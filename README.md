# Awesome Claude Widgets

Ready-made Home Screen and Lock Screen widgets for the Claude app on iPhone and iPad. They share
one design system in the style of Apple's own widgets. See the
[gallery](https://themonk-dev.github.io/awesome-claude-widgets/gallery/) for what they look like.

## Add a widget

Copy a widget's prompt and paste it into the Claude app on your iPhone or iPad. Claude reads the
widget's code and makes it for you. You need iOS 26.4 or later and the latest Claude app.

<!-- widgets:start -->

| Widget                                  | What it shows                                                                     | Paste in Claude                                                                                                                                   |
| --------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Water Glasses](widgets/water-glasses/) | Glasses of water today against a daily goal, with a ring that fills as you drink. | `Make me the Water Glasses widget from https://raw.githubusercontent.com/themonk-dev/awesome-claude-widgets/main/widgets/water-glasses/widget.js` |

<!-- widgets:end -->

Or add the [claude-widgets skill](skills/claude-widgets/SKILL.md) to Claude and just ask, like "add
a water tracker widget". It looks the widget up in [`index.json`](index.json), shows you a preview
and builds it.

## Layout

```
index.json      every widget with its links, built from each widget.json
widgets/<name>/ code, widget.json (settings and what it shows), sample states, renders
design-system/  shared look: colours, type and parts (ds.js)
skills/         skill that finds and builds a widget from index.json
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
- `pnpm index` rebuilds `index.json` and the table above. `pnpm check` fails if either is out of
  date.
- `pnpm sync` copies `design-system/ds.js` into every widget after you change it.
- A widget that reads a connector or your location can only use hosts listed in
  `scripts/reviewed-hosts.json`. A maintainer adds a host there after checking it.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`,
  `docs:`, `chore:`, `ci:`.

Widgets use made-up sample data only. Never commit real mail, calendar or personal data.

## License

[MIT](LICENSE). Icon names refer to [Phosphor Icons](https://phosphoricons.com) (MIT), which the
renders include.
