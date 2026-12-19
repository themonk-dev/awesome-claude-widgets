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

// Bin Day Board: which bins go out on the next bin day. Tap a bin to mark it out.

const BIN_DAY = 5; // 0 Sunday to 6 Saturday
// every: 1 for each week, 2 for every other week. from: any date that bin was collected.
const BINS = [
  { name: "Food waste", icon: "bowl-food", every: 1, from: "2026-12-04" },
  { name: "Recycling", icon: "recycle", every: 1, from: "2026-12-04" },
  { name: "Rubbish", icon: "trash", every: 2, from: "2026-12-04" },
  { name: "Garden", icon: "leaf", every: 2, from: "2026-12-11" },
];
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

const dayFromText = text => Date.parse(`${text}T00:00:00Z`) / DAY;
const weekdayOf = dayIndex => (dayIndex + 4) % 7; // 1 Jan 1970 was a Thursday

function binsOn(day) {
  return BINS.filter(bin => {
    const weeks = Math.round((day - dayFromText(bin.from)) / 7);
    return ((weeks % bin.every) + bin.every) % bin.every === 0;
  });
}

// The next bin day, its bins and which of them are out.
function board(ctx) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  const day = today + ((BIN_DAY - weekdayOf(today) + 7) % 7);
  const bins = binsOn(day);
  const outNames = ctx.state.day === day ? ctx.state.out : [];
  const isOut = bin => outNames.includes(bin.name);
  const out = bins.filter(isOut).length;
  return {
    day,
    bins,
    isOut,
    out,
    total: bins.length,
    allOut: out === bins.length,
    away: day - today,
  };
}

function when(ctx, b) {
  if (b.away === 0) return "Today";
  if (b.away === 1) return "Tomorrow";
  return dayName(b.day, ctx.locale, { weekday: "long" });
}

function tally(b) {
  if (b.total === 0) return "No bins";
  if (b.allOut) return "All out";
  if (b.out > 0) return `${b.out} of ${b.total} out`;
  return b.total === 1 ? "1 bin to put out" : `${b.total} bins to put out`;
}

const often = bin =>
  bin.every === 1
    ? "Every week"
    : bin.every === 2
      ? "Every other week"
      : `Every ${bin.every} weeks`;

// A bin as a round toggle: outlined while in, filled in the accent once out.
const binToggle = (bin, out, size) =>
  Button(
    { action: "toggle", args: { name: bin.name } },
    ZStack(
      { width: size, height: size },
      out
        ? Circle({ fill: ui.accent.fill, accentable: true })
        : Circle({ stroke: { color: palette.label, opacity: 0.25 }, lineWidth: 1 }),
      Icon(bin.icon, {
        font: Math.round(size * 0.45),
        weight: "semibold",
        style: out ? "fill" : "regular",
        color: out ? palette.background : palette.label,
        label: `${bin.name}, ${out ? "out" : "not out yet"}`,
      }),
    ),
  );

const outWord = out =>
  ui.text(out ? "Out" : "Put out", fontSize.body, out ? "semibold" : "regular", {
    color: out ? ui.accent.text : palette.secondaryLabel,
    fixedSize: true,
  });

const tiles = b =>
  HStack(
    { spacing: 8, ...fullWidth },
    b.bins.map(bin =>
      VStack(
        { spacing: 6, maxWidth: "infinity" },
        binToggle(bin, b.isOut(bin), 48),
        ui.text(bin.name, fontSize.caption, "semibold", { minScale: 0.8 }),
      ),
    ),
  );

const binRows = (b, height) =>
  VStack(
    { spacing: 0, ...fullWidth },
    b.bins.map(bin =>
      HStack(
        { spacing: 10, height, ...fullWidth },
        binToggle(bin, b.isOut(bin), 36),
        VStack(
          { align: "leading", spacing: 1, ...fullWidth },
          ui.text(bin.name, fontSize.body, "semibold"),
          ui.secondary(often(bin), fontSize.caption),
        ),
        outWord(b.isOut(bin)),
      ),
    ),
  );

const comingUp = (ctx, b, count) =>
  VStack(
    { spacing: 4, ...fullWidth },
    ui.text("Coming up", fontSize.title, "semibold", fullWidth),
    Array.from({ length: count }, (_, index) => b.day + 7 * (index + 1)).map(day =>
      HStack(
        { spacing: 8, height: 32, ...fullWidth },
        ui.text(dayName(day, ctx.locale, { weekday: "short", month: "short", day: "numeric" })),
        ui.space(4),
        ui.secondary(
          binsOn(day)
            .map(bin => bin.name)
            .join(", ") || "No bins",
          fontSize.caption,
        ),
      ),
    ),
  );

function renderSmall(ctx, b) {
  const day = b.away === 0 ? "today" : dayName(b.day, ctx.locale, { weekday: "short" });
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.hero(`Bins out ${day}`, `${b.out} of ${b.total}`),
    ui.space(8),
    HStack(
      { spacing: 6, ...fullWidth },
      b.bins.map(bin => binToggle(bin, b.isOut(bin), 30)),
    ),
  );
}

function renderMedium(ctx, b) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(`Bin day ${b.away < 2 ? when(ctx, b).toLowerCase() : when(ctx, b)}`, {
      icon: "trash",
      trailing: tally(b),
    }),
    ui.space(8),
    tiles(b),
    ui.space(0),
  );
}

function renderLarge(ctx, b) {
  const extraLarge = ctx.family === "extraLarge";
  const next = b.day + 7;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16 },
      ui.hero("Bin day", when(ctx, b), tally(b)),
      ui.ring(
        84,
        b.total ? b.out / b.total : 1,
        ui.icon(b.allOut ? "check-circle" : "trash", 28, b.allOut ? "All out" : "Bins"),
      ),
    ),
    ui.gap(12),
    binRows(b, extraLarge ? 52 : 44),
    ui.space(12),
    extraLarge
      ? comingUp(ctx, b, 5)
      : VStack(
          { align: "leading", spacing: 2, ...fullWidth },
          ui.text(
            `Next, ${dayName(next, ctx.locale, { weekday: "short", month: "short", day: "numeric" })}`,
            fontSize.body,
            "semibold",
          ),
          ui.secondary(
            binsOn(next)
              .map(bin => bin.name)
              .join(", ") || "No bins",
            fontSize.caption,
            fullWidth,
          ),
        ),
  );
}

widget = {
  layout: 2,
  initialState: { day: 0, out: [] },
  refreshMinutes: 720,

  // Redraw after each midnight, so the board moves on the day after bin day.
  timeline: ctx => midnights(ctx, 7),

  actions: {
    toggle(ctx, args) {
      const b = board(ctx);
      if (!b.bins.some(bin => bin.name === args?.name)) return;
      if (ctx.state.day !== b.day) {
        ctx.state.day = b.day;
        ctx.state.out = [];
      }
      const out = ctx.state.out;
      ctx.state.out = out.includes(args.name)
        ? out.filter(name => name !== args.name)
        : [...out, args.name];
    },
  },

  render(ctx) {
    const b = board(ctx);
    if (b.total === 0) return VStack(ui.root, ui.empty("trash", "No bins this week"));
    if (ctx.family === "small") return renderSmall(ctx, b);
    if (ctx.family === "medium") return renderMedium(ctx, b);
    return renderLarge(ctx, b);
  },

  lockScreen: {
    circular: ctx => {
      const b = board(ctx);
      return Gauge({
        value: b.out,
        max: Math.max(1, b.total),
        valueLabel: `${b.out}/${b.total}`,
        label: "Bins",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const b = board(ctx);
      const left = b.bins.filter(bin => !b.isOut(bin)).map(bin => bin.name);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("trash", { font: 14, style: "fill" }),
          Text(`Bins ${when(ctx, b).toLowerCase()}`, {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
          }),
        ),
        Text(left.length ? left.join(", ") : "All out", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: b.out, total: Math.max(1, b.total) }),
      );
    },
    inline: ctx => {
      const b = board(ctx);
      const day = b.away === 0 ? "today" : dayName(b.day, ctx.locale, { weekday: "short" });
      return Text(`Bins ${day}: ${b.out} of ${b.total} out`);
    },
  },
};
