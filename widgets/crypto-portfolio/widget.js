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

// Crypto Portfolio: what your coins are worth, today's change, each coin and the last 7 days.

// Your coins: id is the CoinGecko coin id, amount is how much you hold.
const HOLDINGS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", amount: 0.05 },
  { id: "ethereum", symbol: "ETH", name: "Ether", amount: 1.2 },
  { id: "solana", symbol: "SOL", name: "Solana", amount: 10 },
];
// One colour per coin, in the order of HOLDINGS: rings, bars and dots use it.
const COIN_COLORS = ["orange", "purple", "teal", "pink", "yellow", "green"];
const colorOf = coin =>
  COIN_COLORS[HOLDINGS.findIndex(held => held.id === coin.id) % COIN_COLORS.length];
const CURRENCIES = ["usd", "eur"]; // the currency button steps through these

const API = "https://api.coingecko.com/api/v3";
const PRICES_URL = `${API}/simple/price?ids=${HOLDINGS.map(coin => coin.id).join(",")}&vs_currencies=${CURRENCIES.join(",")}&include_24hr_change=true`;
const chartUrl = (id, currency) =>
  `${API}/coins/${id}/market_chart?vs_currency=${currency}&days=7&interval=daily`;
const coinPage = coin => `https://www.coingecko.com/en/coins/${coin.id}`;
const VIEWS = [
  ["total", "Total"],
  ["coins", "By coin"],
  ["week", "7 days"],
];

const ui = designSystem("blue");
const UP = accents.green.text;
const DOWN = accents.red.text;
const hidden = { privacy: true }; // amounts blur when the iPhone is locked

async function getJson(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`CoinGecko answered ${reply.status}`);
  return reply.json();
}

const currencyOf = ctx =>
  CURRENCIES.includes(ctx.state.currency) ? ctx.state.currency : CURRENCIES[0];
const viewOf = ctx => ctx.state.views?.[ctx.family] ?? "total";

function money(ctx, value, compact = false) {
  if (typeof value !== "number") return "-";
  const big = Math.abs(value) >= 10000;
  return new Intl.NumberFormat(ctx.locale, {
    style: "currency",
    currency: currencyOf(ctx).toUpperCase(),
    ...(compact && big
      ? { notation: "compact", maximumSignificantDigits: 4 }
      : { maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 2 }),
  }).format(value);
}

const percent = (value, digits = 2) =>
  `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(digits)}%`;
const changeColor = value => (value >= 0 ? UP : DOWN);

// Each holding with its price, 24 hour change and value in the chosen currency.
function coins(ctx) {
  const currency = currencyOf(ctx);
  return HOLDINGS.map(coin => {
    const quote = ctx.state.prices?.[coin.id] ?? {};
    const price = typeof quote[currency] === "number" ? quote[currency] : null;
    return {
      ...coin,
      price,
      change: quote[`${currency}_24h_change`] ?? 0,
      value: price === null ? null : price * coin.amount,
    };
  });
}

// The total now and its change since yesterday, worked back from each coin's change.
function totals(ctx) {
  const priced = coins(ctx).filter(coin => coin.value !== null);
  if (priced.length === 0) return null;
  const total = priced.reduce((sum, coin) => sum + coin.value, 0);
  const before = priced.reduce((sum, coin) => sum + coin.value / (1 + coin.change / 100), 0);
  return { priced, total, change: before > 0 ? (total / before - 1) * 100 : 0 };
}

const weekOf = ctx => (ctx.state.week?.currency === currencyOf(ctx) ? ctx.state.week : null);

const weekday = (ctx, ms) =>
  new Date(ms).toLocaleDateString(ctx.locale, { weekday: "short", timeZone: ctx.timeZone });

const summary = (ctx, sum, size, label) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(sum ? money(ctx, sum.total, ctx.family === "small") : "-", size, "bold", {
      ...hidden,
      contentTransition: "numericText",
      minScale: 0.7,
      accentable: true,
    }),
    sum
      ? ui.text(`${percent(sum.change)} today`, fontSize.body, "semibold", {
          ...hidden,
          color: changeColor(sum.change),
        })
      : ui.secondary("No prices yet"),
  );

const currencyButton = ctx =>
  ui.quietButton("nextCurrency", {
    title: currencyOf(ctx).toUpperCase(),
    label: `Currency ${currencyOf(ctx).toUpperCase()}`,
  });

const controls = ctx =>
  HStack({ spacing: 8, ...fullWidth }, ui.tabs(VIEWS, viewOf(ctx), "setView"), currencyButton(ctx));

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// Share of the total for one coin: name, value and share over a bar.
const shareRow = (ctx, coin, sum) =>
  VStack(
    { align: "leading", spacing: 6, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(coin.name, fontSize.body, "semibold", fullWidth),
      ui.secondary(money(ctx, coin.value), fontSize.body, { ...plain, ...hidden }),
      ui.secondary(`${Math.round((coin.value / sum.total) * 100)}%`, fontSize.body, {
        ...plain,
        width: 44,
        textAlign: "trailing",
      }),
    ),
    ui.bar(coin.value / sum.total, { color: colorOf(coin) }),
  );

const coinRow = (ctx, coin, height) =>
  Link(
    coinPage(coin),
    HStack(
      { spacing: 12, height, ...fullWidth },
      ui.letter(coin.symbol[0], { label: coin.name }),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(coin.name, fontSize.body, "semibold"),
        ui.secondary(`${coin.amount} ${coin.symbol}`, fontSize.caption, hidden),
      ),
      VStack(
        { align: "trailing", spacing: 2 },
        ui.text(money(ctx, coin.value), fontSize.body, "semibold", { ...plain, ...hidden }),
        ui.text(percent(coin.change), fontSize.caption, "regular", {
          ...plain,
          color: changeColor(coin.change),
        }),
      ),
    ),
  );

function weekLine(ctx, height, withDays) {
  const week = weekOf(ctx);
  if (!week) return ui.secondary("7 days load with the prices", fontSize.caption, fullWidth);
  const change = (week.totals.at(-1) / week.totals[0] - 1) * 100;
  return VStack(
    { align: "leading", spacing: 6, ...fullWidth },
    ui.text(
      `${percent(change)} in 7 days`,
      withDays ? fontSize.body : fontSize.caption,
      "semibold",
      {
        ...hidden,
        color: changeColor(change),
      },
    ),
    ZStack(hidden, ui.curve(week.totals, { height })),
    withDays
      ? HStack(
          { spacing: 8, ...fullWidth },
          ui.tertiary(weekday(ctx, week.first), fontSize.caption, fullWidth),
          ui.tertiary("Now"),
        )
      : null,
  );
}

// Beside the summary in medium: rings, coin lines or the week, by the chosen view.
function side(ctx, sum) {
  const view = viewOf(ctx);
  if (view === "week") return VStack({ width: 132, spacing: 0 }, weekLine(ctx, 54, false));
  const list = coins(ctx);
  if (view === "coins") {
    return VStack(
      { width: 140, spacing: 4, align: "leading" },
      list.map(coin =>
        HStack(
          { spacing: 6, height: 20 },
          ui.text(coin.symbol, fontSize.caption, "semibold", fullWidth),
          ui.text(money(ctx, coin.value), fontSize.caption, "regular", { ...plain, ...hidden }),
          ui.text(percent(coin.change, 1), fontSize.caption, "semibold", {
            ...plain,
            color: changeColor(coin.change),
          }),
        ),
      ),
    );
  }
  const share = coin => (sum && coin.value !== null ? coin.value / sum.total : 0);
  return HStack(
    { spacing: 10 },
    ui.rings(82, list.map(share), null, list.map(colorOf)),
    VStack(
      { align: "leading", spacing: 4 },
      list.map(coin =>
        HStack(
          { spacing: 5 },
          Circle({ fill: ui.tone(colorOf(coin)).fill, width: 7, height: 7 }),
          ui.text(
            `${coin.symbol} ${sum ? Math.round(share(coin) * 100) : "-"}%`,
            fontSize.caption,
            "semibold",
            plain,
          ),
        ),
      ),
    ),
  );
}

// The chosen view's block in large and up.
function body(ctx, sum, height) {
  const view = viewOf(ctx);
  if (view === "week") return weekLine(ctx, height - 48, true);
  if (view === "coins") {
    return VStack(
      { spacing: 0, ...fullWidth },
      coins(ctx).map(coin => coinRow(ctx, coin, Math.min(52, height / 3))),
    );
  }
  if (!sum) return ui.secondary("Shares show with the prices", fontSize.body, fullWidth);
  return VStack(
    { spacing: 12, ...fullWidth },
    sum.priced.map(coin => shareRow(ctx, coin, sum)),
  );
}

const pricePerCoin = ctx =>
  VStack(
    { spacing: 0, ...fullWidth },
    ui.text("Price per coin", fontSize.title, "semibold", { height: 32, ...fullWidth }),
    coins(ctx).map(coin =>
      Link(
        coinPage(coin),
        HStack(
          { spacing: 8, height: 30, ...fullWidth },
          ui.secondary(coin.name, fontSize.body, fullWidth),
          ui.text(money(ctx, coin.price), fontSize.body, "semibold", plain),
        ),
      ),
    ),
  );

function renderSmall(ctx, sum) {
  return VStack(
    { ...ui.root, spacing: 0 },
    summary(ctx, sum, fontSize.number, "Crypto"),
    ui.space(8),
    HStack({ ...fullWidth }, currencyButton(ctx)),
  );
}

function renderMedium(ctx, sum) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      summary(ctx, sum, fontSize.number, "Crypto"),
      side(ctx, sum),
    ),
    ui.space(8),
    controls(ctx),
  );
}

function renderLarge(ctx, sum) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      summary(ctx, sum, fontSize.hero, "Crypto portfolio"),
      refresh(),
    ),
    ui.gap(16),
    controls(ctx),
    ui.gap(16),
    body(ctx, sum, 150),
    extraLarge ? [ui.gap(16), pricePerCoin(ctx)] : null,
    ui.space(8),
    ui.tertiary("Data by CoinGecko", fontSize.caption, fullWidth),
  );
}

widget = {
  layout: 2,
  initialState: { currency: CURRENCIES[0], views: {}, prices: null, week: null },
  refreshMinutes: 15,

  async load(ctx) {
    const currency = currencyOf(ctx);
    const [prices, ...charts] = await Promise.all([
      getJson(PRICES_URL),
      ...HOLDINGS.map(coin => getJson(chartUrl(coin.id, currency)).catch(() => null)),
    ]);
    if (typeof prices?.[HOLDINGS[0].id]?.[currency] !== "number") {
      throw new Error("No prices in the reply");
    }
    // The total each day: every coin's daily price times the amount held, over the days all share.
    const lists = charts.map(chart => (Array.isArray(chart?.prices) ? chart.prices : []));
    const days = Math.min(...lists.map(list => list.length));
    const point = (list, day) => list[list.length - days + day];
    const week =
      days < 2
        ? null
        : {
            currency,
            first: point(lists[0], 0)[0],
            totals: Array.from({ length: days }, (_, day) =>
              HOLDINGS.reduce(
                (sum, coin, index) => sum + coin.amount * point(lists[index], day)[1],
                0,
              ),
            ),
          };
    return { prices, week };
  },

  actions: {
    setView(ctx, args) {
      const view = VIEWS.some(([value]) => value === args?.value) ? args.value : "total";
      ctx.state.views = { ...ctx.state.views, [ctx.family]: view };
    },
    async nextCurrency(ctx) {
      const index = CURRENCIES.indexOf(currencyOf(ctx));
      ctx.state.currency = CURRENCIES[(index + 1) % CURRENCIES.length];
      Object.assign(ctx.state, await widget.load(ctx));
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const sum = totals(ctx);
    if (!sum && !ctx.state.prices) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ui.empty(
          "coins",
          "Crypto",
          ctx.loadError ? "No prices right now. Try again soon." : "Loading",
        ),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, sum);
    if (ctx.family === "medium") return renderMedium(ctx, sum);
    return renderLarge(ctx, sum);
  },

  lockScreen: {
    circular: ctx => {
      const sum = totals(ctx);
      return VStack(
        { spacing: 0 },
        Icon("coins", { font: 17, label: "Crypto" }),
        Text(sum ? percent(sum.change, 1) : "-", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
          ...hidden,
        }),
      );
    },
    rectangular: ctx => {
      const sum = totals(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("coins", { font: 14, style: "fill" }),
          Text("Crypto", { font: 15, weight: "semibold" }),
        ),
        Text(sum ? money(ctx, sum.total) : "No prices yet", { font: 15, lineLimit: 1, ...hidden }),
        sum ? Text(`${percent(sum.change)} today`, { font: 15, lineLimit: 1, ...hidden }) : null,
      );
    },
    inline: ctx => {
      const sum = totals(ctx);
      return Text(
        sum ? `Crypto ${money(ctx, sum.total, true)} ${percent(sum.change, 1)}` : "Crypto prices",
        hidden,
      );
    },
  },
};
