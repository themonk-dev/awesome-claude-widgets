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

// Poem of the Day: a short poem with its title and poet, a new one each day, from PoetryDB.

const LINES = 14; // PoetryDB picks a random poem with exactly this many lines; 14 gives sonnets

const ui = designSystem("purple");

const API = `https://poetrydb.org/linecount,random/${LINES};1`;
const LINE_HEIGHT = 21;
// Lines on each page of the list, by size.
const PER_PAGE = { small: 1, medium: 2, large: 6, extraLarge: 12 };

const todayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });

// "Sonnet 18: Shall I compare thee..." is called "Sonnet 18" where room is short.
const shortTitle = poem =>
  poem.title.length > 24 && /^[^:]{3,24}: /.test(poem.title)
    ? poem.title.split(": ")[0]
    : poem.title;

// Splits the poem into pages of `size` lines. Blank lines keep a stanza break but don't count,
// and no page starts or ends on one.
function pagesOf(lines, size) {
  const pages = [];
  let page = [];
  let counted = 0;
  lines.forEach((line, index) => {
    if (line === "" && page.length === 0) return;
    page.push({ line, index });
    if (line !== "") counted += 1;
    if (counted === size) {
      pages.push(page);
      page = [];
      counted = 0;
    }
  });
  if (page.length) pages.push(page);
  return pages.map(each => {
    while (each.length && each.at(-1).line === "") each.pop();
    return each;
  });
}

// Parts

// A thin bookmark beside the lines, filled for the part of the poem on show.
function bookmark(poem, page, height) {
  const total = poem.lines.length;
  const before = page[0].index / total;
  const shown = (page.at(-1).index + 1) / total - before;
  const part = (share, fill) => Rectangle({ fill, height: Math.round(height * share) });
  return VStack(
    { spacing: 0, width: 4, height, clip: "capsule" },
    before > 0 ? part(before, ui.track) : null,
    part(shown, ui.accent.fill),
    ui.space(),
  );
}

function verse(poem, page) {
  const height = page.length * LINE_HEIGHT;
  const count = page.filter(item => item.line !== "").length;
  return HStack(
    {
      spacing: 12,
      align: "top",
      ...fullWidth,
      label: `${count} lines from line ${page[0].index + 1}`,
    },
    bookmark(poem, page, height),
    VStack(
      { align: "leading", spacing: 0, ...fullWidth },
      page.map(({ line }) =>
        line === ""
          ? ui.gap(LINE_HEIGHT)
          : ui.text(line, fontSize.body, "regular", {
              minScale: 0.75,
              height: LINE_HEIGHT,
              ...fullWidth,
            }),
      ),
    ),
  );
}

const pagedVerse = (poem, family, height) =>
  List(
    { id: "lines", spacing: 0 },
    pagesOf(poem.lines, PER_PAGE[family] ?? PER_PAGE.large).map(page =>
      VStack({ height, ...fullWidth, frameAlign: "topLeading" }, verse(poem, page)),
    ),
  );

const anotherButton = () => ui.iconButton("another", { icon: "shuffle", label: "Another poem" });

function renderSmall(ctx, poem) {
  const pages = pagesOf(poem.lines, 1);
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.text(shortTitle(poem), fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
    ui.gap(6),
    List(
      { id: "lines", spacing: 0 },
      pages.map(page =>
        ui.text(page[0].line, fontSize.caption, "regular", {
          lineLimit: 5,
          minScale: 0.85,
          height: ctx.height - 90,
          ...fullWidth,
          frameAlign: "topLeading",
        }),
      ),
    ),
  );
}

function renderMedium(ctx, poem) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.icon("quotes", fontSize.number, "Poem"),
      ui.text(shortTitle(poem), 20, "bold", { minScale: 0.7, ...fullWidth }),
      anotherButton(),
    ),
    ui.gap(8),
    pagedVerse(poem, "medium", ctx.height - 40 - 48 - 30),
  );
}

function renderLarge(ctx, poem) {
  const extraLarge = ctx.family === "extraLarge";
  const top = extraLarge ? 70 : 84;
  return VStack(
    { ...ui.root, spacing: 0 },
    VStack(
      { align: "leading", spacing: 6, height: top, ...fullWidth, frameAlign: "topLeading" },
      ui.text(shortTitle(poem), extraLarge ? fontSize.hero : fontSize.number, "bold", {
        lineLimit: extraLarge ? 1 : 2,
        minScale: 0.7,
        ...fullWidth,
      }),
      ui.text(poem.author, fontSize.body, "regular", { color: ui.accent.text, minScale: 0.8 }),
    ),
    ui.gap(12),
    pagedVerse(poem, ctx.family, ctx.height - 40 - top - 12 - 52 - 30),
    ui.gap(12),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.quietButton("another", { icon: "shuffle", title: "Another poem" }),
      ui.space(),
      ui.tertiary(`${poem.lines.filter(line => line !== "").length} lines`),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { poem: null, day: "" },
  refreshMinutes: 240,

  // A new poem when the day changes, or on Another poem.
  async load(ctx, { another = false } = {}) {
    if (!another && ctx.state.poem && ctx.state.day === todayKey(ctx)) return null;
    const response = await fetch(API);
    if (!response.ok) throw new Error(`PoetryDB answered ${response.status}`);
    const list = await response.json();
    const found = (Array.isArray(list) ? list : []).find(
      poem =>
        Array.isArray(poem?.lines) &&
        poem.lines.length > 0 &&
        poem.lines.filter(line => String(line).trim()).length <= LINES,
    );
    if (!found) throw new Error(`No poem of ${LINES} lines or fewer in the reply`);
    return {
      poem: {
        title: String(found.title ?? "Untitled")
          .trim()
          .slice(0, 120),
        author: String(found.author ?? "Unknown")
          .trim()
          .slice(0, 80),
        lines: found.lines.slice(0, LINES * 2).map(line => String(line).trimEnd().slice(0, 200)),
      },
      day: todayKey(ctx),
    };
  },

  actions: {
    async another(ctx) {
      Object.assign(ctx.state, await widget.load(ctx, { another: true }));
    },
  },

  render(ctx) {
    const poem = ctx.state.poem;
    if (!poem) {
      return VStack(
        ui.root,
        ctx.loadError
          ? ui.empty("wifi-slash", "No poem now", "Another comes soon")
          : ui.empty("book-open-text", "Poem of the Day", "Finding a poem"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, poem);
    if (ctx.family === "medium") return renderMedium(ctx, poem);
    return renderLarge(ctx, poem);
  },
};
