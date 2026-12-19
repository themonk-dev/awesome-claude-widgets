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

// PyPI Downloads: recent downloads of one Python package, by day, week or month.

const PACKAGE = "requests"; // the package's name on pypi.org
const NAME = PACKAGE.toLowerCase();
const API = `https://pypistats.org/api/packages/${encodeURIComponent(NAME)}/overall?mirrors=false`;
const PAGE = `https://pypistats.org/packages/${encodeURIComponent(NAME)}`;

const ui = designSystem("blue");

// Each span: days in one block, blocks shown, and its words.
const SPANS = {
  day: { size: 1, blocks: 14, tab: "Day", title: "Yesterday", before: "the day before" },
  week: { size: 7, blocks: 8, tab: "Week", title: "Last 7 days", before: "the week before" },
  month: { size: 30, blocks: 6, tab: "Month", title: "Last 30 days", before: "the month before" },
};
const ORDER = ["day", "week", "month"];

// pypistats dates are UTC days, as "YYYY-MM-DD".
const dateText = (ctx, text, options) =>
  new Date(
    Date.UTC(+text.slice(0, 4), +text.slice(5, 7) - 1, +text.slice(8, 10)),
  ).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
const compact = (ctx, value) =>
  new Intl.NumberFormat(ctx.locale, { notation: "compact", maximumSignificantDigits: 3 }).format(
    value,
  );
const sum = list => list.reduce((total, day) => total + day.count, 0);
const span = ctx => (SPANS[ctx.state.span] ? ctx.state.span : "week");

// Blocks of the span's size, the last ending on the newest day, oldest first.
function stats(ctx, key = span(ctx)) {
  const { days } = ctx.state;
  const { size, blocks: most } = SPANS[key];
  const blocks = [];
  for (let end = days.length; end - size >= 0 && blocks.length < most; end -= size) {
    const part = days.slice(end - size, end);
    blocks.unshift({ count: sum(part), from: part[0].date, to: part.at(-1).date });
  }
  if (blocks.length === 0) return null;
  const last = blocks.at(-1);
  const before = blocks.at(-2);
  return {
    key,
    blocks,
    count: last.count,
    change: before?.count ? (last.count / before.count - 1) * 100 : null,
  };
}

function changeText(shown, long) {
  if (!shown) return "Loading";
  if (shown.change === null) return "First numbers";
  const words = `${shown.change >= 0 ? "Up" : "Down"} ${Math.abs(shown.change).toFixed(1)}%`;
  return long ? `${words} on ${SPANS[shown.key].before}` : words;
}

const headline = (ctx, shown, size, long) =>
  ui.hero(
    long ? `${PACKAGE}, ${SPANS[span(ctx)].title.toLowerCase()}` : PACKAGE,
    shown ? compact(ctx, shown.count) : "-",
    changeText(shown, long),
  );

// One column per block, the newest in full colour, with the first and last dates under them.
function blockColumns(ctx, shown, height, width, withDates) {
  if (!shown) return ui.gap(height);
  const values = shown.blocks.map(block => block.count);
  return VStack(
    { spacing: 6, ...fullWidth },
    ui.columns(values, {
      max: Math.max(...values),
      height,
      width,
      current: values.length - 1,
      labels: values.map(() => ""),
      names: shown.blocks.map(
        block =>
          `${dateText(ctx, block.to, { month: "long", day: "numeric" })}, ${compact(ctx, block.count)}`,
      ),
    }),
    withDates
      ? HStack(
          { spacing: 8, ...fullWidth },
          ui.tertiary(dateText(ctx, shown.blocks[0].from, { month: "short", day: "numeric" })),
          ui.space(4),
          ui.tertiary(dateText(ctx, shown.blocks.at(-1).to, { month: "short", day: "numeric" })),
        )
      : null,
  );
}

// The other two spans as plain rows.
const otherSpans = ctx =>
  VStack(
    { spacing: 0, ...fullWidth },
    ORDER.filter(key => key !== span(ctx)).map(key => {
      const shown = stats(ctx, key);
      return HStack(
        { spacing: 8, height: 30, ...fullWidth },
        ui.secondary(SPANS[key].title),
        ui.space(4),
        ui.text(shown ? compact(ctx, shown.count) : "-", fontSize.body, "semibold", plain),
      );
    }),
  );

// The average for each weekday over the last 4 weeks, in the order of the last 7 days.
function weekdays(ctx) {
  const last = ctx.state.days.slice(-28);
  if (last.length < 28) return null;
  const averages = Array.from(
    { length: 7 },
    (_, index) => sum(last.filter((day, position) => position % 7 === index)) / 4,
  );
  const dates = last.slice(-7).map(day => day.date);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("By weekday, last 4 weeks", fontSize.title, "semibold", fullWidth),
    ui.columns(averages, {
      max: Math.max(...averages),
      height: 56,
      width: 16,
      current: 6,
      labels: dates.map(date => dateText(ctx, date, { weekday: "narrow" })),
      names: dates.map(date => dateText(ctx, date, { weekday: "long" })),
    }),
  );
}

// A 32 pt round target, so the small glyph is easy to tap.
const refreshButton = Button(
  { action: "refresh" },
  ZStack(
    { width: 32, height: 32 },
    Circle({ fill: palette.label, opacity: 0.06 }),
    Icon("arrow-clockwise", {
      font: fontSize.caption,
      weight: "semibold",
      color: palette.secondaryLabel,
      label: "Refresh",
    }),
  ),
);

const spanTabs = ctx =>
  ui.tabs(
    ORDER.map(key => [key, SPANS[key].tab]),
    span(ctx),
    "setSpan",
  );

function emptyState(ctx) {
  if (ctx.loadError) return ui.empty("cloud-slash", "No numbers now", "pypistats didn't answer");
  return ui.empty("package", PACKAGE, "One moment");
}

function renderSmall(ctx, shown) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    headline(ctx, shown, fontSize.number, false),
    ui.space(8),
    ui.quietButton("nextSpan", {
      icon: "arrows-clockwise",
      title: SPANS[span(ctx)].title,
      label: `${SPANS[span(ctx)].title} shown. Show the next span`,
    }),
  );
}

function renderMedium(ctx, shown) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      headline(ctx, shown, fontSize.number, false),
      VStack({ width: 160 }, blockColumns(ctx, shown, 72, 8, false)),
    ),
    ui.space(8),
    spanTabs(ctx),
  );
}

function renderLarge(ctx, shown) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      Link(PAGE, headline(ctx, shown, fontSize.hero, true)),
      refreshButton,
    ),
    ui.space(16),
    blockColumns(ctx, shown, extraLarge ? 110 : 80, 12, true),
    ui.space(16),
    otherSpans(ctx),
    extraLarge ? [ui.space(16), weekdays(ctx)] : null,
    ui.space(16),
    spanTabs(ctx),
  );
}

widget = {
  layout: 2,
  initialState: { span: "week", days: [] },
  refreshMinutes: 360,

  async load(ctx) {
    const reply = await fetch(API);
    if (!reply.ok) throw new Error(`pypistats answered ${reply.status}`);
    const body = await reply.json();
    if (!Array.isArray(body?.data)) throw new Error("pypistats sent no daily downloads");
    const days = body.data
      .filter(
        row =>
          /^\d{4}-\d{2}-\d{2}$/.test(row?.date ?? "") &&
          (row.category ?? "without_mirrors") === "without_mirrors",
      )
      .map(row => ({ date: row.date, count: Number(row.downloads) || 0 }))
      .sort((a, b) => a.date.localeCompare(b.date));
    ctx.state.days = days.slice(-180);
  },

  actions: {
    setSpan(ctx, args) {
      ctx.state.span = SPANS[args?.value] ? args.value : "week";
    },
    nextSpan(ctx) {
      ctx.state.span = ORDER[(ORDER.indexOf(span(ctx)) + 1) % ORDER.length];
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const shown = stats(ctx);
    if (!shown) return VStack({ ...ui.root, spacing: 0 }, emptyState(ctx));
    if (ctx.family === "small") return renderSmall(ctx, shown);
    if (ctx.family === "medium") return renderMedium(ctx, shown);
    return renderLarge(ctx, shown);
  },

  lockScreen: {
    circular: ctx => {
      const week = stats(ctx, "week");
      return VStack(
        { spacing: 0 },
        Icon("package", { font: 17, label: PACKAGE }),
        Text(week ? compact(ctx, week.count) : "-", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const week = stats(ctx, "week");
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("package", { font: 14, style: "fill" }),
          Text(PACKAGE, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(week ? `${compact(ctx, week.count)} in 7 days` : "No numbers yet", {
          font: 15,
          lineLimit: 1,
        }),
        Text(week ? `${changeText(week, false)} on last week` : "PyPI downloads", {
          font: 15,
          lineLimit: 1,
        }),
      );
    },
    inline: ctx => {
      const week = stats(ctx, "week");
      return Text(week ? `${PACKAGE} ${compact(ctx, week.count)} a week` : "PyPI downloads");
    },
  },
};
