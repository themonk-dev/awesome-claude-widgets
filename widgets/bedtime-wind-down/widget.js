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

// Bedtime Wind-down: a countdown to bedtime, a bar that empties through the wind-down hour,
// and a short checklist to tick. The list starts fresh at noon.

const BEDTIME = "22:30"; // 24 hour clock
const WIND_DOWN = 60; // minutes before bedtime
const STEPS = [
  { name: "Screens off", icon: "device-mobile-slash" },
  { name: "Teeth", icon: "tooth" },
  { name: "Read", icon: "book-open" },
  { name: "Lights out", icon: "lightbulb" },
];
const NIGHTS_KEPT = 30;
const MINUTE = 60000;
const HOUR = 3600000;

const ui = designSystem("purple");
const NAMES = STEPS.map(step => step.name);

// Wall clock parts of a moment in a time zone.
function wallClock(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(ms);
  const out = {};
  for (const part of parts) if (part.type !== "literal") out[part.type] = Number(part.value);
  return out;
}

// The moment the clock in `timeZone` reads `minutes` past midnight on a given day.
function momentAt(timeZone, { year, month, day }, minutes) {
  const guess = Date.UTC(year, month - 1, day, 0, minutes);
  const seen = wallClock(guess, timeZone);
  const offset = Date.UTC(seen.year, seen.month - 1, seen.day, seen.hour, seen.minute) - guess;
  return guess - offset;
}

const addDays = ({ year, month, day }, count) => {
  const date = new Date(Date.UTC(year, month - 1, day + count));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
};
const dayKey = ({ year, month, day }) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const bedMinutes = () => {
  const [hours, minutes] = BEDTIME.split(":").map(Number);
  return hours * 60 + minutes;
};

// A night runs from noon to noon, so a late night still counts as the night before.
const nightOf = ctx => wallClock(ctx.now - 12 * HOUR, ctx.timeZone);

const timeText = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    timeZone: ctx.timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
  }).format(ms);

function tonight(ctx) {
  const night = nightOf(ctx);
  const ticks = ctx.state.log[dayKey(night)] ?? {};
  const open = NAMES.filter(name => !ticks[name]);
  const bedDay = bedMinutes() < 12 * 60 ? addDays(night, 1) : night;
  const bed = momentAt(ctx.timeZone, bedDay, bedMinutes());
  const left = bed - ctx.now;
  let phase = "early";
  if (left <= 0) phase = "late";
  else if (left <= WIND_DOWN * MINUTE) phase = "wind";
  return { night, ticks, open, done: NAMES.length - open.length, bed, left, phase };
}

// The countdown runs in the wind-down hour and the hour after bedtime; else it shows the time.
const counting = view => view.phase === "wind" || (view.phase === "late" && view.left > -HOUR);

function heroLabel(view) {
  if (view.phase === "wind") return "Bedtime in";
  if (view.phase === "late") return counting(view) ? "Past bedtime by" : "Bedtime was";
  return "Bedtime";
}

function statusLine(ctx, view) {
  if (view.open.length === 0) return "All set for bed";
  if (view.phase === "late") return "Past bedtime";
  if (view.phase === "wind") return "Wind down now";
  return `Wind-down at ${timeText(ctx, view.bed - WIND_DOWN * MINUTE)}`;
}

const heroValue = (ctx, view, size) =>
  counting(view)
    ? ui.timer(view.bed, { size })
    : ui.text(timeText(ctx, view.bed), size, "bold", {
        contentTransition: "numericText",
        minScale: 0.75,
        accentable: true,
      });

// Full before wind-down, empty at bedtime.
const dimmer = view =>
  ui.bar(view.phase === "early" ? 1 : Math.max(0, view.left / (WIND_DOWN * MINUTE)));

const tick = (done, name) =>
  Icon(done ? "check-circle" : "circle", {
    font: 20,
    style: done ? "fill" : "regular",
    color: done ? ui.accent.text : palette.tertiaryLabel,
    label: `${done ? "Done" : "Not done"}, ${name}`,
  });

const stepName = (name, done) =>
  ui.text(name, fontSize.body, done ? "regular" : "semibold", {
    color: done ? palette.secondaryLabel : palette.label,
    ...fullWidth,
  });

const gridCell = (view, name) =>
  Button(
    { action: "toggle", args: { name } },
    HStack(
      { spacing: 8, height: 32, ...fullWidth },
      tick(Boolean(view.ticks[name]), name),
      stepName(name, Boolean(view.ticks[name])),
    ),
  );

function stepRow(ctx, view, step, height) {
  const at = view.ticks[step.name];
  return Button(
    { action: "toggle", args: { name: step.name } },
    HStack(
      { spacing: 12, height, ...fullWidth },
      ui.badge(step.icon, step.name, { done: Boolean(at) }),
      stepName(step.name, Boolean(at)),
      at
        ? ui.text(timeText(ctx, at), fontSize.body, "regular", { color: ui.accent.text, ...plain })
        : ui.tertiary("To do", fontSize.body, plain),
      tick(Boolean(at), step.name),
    ),
  );
}

const startOver = view =>
  ui.iconButton("reset", {
    icon: "arrow-counter-clockwise",
    label: "Start over",
    enabled: view.done > 0,
  });

const top = (ctx, view) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(heroLabel(view)),
    heroValue(ctx, view, fontSize.hero),
    ui.text(statusLine(ctx, view), fontSize.body, "semibold", {
      color: view.open.length ? palette.secondaryLabel : ui.accent.text,
      padding: { top: 2 },
    }),
  );

function lastNights(ctx, view, height) {
  const nights = Array.from({ length: 7 }, (_, index) => addDays(view.night, index - 6));
  const weekday = width => night =>
    new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(
      Date.UTC(night.year, night.month - 1, night.day),
    );
  const doneOn = night => Object.keys(ctx.state.log[dayKey(night)] ?? {}).length;
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Last 7 nights", fontSize.title, "semibold", fullWidth),
    ui.columns(nights.map(doneOn), {
      max: NAMES.length,
      height,
      current: 6,
      labels: nights.map(weekday("narrow")),
      names: nights.map(weekday("long")),
    }),
  );
}

function renderSmall(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(heroLabel(view), fontSize.caption),
    heroValue(ctx, view, fontSize.number),
    ui.gap(6),
    dimmer(view),
    ui.gap(8),
    ui.text(
      view.open.length ? `Next: ${view.open[0]}` : "All set for bed",
      fontSize.caption,
      "semibold",
      {
        color: view.open.length ? palette.label : ui.accent.text,
        ...fullWidth,
      },
    ),
    ui.space(6),
    view.open.length
      ? ui.primaryButton("next", { icon: "check", title: "Done", label: `Done, ${view.open[0]}` })
      : ui.primaryButton("reset", {
          icon: "arrow-counter-clockwise",
          title: "Reset",
          label: "Start over",
        }),
  );
}

function renderMedium(ctx, view) {
  const cells = NAMES.map(name => gridCell(view, name));
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      heroValue(ctx, view, fontSize.number),
      ui.secondary(
        counting(view) ? (view.phase === "late" ? "past bedtime" : "to bed") : "bedtime",
        fontSize.body,
        fullWidth,
      ),
      startOver(view),
    ),
    ui.gap(6),
    dimmer(view),
    ui.space(6),
    Grid(
      { hSpacing: 8, vSpacing: 2, ...fullWidth },
      GridRow(cells[0], cells[1]),
      GridRow(cells[2], cells[3]),
    ),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 130 - 28 - (extraLarge ? 170 : 0);
  const rowHeight = Math.min(52, Math.max(36, Math.floor(room / STEPS.length)));
  const left = view.open.length;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 8, align: "top", ...fullWidth }, top(ctx, view), startOver(view)),
    ui.gap(12),
    dimmer(view),
    ui.gap(16),
    ui.header(
      left ? `${left} ${left === 1 ? "step" : "steps"} left` : `All ${NAMES.length} steps done`,
      {
        icon: "moon",
      },
    ),
    ui.gap(4),
    STEPS.map(step => stepRow(ctx, view, step, rowHeight)),
    extraLarge ? [ui.space(16), lastNights(ctx, view, 80)] : ui.space(0),
  );
}

widget = {
  layout: 2,
  // Night ("YYYY-MM-DD") to { step name: when it was ticked }.
  initialState: { log: {} },
  refreshMinutes: 120,

  // Redraw every 10 minutes through wind-down, an hour after bedtime and at noon.
  timeline(ctx) {
    const view = tonight(ctx);
    const start = view.bed - WIND_DOWN * MINUTE;
    const times = [];
    for (let at = start; at <= view.bed; at += 10 * MINUTE) times.push(at);
    times.push(view.bed + HOUR, momentAt(ctx.timeZone, addDays(view.night, 1), 12 * 60));
    return times
      .filter(at => at > ctx.now)
      .slice(0, 12)
      .map(at => ({ at: at + 1000, state: {} }));
  },

  actions: {
    toggle(ctx, args) {
      if (!NAMES.includes(args?.name)) return;
      const night = nightOf(ctx);
      const key = dayKey(night);
      const ticks = { ...(ctx.state.log[key] ?? {}) };
      if (ticks[args.name]) delete ticks[args.name];
      else ticks[args.name] = ctx.now;
      const oldest = dayKey(addDays(night, -NIGHTS_KEPT));
      ctx.state.log = Object.fromEntries(
        Object.entries(ctx.state.log).filter(([day]) => day >= oldest),
      );
      ctx.state.log[key] = ticks;
    },
    next(ctx) {
      const view = tonight(ctx);
      if (view.open.length) widget.actions.toggle(ctx, { name: view.open[0] });
    },
    reset(ctx) {
      ctx.state.log[dayKey(nightOf(ctx))] = {};
    },
  },

  render(ctx) {
    const view = tonight(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("moon", { font: 15, label: "Bedtime" }),
        Text(timeText(ctx, tonight(ctx).bed), { font: 13, weight: "semibold", minScale: 0.6 }),
      ),
    rectangular(ctx) {
      const view = tonight(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("moon", { font: 14 }),
          Text(`Bedtime ${timeText(ctx, view.bed)}`, {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
          }),
        ),
        Text(view.open.length ? `${view.done} of ${NAMES.length} steps done` : "All set for bed", {
          font: 15,
          lineLimit: 1,
        }),
        Progress({ value: view.done, total: NAMES.length }),
      );
    },
    inline: ctx => HStack(Text("Bed"), Text({ date: tonight(ctx).bed, style: "timer" })),
  },
};
