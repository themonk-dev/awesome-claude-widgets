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

// Travel Money Cheat Sheet: 1, 5, 10 and 50 in the money of the trip, each in your own money.
// Swap flips which money is yours.

const LOCAL = "EUR"; // the money where you travel, as a code open.er-api.com lists
const HOME = "GBP"; // your own money
const AMOUNTS = [1, 5, 10, 50]; // the grid
const MORE = [20, 100, 500]; // the table under it
const CREDIT = "Rates by Exchange Rate API"; // the free API asks for this credit

const ui = designSystem("blue");

const API = `https://open.er-api.com/v6/latest/${LOCAL}`;

// [from, to] as the sheet reads now.
const direction = ctx => (ctx.state.swapped ? [HOME, LOCAL] : [LOCAL, HOME]);
const rateNow = ctx => {
  const rate = ctx.state.rate;
  if (!(rate > 0)) return null;
  return ctx.state.swapped ? 1 / rate : rate;
};

// Whole amounts in, and results rounded: under 10 keeps its cents, the rest is whole.
const money = (ctx, code, value, whole = false) =>
  new Intl.NumberFormat(ctx.locale, {
    style: "currency",
    currency: code,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: whole || value >= 10 ? 0 : 2,
    minimumFractionDigits: whole || value >= 10 ? 0 : 2,
  }).format(value);

const convert = (ctx, amount, reverse = false) => {
  const [from, to] = direction(ctx);
  const rate = rateNow(ctx);
  return reverse
    ? [money(ctx, to, amount, true), money(ctx, from, amount / rate)]
    : [money(ctx, from, amount, true), money(ctx, to, amount * rate)];
};

const exactLine = (ctx, from, to, rate) =>
  `1 ${from} = ${rate.toLocaleString(ctx.locale, { maximumSignificantDigits: 4 })} ${to}`;

const updated = ctx =>
  ctx.state.updated
    ? `Rate of ${new Date(ctx.state.updated).toLocaleDateString(ctx.locale, { timeZone: ctx.timeZone, month: "short", day: "numeric" })}`
    : "Today's rate";

const swapButton = ctx =>
  ui.iconButton("swap", {
    icon: "arrows-left-right",
    label: `Swap, show amounts in ${direction(ctx)[0]}`,
  });
const refreshButton = () =>
  ui.iconButton("refresh", { icon: "arrows-clockwise", label: "Refresh" });

// A price tag: the trip's amount over what it comes to, in bold.
function priceTag(ctx, amount, size, chip) {
  const [from, to] = convert(ctx, amount);
  return VStack(
    { align: "leading", spacing: chip ? 4 : 0, ...fullWidth },
    chip ? ui.chip(from) : ui.secondary(from),
    ui.text(to, size, "bold", {
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.7,
      ...fullWidth,
    }),
  );
}

const grid = (ctx, size, spacing, chip) =>
  VStack(
    { spacing, ...fullWidth },
    [0, 2].map(start =>
      HStack(
        { spacing: 12, ...fullWidth },
        AMOUNTS.slice(start, start + 2).map(amount => priceTag(ctx, amount, size, chip)),
      ),
    ),
  );

const tableRow = (ctx, amount, reverse) => {
  const [from, to] = convert(ctx, amount, reverse);
  return HStack(
    { spacing: 8, height: 28, ...fullWidth },
    ui.secondary(from, fontSize.body, fullWidth),
    ui.text(to, fontSize.body, "semibold", plain),
  );
};

// `note` is a quiet line at the end of the title row, used for the credit.
const table = (ctx, title, amounts, reverse, note) =>
  VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    HStack(
      { spacing: 8, height: 28, ...fullWidth },
      ui.text(title, fontSize.title, "semibold", fullWidth),
      note ? ui.tertiary(note, fontSize.caption, { minScale: 0.8 }) : null,
    ),
    amounts.map(amount => tableRow(ctx, amount, reverse)),
  );

const titleRow = ctx =>
  HStack(
    { spacing: 12, ...fullWidth },
    swapButton(ctx),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.text(direction(ctx).join(" to "), fontSize.title, "semibold"),
      ui.secondary(updated(ctx)),
    ),
    refreshButton(),
  );

function renderSmall(ctx) {
  const [, to] = direction(ctx);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(`In ${to}`, fontSize.title, "semibold", fullWidth),
      swapButton(ctx),
    ),
    ui.space(4),
    AMOUNTS.map(amount => {
      const [from, value] = convert(ctx, amount);
      return HStack(
        { spacing: 6, height: 20, ...fullWidth },
        ui.secondary(from, fontSize.body, fullWidth),
        ui.text(value, fontSize.body, "bold", {
          color: ui.accent.text,
          accentable: true,
          ...plain,
        }),
      );
    }),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 12 },
    grid(ctx, 20, 8, true),
    VStack({ spacing: 0, maxHeight: "infinity" }, refreshButton(), ui.space(), swapButton(ctx)),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const [from, to] = direction(ctx);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    titleRow(ctx),
    ui.gap(16),
    grid(ctx, extraLarge ? fontSize.hero : fontSize.number, 12, false),
    ui.gap(16),
    table(ctx, "More amounts", MORE, false, CREDIT),
    extraLarge
      ? [
          ui.gap(16),
          table(ctx, `${to} to ${from}`, AMOUNTS, true),
          ui.gap(12),
          ui.tertiary(exactLine(ctx, from, to, rateNow(ctx)), fontSize.caption, fullWidth),
        ]
      : null,
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { rate: null, updated: null, swapped: false },
  refreshMinutes: 360,

  async load(ctx) {
    const reply = await fetch(API);
    if (!reply.ok) throw new Error(`Rates failed (${reply.status})`);
    const json = await reply.json();
    const rate = json?.rates?.[HOME];
    if (json?.result !== "success" || !(rate > 0))
      throw new Error(`No ${LOCAL} to ${HOME} rate in the reply`);
    ctx.state.rate = rate;
    ctx.state.updated = Number(json.time_last_update_unix) * 1000 || null;
  },

  actions: {
    swap(ctx) {
      ctx.state.swapped = !ctx.state.swapped;
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    if (!rateNow(ctx)) {
      return ZStack(
        { ...ui.root, align: "topTrailing" },
        ui.empty(
          "money-wavy",
          direction(ctx).join(" to "),
          ctx.loadError ? "No rate right now" : "One moment",
        ),
        ctx.family === "small" ? null : refreshButton(),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx => {
      const ready = Boolean(rateNow(ctx));
      const [from, to] = direction(ctx);
      return VStack(
        { spacing: 0 },
        Text(money(ctx, from, 1, true), { font: 13 }),
        Text(ready ? money(ctx, to, rateNow(ctx)) : "None", {
          font: 15,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const ready = Boolean(rateNow(ctx));
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(direction(ctx).join(" to "), { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(ready ? convert(ctx, 10).join(" is ") : "Rate soon", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(ready ? convert(ctx, 50).join(" is ") : "", { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => Text(rateNow(ctx) ? convert(ctx, 10).join(" is ") : direction(ctx).join(" to ")),
  },
};
