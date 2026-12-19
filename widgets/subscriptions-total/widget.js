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

// Subscriptions Total: what your subscriptions cost a month or a year, and which renews next.

// Your subscriptions. every is "month" (day: the day of the month it renews) or "year" (month
// and day it renews).
const SUBS = [
  { name: "Video streaming", price: 10.99, every: "month", day: 3 },
  { name: "Music", price: 11.99, every: "month", day: 14 },
  { name: "Gym", price: 35, every: "month", day: 1 },
  { name: "Cloud storage", price: 2.99, every: "month", day: 21 },
  { name: "News app", price: 59.99, every: "year", month: 3, day: 1 },
  { name: "Language app", price: 79.99, every: "year", month: 1, day: 9 },
];
const CURRENCY = "GBP"; // the currency of the prices, as a 3-letter code
const DAY = 86400000;

const ui = designSystem("blue");

const VIEWS = [
  ["month", "Month"],
  ["year", "Year"],
];

function zoneParts(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const out = {};
  for (const { type, value } of format.formatToParts(ms)) {
    if (type !== "literal") out[type] = Number(value);
  }
  return out;
}

// A day is whole days since 1970. A day past the end of the month falls on its last day,
// so a renewal on the 31st comes on the 30th in a 30-day month.
function dayFor(year, month, day) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const length = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(day, length)) / DAY;
}

// The next renewal of each subscription, today included, soonest first.
function renewals(ctx) {
  const { year, month, day } = zoneParts(ctx.now, ctx.timeZone);
  const today = Date.UTC(year, month - 1, day) / DAY;
  return SUBS.map(sub => {
    const yearly = sub.every === "year";
    let at = yearly ? dayFor(year, sub.month, sub.day) : dayFor(year, month, sub.day);
    if (at < today)
      at = yearly ? dayFor(year + 1, sub.month, sub.day) : dayFor(year, month + 1, sub.day);
    return { ...sub, at, wait: at - today };
  }).sort((a, b) => a.at - b.at || a.name.localeCompare(b.name));
}

const perYear = sub => (sub.every === "year" ? sub.price : sub.price * 12);
const YEARLY = SUBS.reduce((sum, sub) => sum + perYear(sub), 0);
const view = ctx => (ctx.state.view === "year" ? "year" : "month");
const inView = (ctx, yearly) => (view(ctx) === "year" ? yearly : yearly / 12);

const money = (ctx, value, whole = false) =>
  new Intl.NumberFormat(ctx.locale, {
    style: "currency",
    currency: CURRENCY,
    ...(whole || value >= 100
      ? { maximumFractionDigits: 0 }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  }).format(value);

function whenText(ctx, renewal) {
  if (renewal.wait === 0) return "today";
  if (renewal.wait === 1) return "tomorrow";
  const date = new Date(renewal.at * DAY);
  if (renewal.wait < 7)
    return date.toLocaleDateString(ctx.locale, { weekday: "long", timeZone: "UTC" });
  return date.toLocaleDateString(ctx.locale, { day: "numeric", month: "short", timeZone: "UTC" });
}

const total = (ctx, label, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(money(ctx, inView(ctx, YEARLY)), size, "bold", {
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.8,
      privacy: true,
    }),
  );

const short = (ctx, renewal) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.text(renewal.name, fontSize.caption, "semibold"),
    ui.secondary(`${whenText(ctx, renewal)}, ${money(ctx, renewal.price)}`, fontSize.caption, {
      privacy: true,
    }),
  );

const renewalRow = (ctx, renewal, height) =>
  HStack(
    { spacing: 12, height, ...fullWidth },
    ui.chip(money(ctx, inView(ctx, perYear(renewal))), { width: 80, privacy: true }),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.text(renewal.name, fontSize.body, "semibold"),
      ui.secondary(
        renewal.every === "year" ? `Yearly, ${money(ctx, renewal.price)}` : "Monthly",
        fontSize.caption,
        {
          privacy: renewal.every === "year",
        },
      ),
    ),
    ui.text(whenText(ctx, renewal), fontSize.body, renewal.wait < 3 ? "semibold" : "regular", {
      color: renewal.wait < 3 ? ui.accent.text : palette.secondaryLabel,
      ...plain,
    }),
  );

// The same total by the day, the week, and the span the hero doesn't show.
function tiles(ctx) {
  const other = view(ctx) === "year" ? ["A month", YEARLY / 12] : ["A year", YEARLY];
  return HStack(
    { spacing: 8, ...fullWidth },
    [["A day", YEARLY / 365], ["A week", YEARLY / 52], other].map(([name, value]) =>
      ui.panel(
        { spacing: 2 },
        ui.secondary(name, fontSize.caption),
        ui.text(money(ctx, value), fontSize.body, "bold", { privacy: true }),
      ),
    ),
  );
}

const viewTabs = ctx => ui.tabs(VIEWS, view(ctx), "setView");
const perWord = ctx => (view(ctx) === "year" ? "a year" : "a month");

function renderSmall(ctx, list) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    total(ctx, `Subs ${perWord(ctx)}`, fontSize.number),
    ui.space(8),
    ui.tertiary("Next"),
    ui.gap(2),
    short(ctx, list[0]),
  );
}

function renderMedium(ctx, list) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 140, maxHeight: "infinity" },
      total(ctx, "Subscriptions", fontSize.number),
      ui.secondary(perWord(ctx)),
      ui.space(8),
      viewTabs(ctx),
    ),
    VStack(
      { align: "leading", spacing: 8, ...stretch },
      ui.header("Next"),
      list.slice(0, 2).map(renewal => short(ctx, renewal)),
      ui.space(0),
    ),
  );
}

function renderLarge(ctx, list) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 92 - 16 - 24 - (extraLarge ? 64 + 16 : 0);
  const rowHeight = Math.min(52, Math.max(40, Math.floor(room / list.length)));
  const shown = list.slice(0, ui.rowsThatFit(room, rowHeight, list.length));
  return VStack(
    { ...ui.root, spacing: 0 },
    total(ctx, `Subscriptions, ${perWord(ctx)}`, fontSize.hero),
    ui.gap(8),
    viewTabs(ctx),
    ui.gap(16),
    extraLarge ? [tiles(ctx), ui.gap(16)] : null,
    ui.header("Renewals"),
    shown.map(renewal => renewalRow(ctx, renewal, rowHeight)),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { view: "month" },
  refreshMinutes: 720,

  // Redraw just after the next midnights, as renewals come up.
  timeline(ctx) {
    const { hour, minute, second } = zoneParts(ctx.now, ctx.timeZone);
    const midnight = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 - (ctx.now % 1000) + DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 1000, state: {} }));
  },

  actions: {
    setView(ctx, args) {
      ctx.state.view = args?.value === "year" ? "year" : "month";
    },
  },

  render(ctx) {
    const list = renewals(ctx);
    if (list.length === 0) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ui.empty("credit-card", "No subscriptions", "Add yours to SUBS"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, list);
    if (ctx.family === "medium") return renderMedium(ctx, list);
    return renderLarge(ctx, list);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("credit-card", { font: 17, weight: "bold", label: "Subscriptions" }),
        Text(money(ctx, YEARLY / 12, true), {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
          privacy: true,
        }),
      ),
    rectangular: ctx => {
      const next = renewals(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Subscriptions", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(`${money(ctx, YEARLY / 12)} a month`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
          privacy: true,
        }),
        next
          ? Text(`Next: ${next.name}, ${whenText(ctx, next)}`, {
              font: 15,
              lineLimit: 1,
              minScale: 0.6,
            })
          : null,
      );
    },
    inline: ctx => Text(`Subs ${money(ctx, YEARLY / 12)} a month`, { privacy: true }),
  },
};
