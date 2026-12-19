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

// npm Downloads: a package's downloads this week or month, and two packages side by side.

const PACKAGES = ["react", "zod"]; // 2 npm packages; scoped names work too

const API = "https://api.npmjs.org/downloads/range/last-month/";
const PAGE = "https://www.npmjs.com/package/";
const SPANS = [
  ["week", "Week"],
  ["month", "Month"],
];

const ui = designSystem("green");
const UP = accents.green.text;
const DOWN = accents.red.text;

const packageIndex = ctx => Math.min(PACKAGES.length - 1, Math.max(0, ctx.state.pick | 0));
const isMonth = ctx => ctx.state.span === "month";
const compact = (ctx, value) =>
  new Intl.NumberFormat(ctx.locale, { notation: "compact", maximumSignificantDigits: 3 }).format(
    value,
  );
const percent = value => `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(1)}%`;
const sumOf = days => days.reduce((sum, day) => sum + day.count, 0);
// Days in the reply are "YYYY-MM-DD"; read them as UTC so names don't shift.
const dateOf = key => new Date(`${key}T00:00:00Z`);
const dayName = (ctx, key, options) =>
  dateOf(key).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });

// One package's numbers: the last 7 and 30 days, and the change on the 7 days before.
function stats(ctx, index) {
  const days = ctx.state.data?.[PACKAGES[index]];
  if (!days?.length) return null;
  const week = days.slice(-7);
  const before = sumOf(days.slice(-14, -7));
  return {
    name: PACKAGES[index],
    days,
    week,
    weekTotal: sumOf(week),
    monthTotal: sumOf(days),
    change: before ? (sumOf(week) / before - 1) * 100 : 0,
    average: sumOf(days) / days.length,
    best: days.reduce((top, day) => (day.count > top.count ? day : top)),
  };
}

const packageLink = (name, child) => Link(PAGE + name, child);

function heroBlock(ctx, numbers, size, long) {
  const month = isMonth(ctx);
  let span = month ? "30 days" : "7 days";
  if (long) span = month ? "last 30 days" : "last 7 days";
  let line = ui.secondary("No numbers yet");
  if (numbers && month) line = ui.secondary(`${compact(ctx, numbers.average)} a day`);
  if (numbers && !month) {
    const words = long ? " on the week before" : " on last week";
    line = ui.text(
      `${percent(numbers.change)}${ctx.family === "small" ? "" : words}`,
      fontSize.body,
      "semibold",
      {
        color: numbers.change >= 0 ? UP : DOWN,
      },
    );
  }
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(`${PACKAGES[packageIndex(ctx)]}, ${span}`),
    ui.text(
      numbers ? compact(ctx, month ? numbers.monthTotal : numbers.weekTotal) : "-",
      size,
      "bold",
      {
        contentTransition: "numericText",
        minScale: 0.8,
        accentable: true,
      },
    ),
    line,
  );
}

// Week: a column per day, the latest solid. Month: a 30 day line.
function chart(ctx, numbers, height, labelled) {
  if (!numbers) return ui.bar(0);
  if (isMonth(ctx)) {
    const first = numbers.days[0].day;
    const last = numbers.days.at(-1).day;
    const short = { month: "short", day: "numeric" };
    return VStack(
      { spacing: 6, ...fullWidth },
      ui.curve(
        numbers.days.map(day => day.count),
        { height: height - (labelled ? 22 : 0) },
      ),
      labelled
        ? HStack(
            { spacing: 8, ...fullWidth },
            ui.tertiary(dayName(ctx, first, short), fontSize.caption, fullWidth),
            ui.tertiary(dayName(ctx, last, short)),
          )
        : null,
    );
  }
  const values = numbers.week.map(day => day.count);
  return ui.columns(values, {
    max: Math.max(...values),
    height: height - 22,
    width: labelled ? 16 : 10,
    current: values.length - 1,
    labels: numbers.week.map(day => dayName(ctx, day.day, { weekday: "narrow" })),
    names: numbers.week.map(day => dayName(ctx, day.day, { weekday: "long" })),
  });
}

function sideBySide(ctx, titled) {
  const all = PACKAGES.map((_, index) => stats(ctx, index));
  const valueOf = numbers =>
    numbers ? (isMonth(ctx) ? numbers.monthTotal : numbers.weekTotal) : 0;
  const most = Math.max(1, ...all.map(valueOf));
  return VStack(
    { spacing: 12, ...fullWidth },
    titled
      ? ui.text(
          `Side by side, ${isMonth(ctx) ? "30" : "7"} days`,
          fontSize.title,
          "semibold",
          fullWidth,
        )
      : null,
    all.map((numbers, index) =>
      packageLink(
        PACKAGES[index],
        ui.barRow(
          PACKAGES[index],
          numbers ? compact(ctx, valueOf(numbers)) : "-",
          valueOf(numbers) / most,
        ),
      ),
    ),
  );
}

const controls = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.tabs(
      PACKAGES.map((name, index) => [index, name]),
      packageIndex(ctx),
      "pickPackage",
    ),
    ui.tabs(SPANS, isMonth(ctx) ? "month" : "week", "setSpan"),
  );

function facts(ctx, numbers) {
  const rows = [
    ["Daily average", numbers ? compact(ctx, numbers.average) : "-"],
    [
      "Best day",
      numbers
        ? dayName(ctx, numbers.best.day, { weekday: "short", month: "short", day: "numeric" })
        : "-",
    ],
    isMonth(ctx)
      ? ["Last 7 days", numbers ? compact(ctx, numbers.weekTotal) : "-"]
      : ["Last 30 days", numbers ? compact(ctx, numbers.monthTotal) : "-"],
  ];
  return VStack(
    { spacing: 0, ...fullWidth },
    rows.map(([name, value]) =>
      HStack(
        { spacing: 8, height: 30, ...fullWidth },
        ui.secondary(name, fontSize.body, fullWidth),
        ui.text(value, fontSize.body, "semibold", plain),
      ),
    ),
  );
}

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const emptyNote = ctx => {
  if (ctx.loadError) return "Can't reach npm right now";
  return ctx.state.data ? "No downloads yet" : "Loading";
};

function renderEmpty(ctx) {
  return ZStack(
    { ...ui.root, align: "topTrailing" },
    ui.empty("package", "npm downloads", emptyNote(ctx)),
    ctx.family === "small" ? null : refresh(),
  );
}

function renderSmall(ctx, numbers) {
  const other = PACKAGES[(packageIndex(ctx) + 1) % PACKAGES.length];
  return VStack(
    { ...ui.root, spacing: 0 },
    heroBlock(ctx, numbers, fontSize.number, false),
    ui.space(8),
    ui.quietButton("nextPackage", {
      icon: "arrows-left-right",
      title: other,
      label: `Show ${other}`,
    }),
  );
}

function renderMedium(ctx, numbers) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      heroBlock(ctx, numbers, fontSize.number, false),
      VStack({ width: 128, height: 76 }, chart(ctx, numbers, 76, !isMonth(ctx))),
    ),
    ui.space(8),
    controls(ctx),
  );
}

function renderLarge(ctx, numbers) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      packageLink(numbers.name, heroBlock(ctx, numbers, fontSize.hero, true)),
      refresh(),
    ),
    ui.gap(16),
    chart(ctx, numbers, extraLarge ? 140 : 88, true),
    ui.gap(16),
    sideBySide(ctx, extraLarge),
    extraLarge ? [ui.gap(16), facts(ctx, numbers)] : null,
    ui.space(16),
    controls(ctx),
  );
}

widget = {
  layout: 2,
  initialState: { pick: 0, span: "week", data: null },
  refreshMinutes: 180,

  async load(ctx) {
    const data = {};
    for (const name of PACKAGES) {
      const reply = await fetch(API + encodeURIComponent(name).replace("%40", "@"));
      if (!reply.ok) throw new Error(`npm answered ${reply.status} for ${name}`);
      const body = await reply.json();
      if (!Array.isArray(body?.downloads)) throw new Error(`No daily downloads for ${name}`);
      data[name] = body.downloads
        .filter(day => /^\d{4}-\d{2}-\d{2}/.test(day?.day))
        .map(day => ({ day: day.day.slice(0, 10), count: Number(day.downloads) || 0 }))
        .sort((a, b) => (a.day < b.day ? -1 : 1))
        .slice(-30);
    }
    ctx.state.data = data;
  },

  actions: {
    pickPackage(ctx, args) {
      ctx.state.pick = Math.min(PACKAGES.length - 1, Math.max(0, args?.value | 0));
    },
    nextPackage(ctx) {
      ctx.state.pick = (packageIndex(ctx) + 1) % PACKAGES.length;
    },
    setSpan(ctx, args) {
      ctx.state.span = args?.value === "month" ? "month" : "week";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const numbers = stats(ctx, packageIndex(ctx));
    if (!numbers) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, numbers);
    if (ctx.family === "medium") return renderMedium(ctx, numbers);
    return renderLarge(ctx, numbers);
  },

  lockScreen: {
    circular(ctx) {
      const numbers = stats(ctx, packageIndex(ctx));
      return VStack(
        { spacing: 0 },
        Icon("package", { font: 17, label: PACKAGES[packageIndex(ctx)] }),
        Text(numbers ? compact(ctx, numbers.weekTotal) : "-", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const numbers = stats(ctx, packageIndex(ctx));
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("package", { font: 14, style: "fill" }),
          Text(PACKAGES[packageIndex(ctx)], { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(numbers ? `${compact(ctx, numbers.weekTotal)} in 7 days` : "No numbers yet", {
          font: 15,
          lineLimit: 1,
        }),
        numbers
          ? Text(`${percent(numbers.change)} on last week`, { font: 15, lineLimit: 1 })
          : null,
      );
    },
    inline(ctx) {
      const numbers = stats(ctx, packageIndex(ctx));
      if (!numbers) return Text("npm downloads");
      return Text(`${numbers.name} ${compact(ctx, numbers.weekTotal)} a week`);
    },
  },
};
