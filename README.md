# Awesome Claude Widgets

Ready-made Home Screen and Lock Screen widgets for the Claude app on iPhone and iPad.

Every widget shares one design system, in the style of Apple's own widgets. See the
[gallery](https://themonk-dev.github.io/awesome-claude-widgets/gallery/) for what they look like.

## Widgets

| Widget                                  | What it shows                               |
| --------------------------------------- | ------------------------------------------- |
| [Water Glasses](widgets/water-glasses/) | Glasses of water today against a daily goal |

## Use a widget

Each folder in [`widgets/`](widgets/) holds a widget's code (`widget.js`), its settings
(`widget.json`) and a README with what it shows and what you can change. To add one to your
iPhone, share the folder with Claude in the Claude app and ask it to make the widget.

## Layout

```
design-system/  shared look: colours, type and parts (ds.js)
widgets/<name>/ one folder per widget: code, settings, sample states, renders
gallery/        static preview page for GitHub Pages
scripts/        check, design system sync and gallery index
```

## Contributing

You need Node 24 and pnpm (`corepack enable` picks the pinned version).

```sh
pnpm install
pnpm verify   # format check, lint and widget check
```

- `pnpm sync` copies `design-system/ds.js` into every widget after you change it.
- `pnpm gallery` rebuilds `gallery/widgets.json` after you add a widget or its renders.
- A widget that reads a connector or your location can only use hosts listed in
  `scripts/reviewed-hosts.json`. A maintainer adds a host there after checking it.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`,
  `docs:`, `chore:`, `ci:`.

Widgets use made-up sample data only. Never commit real mail, calendar or personal data.

## License

[MIT](LICENSE). Icon names refer to [Phosphor Icons](https://phosphoricons.com) (MIT), which the
renders include.
