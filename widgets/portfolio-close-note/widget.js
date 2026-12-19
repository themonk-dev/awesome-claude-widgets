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

// Portfolio Close Note: how each of your tickers moved today and why, biggest move first.
// A scheduled task writes the note each weekday evening after the US close; the widget only
// draws it. A tap on a line opens that ticker's news.

// Your tickers. Put the same list in the scheduled task. These are made-up sample symbols.
const TICKERS = ["ACME", "NIMBL", "KESTR", "QUILL", "ZEPHR"];
const STALE_AFTER = 4; // days without a new note before it's marked old
const MOST_LINES = 12;
const FLAT = 0.04; // moves smaller than this, in percent, count as flat
const DAY = 86400000;

const ui = designSystem("green");
const UP = accents.green.text;
const DOWN = accents.red.text;
const SYMBOL = /^[A-Z0-9.^-]{1,10}$/;

const cleanText = (value, most) => (typeof value === "string" ? value.trim().slice(0, most) : "");
const newsLink = symbol =>
  `https://news.google.com/search?q=${encodeURIComponent(`${symbol} stock`)}`;

function moveText(percent) {
  if (percent === null) return "–";
  const sign = percent > FLAT ? "+" : percent < -FLAT ? "−" : "";
  return `${sign}${Math.abs(percent).toFixed(1)}%`;
}

function moveColor(percent) {
  if (percent === null) return palette.tertiaryLabel;
  if (percent > FLAT) return UP;
  return percent < -FLAT ? DOWN : palette.secondaryLabel;
}

function tallyText(lines) {
  const up = lines.filter(line => line.percent > FLAT).length;
  const down = lines.filter(line => line.percent < -FLAT).length;
  const flat = lines.length - up - down;
  return [up && `${up} up`, flat && `${flat} flat`, down && `${down} down`]
    .filter(Boolean)
    .join(", ");
}

// The task can write less than asked, so every field is checked before it's kept.
function readNote(data) {
  const at = Date.parse(data?.at);
  const lines = Array.isArray(data?.lines) ? data.lines : [];
  return {
    at: Number.isNaN(at) ? 0 : at,
    day: /^\d{4}-\d{2}-\d{2}$/.test(data?.day ?? "") ? data.day : "",
    note: cleanText(data?.note, 120),
    lines: lines
      .map(line => ({
        symbol: cleanText(line?.symbol, 10).toUpperCase(),
        percent: line?.percent,
        why: cleanText(line?.why, 60),
      }))
      .filter(
        line =>
          SYMBOL.test(line.symbol) &&
          typeof line.percent === "number" &&
          Number.isFinite(line.percent),
      )
      .slice(0, MOST_LINES)
      .map(line => ({ ...line, percent: Math.round(line.percent * 100) / 100 })),
  };
}

const isStale = ctx => ctx.state.at > 0 && ctx.now - ctx.state.at >= STALE_AFTER * DAY;
// Before the first run, the rows are your tickers, each waiting for its move.
const rowsOf = ctx =>
  ctx.state.at ? ctx.state.lines : TICKERS.map(symbol => ({ symbol, percent: null, why: "" }));
const whyText = line =>
  line.percent === null ? "Move after the close" : line.why || "No news found";

const weekday = (ctx, width) =>
  ctx.state.day
    ? new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(
        Date.parse(`${ctx.state.day}T00:00:00Z`),
      )
    : "Today";

const tickerLine = (line, size) =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.text(line.symbol, size, "semibold", { privacy: true, ...fullWidth }),
    ui.text(moveText(line.percent), size, "semibold", {
      color: moveColor(line.percent),
      privacy: line.percent !== null,
      ...plain,
    }),
  );

const lineRow = (line, height, size = fontSize.caption) =>
  Link(
    newsLink(line.symbol),
    VStack(
      { align: "leading", spacing: 2, height, ...fullWidth },
      tickerLine(line, size),
      ui.secondary(whyText(line), size, { privacy: line.percent !== null }),
    ),
  );

const listHeader = (ctx, title) =>
  ui.header(isStale(ctx) ? "Old note" : title, { icon: "chart-line-up" });

// A run that found no trading: the run's note says why.
const noTrading = ctx =>
  ui.empty(
    "moon-stars",
    "No trading today",
    isStale(ctx) ? "Old note" : ctx.state.note || "Next note after the close",
  );

function renderSmall(ctx, rows) {
  return VStack(
    { ...ui.root, spacing: 0 },
    listHeader(ctx, "Close"),
    ui.gap(4),
    List(
      { id: "lines", spacing: 0 },
      rows.map(line =>
        VStack(
          { align: "leading", spacing: 4, height: 94, ...fullWidth },
          Link(newsLink(line.symbol), tickerLine(line, fontSize.body)),
          ui.space(),
          ui.secondary(whyText(line), fontSize.caption, {
            lineLimit: 3,
            privacy: line.percent !== null,
          }),
        ),
      ),
    ),
  );
}

function renderMedium(ctx, rows) {
  const title = ctx.state.at
    ? `${weekday(ctx, "short")}: ${tallyText(rows)}`
    : "First note after the close";
  return VStack(
    { ...ui.root, spacing: 0 },
    listHeader(ctx, title),
    ui.gap(4),
    List(
      { id: "lines", spacing: 0 },
      rows.map(line => lineRow(line, 48)),
    ),
  );
}

function headline(ctx, rows) {
  const label = isStale(ctx)
    ? HStack(
        { spacing: 4, ...fullWidth },
        ui.secondary("Note from", fontSize.body, plain),
        Text(
          { date: ctx.state.at, style: "relative" },
          { font: 15, color: palette.secondaryLabel, lineLimit: 1 },
        ),
      )
    : ui.secondary(ctx.state.at ? `${weekday(ctx, "long")}'s close` : "Close note");
  const text = ctx.state.at
    ? ctx.state.note || tallyText(rows)
    : "The first note comes after the US close";
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    label,
    ui.text(text, 20, "bold", { lineLimit: 2, privacy: Boolean(ctx.state.note) }),
  );
}

// The moves side by side as bars from one base line.
const movesChart = rows =>
  VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Moves", fontSize.title, "semibold", fullWidth),
    Chart({
      type: "bar",
      data: rows.map(line => ({
        x: line.symbol,
        y: line.percent,
        color: line.percent < 0 ? "red" : "green",
      })),
      barRadius: 4,
      yAxis: false,
      height: 100,
      maxWidth: "infinity",
      privacy: true,
    }),
  );

function renderLarge(ctx, rows) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    headline(ctx, rows),
    ui.gap(12),
    extraLarge && ctx.state.at ? [movesChart(rows), ui.gap(12)] : null,
    listHeader(ctx, ctx.state.at ? tallyText(rows) : "Your tickers"),
    ui.gap(4),
    List(
      { id: "lines", spacing: 0 },
      rows.map(line => lineRow(line, 48)),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { at: 0, day: "", note: "", lines: [] },
  refreshMinutes: 60,

  // The iPhone keeps the task's newest data under "data".
  async load() {
    return readNote(storage.get("data", null));
  },

  // Draw again when the note turns old.
  timeline(ctx) {
    const turnsOld = ctx.state.at + STALE_AFTER * DAY;
    return ctx.state.at && turnsOld > ctx.now ? [{ at: turnsOld, state: {} }] : [];
  },

  render(ctx) {
    const rows = rowsOf(ctx);
    if (ctx.state.at && rows.length === 0) return VStack({ ...ui.root }, noTrading(ctx));
    if (ctx.family === "small") return renderSmall(ctx, rows);
    if (ctx.family === "medium") return renderMedium(ctx, rows);
    return renderLarge(ctx, rows);
  },

  lockScreen: {
    circular(ctx) {
      const lines = ctx.state.lines;
      const up = lines.filter(line => line.percent > FLAT).length;
      return Gauge({
        value: up,
        max: Math.max(1, lines.length),
        valueLabel: lines.length ? String(up) : "–",
        label: "Up",
        style: "circularCapacity",
        privacy: true,
      });
    },
    rectangular(ctx) {
      const { at, lines } = ctx.state;
      let rest = [Text("First note after the close", { font: 15, lineLimit: 1 })];
      if (at && !lines.length) rest = [Text("No trading today", { font: 15, lineLimit: 1 })];
      if (at && lines.length) {
        rest = lines.slice(0, 2).map(line =>
          Text(`${line.symbol} ${moveText(line.percent)}`, {
            font: 15,
            lineLimit: 1,
            privacy: true,
          }),
        );
      }
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(at ? `${weekday(ctx, "short")} close` : "Close note", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        rest,
      );
    },
    inline(ctx) {
      const { at, lines } = ctx.state;
      if (!at) return Text("No close note yet");
      return Text(lines.length ? `${tallyText(lines)} at close` : "Markets closed");
    },
  },
};
