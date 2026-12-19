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

// Ticker Sparkline: one stock or index, its price, its change and a line for today or the last
// month, from Yahoo Finance's chart API.

const TICKER = "^GSPC"; // a Yahoo Finance symbol, such as AAPL, MSFT or ^FTSE
const NAME = "S&P 500"; // the name to show for it

const ui = designSystem("blue");
const API = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(TICKER)}`;
const UP = accents.green.text;
const DOWN = designSystem("red").accent.text;
const RANGES = [
  ["day", "1 day"],
  ["month", "1 month"],
];

// One chart: its meta, its first open and its closes as [time, price] points.
async function chart(range, interval) {
  const response = await fetch(`${API}?range=${range}&interval=${interval}`);
  if (!response.ok) throw new Error(`Yahoo Finance answered ${response.status}`);
  const result = (await response.json())?.chart?.result?.[0];
  if (!result?.meta) throw new Error(`No chart for ${TICKER} in the reply`);
  const quote = result.indicators?.quote?.[0] ?? {};
  const closes = quote.close ?? [];
  return {
    meta: result.meta,
    open: (quote.open ?? []).find(value => typeof value === "number") ?? null,
    points: (result.timestamp ?? [])
      .map((seconds, index) => [seconds * 1000, closes[index]])
      .filter(([, price]) => typeof price === "number"),
  };
}

const numberOrNull = value => (typeof value === "number" && Number.isFinite(value) ? value : null);
const price = (ctx, value) =>
  value === null
    ? "–"
    : value.toLocaleString(ctx.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = value => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}%`;
const clock = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    timeZone: ctx.timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
  }).format(ms);

// What a range shows: its line, the latest price and the change from the close before it.
function view(ctx, range = ctx.state.range) {
  const day = ctx.state.day;
  if (!day) return null;
  const points = range === "month" ? ctx.state.month : day.points;
  const latest = day.price ?? points.at(-1)?.[1] ?? null;
  const base = range === "month" ? (points[0]?.[1] ?? null) : day.previous;
  return {
    range,
    line: points.map(([, value]) => value),
    price: latest,
    change: latest !== null && base ? (latest / base - 1) * 100 : null,
    open: ctx.now >= day.start && ctx.now < day.end,
  };
}

const todayChange = ctx => view(ctx, "day")?.change ?? null;

const changeText = (current, size, long) => {
  const span = current.range === "month" ? (long ? "in 1 month" : "in 1M") : "today";
  return ui.text(
    current.change === null ? "Change soon" : `${signed(current.change)} ${span}`,
    size,
    "semibold",
    {
      color: current.change === null ? palette.secondaryLabel : current.change >= 0 ? UP : DOWN,
    },
  );
};

const priceText = (ctx, current, size) =>
  ui.text(price(ctx, current.price), size, "bold", {
    contentTransition: "numericText",
    accentable: true,
    minScale: 0.7,
  });

const summary = (ctx, current, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(NAME),
    priceText(ctx, current, size),
    changeText(current, fontSize.body, size > fontSize.number),
  );

const line = (current, height) =>
  current.line.length > 1
    ? ui.curve(current.line, { height })
    : ui.tertiary("No line yet", fontSize.caption, {
        height,
        ...fullWidth,
        frameAlign: "topLeading",
      });

const rangeTabs = ctx => ui.tabs(RANGES, ctx.state.range, "setRange");
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
const marketWords = (ctx, current, short) => {
  const state = current.open ? "Open" : "Closed";
  return ui.tertiary(short ? `${state} now` : `${state}, ${clock(ctx, ctx.state.day.time)}`);
};

const fact = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.tertiary(label),
    ui.text(value, fontSize.body, "semibold", { monospacedDigit: true, minScale: 0.8 }),
  );

function facts(ctx) {
  const day = ctx.state.day;
  return HStack(
    { spacing: 8, ...fullWidth },
    fact("Open", price(ctx, day.open)),
    fact("High", price(ctx, day.high)),
    fact("Low", price(ctx, day.low)),
    fact("Prev close", price(ctx, day.previous)),
  );
}

// The last sessions, newest first: the date, the close and the change from the day before.
function sessions(ctx, count) {
  const month = ctx.state.month;
  const rows = [];
  for (let index = month.length - 1; index > 0 && rows.length < count; index -= 1) {
    rows.push([
      month[index][0],
      month[index][1],
      (month[index][1] / month[index - 1][1] - 1) * 100,
    ]);
  }
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Last sessions", fontSize.title, "semibold", fullWidth),
    Grid(
      { hSpacing: 16, vSpacing: 6 },
      rows.map(([time, close, change]) =>
        GridRow(
          ui.secondary(
            new Intl.DateTimeFormat(ctx.locale, {
              timeZone: ctx.timeZone,
              weekday: "short",
              month: "short",
              day: "numeric",
            }).format(time),
            fontSize.body,
            fullWidth,
          ),
          ui.text(price(ctx, close), fontSize.body, "semibold", {
            monospacedDigit: true,
            maxWidth: "infinity",
            frameAlign: "trailing",
          }),
          ui.text(signed(change), fontSize.body, "regular", {
            color: change >= 0 ? UP : DOWN,
            monospacedDigit: true,
            width: 76,
            frameAlign: "trailing",
          }),
        ),
      ),
    ),
  );
}

function renderEmpty(ctx) {
  return ZStack(
    { ...ui.root, align: "topTrailing" },
    ui.empty("chart-line", NAME, ctx.loadError ? "No price now" : "One moment"),
    ctx.family === "small" ? null : refreshButton(),
  );
}

function renderSmall(ctx, current) {
  const other = current.range === "day" ? "month" : "day";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(NAME),
    priceText(ctx, current, fontSize.number),
    changeText(current, fontSize.caption, false),
    ui.space(6),
    HStack(
      { spacing: 8, align: "bottom", ...fullWidth },
      line(current, 32),
      ui.quietButton("setRange", {
        title: other === "month" ? "1M" : "1D",
        label: other === "month" ? "Show 1 month" : "Show 1 day",
        args: { value: other },
      }),
    ),
  );
}

function renderMedium(ctx, current) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 150, maxHeight: "infinity" },
      summary(ctx, current, fontSize.number),
      ui.space(8),
      rangeTabs(ctx),
    ),
    VStack(
      { align: "leading", spacing: 4, ...stretch },
      HStack(
        { spacing: 8, ...fullWidth },
        marketWords(ctx, current, true),
        ui.space(),
        refreshButton(),
      ),
      line(current, 48),
      ui.tertiary(`From ${price(ctx, current.line[0] ?? null)}`),
    ),
  );
}

function renderLarge(ctx, current) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { align: "top", spacing: 8, ...fullWidth },
      summary(ctx, current, fontSize.hero),
      refreshButton(),
    ),
    ui.gap(12),
    rangeTabs(ctx),
    ui.gap(12),
    line(current, extraLarge ? 120 : 110),
    ui.gap(16),
    facts(ctx),
    ui.gap(8),
    marketWords(ctx, current, false),
    extraLarge ? [ui.gap(16), sessions(ctx, 5)] : null,
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { day: null, month: [], range: "day" },
  refreshMinutes: 30,

  async load(ctx) {
    const [day, month] = await Promise.all([chart("1d", "15m"), chart("1mo", "1d")]);
    const meta = day.meta;
    const latest = numberOrNull(meta.regularMarketPrice) ?? day.points.at(-1)?.[1] ?? null;
    if (latest === null) throw new Error(`No price for ${TICKER}`);
    const regular = meta.currentTradingPeriod?.regular;
    ctx.state.day = {
      points: day.points,
      price: latest,
      previous: numberOrNull(meta.chartPreviousClose) ?? numberOrNull(meta.previousClose),
      open: day.open,
      high: numberOrNull(meta.regularMarketDayHigh),
      low: numberOrNull(meta.regularMarketDayLow),
      time: (numberOrNull(meta.regularMarketTime) ?? 0) * 1000,
      start: (numberOrNull(regular?.start) ?? 0) * 1000,
      end: (numberOrNull(regular?.end) ?? 0) * 1000,
    };
    ctx.state.month = month.points;
  },

  actions: {
    setRange(ctx, args) {
      ctx.state.range = args?.value === "month" ? "month" : "day";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const current = view(ctx);
    if (!current) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, current);
    if (ctx.family === "medium") return renderMedium(ctx, current);
    return renderLarge(ctx, current);
  },

  lockScreen: {
    circular: ctx => {
      const change = todayChange(ctx);
      return VStack(
        { spacing: 0 },
        Icon(change !== null && change < 0 ? "trend-down" : "trend-up", { font: 15, label: NAME }),
        Text(change === null ? "–" : signed(change), {
          font: 13,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const today = view(ctx, "day");
      const change = todayChange(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("chart-line", { font: 14 }),
          Text(NAME, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(today ? price(ctx, today.price) : "No price yet", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(change === null ? "Change soon" : `${signed(change)} today`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline: ctx => {
      const change = todayChange(ctx);
      return Text(change === null ? NAME : `${NAME} ${signed(change)}`, {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
