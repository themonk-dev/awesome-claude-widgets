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

// Stock Watch: a short watchlist with price and day change, and a line over 1 day or 1 month.
// Prices come from Yahoo Finance's chart endpoint, which is unofficial and needs no key. It can
// stop working without notice, so test it first.

const TICKERS = ["AAPL", "MSFT", "NVDA", "AMZN"]; // 3 to 5 Yahoo Finance symbols, such as TSLA, ^GSPC or VOD.L

const CHART = "https://query1.finance.yahoo.com/v8/finance/chart/";
const QUOTE = "https://finance.yahoo.com/quote/";
const RANGES = [
  ["1d", "1D"],
  ["1mo", "1M"],
];

const ui = designSystem("blue");
const UP = accents.green.text;
const DOWN = accents.red.text;

async function chart(symbol, range, interval) {
  const reply = await fetch(
    `${CHART}${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`,
  );
  if (!reply.ok) throw new Error(`Yahoo answered ${reply.status} for ${symbol}`);
  const result = (await reply.json())?.chart?.result?.[0];
  if (!result?.meta) throw new Error(`No chart for ${symbol}`);
  const closes = result.indicators?.quote?.[0]?.close ?? [];
  return { meta: result.meta, line: closes.filter(value => typeof value === "number") };
}

async function quoteOf(symbol) {
  const [day, month] = await Promise.all([chart(symbol, "1d", "30m"), chart(symbol, "1mo", "1d")]);
  const meta = day.meta;
  const price = meta.regularMarketPrice ?? day.line.at(-1);
  if (typeof price !== "number") throw new Error(`No price for ${symbol}`);
  const session = meta.currentTradingPeriod?.regular;
  return {
    symbol,
    name: String(meta.shortName ?? meta.longName ?? symbol).replace(
      /,? (Inc\.?|Corporation|Corp\.?|Ltd\.?|plc|N\.V\.)$/i,
      "",
    ),
    currency: meta.currency || "USD",
    price,
    previous: meta.chartPreviousClose ?? meta.previousClose ?? null,
    at: (meta.regularMarketTime ?? 0) * 1000,
    opens: (session?.start ?? 0) * 1000,
    closes: (session?.end ?? 0) * 1000,
    day: day.line,
    month: month.line,
  };
}

const money = (ctx, quote, value) =>
  new Intl.NumberFormat(ctx.locale, {
    style: "currency",
    currency: quote.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const signed = value => `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(2)}%`;
const range = ctx => (ctx.state.range === "1mo" ? "1mo" : "1d");
const picked = ctx =>
  ctx.state.quotes[TICKERS[ctx.state.index]] ??
  TICKERS.map(symbol => ctx.state.quotes[symbol]).find(Boolean) ??
  null;

// Change in percent: from the last close for 1 day, from the month's first close for 1 month.
function change(quote, span) {
  const base = span === "1mo" ? quote.month[0] : quote.previous;
  return base ? (quote.price / base - 1) * 100 : null;
}

const changeColor = value => {
  if (value === null) return palette.secondaryLabel;
  return value >= 0 ? UP : DOWN;
};

function changeText(quote, span, size, long = false) {
  const value = change(quote, span);
  if (value === null) return ui.secondary("Change soon", size);
  let when = " today";
  if (span === "1mo") when = long ? " in 1 month" : " 1M";
  return ui.text(`${signed(value)}${when}`, size, "semibold", {
    color: changeColor(value),
    minScale: 0.8,
  });
}

const nameLine = quote =>
  quote.name.length <= 12 && quote.name !== quote.symbol
    ? `${quote.symbol}, ${quote.name}`
    : quote.symbol;
const quoteLink = quote => QUOTE + encodeURIComponent(quote.symbol);

const priceBlock = (ctx, quote, size) =>
  Link(
    quoteLink(quote),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary(nameLine(quote), fontSize.body, { minScale: 0.8 }),
      ui.text(money(ctx, quote, quote.price), size, "bold", {
        contentTransition: "numericText",
        accentable: true,
        minScale: 0.6,
      }),
      changeText(quote, range(ctx), fontSize.body, size > fontSize.number),
    ),
  );

const format = (ctx, ms, options) =>
  new Intl.DateTimeFormat(ctx.locale, { timeZone: ctx.timeZone, ...options }).format(ms);

function marketLine(ctx, quote, short) {
  const open = ctx.now >= quote.opens && ctx.now < quote.closes;
  if (short) return open ? "Open now" : "Closed";
  const sameDay =
    format(ctx, quote.at, { dateStyle: "short" }) === format(ctx, ctx.now, { dateStyle: "short" });
  const when = sameDay
    ? format(ctx, quote.at, {
        hour: "numeric",
        minute: "2-digit",
        hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
      })
    : format(ctx, quote.at, { weekday: "short", month: "short", day: "numeric" });
  return `${open ? "Open" : "Closed"}, ${when}`;
}

const rangeTabs = ctx => ui.tabs(RANGES, range(ctx), "setRange");
const nextButton = () => ui.iconButton("next", { icon: "caret-right", label: "Next ticker" });
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function priceLine(quote, span, height) {
  const values = span === "1mo" ? quote.month : quote.day;
  if (values.length < 2)
    return ui.tertiary("No line yet", fontSize.caption, { height, ...fullWidth });
  return ui.curve(values, { height });
}

// A row per ticker: the symbol, the picked one in the accent, its price and day change.
function tickerRow(ctx, symbol, height) {
  const quote = ctx.state.quotes[symbol];
  const value = quote ? change(quote, "1d") : null;
  const on = symbol === picked(ctx)?.symbol;
  return HStack(
    { spacing: 12, height, ...fullWidth },
    ui.text(symbol, fontSize.body, "semibold", {
      color: on ? ui.accent.text : palette.label,
      minScale: 0.7,
      ...fullWidth,
    }),
    quote
      ? ui.text(money(ctx, quote, quote.price), fontSize.body, "semibold", plain)
      : ui.secondary("No price", fontSize.body, plain),
    ui.text(value === null ? "-" : signed(value), fontSize.body, "regular", {
      color: changeColor(value),
      monospacedDigit: true,
      width: 72,
      frameAlign: "trailing",
    }),
  );
}

const watchlist = (ctx, rowHeight) =>
  VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Watchlist", { icon: "list-bullets" }),
    ui.gap(4),
    TICKERS.map(symbol => tickerRow(ctx, symbol, rowHeight)),
  );

// The picked ticker: price and range tabs at left, its line at right.
const topBlock = (ctx, quote, height) =>
  HStack(
    { spacing: 16, align: "top", height, ...fullWidth },
    VStack(
      { align: "leading", spacing: 0, width: 150, maxHeight: "infinity" },
      priceBlock(ctx, quote, fontSize.number),
      ui.space(8),
      rangeTabs(ctx),
    ),
    VStack(
      { align: "trailing", spacing: 8, ...stretch },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.tertiary(marketLine(ctx, quote, true), fontSize.caption, fullWidth),
        nextButton(),
        refreshButton(),
      ),
      priceLine(quote, range(ctx), height - 48),
    ),
  );

function renderEmpty(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.empty(
      "chart-line",
      "Stock Watch",
      ctx.loadError ? "No prices now. Try again soon." : "One moment",
    ),
  );
}

function renderSmall(ctx, quote) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(quote.symbol),
    Link(
      quoteLink(quote),
      ui.text(money(ctx, quote, quote.price), fontSize.number, "bold", {
        contentTransition: "numericText",
        accentable: true,
        minScale: 0.6,
        ...fullWidth,
      }),
    ),
    changeText(quote, range(ctx), fontSize.caption),
    ui.space(6),
    priceLine(quote, range(ctx), 36),
  );
}

function renderExtraLarge(ctx, quote) {
  const listHeight = 28 + TICKERS.length * 44;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      priceBlock(ctx, quote, fontSize.hero),
      nextButton(),
      refreshButton(),
    ),
    ui.gap(12),
    HStack(
      { spacing: 8, ...fullWidth },
      rangeTabs(ctx),
      ui.tertiary(marketLine(ctx, quote, false), fontSize.caption, {
        maxWidth: "infinity",
        frameAlign: "trailing",
      }),
    ),
    ui.gap(12),
    priceLine(quote, range(ctx), ctx.height - 40 - 90 - 12 - 28 - 12 - 16 - listHeight),
    ui.gap(16),
    watchlist(ctx, 44),
  );
}

widget = {
  layout: 2,
  initialState: { quotes: {}, index: 0, range: "1d" },
  refreshMinutes: 30,

  // Each ticker on its own, so one that fails leaves the others showing.
  async load(ctx) {
    const results = await Promise.allSettled(TICKERS.map(quoteOf));
    if (!results.some(result => result.status === "fulfilled")) throw results[0].reason;
    const quotes = { ...ctx.state.quotes };
    results.forEach((result, index) => {
      if (result.status === "fulfilled") quotes[TICKERS[index]] = result.value;
    });
    ctx.state.quotes = quotes;
  },

  actions: {
    next(ctx) {
      ctx.state.index = (ctx.state.index + 1) % TICKERS.length;
    },
    setRange(ctx, args) {
      ctx.state.range = args?.value === "1mo" ? "1mo" : "1d";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const quote = picked(ctx);
    if (!quote) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, quote);
    if (ctx.family === "medium")
      return VStack({ ...ui.root, spacing: 0 }, topBlock(ctx, quote, ctx.height - 40));
    if (ctx.family === "large") {
      return VStack(
        { ...ui.root, spacing: 0 },
        topBlock(ctx, quote, 122),
        ui.gap(16),
        watchlist(ctx, Math.floor((ctx.height - 40 - 122 - 16 - 28) / TICKERS.length)),
      );
    }
    return renderExtraLarge(ctx, quote);
  },

  lockScreen: {
    circular(ctx) {
      const quote = picked(ctx);
      const value = quote ? change(quote, "1d") : null;
      return VStack(
        { spacing: 0 },
        Icon(value !== null && value < 0 ? "trend-down" : "trend-up", {
          font: 15,
          label: quote ? quote.symbol : "Stocks",
        }),
        Text(value === null ? "-" : signed(value), {
          font: 13,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const quote = picked(ctx);
      const value = quote ? change(quote, "1d") : null;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(quote ? quote.symbol : "Stock Watch", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(quote ? money(ctx, quote, quote.price) : "No price yet", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(value === null ? "Change soon" : `${signed(value)} today`, { font: 15, lineLimit: 1 }),
      );
    },
    inline(ctx) {
      const quote = picked(ctx);
      const value = quote ? change(quote, "1d") : null;
      return Text(quote && value !== null ? `${quote.symbol} ${signed(value)}` : "Stock Watch", {
        lineLimit: 1,
      });
    },
  },
};
