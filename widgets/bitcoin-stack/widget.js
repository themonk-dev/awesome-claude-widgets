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

// Bitcoin Stack: what your bitcoin is worth, in BTC, sats or your money, with today's move.

const AMOUNT = 0.0525; // bitcoin you hold
const CURRENCY = "USD"; // any currency Coinbase prices BTC in
const SATS_PER_BTC = 100000000;
const HIDDEN = "••••••";

const ui = designSystem("orange");
const UP = accents.green.text;
const DOWN = accents.red.text;
const PRICE_URL = `https://api.coinbase.com/v2/prices/BTC-${CURRENCY}/spot`;
const UNITS = [
  ["btc", "BTC"],
  ["sats", "sats"],
  ["money", CURRENCY],
];

async function price(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`Coinbase answered ${reply.status}`);
  const value = Number.parseFloat((await reply.json())?.data?.amount);
  if (!(value > 0)) throw new Error("Coinbase sent no price");
  return value;
}

const unitOf = ctx => (UNITS.some(([key]) => key === ctx.state.unit) ? ctx.state.unit : "btc");
const number = (ctx, value, digits) =>
  new Intl.NumberFormat(ctx.locale, { maximumFractionDigits: digits }).format(value);
const money = (ctx, value) =>
  value === null
    ? "–"
    : new Intl.NumberFormat(ctx.locale, {
        style: "currency",
        currency: CURRENCY,
        maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
      }).format(value);

function inUnit(ctx, unit, compact = false) {
  if (ctx.state.hide) return HIDDEN;
  const sats = Math.round(AMOUNT * SATS_PER_BTC);
  if (unit === "sats") {
    const format = compact ? { notation: "compact", maximumFractionDigits: 2 } : {};
    return `${new Intl.NumberFormat(ctx.locale, format).format(sats)} sats`;
  }
  if (unit === "money")
    return money(ctx, ctx.state.price === null ? null : AMOUNT * ctx.state.price);
  return `${number(ctx, AMOUNT, 8)} BTC`;
}

// Today's move: the price now against the price for the day before, in percent and in money.
function move(ctx) {
  const { price: now, before } = ctx.state;
  if (now === null || before === null) return null;
  return { percent: (now / before - 1) * 100, cash: AMOUNT * (now - before) };
}

const signed = (value, text) => `${value >= 0 ? "+" : "−"}${text}`;
const percentText = change => signed(change.percent, `${Math.abs(change.percent).toFixed(2)}%`);

function moveText(ctx, long) {
  const change = move(ctx);
  if (!change) {
    if (ctx.state.price !== null) return "Move soon";
    return ctx.loadError ? "No price now" : "Price soon";
  }
  if (!long || ctx.state.hide) return `${percentText(change)} today`;
  return `${signed(change.cash, money(ctx, Math.abs(change.cash)))} (${percentText(change)}) today`;
}

const moveColor = ctx => {
  const change = move(ctx);
  if (!change) return palette.secondaryLabel;
  return change.percent >= 0 ? UP : DOWN;
};

// The amount and its move are one button: a tap shows the next unit.
const amountButton = (ctx, size, { compact = false, label = true } = {}) =>
  Button(
    { action: "cycle" },
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      label ? ui.secondary(ctx.state.hide ? "My bitcoin, hidden" : "My bitcoin") : null,
      ui.text(inUnit(ctx, unitOf(ctx), compact), size, "bold", {
        contentTransition: "numericText",
        accentable: true,
        minScale: 0.6,
        privacy: true,
        ...fullWidth,
      }),
      ui.text(moveText(ctx, !compact), compact ? fontSize.caption : fontSize.body, "semibold", {
        color: moveColor(ctx),
        minScale: 0.8,
        ...fullWidth,
      }),
    ),
  );

const hideButton = ctx =>
  ui.iconButton("hide", {
    icon: ctx.state.hide ? "eye" : "eye-slash",
    label: ctx.state.hide ? "Show amount" : "Hide amount",
  });

const refreshButton = ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const shareOfOne = ctx =>
  VStack(
    { spacing: 6, ...fullWidth, hidden: ctx.state.hide },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Of one whole bitcoin", fontSize.body, "semibold"),
      ui.space(4),
      ui.secondary(`${number(ctx, AMOUNT * 100, 2)}%`, fontSize.body, plain),
    ),
    ui.bar(AMOUNT),
  );

const fact = (name, value, props = {}) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(name, fontSize.caption),
    ui.text(value, fontSize.title, "semibold", { minScale: 0.8, ...plain, ...props }),
  );

function facts(ctx) {
  const change = move(ctx);
  const color = { color: moveColor(ctx) };
  let stackMove = "–";
  if (change)
    stackMove = ctx.state.hide ? HIDDEN : signed(change.cash, money(ctx, Math.abs(change.cash)));
  return VStack(
    { spacing: 12, ...fullWidth },
    HStack(
      { spacing: 16, ...fullWidth },
      fact("1 BTC now", money(ctx, ctx.state.price)),
      fact("1 BTC yesterday", money(ctx, ctx.state.before)),
    ),
    HStack(
      { spacing: 16, ...fullWidth },
      fact("Move today", change ? percentText(change) : "–", color),
      fact("Stack move", stackMove, { ...color, privacy: true }),
    ),
  );
}

const everyUnit = ctx =>
  VStack(
    { spacing: 0, ...fullWidth },
    ui.header("In each unit"),
    UNITS.map(([key, name]) =>
      HStack(
        { spacing: 12, height: 32, ...fullWidth },
        ui.secondary(name),
        ui.space(8),
        ui.text(inUnit(ctx, key), fontSize.body, "semibold", {
          color: key === unitOf(ctx) ? ui.accent.text : palette.label,
          privacy: true,
          ...plain,
        }),
      ),
    ),
  );

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.icon("currency-btc", fontSize.title, "Bitcoin"),
      ui.space(4),
      hideButton(ctx),
    ),
    ui.space(4),
    amountButton(ctx, fontSize.number, { compact: true, label: false }),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 12 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      amountButton(ctx, fontSize.number),
      ui.space(8),
      shareOfOne(ctx),
    ),
    VStack({ spacing: 0, maxHeight: "infinity" }, refreshButton, ui.space(8), hideButton(ctx)),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      amountButton(ctx, fontSize.hero),
      hideButton(ctx),
      refreshButton,
    ),
    ui.gap(12),
    ui.tabs(UNITS, unitOf(ctx), "setUnit"),
    ui.gap(16),
    shareOfOne(ctx),
    ui.space(16),
    facts(ctx),
    extraLarge ? [ui.gap(16), everyUnit(ctx)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { price: null, before: null, unit: "btc", hide: false },
  refreshMinutes: 15,

  async load(ctx) {
    const yesterday = new Date(ctx.now - 86400000).toISOString().slice(0, 10); // Coinbase takes UTC days
    const [now, before] = await Promise.all([
      price(PRICE_URL),
      price(`${PRICE_URL}?date=${yesterday}`).catch(() => null),
    ]);
    ctx.state.price = now;
    if (before !== null) ctx.state.before = before;
  },

  actions: {
    cycle(ctx) {
      const index = UNITS.findIndex(([key]) => key === unitOf(ctx));
      ctx.state.unit = UNITS[(index + 1) % UNITS.length][0];
    },
    setUnit(ctx, args) {
      if (UNITS.some(([key]) => key === args?.value)) ctx.state.unit = args.value;
    },
    hide(ctx) {
      ctx.state.hide = !ctx.state.hide;
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx => {
      const change = move(ctx);
      return VStack(
        { spacing: 0 },
        Icon("currency-btc", { font: 17, label: "Bitcoin" }),
        Text(change ? signed(change.percent, `${Math.abs(change.percent).toFixed(1)}%`) : "–", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("currency-btc", { font: 14, style: "fill" }),
          Text("My bitcoin", { font: 15, weight: "semibold" }),
        ),
        Text(inUnit(ctx, unitOf(ctx)), { font: 15, lineLimit: 1, minScale: 0.6, privacy: true }),
        Text(moveText(ctx, false), { font: 15, lineLimit: 1, minScale: 0.6 }),
      ),
    inline: ctx =>
      Text(`My bitcoin ${inUnit(ctx, unitOf(ctx))}`, {
        lineLimit: 1,
        minScale: 0.6,
        privacy: true,
      }),
  },
};
