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

// Crypto Watchlist: up to 6 coins with their price and change over 24 hours or 7 days, from
// CoinGecko's public prices.

// CoinGecko coin ids: the last part of a coin's page address on coingecko.com.
const COINS = ["bitcoin", "ethereum", "solana", "ripple", "cardano", "dogecoin"];
const CURRENCY = "usd";
const STALE_MINUTES = 30; // show the age of the prices after this long
const CREDIT = "Data by CoinGecko"; // the free API asks for credit

const ui = designSystem("blue");
const up = designSystem("green");
const down = designSystem("red");

const API =
  "https://api.coingecko.com/api/v3/coins/markets" +
  `?vs_currency=${CURRENCY}&ids=${COINS.slice(0, 6).join(",")}` +
  "&price_change_percentage=24h,7d&sparkline=true";
const PAGE = "https://www.coingecko.com/en/coins/";
const PERIODS = [
  ["day", "24 hours"],
  ["week", "7 days"],
];

const toneOf = change => ((change ?? 0) >= 0 ? up : down);
const periodName = period => (period === "week" ? "7 days" : "24 hours");

function money(ctx, value, short = false) {
  const size = Math.abs(value);
  let digits = { minimumFractionDigits: 2, maximumFractionDigits: size >= 1 ? 2 : 4 };
  if (size >= 1000) digits = { maximumFractionDigits: 0 };
  if (short && size >= 10000) digits = { notation: "compact", maximumSignificantDigits: 4 };
  try {
    return new Intl.NumberFormat(ctx.locale, {
      style: "currency",
      currency: CURRENCY.toUpperCase(),
      ...digits,
    }).format(value);
  } catch {
    return value.toFixed(2);
  }
}

function percent(change) {
  if (typeof change !== "number" || !Number.isFinite(change)) return "–";
  const sign = change > 0 ? "+" : change < 0 ? "−" : "";
  return `${sign}${Math.abs(change).toFixed(2)}%`;
}

// Every nth value, so a line stays light.
const thin = (values, most) =>
  values.length <= most
    ? values
    : Array.from(
        { length: most },
        (_, index) => values[Math.round((index * (values.length - 1)) / (most - 1))],
      );

function readCoin(coin) {
  const prices = (coin.sparkline_in_7d?.price ?? []).filter(Number.isFinite);
  return {
    id: String(coin.id),
    symbol: String(coin.symbol || coin.id)
      .slice(0, 6)
      .toUpperCase(),
    name: String(coin.name || coin.id).slice(0, 24),
    price: coin.current_price,
    day: coin.price_change_percentage_24h_in_currency ?? coin.price_change_percentage_24h ?? null,
    week: coin.price_change_percentage_7d_in_currency ?? null,
    // The sparkline covers 7 days, so its last seventh is the last day.
    weekLine: thin(prices, 28),
    dayLine: thin(prices.slice(-Math.max(2, Math.round(prices.length / 7) + 1)), 25),
  };
}

// Parts

const change = (value, size, props = {}) =>
  ui.text(percent(value), size, "semibold", {
    color: toneOf(value).accent.text,
    ...plain,
    ...props,
  });

function sparkline(coin, period, width, height) {
  const values = period === "week" ? coin.weekLine : coin.dayLine;
  if (values.length < 2) return Spacer({ minLength: width, maxWidth: width });
  return Chart({
    type: "line",
    data: values,
    color: toneOf(coin[period]).accent.fill,
    lineWidth: 2,
    xAxis: false,
    yAxis: false,
    width,
    height,
    label: `${coin.name} over ${periodName(period)}`,
  });
}

// A coin row: name over symbol, a line of the period, and price over change. Opens the coin's page.
const coinRow = (ctx, coin, { height, lead = true, lineWidth = 56 }) =>
  Link(
    PAGE + coin.id,
    HStack(
      { spacing: 10, height, ...fullWidth },
      lead ? ui.letter(coin.symbol.slice(0, 1), { size: 28, label: coin.name }) : null,
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(coin.name, fontSize.caption, "semibold"),
        ui.secondary(coin.symbol, fontSize.caption),
      ),
      sparkline(coin, ctx.state.period, lineWidth, 24),
      VStack(
        { align: "trailing", spacing: 4, width: 76 },
        ui.text(money(ctx, coin.price), fontSize.caption, "semibold", plain),
        change(coin[ctx.state.period], fontSize.caption),
      ),
    ),
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// How old the prices are, once they are old.
const age = ctx =>
  ctx.state.at && ctx.now - ctx.state.at > STALE_MINUTES * 60000
    ? Text(
        { date: ctx.state.at, style: "relative" },
        { font: fontSize.caption, color: palette.tertiaryLabel, lineLimit: 1, fixedSize: true },
      )
    : null;

// The best coin of the period, then each coin's change as a bar.
function moves(coins, period, height) {
  const best = [...coins].sort((a, b) => (b[period] ?? -Infinity) - (a[period] ?? -Infinity))[0];
  return VStack(
    { spacing: 8, ...fullWidth },
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary(`Best over ${periodName(period)}`),
      HStack(
        { spacing: 8, align: "firstTextBaseline", ...fullWidth },
        ui.text(best.name, fontSize.number, "bold", { minScale: 0.7 }),
        change(best[period], fontSize.title),
      ),
    ),
    Chart({
      type: "bar",
      data: coins.map(coin => ({
        x: coin.symbol,
        y: Number((coin[period] ?? 0).toFixed(2)),
        color: toneOf(coin[period]).accent.fill,
      })),
      barRadius: 4,
      barWidth: 0.5,
      yAxis: false,
      height,
      maxWidth: "infinity",
      label: `Change of each coin over ${periodName(period)}`,
    }),
  );
}

// Small: one coin a page.
function renderSmall(ctx, coins) {
  return VStack(
    { ...ui.root, spacing: 0 },
    List(
      { id: "coins", spacing: 0 },
      Header({ height: 28 }, ui.header("Coins", { trailing: periodName(ctx.state.period) })),
      coins.map(coin =>
        Link(
          PAGE + coin.id,
          VStack(
            { align: "leading", spacing: 2, height: ctx.height - 68, ...fullWidth },
            HStack(
              { spacing: 8, ...fullWidth },
              ui.letter(coin.symbol.slice(0, 1), { size: 24, label: coin.name }),
              ui.text(coin.name, fontSize.body, "semibold", { minScale: 0.8 }),
            ),
            ui.space(),
            ui.text(money(ctx, coin.price, true), fontSize.number, "bold", {
              minScale: 0.7,
              accentable: true,
            }),
            change(coin[ctx.state.period], fontSize.caption),
          ),
        ),
      ),
    ),
  );
}

function renderMedium(ctx, coins) {
  return HStack(
    { ...ui.root, spacing: 12, align: "top" },
    List(
      { id: "coins", spacing: 0 },
      Header({ height: 28 }, ui.header(`${coins.length} coins`)),
      coins.map(coin =>
        coinRow(ctx, coin, { height: (ctx.height - 72) / 2, lead: false, lineWidth: 40 }),
      ),
    ),
    VStack(
      { spacing: 8, align: "trailing", width: 84, maxHeight: "infinity" },
      refreshButton(),
      ui.space(),
      age(ctx),
      PERIODS.map(period => ui.tabs([period], ctx.state.period, "period")),
    ),
  );
}

function renderLarge(ctx, coins) {
  const extraLarge = ctx.family === "extraLarge";
  // 18 pt at the foot for the credit line.
  const rowHeight = Math.min(56, (ctx.height - 40 - 48 - 18 - (extraLarge ? 190 : 0)) / 6);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.tabs(PERIODS, ctx.state.period, "period"),
      age(ctx),
      refreshButton(),
    ),
    ui.gap(8),
    extraLarge ? [moves(coins, ctx.state.period, 100), ui.gap(12)] : null,
    coins.map(coin => coinRow(ctx, coin, { height: rowHeight })),
    ui.space(2),
    ui.tertiary(CREDIT, fontSize.caption, fullWidth),
  );
}

widget = {
  layout: 2,
  initialState: { coins: [], period: "day", at: 0 },
  refreshMinutes: 15,

  async load(ctx) {
    const response = await fetch(API);
    if (!response.ok) throw new Error(`CoinGecko answered ${response.status}`);
    const list = await response.json();
    if (!Array.isArray(list)) throw new Error("No list of coins in the reply");
    const coins = list
      .filter(coin => coin?.id && Number.isFinite(coin.current_price))
      .map(readCoin);
    return {
      coins: COINS.map(id => coins.find(coin => coin.id === id)).filter(Boolean),
      at: ctx.now,
    };
  },

  actions: {
    period(ctx, { value } = {}) {
      if (PERIODS.some(([key]) => key === value)) ctx.state.period = value;
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const coins = ctx.state.coins;
    if (coins.length === 0) {
      return VStack(
        ui.root,
        ctx.loadError
          ? ui.empty("wifi-slash", "No prices now", "They load again soon")
          : ui.empty("coins", "Coin prices", "Loading"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, coins);
    if (ctx.family === "medium") return renderMedium(ctx, coins);
    return renderLarge(ctx, coins);
  },

  lockScreen: {
    circular(ctx) {
      const coin = ctx.state.coins[0];
      return VStack(
        { spacing: 0 },
        Text(coin ? coin.symbol : "Coin", { font: 13, weight: "semibold", lineLimit: 1 }),
        Text(coin ? money(ctx, coin.price, true) : "–", {
          font: 15,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const coins = ctx.state.coins;
      if (coins.length === 0) {
        return VStack(
          { align: "leading", spacing: 0, ...fullWidth },
          Text("Coins", { font: 15, weight: "semibold" }),
          Text("Prices load soon", { font: 15, lineLimit: 1 }),
        );
      }
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        coins.slice(0, 3).map((coin, index) =>
          Text(`${coin.symbol} ${money(ctx, coin.price)} ${percent(coin[ctx.state.period])}`, {
            font: 15,
            weight: index ? "regular" : "semibold",
            lineLimit: 1,
            minScale: 0.6,
          }),
        ),
      );
    },
    inline(ctx) {
      const coin = ctx.state.coins[0];
      return Text(
        coin
          ? `${coin.symbol} ${money(ctx, coin.price)} ${percent(coin[ctx.state.period])}`
          : "Coin prices",
      );
    },
  },
};
