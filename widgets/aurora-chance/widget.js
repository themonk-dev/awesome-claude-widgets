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

// Aurora Chance: the planetary Kp index now and the next 3 days in 3 hour steps, from NOAA.
// Kp runs from 0 to 9. From Kp 5 a geomagnetic storm (G1) starts and the aurora reaches further.

const STRONG = 5; // the Kp from which a 3 hour slot stands out

const FORECAST = "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json";
const MORE = "https://www.swpc.noaa.gov/products/planetary-k-index";
const SLOT = 3 * 3600000;
const DAY = 24 * 3600000;

const ui = designSystem("green");

const dayKey = (ctx, ms) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone, dateStyle: "short" }).format(ms);
const weekday = (ctx, ms, width = "short") =>
  new Intl.DateTimeFormat(ctx.locale, { timeZone: ctx.timeZone, weekday: width }).format(ms);
const hourOf = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    timeZone: ctx.timeZone,
    hour: "numeric",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
  }).format(ms);

const kpText = kp => kp.toFixed(1);
const verdict = kp => (kp >= STRONG ? "Good chance" : kp >= 4 ? "Fair chance" : "Low chance");
function activity(kp) {
  if (kp >= 5) return `Storm G${Math.min(5, Math.floor(kp) - 4)}`;
  if (kp >= 4) return "Active";
  return kp >= 3 ? "Unsettled" : "Quiet";
}

const slots = ctx => ctx.state.kp ?? [];
const current = ctx => slots(ctx).findLast(slot => slot.at <= ctx.now) ?? slots(ctx)[0];
const nextDays = ctx => [0, 1, 2].map(offset => ctx.now + offset * DAY);
const dayName = (ctx, ms, index) => (index === 0 ? "Today" : weekday(ctx, ms));

// The slots of today and the next 2 days, in the widget's time zone.
function comingSlots(ctx) {
  const keys = nextDays(ctx).map(ms => dayKey(ctx, ms));
  return slots(ctx)
    .filter(slot => keys.includes(dayKey(ctx, slot.at)))
    .slice(0, 24);
}

function peak(ctx) {
  const ahead = comingSlots(ctx).filter(slot => slot.at + SLOT > ctx.now);
  return ahead.reduce((best, slot) => (slot.kp > best.kp ? slot : best), ahead[0] ?? current(ctx));
}

const highestOn = (ctx, ms) =>
  Math.max(
    0,
    ...slots(ctx)
      .filter(slot => dayKey(ctx, slot.at) === dayKey(ctx, ms))
      .map(slot => slot.kp),
  );

function when(ctx, ms) {
  const day = dayKey(ctx, ms) === dayKey(ctx, ctx.now) ? "today" : weekday(ctx, ms);
  return `${day} ${hourOf(ctx, ms)}`;
}

const peakLine = ctx => `Peak ${kpText(peak(ctx).kp)} ${when(ctx, peak(ctx).at)}`;

// One thin capsule per 3 hours. Slots at STRONG and up are full green, with a dashed line there.
function kpBars(ctx, height, { width = 4, labels = true } = {}) {
  const now = current(ctx);
  const line = 1 - STRONG / 9;
  return VStack(
    { spacing: 6, ...fullWidth },
    ZStack(
      { align: "bottom", height, maxWidth: "infinity", label: `Kp for 3 days, ${peakLine(ctx)}` },
      HStack(
        { spacing: 0, align: "bottom", ...stretch },
        comingSlots(ctx).map((slot, index) => [
          index > 0 ? Spacer({ minLength: 1 }) : null,
          VStack(
            { spacing: 0, width, height },
            Spacer({ minLength: 0 }),
            Capsule({
              fill: ui.accent.fill,
              opacity: slot.kp >= STRONG ? 1 : slot === now ? 0.7 : slot.at < now.at ? 0.2 : 0.35,
              width,
              height: Math.max(width, (height * slot.kp) / 9),
              accentable: slot.kp >= STRONG || slot === now,
            }),
          ),
        ]),
      ),
      Path({
        d: [
          ["M", 0, line],
          ["L", 1, line],
        ],
        stroke: palette.tertiaryLabel,
        lineWidth: 1.5,
        dash: [4, 4],
        ...stretch,
      }),
    ),
    labels
      ? HStack(
          { spacing: 0, maxWidth: "infinity" },
          nextDays(ctx).map((ms, index) =>
            ui.tertiary(dayName(ctx, ms, index), fontSize.caption, fullWidth),
          ),
        )
      : null,
  );
}

const kpRing = (ctx, diameter) =>
  ui.ring(
    diameter,
    current(ctx).kp / 9,
    Icon("sparkle", {
      font: diameter >= 90 ? 28 : 17,
      style: "fill",
      color: ui.accent.text,
      label: activity(current(ctx).kp),
    }),
  );

const kpHero = (ctx, withVerdict = true) =>
  ui.hero("Kp now", kpText(current(ctx).kp), withVerdict ? verdict(current(ctx).kp) : null);

const viewTabs = ctx =>
  ui.tabs(
    [
      ["now", "Now"],
      ["days", "3 days"],
    ],
    ctx.state.view,
    "flip",
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// The highest Kp on each of the 3 days.
const dayTiles = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    nextDays(ctx).map((ms, index) => {
      const kp = highestOn(ctx, ms);
      return ui.panel(
        {},
        ui.secondary(dayName(ctx, ms, index), fontSize.caption),
        ui.text(kpText(kp), fontSize.title, "bold", {
          color: kp >= STRONG ? ui.accent.text : palette.label,
          ...plain,
        }),
        ui.tertiary(activity(kp), fontSize.caption, { minScale: 0.7 }),
      );
    }),
  );

function lastWeek(ctx, height) {
  const days = Array.from({ length: 7 }, (_, index) => ctx.now - (6 - index) * DAY);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Last 7 days, highest Kp", fontSize.title, "semibold", fullWidth),
    ui.columns(
      days.map(ms => highestOn(ctx, ms)),
      {
        max: 9,
        height,
        width: 16,
        current: 6,
        labels: days.map(ms => weekday(ctx, ms, "narrow")),
        names: days.map(ms => weekday(ctx, ms, "long")),
      },
    ),
  );
}

function renderSmall(ctx) {
  const days = ctx.state.view === "days";
  const top = peak(ctx);
  const flip = days
    ? ui.iconButton("flip", { icon: "sparkle", label: "Kp now" })
    : ui.iconButton("flip", { icon: "chart-bar", label: "Next 3 days" });
  return VStack(
    { ...ui.root, spacing: 0 },
    days
      ? [
          ui.hero("Peak, 3 days", kpText(top.kp)),
          ui.space(6),
          kpBars(ctx, 26, { width: 3, labels: false }),
        ]
      : HStack({ spacing: 8, align: "top", ...fullWidth }, kpHero(ctx, false), kpRing(ctx, 44)),
    ui.space(8),
    HStack(
      { spacing: 8, ...fullWidth },
      days
        ? ui.secondary(when(ctx, top.at), fontSize.body, { minScale: 0.8, ...fullWidth })
        : ui.text(verdict(current(ctx).kp), fontSize.body, "semibold", {
            color: ui.accent.text,
            minScale: 0.8,
            ...fullWidth,
          }),
      flip,
    ),
  );
}

function renderMedium(ctx) {
  const kp = current(ctx).kp;
  const side =
    ctx.state.view === "days"
      ? VStack(
          { spacing: 8, ...stretch },
          HStack(
            { spacing: 8, ...fullWidth },
            ui.text(`Peak ${kpText(peak(ctx).kp)}`, fontSize.body, "semibold", fullWidth),
            refreshButton(),
          ),
          ui.space(),
          kpBars(ctx, 60),
        )
      : VStack(
          { spacing: 0, ...stretch },
          HStack(
            { spacing: 8, align: "top", ...fullWidth },
            kpRing(ctx, 72),
            ui.space(),
            refreshButton(),
          ),
          ui.space(8),
          ui.text(`${activity(kp)} now`, fontSize.body, "semibold", fullWidth),
          ui.secondary(peakLine(ctx), fontSize.body, { minScale: 0.8, ...fullWidth }),
        );
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { spacing: 0, width: 140, maxHeight: "infinity" },
      kpHero(ctx),
      ui.space(8),
      viewTabs(ctx),
    ),
    side,
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 16, ...fullWidth }, kpHero(ctx), kpRing(ctx, extraLarge ? 108 : 96)),
    ui.gap(12),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Next 3 days", fontSize.title, "semibold", fullWidth),
      refreshButton(),
    ),
    ui.gap(8),
    kpBars(ctx, extraLarge ? 72 : 96, { width: 5 }),
    ui.gap(12),
    extraLarge ? [dayTiles(ctx), ui.space(16), lastWeek(ctx, 40), ui.gap(12)] : ui.space(8),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(peakLine(ctx), fontSize.body, { minScale: 0.8, ...fullWidth }),
      ui.linkButton(MORE, "NOAA"),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { kp: null, view: "now" },
  refreshMinutes: 30,

  async load(ctx) {
    const reply = await fetch(FORECAST);
    if (!reply.ok) throw new Error(`NOAA answered ${reply.status}`);
    const rows = await reply.json();
    if (!Array.isArray(rows)) throw new Error("NOAA sent no forecast");
    ctx.state.kp = rows
      .filter(row => row?.time_tag && Number.isFinite(Number(row.kp)))
      .map(row => ({ at: Date.parse(`${row.time_tag}Z`), kp: Number(row.kp) }))
      .filter(slot => Number.isFinite(slot.at))
      .slice(-96);
  },

  // Draw again at the start of each 3 hour slot, so Kp now moves on.
  timeline(ctx) {
    const next = Math.floor(ctx.now / SLOT) * SLOT + SLOT;
    return Array.from({ length: 8 }, (_, index) => ({ at: next + index * SLOT, state: {} }));
  },

  actions: {
    flip(ctx, args) {
      const view = args?.value ?? (ctx.state.view === "days" ? "now" : "days");
      ctx.state.view = view === "days" ? "days" : "now";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    if (slots(ctx).length === 0) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ctx.loadError
          ? ui.empty("sparkle", "No Kp right now", "NOAA did not answer. Try again soon.")
          : ui.empty("sparkle", "Loading Kp", "From NOAA"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular(ctx) {
      if (slots(ctx).length === 0) return Text("Kp", { font: 15 });
      const kp = current(ctx).kp;
      return Gauge({
        value: kp,
        min: 0,
        max: 9,
        valueLabel: kpText(kp),
        label: "Kp",
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      if (slots(ctx).length === 0) return Text("Aurora: no Kp yet", { font: 15 });
      const kp = current(ctx).kp;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("sparkle", { font: 14, style: "fill" }),
          Text("Aurora", { font: 15, weight: "semibold" }),
        ),
        Text(`Kp ${kpText(kp)}, ${verdict(kp).toLowerCase()}`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(peakLine(ctx), { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline(ctx) {
      if (slots(ctx).length === 0) return Text("Aurora: no Kp yet");
      const kp = current(ctx).kp;
      return Text(`Kp ${kpText(kp)}, ${verdict(kp).toLowerCase()}`, {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
