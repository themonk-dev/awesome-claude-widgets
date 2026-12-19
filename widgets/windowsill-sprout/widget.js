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

// Windowsill Sprout: a plant in a pot that grows a little each day you water it.

// Stages by days watered.
const STAGES = [
  [0, "Seed"],
  [1, "Sprout"],
  [3, "Seedling"],
  [6, "Sapling"],
  [10, "Leafy"],
  [15, "Budding"],
  [21, "In bloom"],
];
const FULL_GROWN = 21;
const THIRSTY_AFTER = 3; // days with no water before the leaves go pale
const POT = both("#C7C7CC", "#48484A");
const RIM = both("#8E8E93", "#636366");

const ui = designSystem("green");

const DAY = 86400000;

// Wall-clock parts of a moment in a time zone, as numbers.
function wallClock(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  const parts = {};
  for (const { type, value } of format.formatToParts(ms)) parts[type] = Number(value);
  return parts;
}

// Days since 1 Jan 1970 for a moment, as the calendar reads in a time zone.
function dayNumber(ms, timeZone) {
  const { year, month, day } = wallClock(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
}

// The moment a calendar day starts in a time zone.
function startOfDay(dayIndex, timeZone) {
  const noon = dayIndex * DAY + DAY / 2;
  const { year, month, day, hour, minute, second } = wallClock(noon, timeZone);
  return dayIndex * DAY - (Date.UTC(year, month - 1, day, hour, minute, second) - noon);
}

// Redraw just after each of the next few midnights.
function midnights(ctx, count) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  return Array.from({ length: count }, (_, index) => ({
    at: startOfDay(today + index + 1, ctx.timeZone) + 1000,
    state: {},
  }));
}

const dayName = (dayIndex, locale, options) =>
  new Date(dayIndex * DAY).toLocaleDateString(locale, { ...options, timeZone: "UTC" });

const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const stageAt = count =>
  STAGES.reduce((found, [from], index) => (count >= from ? index : found), 0);
const wateredToday = ctx => ctx.state.last === today(ctx);
const thirsty = ctx =>
  ctx.state.count > 0 && ctx.state.last !== null && today(ctx) - ctx.state.last >= THIRSTY_AFTER;

function verdict(ctx) {
  if (wateredToday(ctx)) return "Watered today";
  if (ctx.state.count === 0) return "Water to sprout";
  return thirsty(ctx) ? "Thirsty" : "Ready for water";
}

function nextStage(count) {
  const stage = stageAt(count);
  if (stage === STAGES.length - 1) return "Fully grown";
  const [from, name] = STAGES[stage + 1];
  return `${name} in ${from - count === 1 ? "1 day" : `${from - count} days`}`;
}

// A circle as a path, in the unit square.
const dot = (x, y, radius) => ["A", x, y, radius, 0, 360];

// One leaf from the stem at height y, to the left (-1) or right (1), w wide.
const leaf = (y, side, w) => [
  ["M", 0.5, y],
  ["Q", 0.5 + side * w * 0.4, y - w * 0.9, 0.5 + side * w, y - w * 0.5],
  ["Q", 0.5 + side * w * 0.7, y + w * 0.15, 0.5, y],
  ["Z"],
];

// The plant: a pot, a stem that grows with the days watered, pairs of leaves, a bud, then a flower.
function plant(size, count, pale) {
  const grown = Math.min(count, FULL_GROWN) / FULL_GROWN;
  const top = 0.66 - (count ? 0.08 + 0.5 * grown : 0);
  const pairs = count ? Math.min(5, 1 + Math.floor(count / 3)) : 0;
  const leaves = Array.from({ length: pairs }, (_, index) => {
    const y = 0.66 - ((index + 1) / (pairs + 1.2)) * (0.66 - top);
    const w = 0.1 + 0.08 * grown * (1 - index / 8);
    return [...leaf(y, 1, w), ...leaf(y - 0.03, -1, w)];
  }).flat();
  let flower = [];
  if (count >= FULL_GROWN) {
    flower = [0, 72, 144, 216, 288].map(degrees => {
      const angle = (degrees * Math.PI) / 180;
      return dot(0.5 + 0.055 * Math.cos(angle), top + 0.055 * Math.sin(angle), 0.04);
    });
  } else if (count >= 15) {
    flower = [dot(0.5, top, 0.045)];
  }
  const shape = (d, paint) => Path({ d, ...paint, maxWidth: "infinity", maxHeight: "infinity" });
  return ZStack(
    {
      width: size,
      height: size,
      label: count ? `${STAGES[stageAt(count)][1]} plant` : "A seed in a pot",
    },
    count
      ? shape(
          [
            ["M", 0.5, 0.67],
            ["L", 0.5, top],
          ],
          {
            stroke: ui.accent.fill,
            lineWidth: Math.max(2, size * 0.03),
            lineCap: "round",
            accentable: true,
          },
        )
      : shape([dot(0.5, 0.635, 0.03)], { fill: RIM }),
    leaves.length
      ? shape(leaves, { fill: ui.accent.fill, opacity: pale ? 0.45 : 1, accentable: true })
      : null,
    flower.length ? shape(flower, { fill: ui.accent.fill, accentable: true }) : null,
    count >= FULL_GROWN ? shape([dot(0.5, top, 0.03)], { fill: palette.label }) : null,
    shape([["M", 0.3, 0.7], ["L", 0.7, 0.7], ["L", 0.65, 0.98], ["L", 0.35, 0.98], ["Z"]], {
      fill: POT,
    }),
    shape([["M", 0.27, 0.66], ["L", 0.73, 0.66], ["L", 0.73, 0.72], ["L", 0.27, 0.72], ["Z"]], {
      fill: RIM,
    }),
  );
}

// Water, or a note that it is done, in the same place.
const waterButtons = (ctx, long) =>
  HStack(
    { spacing: 8, ...fullWidth },
    wateredToday(ctx)
      ? ui.chip(long ? "Watered today" : "Watered", {
          height: 40,
          maxWidth: "infinity",
          fixedSize: false,
        })
      : ui.primaryButton("water", { icon: "drop", title: "Water", label: "Water the plant" }),
    ui.iconButton("undo", {
      icon: "arrow-bend-up-left",
      label: "Undo",
      enabled: wateredToday(ctx),
    }),
  );

// The stages as capsules: passed in full, the one now lighter, the rest as the track.
function growth(count) {
  const stage = stageAt(count);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Growth", fontSize.title, "semibold", fullWidth),
      ui.secondary(nextStage(count), fontSize.body, { fixedSize: true }),
    ),
    HStack(
      { spacing: 4, label: `Stage ${stage + 1} of ${STAGES.length}` },
      STAGES.map((_, index) =>
        Capsule({
          fill: index <= stage ? ui.accent.fill : ui.track,
          opacity: index === stage && stage < STAGES.length - 1 ? 0.45 : 1,
          height: 10,
          maxWidth: "infinity",
          accentable: index <= stage,
        }),
      ),
    ),
  );
}

function history(ctx) {
  const first = today(ctx) - 13;
  const data = Array.from({ length: 14 }, (_, index) => (ctx.state.log[first + index] ? 1 : 0));
  const watered = data.reduce((sum, value) => sum + value, 0);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 14 days", fontSize.title, "semibold", fullWidth),
      ui.secondary(`${watered} watered`, fontSize.body, { fixedSize: true }),
    ),
    Dots({
      data,
      columns: 14,
      gap: 0.35,
      color: ui.accent.fill,
      today: 13,
      maxWidth: "infinity",
      label: "Days watered in the last 14 days",
    }),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.tertiary(
        dayName(first, ctx.locale, { day: "numeric", month: "short" }),
        fontSize.caption,
        fullWidth,
      ),
      ui.tertiary("Today"),
    ),
  );
}

const top = ctx =>
  ui.hero(STAGES[stageAt(ctx.state.count)][1], `Day ${ctx.state.count}`, verdict(ctx));

function renderSmall(ctx) {
  const count = ctx.state.count;
  return VStack(
    { ...ui.root, spacing: 0 },
    plant(68, count, thirsty(ctx)),
    ui.space(4),
    HStack(
      { spacing: 8, align: "bottom", ...fullWidth },
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        ui.secondary(STAGES[stageAt(count)][1]),
        ui.text(`Day ${count}`, 20, "bold", { contentTransition: "numericText", accentable: true }),
      ),
      wateredToday(ctx)
        ? ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo" })
        : ui.iconButton("water", { icon: "drop", label: "Water the plant" }),
    ),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 16 },
    plant(122, ctx.state.count, thirsty(ctx)),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      top(ctx),
      ui.space(8),
      waterButtons(ctx, false),
    ),
  );
}

function renderLarge(ctx) {
  const count = ctx.state.count;
  if (ctx.family === "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      top(ctx),
      ui.gap(8),
      plant(200, count, thirsty(ctx)),
      ui.space(16),
      growth(count),
      ui.space(16),
      history(ctx),
      ui.space(16),
      waterButtons(ctx, true),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 12 }, top(ctx), plant(160, count, thirsty(ctx))),
    ui.space(16),
    growth(count),
    ui.space(16),
    waterButtons(ctx, true),
  );
}

widget = {
  layout: 2,
  initialState: { count: 0, last: null, previous: null, log: {} },
  refreshMinutes: 720,
  timeline: ctx => midnights(ctx, 3),

  actions: {
    // Once a day.
    water(ctx) {
      const state = ctx.state;
      const day = today(ctx);
      if (state.last === day) return;
      state.previous = state.last;
      state.count += 1;
      state.last = day;
      state.log = Object.fromEntries(
        Object.entries({ ...state.log, [day]: 1 }).filter(([key]) => Number(key) > day - 30),
      );
    },
    // Takes back today's water, for a tap by mistake.
    undo(ctx) {
      const state = ctx.state;
      const day = today(ctx);
      if (state.last !== day) return;
      state.count = Math.max(0, state.count - 1);
      state.last = state.previous;
      state.previous = null;
      const log = { ...state.log };
      delete log[day];
      state.log = log;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },
};
