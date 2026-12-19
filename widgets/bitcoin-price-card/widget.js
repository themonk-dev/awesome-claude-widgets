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

// Bitcoin Price Card: the price now, its change, and a line over 24 hours or 7 days.

const CURRENCY = "USD"; // USD, EUR, GBP, CAD, CHF, AUD or JPY

const PRICES = "https://mempool.space/api/v1/prices";
const SITE = "https://mempool.space/";
// mempool.space has no small price history, so the line comes from CoinGecko's 7 day sparkline.
const HISTORY = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${CURRENCY.toLowerCase()}&ids=bitcoin&sparkline=true`;
const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "CHF", "AUD", "JPY"];
const RANGES = [
  ["24h", "24 hours"],
  ["7d", "7 days"],
];

const ui = designSystem("orange");
const UP = accents.green.text;
const DOWN = accents.red.text;

async function getJson(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`The price service answered ${reply.status}`);
  return reply.json();
}

const money = (ctx, value, currency = CURRENCY) =>
  typeof value === "number"
    ? new Intl.NumberFormat(ctx.locale, {
        style: "currency",
        currency,
        maximumFractionDigits: value >= 1000 ? 0 : 2,
      }).format(value)
    : "-";

const percent = (value, digits = 2) =>
  `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(digits)}%`;

const rangeOf = ctx => (ctx.state.range === "7d" ? "7d" : "24h");
const otherRange = range => (range === "7d" ? "24h" : "7d");
const rangeName = range => RANGES.find(([value]) => value === range)[1];

// The hourly points for a range, ending at the price now, with change, high and low.
function series(ctx, range = rangeOf(ctx)) {
  const { price, hours } = ctx.state;
  if (typeof price !== "number") return null;
  const points = range === "7d" ? hours.filter((_, index) => index % 4 === 0) : hours.slice(-25);
  const values = points.length > 1 ? [...points, price] : [];
  if (values.length === 0) return { price, line: values, change: null, high: null, low: null };
  return {
    price,
    line: values,
    change: (price / values[0] - 1) * 100,
    high: Math.max(...values),
    low: Math.min(...values),
  };
}

const changeColor = change => (change >= 0 ? UP : DOWN);

function changeText(view, range, size = fontSize.body) {
  if (view.change === null) return ui.secondary("Change soon", size);
  const span = range === "7d" ? "in 7 days" : "in 24h";
  return ui.text(`${percent(view.change)} ${span}`, size, "semibold", {
    color: changeColor(view.change),
  });
}

const priceText = (ctx, view, size) =>
  Link(
    SITE,
    ui.text(money(ctx, view.price), size, "bold", {
      contentTransition: "numericText",
      minScale: 0.6,
      accentable: true,
    }),
  );

const rangeTabs = ctx => ui.tabs(RANGES, rangeOf(ctx), "setRange");
const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function line(view, height) {
  if (view.line.length === 0) {
    return ui.tertiary("No line yet", fontSize.caption, { height, ...fullWidth });
  }
  return Link(SITE, ui.curve(view.line, { height }));
}

const fact = (label, value, color) =>
  VStack(
    { align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
    ui.tertiary(label),
    ui.text(value, fontSize.body, "semibold", { ...plain, ...(color ? { color } : {}) }),
  );

function facts(ctx, view) {
  const range = rangeOf(ctx);
  const other = series(ctx, otherRange(range));
  return HStack(
    { spacing: 8, ...fullWidth },
    fact(`${range} high`, money(ctx, view.high)),
    fact(`${range} low`, money(ctx, view.low)),
    !other || other.change === null
      ? fact(rangeName(otherRange(range)), "-")
      : fact(rangeName(otherRange(range)), percent(other.change), changeColor(other.change)),
  );
}

// The price in the other currencies of the same reply, two to a row.
function otherCurrencies(ctx) {
  const others = CURRENCIES.filter(code => code !== CURRENCY && ctx.state.all[code]);
  const rows = [];
  for (let index = 0; index < others.length; index += 2) rows.push(others.slice(index, index + 2));
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text("In other currencies", fontSize.title, "semibold", fullWidth),
    Grid(
      { hSpacing: 16, vSpacing: 8 },
      rows.map(pair =>
        GridRow(
          pair.map(code =>
            HStack(
              { spacing: 8, ...fullWidth },
              ui.secondary(code, fontSize.body, { width: 40 }),
              ui.text(money(ctx, ctx.state.all[code], code), fontSize.body, "semibold", plain),
            ),
          ),
        ),
      ),
    ),
  );
}

function renderEmpty(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.empty(
      "currency-btc",
      "Bitcoin price",
      ctx.loadError ? "No price right now. Try again soon." : "Loading",
    ),
  );
}

function renderSmall(ctx, view) {
  const range = rangeOf(ctx);
  const [next, title] = RANGES.find(([value]) => value !== range);
  return VStack(
    { ...ui.root, align: "leading", spacing: 2 },
    ui.secondary("Bitcoin"),
    priceText(ctx, view, fontSize.number),
    changeText(view, range, fontSize.caption),
    ui.space(6),
    HStack(
      { spacing: 8, align: "bottom", ...fullWidth },
      view.line.length > 0 ? ui.curve(view.line, { height: 32 }) : ui.space(),
      ui.quietButton("setRange", { title: range, label: `Show ${title}`, args: { value: next } }),
    ),
  );
}

function renderMedium(ctx, view) {
  const range = rangeOf(ctx);
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 2, width: 140, maxHeight: "infinity" },
      ui.secondary("Bitcoin"),
      priceText(ctx, view, fontSize.number),
      changeText(view, range, fontSize.caption),
      ui.space(8),
      rangeTabs(ctx),
    ),
    VStack(
      { align: "leading", spacing: 4, ...stretch },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.tertiary(range === "7d" ? "Last 7 days" : "Last 24 hours", fontSize.caption, fullWidth),
        refresh(),
      ),
      line(view, ctx.height - 100),
    ),
  );
}

function renderLarge(ctx, view) {
  const range = rangeOf(ctx);
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary("Bitcoin price"),
        priceText(ctx, view, fontSize.hero),
        changeText(view, range),
      ),
      refresh(),
    ),
    ui.gap(12),
    rangeTabs(ctx),
    ui.gap(12),
    line(view, extraLarge ? 120 : ctx.height - 260),
    ui.gap(16),
    facts(ctx, view),
    extraLarge ? [ui.gap(16), otherCurrencies(ctx)] : null,
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { price: null, all: {}, hours: [], range: "24h" },
  refreshMinutes: 15,

  async load(ctx) {
    const [prices, markets] = await Promise.all([
      getJson(PRICES),
      getJson(HISTORY).catch(() => null), // without the line, the price still shows
    ]);
    const price = prices?.[CURRENCY];
    if (typeof price !== "number" || price <= 0) throw new Error(`No ${CURRENCY} price`);
    ctx.state.price = price;
    ctx.state.all = Object.fromEntries(
      CURRENCIES.filter(code => typeof prices[code] === "number").map(code => [code, prices[code]]),
    );
    const hourly = Array.isArray(markets) ? markets[0]?.sparkline_in_7d?.price : null;
    if (Array.isArray(hourly) && hourly.length > 24) {
      ctx.state.hours = hourly
        .slice(-168)
        .filter(Number.isFinite)
        .map(value => Math.round(value * 100) / 100);
    }
  },

  actions: {
    setRange(ctx, args) {
      ctx.state.range = args?.value === "7d" ? "7d" : "24h";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const view = series(ctx);
    if (!view) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular(ctx) {
      const view = series(ctx, "24h");
      return VStack(
        { spacing: 0 },
        Icon("currency-btc", { font: 17, label: "Bitcoin" }),
        Text(!view || view.change === null ? "-" : percent(view.change, 1), {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const view = series(ctx, "24h");
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("currency-btc", { font: 14, style: "fill" }),
          Text("Bitcoin", { font: 15, weight: "semibold" }),
        ),
        Text(view ? money(ctx, view.price) : "No price yet", { font: 15, lineLimit: 1 }),
        Text(!view || view.change === null ? "24h change soon" : `${percent(view.change)} in 24h`, {
          font: 15,
          lineLimit: 1,
        }),
      );
    },
    inline(ctx) {
      const view = series(ctx, "24h");
      if (!view) return Text("Bitcoin price");
      const change = view.change === null ? "" : ` ${percent(view.change, 1)}`;
      return Text(`BTC ${money(ctx, view.price)}${change}`, { lineLimit: 1, minScale: 0.6 });
    },
  },
};
