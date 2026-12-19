// Design system for Claude widgets on iPhone and iPad.
// A widget runs as one file with no imports, so every widget.js starts with an exact copy
// of this file. Edit it here, then run `pnpm sync`.
/* exported designSystem */

const both = (light, dark) => ({ light, dark });

const palette = {
  background: both("#FFFFFF", "#000000"),
  label: both("#000000", "#FFFFFF"),
  secondaryLabel: both("#000000B3", "#FFFFFFB3"),
  tertiaryLabel: both("#0000009E", "#FFFFFF8C"),
};

// One accent per widget. `fill` is the iOS system colour, for shapes. `text` is the same hue,
// deepened in light mode so words and icons keep 4.5:1 contrast on white.
const accents = {
  blue: { fill: "blue", text: both("#0062CC", "#0A84FF") },
  green: { fill: "green", text: both("#1A7F37", "#30D158") },
  orange: { fill: "orange", text: both("#A84E00", "#FF9F0A") },
  pink: { fill: "pink", text: both("#C2185B", "#FF375F") },
  purple: { fill: "purple", text: both("#8E3FB8", "#BF5AF2") },
  red: { fill: "red", text: both("#C8102E", "#FF453A") },
  teal: { fill: "teal", text: both("#00727F", "#40C8E0") },
  yellow: { fill: "yellow", text: both("#7D6200", "#FFD60A") },
};

// The order in which `accentSeries` hands out accents after the widget's own.
const SERIES_ORDER = ["blue", "orange", "green", "purple", "pink", "teal", "yellow", "red"];

const fontSize = { caption: 13, body: 15, title: 17, number: 28, hero: 34 };

const stretch = { maxWidth: "infinity", maxHeight: "infinity" };
const fullWidth = { maxWidth: "infinity", frameAlign: "leading" };
const toShare = value => Math.min(1, Math.max(0, Number(value) || 0));
const plain = { monospacedDigit: true, fixedSize: true };

function designSystem(accentName) {
  const accent = accents[accentName];
  // Empty parts of rings, bars and columns: the accent at 20%, as in Apple's Fitness rings.
  const track = { color: accent.fill, opacity: 0.2 };
  const outline = { color: { color: palette.label, opacity: 0.25 }, width: 1 };
  // Colours for parts that sit side by side (coins, stages, rings): the accent first, then the
  // other accents in a fixed order, so neighbours never share a colour.
  const accentSeries = [accentName, ...SERIES_ORDER.filter(name => name !== accentName)];
  const tone = name => accents[name] ?? accent;
  const trackOf = name => ({ color: tone(name).fill, opacity: 0.2 });

  const text = (value, size = fontSize.body, weight = "regular", props = {}) =>
    Text(String(value), { font: size, weight, color: palette.label, lineLimit: 1, ...props });
  const secondary = (value, size = fontSize.body, props = {}) =>
    text(value, size, "regular", { color: palette.secondaryLabel, ...props });
  const tertiary = (value, size = fontSize.caption, props = {}) =>
    text(value, size, "regular", { color: palette.tertiaryLabel, ...props });

  // The host pads the root by 16 pt. 4 more gives the 20 pt margin of Apple's widgets.
  const root = {
    containerBackground: palette.background,
    tint: accent.text,
    color: palette.label,
    padding: 4,
    ...stretch,
  };

  // A big number under its label, with an optional status line.
  const hero = (label, value, status) =>
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      secondary(label),
      text(value, fontSize.number, "bold", {
        contentTransition: "numericText",
        minScale: 0.8,
        accentable: true,
      }),
      status ? secondary(status, fontSize.body, { padding: { top: 2 } }) : null,
    );

  // A thick ring with round ends. The line is 13% of the diameter.
  const ring = (
    diameter,
    share,
    center,
    { lineWidth = Math.round(diameter * 0.13), color } = {},
  ) => {
    const size = diameter - lineWidth;
    return ZStack(
      { width: diameter, height: diameter },
      Circle({ stroke: trackOf(color), lineWidth, width: size, height: size }),
      Circle({
        stroke: tone(color).fill,
        lineWidth,
        lineCap: "round",
        trim: [0, toShare(share)],
        rotation: -90,
        width: size,
        height: size,
        accentable: true,
      }),
      center ?? null,
    );
  };

  // A capsule per value, bottom aligned. `current` marks one in full colour; the rest are dimmed.
  // `labels` go under the capsules and `names` are what VoiceOver reads for each one.
  const columns = (values, { max, height, width = 12, current, labels, names }) =>
    HStack(
      { spacing: 0, align: "bottom", maxWidth: "infinity" },
      values.map((value, index) => [
        index > 0 ? Spacer({ minLength: 2 }) : null,
        VStack(
          { spacing: 6 },
          ZStack(
            { align: "bottom", width, height },
            Capsule({
              fill: value > 0 ? accent.fill : track,
              opacity: value > 0 && index !== current ? 0.45 : 1,
              width,
              height: Math.max(width, height * toShare(value / max)),
              accentable: value > 0,
            }),
          ),
          text(labels[index], fontSize.caption, index === current ? "semibold" : "regular", {
            color: index === current ? palette.label : palette.tertiaryLabel,
            label: `${names[index]}, ${value}`,
          }),
        ),
      ]),
    );

  // The main action: filled with the label colour, 40 pt tall, as wide as it is given.
  const primaryButton = (action, { icon, title, label }) =>
    Button(
      { action },
      HStack(
        {
          spacing: 6,
          height: 40,
          maxWidth: "infinity",
          padding: { horizontal: 16 },
          background: palette.label,
          clip: "capsule",
        },
        Icon(icon, { font: fontSize.title, weight: "semibold", color: palette.background, label }),
        title ? text(title, fontSize.body, "semibold", { color: palette.background }) : null,
      ),
    );

  // A round outlined button with an icon only. `enabled: false` keeps its place but dims it.
  const iconButton = (action, { icon, label, enabled = true }) =>
    Button(
      { action, hidden: !enabled },
      Icon(icon, {
        label,
        font: fontSize.title,
        weight: "semibold",
        color: palette.label,
        width: 40,
        height: 40,
        border: outline,
        clip: "circle",
      }),
    );

  const icon = (name, size, label) =>
    Icon(name, { font: size, style: "fill", color: accent.text, label });

  // Layout. A fixed gap, a gap that grows, and how many rows of a height fit in a room.
  const gap = size => Spacer({ minLength: size, maxHeight: size });
  const space = (size = 0) => Spacer({ minLength: size });
  const rowsThatFit = (room, rowHeight, count = Infinity) =>
    Math.max(0, Math.min(count, Math.floor(room / rowHeight)));

  // A small title row: icon and title in the accent, with something at the trailing end.
  const header = (title, { icon: name, trailing } = {}) =>
    HStack(
      { spacing: 6, ...fullWidth },
      name ? Icon(name, { font: fontSize.caption, style: "fill", color: accent.text }) : null,
      text(title, fontSize.caption, "semibold", { color: accent.text, textCase: "uppercase" }),
      Spacer({ minLength: 4 }),
      typeof trailing === "string" ? tertiary(trailing) : (trailing ?? null),
    );

  // A round mark at the start of a row: an icon or one or two letters on a tinted circle.
  // `done` greys it out for rows that are finished or past.
  const mark = (content, { size = 30, done = false } = {}) =>
    ZStack(
      { width: size, height: size },
      Circle({ fill: done ? palette.label : accent.fill, opacity: done ? 0.08 : 0.18 }),
      content,
    );
  const badge = (name, label, { size = 30, done = false } = {}) =>
    mark(
      Icon(name, {
        font: Math.round(size * 0.5),
        style: "fill",
        color: done ? palette.tertiaryLabel : accent.text,
        label,
      }),
      { size, done },
    );
  const letter = (value, { size = 30, done = false, label } = {}) =>
    mark(
      text(String(value).slice(0, 2), Math.round(size * 0.45), "bold", {
        color: done ? palette.tertiaryLabel : accent.text,
        label: label ?? String(value),
      }),
      { size, done },
    );

  // A list row: a lead mark, a title with an optional detail line, and a value at the end.
  const row = (title, { lead, detail, value, height = 44 } = {}) =>
    HStack(
      { spacing: 10, height, ...fullWidth },
      lead ?? null,
      VStack(
        { align: "leading", spacing: 1, ...fullWidth },
        text(title, fontSize.body, "semibold"),
        detail ? secondary(detail, fontSize.caption) : null,
      ),
      value === undefined || value === null ? null : text(value, fontSize.body, "semibold", plain),
    );

  // A short tag in a tinted capsule.
  const chip = (value, props = {}) =>
    text(value, fontSize.caption, "semibold", {
      color: accent.text,
      background: { color: accent.fill, opacity: 0.18 },
      padding: { horizontal: 8, vertical: 3 },
      clip: "capsule",
      fixedSize: true,
      ...props,
    });

  // A horizontal bar filled to `share` (0 to 1), with the rest as the track.
  const bar = (share, { height = 8, color } = {}) =>
    ZStack(
      { align: "leading", height, maxWidth: "infinity", clip: "capsule" },
      Rectangle({ fill: trackOf(color) }),
      Path({
        d: [["M", 0, 0], ["L", toShare(share), 0], ["L", toShare(share), 1], ["L", 0, 1], ["Z"]],
        fill: tone(color).fill,
        accentable: true,
        maxWidth: "infinity",
        maxHeight: "infinity",
      }),
    );

  // A labelled bar: name and value on one line, the bar under them.
  const barRow = (name, value, share, { color } = {}) =>
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        text(name, fontSize.body, "semibold", { minScale: 0.8 }),
        Spacer({ minLength: 4 }),
        secondary(value, fontSize.body, plain),
      ),
      bar(share, { color }),
    );

  // Rings inside each other, one per share, from the outside in.
  // Every ring has the same width and its own colour from `accentSeries`, unless `colors` names them.
  const rings = (diameter, shares, center, colors = accentSeries) => {
    const lineWidth = Math.round(diameter * 0.11);
    return ZStack(
      { width: diameter, height: diameter },
      shares.map((share, index) =>
        ring(diameter - index * 2 * (lineWidth + 2), share, null, {
          lineWidth,
          color: colors[index % colors.length],
        }),
      ),
      center ?? null,
    );
  };

  // A smooth line over values, with a soft fill under it.
  const curve = (values, { height } = {}) =>
    Chart({
      type: "line",
      data: values,
      color: accent.fill,
      smooth: true,
      lineWidth: 3,
      fill: { from: 0.3, to: 0 },
      // No axis labels: a widget is too small for them, and the words beside say the values.
      xAxis: false,
      yAxis: false,
      ...(height ? { height } : {}),
      maxWidth: "infinity",
    });

  // A live clock that the iPhone moves on its own. With `start`, a count from start to end.
  const timer = (end, { start, size = fontSize.hero } = {}) =>
    Text(start === undefined ? { date: end, style: "timer" } : { timerInterval: [start, end] }, {
      font: size,
      weight: "bold",
      color: accent.text,
      accentable: true,
      ...plain,
    });

  // A quiet panel for grouped content.
  const panel = (props, ...children) =>
    VStack(
      {
        align: "leading",
        spacing: 4,
        padding: 10,
        background: { color: palette.label, opacity: 0.06 },
        cornerRadius: 12,
        ...fullWidth,
        ...props,
      },
      children,
    );

  // What to show when there is nothing to show: an icon, a line and an optional note.
  const empty = (name, title, note) =>
    VStack(
      { spacing: 6, ...stretch },
      Icon(name, { font: fontSize.number, style: "fill", color: palette.tertiaryLabel }),
      text(title, fontSize.body, "semibold", { textAlign: "center", lineLimit: 2 }),
      note ? secondary(note, fontSize.caption, { textAlign: "center", lineLimit: 2 }) : null,
    );

  // A second action: an outlined capsule with a title and an optional icon.
  const quietButton = (action, { icon: name, title, label, args } = {}) =>
    Button(
      { action, ...(args ? { args } : {}) },
      HStack(
        { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
        name ? Icon(name, { font: fontSize.caption, weight: "semibold", label }) : null,
        title ? text(title, fontSize.caption, "semibold") : null,
      ),
    );

  // The same capsule as a link that opens a web address.
  const linkButton = (url, title, { icon: name } = {}) =>
    Link(
      url,
      HStack(
        { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
        name ? Icon(name, { font: fontSize.caption, weight: "semibold" }) : null,
        text(title, fontSize.caption, "semibold"),
      ),
    );

  // Tabs: one capsule per option; the selected one is filled. Each tap calls
  // `action` with { value }.
  const tabs = (options, selected, action) =>
    HStack(
      { spacing: 4, ...fullWidth },
      options.map(([value, title]) =>
        Button(
          { action, args: { value } },
          text(title, fontSize.caption, "semibold", {
            color: value === selected ? palette.background : palette.secondaryLabel,
            background:
              value === selected ? palette.label : { color: palette.label, opacity: 0.06 },
            height: 28,
            padding: { horizontal: 10 },
            clip: "capsule",
          }),
        ),
      ),
    );

  return {
    accent,
    track,
    accentSeries,
    tone,
    root,
    text,
    secondary,
    tertiary,
    hero,
    ring,
    columns,
    primaryButton,
    iconButton,
    icon,
    gap,
    space,
    rowsThatFit,
    header,
    badge,
    letter,
    row,
    chip,
    bar,
    barRow,
    rings,
    curve,
    timer,
    panel,
    empty,
    quietButton,
    linkButton,
    tabs,
  };
}
// End of design system.

// Dependency Version Check: npm's latest version of a few packages against the versions you pin.

// Your packages and the versions you pin, as in package.json, without ^ or ~.
const PACKAGES = [
  ["react", "19.1.0"],
  ["typescript", "7.1.2"],
  ["express", "4.21.2"],
  ["zod", "4.6.7"],
];

const REGISTRY = "https://registry.npmjs.org/-/package/";
const PAGE = "https://www.npmjs.com/package/";

const ui = designSystem("orange");

const KINDS = {
  major: { word: "Major", rank: 0, behind: true },
  minor: { word: "Minor", rank: 1, behind: true },
  patch: { word: "Patch", rank: 2, behind: true },
  unknown: { word: "Unknown", rank: 3, behind: false },
  ahead: { word: "Ahead", rank: 4, behind: false },
  current: { word: "Current", rank: 5, behind: false },
};

// Scoped names keep their @ and slash readable to the registry.
const registryPath = name =>
  name.startsWith("@") ? `@${encodeURIComponent(name.slice(1))}` : encodeURIComponent(name);

const versionParts = version =>
  String(version ?? "")
    .replace(/^\D*/, "")
    .split(/[-+]/)[0]
    .split(".")
    .map(part => Number.parseInt(part, 10) || 0);

// How far the pin is from the latest: the first of major, minor and patch that moved.
function stepBehind(pinned, latest) {
  if (!latest) return "unknown";
  const have = versionParts(pinned);
  const newest = versionParts(latest);
  for (const [index, kind] of ["major", "minor", "patch"].entries()) {
    if ((newest[index] ?? 0) > (have[index] ?? 0)) return kind;
    if ((newest[index] ?? 0) < (have[index] ?? 0)) return "ahead";
  }
  return "current";
}

function summary(ctx) {
  const packages = PACKAGES.map(([name, pinned], order) => {
    const latest = ctx.state.latest[name] ?? null;
    return { name, pinned, latest, kind: stepBehind(pinned, latest), order, url: PAGE + name };
  }).sort((a, b) => KINDS[a.kind].rank - KINDS[b.kind].rank || a.order - b.order);
  const count = kind => packages.filter(item => item.kind === kind).length;
  return {
    packages,
    known: packages.filter(item => item.latest).length,
    behind: packages.filter(item => KINDS[item.kind].behind).length,
    major: count("major"),
    minor: count("minor"),
    patch: count("patch"),
    current: count("current") + count("ahead"),
  };
}

function headline(info) {
  if (!info.known) return "Checking";
  return info.behind ? `${info.behind} behind` : "All current";
}

const versions = item =>
  item.latest ? `${item.pinned} to ${item.latest}` : `${item.pinned} pinned`;

// Behind shows in the accent, a major step solid; current and the rest in grey.
function kindChip(item) {
  const { word, behind } = KINDS[item.kind];
  if (item.kind === "major") {
    return ui.chip(word, { color: palette.background, background: ui.accent.fill });
  }
  return behind
    ? ui.chip(word)
    : ui.chip(word, {
        color: palette.secondaryLabel,
        background: { color: palette.label, opacity: 0.08 },
      });
}

const packageRow = (item, height, withLetter) =>
  Link(
    item.url,
    HStack(
      { spacing: 10, height, ...fullWidth },
      withLetter
        ? ui.letter(item.name.replace(/^@/, "").charAt(0).toUpperCase(), {
            done: !KINDS[item.kind].behind,
          })
        : null,
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(item.name, fontSize.body, "semibold"),
        ui.secondary(versions(item), fontSize.caption, { monospacedDigit: true }),
      ),
      kindChip(item),
    ),
  );

const refreshButton = () =>
  ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Check npm again" });

function packageList(info, room, rowHeight, withLetter) {
  const shown = info.packages.slice(0, ui.rowsThatFit(room, rowHeight, info.packages.length));
  return VStack(
    { spacing: 0, ...fullWidth },
    shown.map(item => packageRow(item, rowHeight, withLetter)),
  );
}

const top = info =>
  HStack(
    { spacing: 16, ...fullWidth },
    ui.hero(
      "npm packages",
      headline(info),
      info.known ? `of ${PACKAGES.length} you pin` : "Asking npm",
    ),
    ui.ring(
      84,
      info.known ? (PACKAGES.length - info.behind) / PACKAGES.length : 0,
      ui.icon("package", fontSize.number, info.behind ? "Updates waiting" : "Packages"),
    ),
  );

const tally = (label, value, hot) =>
  VStack(
    { align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
    ui.secondary(label),
    ui.text(value, fontSize.number, "bold", hot && value > 0 ? { color: ui.accent.text } : {}),
  );

const byKind = info =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text("By update", fontSize.title, "semibold", fullWidth),
    HStack(
      { spacing: 8, ...fullWidth },
      tally("Major", info.major, true),
      tally("Minor", info.minor),
      tally("Patch", info.patch),
      tally("Current", info.current),
    ),
  );

function renderEmpty(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ctx.loadError
      ? ui.empty("package", "npm did not answer", "Try again in a moment.")
      : ui.empty("package", "Checking npm", "Latest versions of your packages"),
  );
}

function renderSmall(info) {
  const first = info.packages[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.hero("npm", headline(info)),
    ui.space(8),
    ui.text(first.name, fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
    ui.secondary(versions(first), fontSize.caption, {
      monospacedDigit: true,
      minScale: 0.8,
      ...fullWidth,
    }),
    ui.gap(4),
    kindChip(first),
  );
}

// One line a package, so all four fit: name, versions and the chip.
const compactRow = item =>
  Link(
    item.url,
    HStack(
      { spacing: 8, height: 24, ...fullWidth },
      ui.text(item.name, fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
      ui.tertiary(versions(item), fontSize.caption, { ...plain }),
      kindChip(item),
    ),
  );

function renderMedium(info) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(info.behind ? `${info.behind} packages behind` : "All packages current", {
      icon: "package",
    }),
    ui.gap(6),
    VStack({ spacing: 0, ...fullWidth }, info.packages.slice(0, 4).map(compactRow)),
    ui.space(),
  );
}

function renderLarge(ctx, info) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    top(info),
    ui.gap(16),
    ui.header("Packages", { trailing: refreshButton() }),
    ui.gap(4),
    packageList(
      info,
      extraLarge ? PACKAGES.length * 52 : ctx.height - 40 - 84 - 16 - 44,
      extraLarge ? 52 : 42,
      true,
    ),
    ui.space(16),
    extraLarge ? byKind(info) : null,
  );
}

widget = {
  layout: 2,
  initialState: { latest: {}, checkedAt: 0 },
  refreshMinutes: 360,

  async load(ctx) {
    const answers = await Promise.all(
      PACKAGES.map(async ([name]) => {
        const reply = await fetch(`${REGISTRY}${registryPath(name)}/dist-tags`);
        if (!reply.ok) throw new Error(`npm answered ${reply.status} for ${name}`);
        const tags = await reply.json();
        return [name, typeof tags?.latest === "string" ? tags.latest : null];
      }),
    );
    const latest = Object.fromEntries(answers.filter(([, version]) => version));
    if (Object.keys(latest).length === 0) throw new Error("npm sent no versions");
    ctx.state.latest = latest;
    ctx.state.checkedAt = ctx.now;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const info = summary(ctx);
    if (!info.known) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(info);
    if (ctx.family === "medium") return renderMedium(info);
    return renderLarge(ctx, info);
  },

  lockScreen: {
    circular(ctx) {
      const info = summary(ctx);
      return VStack(
        { spacing: 0 },
        Icon("package", { font: 17, label: "Packages behind" }),
        Text(info.known ? String(info.behind) : "-", {
          font: 20,
          weight: "semibold",
          lineLimit: 1,
        }),
      );
    },
    rectangular(ctx) {
      const info = summary(ctx);
      const first = info.packages[0];
      let line = "Checking npm";
      if (info.known)
        line = info.behind
          ? `${info.behind} of ${PACKAGES.length} behind`
          : `All ${PACKAGES.length} current`;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("npm packages", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(info.behind ? `${first.name} ${versions(first)}` : "Pins match latest", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline(ctx) {
      const info = summary(ctx);
      if (!info.known) return Text("Checking npm");
      return Text(info.behind ? `${info.behind} packages behind` : "Packages current", {
        lineLimit: 1,
      });
    },
  },
};
