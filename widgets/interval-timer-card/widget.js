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

// Interval Timer Card: rounds of work and rest as a live timer, with Start, Skip and Reset.

const ROUNDS = 8; // for a Tabata: 8 rounds of 20 seconds work and 10 seconds rest
const WORK = 40; // seconds of work in a round
const REST = 20; // seconds of rest after each round but the last

const ui = designSystem("orange");

const DAY = 86400000;

// The workout as parts, each with where it starts from the beginning.
const PARTS = [];
for (let round = 0; round < ROUNDS; round++) {
  PARTS.push({ kind: "Work", round, length: WORK * 1000 });
  if (round < ROUNDS - 1) PARTS.push({ kind: "Rest", round, length: REST * 1000 });
}
let offset = 0;
for (const part of PARTS) {
  part.begins = offset;
  offset += part.length;
}
const TOTAL = offset;

const minutesAndSeconds = ms => {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const count = (n, word) => `${n} ${n === 1 ? word : `${word}s`}`;

const dayKey = (ms, timeZone) => new Date(ms).toLocaleDateString("en-CA", { timeZone });

// Where the workout stands: idle, running (with the part now) or done.
function phase(ctx) {
  const start = ctx.state.start;
  if (!start) return { stage: "idle" };
  const gone = ctx.now - start;
  if (gone >= TOTAL) return { stage: "done" };
  const index = PARTS.findLastIndex(part => part.begins <= gone);
  const part = PARTS[index];
  const from = start + part.begins;
  return { stage: "run", index, ...part, from, to: from + part.length };
}

// A finished workout counts on the day it ended.
function workoutsOn(ctx, key) {
  const finished =
    phase(ctx).stage === "done" && dayKey(ctx.state.start + TOTAL, ctx.timeZone) === key;
  return (ctx.state.log[key] ?? 0) + (finished ? 1 : 0);
}

// Moves a finished workout into the log and keeps only the last 8 days.
function settle(ctx) {
  const state = ctx.state;
  if (state.start && ctx.now - state.start >= TOTAL) {
    const key = dayKey(state.start + TOTAL, ctx.timeZone);
    state.log[key] = Math.min(999, (state.log[key] ?? 0) + 1);
    state.start = 0;
  }
  const kept = new Set(lastDays(ctx, 8).map(day => day.key));
  state.log = Object.fromEntries(Object.entries(state.log).filter(([key]) => kept.has(key)));
}

function lastDays(ctx, n) {
  return Array.from({ length: n }, (_, index) => {
    const ms = ctx.now - (n - 1 - index) * DAY;
    return { key: dayKey(ms, ctx.timeZone), ms };
  });
}

const title = p => (p.stage === "run" ? p.kind : p.stage === "done" ? "Done" : "Ready");
const status = (ctx, p) => {
  if (p.stage === "run") return `Round ${p.round + 1} of ${ROUNDS}`;
  if (p.stage === "done")
    return `${count(workoutsOn(ctx, dayKey(ctx.now, ctx.timeZone)), "workout")} today`;
  return `${ROUNDS} rounds, ${minutesAndSeconds(TOTAL)}`;
};
const working = p => p.kind === "Work";

const clock = (p, size) =>
  p.stage === "run"
    ? ui.timer(p.to, { start: p.from, size })
    : ui.text(minutesAndSeconds(p.stage === "done" ? TOTAL : WORK * 1000), size, "bold", {
        color: p.stage === "done" ? ui.accent.text : palette.label,
        ...plain,
      });

// The part now as a bar the iPhone fills on its own.
const partBar = p =>
  ZStack(
    { height: 8, ...fullWidth },
    p.stage === "run"
      ? Progress({ timerInterval: [p.from, p.to], tint: ui.accent.fill })
      : Progress({ value: p.stage === "done" ? 1 : 0, total: 1, tint: ui.accent.fill }),
  );

// One capsule a round: done in full colour, the round now dimmed, the rest as the track.
function roundCapsules(p, height) {
  const done = p.stage === "done" ? ROUNDS : p.stage === "run" ? p.round : 0;
  return HStack(
    { spacing: 4, label: `${done} of ${ROUNDS} rounds done`, ...fullWidth },
    Array.from({ length: ROUNDS }, (_, round) => {
      const now = p.stage === "run" && round === p.round;
      return Capsule({
        fill: round < done || now ? ui.accent.fill : ui.track,
        opacity: now ? 0.45 : 1,
        height,
        maxWidth: "infinity",
        accentable: round < done,
      });
    }),
  );
}

function controls(p, withTitle) {
  const running = p.stage === "run";
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("reset", {
      icon: "arrow-counter-clockwise",
      label: "Reset",
      enabled: p.stage !== "idle",
    }),
    ui.primaryButton(running ? "skip" : "start", {
      icon: running ? "skip-forward" : "play",
      title: withTitle ? (running ? "Skip" : p.stage === "done" ? "Again" : "Start") : undefined,
      label: running ? "Skip" : "Start",
    }),
  );
}

// The plan as three panels; the part now is in the accent.
const plan = p =>
  HStack(
    { spacing: 8, ...fullWidth },
    [
      ["Work", WORK * 1000, p.kind === "Work"],
      ["Rest", REST * 1000, p.kind === "Rest"],
      ["In all", TOTAL, p.stage === "done"],
    ].map(([name, length, now]) =>
      ui.panel(
        now ? { background: { color: ui.accent.fill, opacity: 0.18 } } : {},
        ui.text(name, fontSize.body, "semibold", { color: now ? ui.accent.text : palette.label }),
        ui.secondary(minutesAndSeconds(length), fontSize.caption),
      ),
    ),
  );

const TIPS = [
  "Go hard while it says Work",
  "Breathe and shake out on Rest",
  "Skip jumps to the next part",
  "Reset ends the workout early",
];

function week(ctx, height) {
  const days = lastDays(ctx, 7);
  const values = days.map(day => workoutsOn(ctx, day.key));
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) {
    return VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.text("How it works", fontSize.title, "semibold"),
      TIPS.slice(0, 3).map((tip, index) => ui.row(tip, { lead: ui.letter(index + 1), height: 36 })),
    );
  }
  const weekday = width => day =>
    new Date(day.ms).toLocaleDateString(ctx.locale, { weekday: width, timeZone: ctx.timeZone });
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 7 days", fontSize.title, "semibold"),
      ui.space(),
      ui.secondary(count(total, "workout")),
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

function renderSmall(p) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.text(p.stage === "idle" ? count(ROUNDS, "round") : title(p), fontSize.title, "semibold", {
        color: working(p) ? ui.accent.text : palette.label,
      }),
      p.stage === "run" ? ui.secondary(`${p.round + 1} of ${ROUNDS}`, fontSize.title, plain) : null,
      ui.space(),
    ),
    clock(p, fontSize.hero),
    ui.gap(6),
    roundCapsules(p, 6),
    ui.space(8),
    controls(p, false),
  );
}

function renderMedium(ctx, p) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 12, align: "bottom", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(status(ctx, p)),
        ui.text(title(p), fontSize.number, "bold", {
          color: working(p) ? ui.accent.text : palette.label,
        }),
      ),
      clock(p, fontSize.hero),
    ),
    ui.gap(8),
    partBar(p),
    ui.space(12),
    controls(p, true),
  );
}

function renderLarge(ctx, p) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.secondary(status(ctx, p), fontSize.body, fullWidth),
    ui.text(title(p), fontSize.number, "bold", {
      color: working(p) ? ui.accent.text : palette.label,
      ...fullWidth,
    }),
    HStack({ ...fullWidth }, clock(p, 48)),
    ui.gap(8),
    partBar(p),
    ui.space(12),
    roundCapsules(p, 12),
    ui.space(12),
    plan(p),
    extraLarge ? [ui.space(16), week(ctx, 80)] : null,
    ui.space(12),
    controls(p, true),
  );
}

widget = {
  layout: 2,
  initialState: { start: 0, log: {} },
  refreshMinutes: 720,

  actions: {
    start(ctx) {
      settle(ctx);
      ctx.state.start = ctx.now;
    },
    // Skip starts the next part now. After the last part the workout is done.
    skip(ctx) {
      settle(ctx);
      const p = phase(ctx);
      if (p.stage !== "run") return;
      const next = PARTS[p.index + 1];
      ctx.state.start = ctx.now - (next ? next.begins : TOTAL);
    },
    reset(ctx) {
      settle(ctx);
      ctx.state.start = 0;
    },
  },

  // Draw at the start of each part, at the end and five minutes after, and at each midnight.
  timeline(ctx) {
    const start = ctx.state.start;
    const parts = start
      ? [...PARTS.map(part => start + part.begins), start + TOTAL, start + TOTAL + 300000]
      : [];
    const midnights = [1, 2, 3].map(days => {
      const date = new Date(ctx.now);
      return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime() + 1000;
    });
    return [...parts, ...midnights]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 40)
      .map(at => ({ at, state: {} }));
  },

  relevantNow: ctx => ctx.state.start > 0 && ctx.now < ctx.state.start + TOTAL + 300000,

  render(ctx) {
    const p = phase(ctx);
    if (ctx.family === "small") return renderSmall(p);
    if (ctx.family === "medium") return renderMedium(ctx, p);
    return renderLarge(ctx, p);
  },

  lockScreen: {
    circular: ctx => {
      const p = phase(ctx);
      if (p.stage === "run") {
        return VStack(
          { spacing: 0 },
          Text(p.kind, { font: 13, lineLimit: 1 }),
          Text(
            { timerInterval: [p.from, p.to], countsDown: true },
            { font: 15, weight: "semibold", ...plain },
          ),
        );
      }
      return Gauge({
        value: p.stage === "done" ? ROUNDS : 0,
        max: ROUNDS,
        valueLabel: p.stage === "done" ? "Done" : String(ROUNDS),
        label: "Rounds",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const p = phase(ctx);
      const running = p.stage === "run";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("timer", { font: 14 }),
          Text("Intervals", { font: 15, weight: "semibold" }),
        ),
        running
          ? HStack(
              { spacing: 4 },
              Text(p.kind, { font: 15 }),
              Text({ timerInterval: [p.from, p.to], countsDown: true }, { font: 15, ...plain }),
            )
          : Text(
              p.stage === "done" ? "Workout done" : `${ROUNDS} rounds, ${WORK}s on ${REST}s off`,
              {
                font: 15,
                lineLimit: 1,
              },
            ),
        Text(status(ctx, p), { font: 15, lineLimit: 1 }),
      );
    },
    inline: ctx => {
      const p = phase(ctx);
      if (p.stage !== "run")
        return Text(`Intervals: ${workoutsOn(ctx, dayKey(ctx.now, ctx.timeZone))} today`);
      return HStack(
        Text(`${p.kind} ${p.round + 1} of ${ROUNDS} `),
        Text({ timerInterval: [p.from, p.to], countsDown: true }),
      );
    },
  },

  control: ctx =>
    phase(ctx).stage === "run"
      ? { title: "Skip", value: "Next part", icon: "arrow-right", action: "skip" }
      : { title: "Start", value: `${ROUNDS} rounds`, icon: "play", action: "start" },
};
