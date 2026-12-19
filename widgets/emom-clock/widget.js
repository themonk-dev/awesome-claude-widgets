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

// EMOM Clock: every minute on the minute. Start, and a new round begins each minute by itself.

const ROUNDS = 10; // 1 to 60 rounds of 1 minute
const MINUTE = 60000;
const DAY = 86400000;
const WORKOUT = ROUNDS * MINUTE;

const ui = designSystem("orange");

// Days since 1970 in the widget's time zone, so the log keys by calendar day.
function dayIndex(ms, timeZone) {
  const parts = {};
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  for (const part of format.formatToParts(ms)) parts[part.type] = Number(part.value);
  return Date.UTC(parts.year, parts.month - 1, parts.day) / DAY;
}

// Time since the last midnight in the zone.
function sinceMidnight(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const parts = {};
  for (const part of format.formatToParts(ms)) parts[part.type] = Number(part.value);
  return ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1000 + (ms % 1000);
}

const minutesAndSeconds = ms => {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const workouts = count => `${count} ${count === 1 ? "workout" : "workouts"}`;

// Where the workout stands: idle, running (round from 0, this minute's start and end) or done.
function phase(ctx) {
  const { start } = ctx.state;
  if (!start) return { kind: "idle" };
  if (ctx.now - start >= WORKOUT) return { kind: "done", end: start + WORKOUT };
  const round = Math.floor((ctx.now - start) / MINUTE);
  return {
    kind: "running",
    round,
    from: start + round * MINUTE,
    to: start + (round + 1) * MINUTE,
  };
}

// Workouts on a day, counting one that finished but isn't in the log yet.
function doneOn(ctx, day) {
  const now = phase(ctx);
  const pending = now.kind === "done" && dayIndex(now.end, ctx.timeZone) === day ? 1 : 0;
  return (ctx.state.log[day] ?? 0) + pending;
}

// Moves a finished workout into the log and keeps only the last week.
function settle(ctx) {
  const { state } = ctx;
  const now = phase(ctx);
  if (now.kind === "done") {
    const day = dayIndex(now.end, ctx.timeZone);
    state.log[day] = Math.min(99, (state.log[day] ?? 0) + 1);
    state.start = 0;
  }
  const today = dayIndex(ctx.now, ctx.timeZone);
  state.log = Object.fromEntries(Object.entries(state.log).filter(([day]) => day > today - 8));
}

function statusLine(now) {
  if (now.kind === "running") return `Round ${now.round + 1} of ${ROUNDS}`;
  if (now.kind === "done") return `All ${ROUNDS} rounds done`;
  return `${ROUNDS} rounds of 1 minute`;
}

// The live countdown while it runs; otherwise a minute, or the whole workout once done.
function clock(now, size) {
  if (now.kind === "running") return ui.timer(now.to, { start: now.from, size });
  const value = minutesAndSeconds(now.kind === "done" ? WORKOUT : MINUTE);
  return ui.text(value, size, "bold", { ...plain, accentable: true });
}

const minuteBar = now =>
  now.kind === "running"
    ? Progress({ timerInterval: [now.from, now.to], tint: ui.accent.fill })
    : ui.bar(now.kind === "done" ? 1 : 0);

// One capsule per round: done in full, this one at half, the rest as the track.
function roundMarks(now, height) {
  const done = now.kind === "done" ? ROUNDS : now.kind === "running" ? now.round : 0;
  return HStack(
    { spacing: ROUNDS > 20 ? 2 : 4, label: `${done} of ${ROUNDS} rounds done` },
    Array.from({ length: ROUNDS }, (_, index) => {
      const current = now.kind === "running" && index === now.round;
      return Capsule({
        fill: index < done || current ? ui.accent.fill : ui.track,
        opacity: current ? 0.45 : 1,
        height,
        maxWidth: "infinity",
        accentable: index < done,
      });
    }),
  );
}

function goButton(now, withTitle) {
  if (now.kind === "running") {
    return ui.primaryButton("stop", {
      icon: "stop",
      title: withTitle ? "Stop" : null,
      label: "Stop",
    });
  }
  const again = now.kind === "done";
  return ui.primaryButton("start", {
    icon: again ? "arrow-counter-clockwise" : "play",
    title: withTitle ? (again ? "Again" : "Start") : null,
    label: again ? "Start again" : "Start",
  });
}

const planTile = (name, value) =>
  ui.panel(
    { spacing: 2 },
    ui.text(name, fontSize.body, "semibold"),
    ui.secondary(value, fontSize.caption),
  );

const plan = () =>
  HStack(
    { spacing: 8, ...fullWidth },
    planTile("Rounds", String(ROUNDS)),
    planTile("Each", "1:00"),
    planTile("In all", minutesAndSeconds(WORKOUT)),
  );

function week(ctx, height) {
  const today = dayIndex(ctx.now, ctx.timeZone);
  const days = Array.from({ length: 7 }, (_, index) => today - 6 + index);
  const values = days.map(day => doneOn(ctx, day));
  const weekday = style => day =>
    new Date(day * DAY).toLocaleDateString(ctx.locale, { weekday: style, timeZone: "UTC" });
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 7 days", fontSize.title, "semibold", fullWidth),
      ui.secondary(workouts(values.reduce((sum, value) => sum + value, 0)), fontSize.body, plain),
    ),
    ui.columns(values, {
      max: Math.max(2, ...values),
      height,
      current: 6,
      labels: days.map(weekday("narrow")),
      names: days.map(weekday("long")),
    }),
  );
}

function renderSmall(now) {
  let short = `${ROUNDS} min`;
  if (now.kind === "running") short = `${now.round + 1} of ${ROUNDS}`;
  if (now.kind === "done") short = "Done";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.text("EMOM", fontSize.title, "semibold"),
      ui.secondary(short, fontSize.title, plain),
      ui.space(),
    ),
    clock(now, fontSize.hero),
    ui.gap(6),
    roundMarks(now, 6),
    ui.space(8),
    goButton(now, false),
  );
}

function renderMedium(now) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 12, align: "bottom", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary("EMOM"),
        ui.text(statusLine(now), fontSize.title, "semibold", { minScale: 0.8 }),
      ),
      clock(now, 44),
    ),
    ui.gap(8),
    minuteBar(now),
    ui.space(8),
    goButton(now, true),
  );
}

function renderLarge(ctx, now) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.secondary("Every minute on the minute", fontSize.body, fullWidth),
    ui.gap(2),
    ui.text(statusLine(now), fontSize.number, "bold", { minScale: 0.8, ...fullWidth }),
    HStack({ ...fullWidth }, clock(now, 48)),
    ui.gap(8),
    minuteBar(now),
    ui.space(16),
    roundMarks(now, 12),
    ui.space(16),
    plan(),
    extraLarge ? [ui.space(16), week(ctx, 96)] : null,
    ui.space(16),
    goButton(now, true),
  );
}

const countdown = now => Text({ timerInterval: [now.from, now.to], countsDown: true }, plain);

widget = {
  layout: 2,
  initialState: { start: 0, log: {} },
  refreshMinutes: 720,

  actions: {
    start(ctx) {
      settle(ctx);
      ctx.state.start = ctx.now;
    },
    stop(ctx) {
      settle(ctx);
      ctx.state.start = 0;
    },
  },

  // Redraw at each new round, at the end, 5 minutes later, and at the next midnights.
  timeline(ctx) {
    const { start } = ctx.state;
    const marks = start
      ? [
          ...Array.from({ length: ROUNDS }, (_, index) => start + (index + 1) * MINUTE),
          start + WORKOUT + 5 * MINUTE,
        ]
      : [];
    const midnight = ctx.now - sinceMidnight(ctx.now, ctx.timeZone);
    const midnights = [1, 2, 3].map(days => midnight + days * DAY + 1000);
    return [...marks, ...midnights]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 60)
      .map(at => ({ at, state: {} }));
  },

  relevantNow: ctx => ctx.state.start > 0 && ctx.now < ctx.state.start + WORKOUT + 5 * MINUTE,

  render(ctx) {
    const now = phase(ctx);
    if (ctx.family === "small") return renderSmall(now);
    if (ctx.family === "medium") return renderMedium(now);
    return renderLarge(ctx, now);
  },

  lockScreen: {
    circular(ctx) {
      const now = phase(ctx);
      if (now.kind === "running") {
        return VStack(
          { spacing: 0 },
          Text(`R${now.round + 1}`, { font: 13, lineLimit: 1 }),
          Text(
            { timerInterval: [now.from, now.to], countsDown: true },
            {
              font: 15,
              weight: "semibold",
              lineLimit: 1,
              minScale: 0.6,
              ...plain,
            },
          ),
        );
      }
      const done = now.kind === "done";
      return Gauge({
        value: done ? ROUNDS : 0,
        max: ROUNDS,
        valueLabel: done ? "Done" : String(ROUNDS),
        label: "Rounds",
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      const now = phase(ctx);
      const today = workouts(doneOn(ctx, dayIndex(ctx.now, ctx.timeZone)));
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("timer", { font: 14 }),
          Text("EMOM", { font: 15, weight: "semibold" }),
        ),
        now.kind === "running"
          ? countdown(now)
          : Text(now.kind === "done" ? "Workout done" : `${ROUNDS} rounds, 1 min each`, {
              font: 15,
              lineLimit: 1,
            }),
        Text(now.kind === "running" ? statusLine(now) : `${today} today`, {
          font: 15,
          lineLimit: 1,
          color: "secondary",
        }),
      );
    },
    inline(ctx) {
      const now = phase(ctx);
      if (now.kind !== "running") return Text(`EMOM, ${ROUNDS} rounds`);
      return HStack(Text(`EMOM ${now.round + 1} of ${ROUNDS} `), countdown(now));
    },
  },

  control(ctx) {
    if (phase(ctx).kind === "running") {
      return { title: "Stop EMOM", value: "Running", icon: "stop", action: "stop" };
    }
    return { title: "Start EMOM", value: `${ROUNDS} rounds`, icon: "play", action: "start" };
  },
};
