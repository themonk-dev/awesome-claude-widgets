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

// Box Breathing Guide: Start runs rounds of in, hold, out, hold, with a live timer for each step.

// For 4-7-8 breathing: [["Inhale", 4], ["Hold", 7], ["Exhale", 8]].
const STEPS = [
  ["Inhale", 4],
  ["Hold", 4],
  ["Exhale", 4],
  ["Hold", 4],
];
const ROUNDS = 4; // rounds in a session
const SECOND = 1000;
const DAY = 86400000;

const ui = designSystem("teal");

// Where each step starts within a round, and how long a round and a session take.
const STEP_STARTS = STEPS.map((_, index) =>
  STEPS.slice(0, index).reduce((sum, [, seconds]) => sum + seconds * SECOND, 0),
);
const ROUND_MS = STEPS.reduce((sum, [, seconds]) => sum + seconds * SECOND, 0);
const SESSION_MS = ROUNDS * ROUND_MS;
const PATTERN = STEPS.map(([, seconds]) => seconds).join("-");

const TIPS = [
  "Sit tall, shoulders loose",
  "Breathe through your nose",
  "Keep each step even",
  "Stop if you feel dizzy",
];

function dayKey(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ms);
  const part = type => parts.find(item => item.type === type).value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

// The first moment of the next day in the zone, from the time of day now.
function nextMidnight(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const part = type => Number(parts.find(item => item.type === type).value);
  const sinceMidnight = ((part("hour") * 60 + part("minute")) * 60 + part("second")) * SECOND;
  return ms - sinceMidnight - (ms % SECOND) + DAY;
}

const minutesText = ms => {
  const seconds = Math.round(ms / SECOND);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const sessions = count => `${count} ${count === 1 ? "session" : "sessions"}`;

// The session now: idle, running (round, step and the step's start and end) or done.
function phase(ctx) {
  const { start } = ctx.state;
  if (!start) return { kind: "idle" };
  const gone = ctx.now - start;
  if (gone >= SESSION_MS) return { kind: "done" };
  const round = Math.floor(gone / ROUND_MS);
  const within = gone - round * ROUND_MS;
  let step = STEPS.length - 1;
  while (step > 0 && STEP_STARTS[step] > within) step -= 1;
  const from = start + round * ROUND_MS + STEP_STARTS[step];
  return { kind: "run", round, step, from, to: from + STEPS[step][1] * SECOND };
}

// Sessions on a day. A session that ran to the end counts before the next tap logs it.
function sessionsOn(ctx, key) {
  const { start, log } = ctx.state;
  const finished =
    phase(ctx).kind === "done" && dayKey(start + SESSION_MS, ctx.timeZone) === key ? 1 : 0;
  return (log[key] ?? 0) + finished;
}
const sessionsToday = ctx => sessionsOn(ctx, dayKey(ctx.now, ctx.timeZone));

// Logs a finished session and keeps only the last 8 days.
function settle(ctx) {
  const state = ctx.state;
  if (state.start && ctx.now - state.start >= SESSION_MS) {
    const key = dayKey(state.start + SESSION_MS, ctx.timeZone);
    state.log[key] = Math.min(999, (state.log[key] ?? 0) + 1);
  }
  state.start = 0;
  const oldest = dayKey(ctx.now - 7 * DAY, ctx.timeZone);
  state.log = Object.fromEntries(Object.entries(state.log).filter(([key]) => key >= oldest));
}

const stepWord = now => {
  if (now.kind === "run") return STEPS[now.step][0];
  return now.kind === "done" ? "Done" : "Breathe";
};

function statusLine(ctx, now) {
  if (now.kind === "run") return `Round ${now.round + 1} of ${ROUNDS}`;
  if (now.kind === "done") return `${sessions(sessionsToday(ctx))} today`;
  return `${ROUNDS} rounds, ${minutesText(SESSION_MS)}`;
}

// The box: one side per step, traced from the bottom left. Steps done are dimmed, the step now
// is in full colour and the rest show as the track.
const BOX = [["M", 0, 1], ["L", 0, 0], ["L", 1, 0], ["L", 1, 1], ["Z"]];

function box(size, now, center) {
  const lineWidth = Math.max(4, Math.round(size * 0.08));
  const inner = size - lineWidth;
  let doneTo = 0;
  let stepTo = 0;
  if (now.kind === "run") {
    doneTo = STEP_STARTS[now.step] / ROUND_MS;
    stepTo = doneTo + (STEPS[now.step][1] * SECOND) / ROUND_MS;
  } else if (now.kind === "done") {
    doneTo = 1;
    stepTo = 1;
  }
  const side = (from, to, opacity) =>
    Path({
      d: BOX,
      stroke: ui.accent.fill,
      lineWidth,
      lineCap: "round",
      trim: [from, to],
      opacity,
      width: inner,
      height: inner,
      accentable: true,
    });
  let label = "Breathing box";
  if (now.kind === "run") label = `Step ${now.step + 1} of ${STEPS.length}, ${STEPS[now.step][0]}`;
  if (now.kind === "done") label = "All rounds done";
  return ZStack(
    { width: size, height: size, label },
    Path({ d: BOX, stroke: ui.track, lineWidth, width: inner, height: inner }),
    doneTo > 0 ? side(0, doneTo, now.kind === "run" ? 0.45 : 1) : null,
    stepTo > doneTo ? side(doneTo, stepTo, 1) : null,
    center ?? null,
  );
}

// Seconds left in the step, a check when done, or the session length before it starts.
function timeLeft(now, size) {
  if (now.kind === "run") return ui.timer(now.to, { start: now.from, size });
  if (now.kind === "done") {
    return Icon("check", { font: size, weight: "bold", color: ui.accent.text, label: "Done" });
  }
  return ui.text(minutesText(SESSION_MS), size, "bold", { color: ui.accent.text, ...plain });
}

function goButton(now, titled = true) {
  if (now.kind === "run") {
    return ui.primaryButton("stop", { icon: "stop", title: titled ? "Stop" : null, label: "Stop" });
  }
  const again = now.kind === "done";
  return ui.primaryButton("start", {
    icon: again ? "arrow-counter-clockwise" : "play",
    title: titled ? (again ? "Again" : "Start") : null,
    label: again ? "Again" : "Start",
  });
}

// One capsule per round: done ones full, the one now dimmed, the rest as the track.
function roundBar(now) {
  let done = 0;
  if (now.kind === "done") done = ROUNDS;
  if (now.kind === "run") done = now.round;
  return HStack(
    { spacing: 6, ...fullWidth, label: `${done} of ${ROUNDS} rounds done` },
    Array.from({ length: ROUNDS }, (_, index) => {
      const current = now.kind === "run" && index === now.round;
      return Capsule({
        fill: index < done || current ? ui.accent.fill : ui.track,
        opacity: current ? 0.45 : 1,
        height: 8,
        maxWidth: "infinity",
      });
    }),
  );
}

const word = (now, size) =>
  ui.text(stepWord(now), size, "bold", {
    color: now.kind === "run" ? ui.accent.text : palette.label,
    contentTransition: "numericText",
  });

// The steps as tiles, two to a row; the step now is tinted.
function stepTiles(now) {
  const tile = ([name, seconds], index) => {
    const current = now.kind === "run" && now.step === index;
    return ui.panel(
      {
        spacing: 2,
        height: 56,
        ...(current ? { background: { color: ui.accent.fill, opacity: 0.18 } } : {}),
      },
      ui.text(name, fontSize.body, "semibold", {
        color: current ? ui.accent.text : palette.label,
      }),
      ui.secondary(`${seconds} seconds`, fontSize.caption),
    );
  };
  const rows = [];
  for (let index = 0; index < STEPS.length; index += 2) {
    rows.push(
      HStack(
        { spacing: 8, ...fullWidth },
        tile(STEPS[index], index),
        STEPS[index + 1] ? tile(STEPS[index + 1], index + 1) : ui.space(0),
      ),
    );
  }
  return VStack({ spacing: 8, ...fullWidth }, rows);
}

// The last 7 days as columns, or how it works before the first session.
function week(ctx) {
  const days = Array.from({ length: 7 }, (_, index) => ctx.now - (6 - index) * DAY);
  const counts = days.map(ms => sessionsOn(ctx, dayKey(ms, ctx.timeZone)));
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("How it works"),
      TIPS.slice(0, 3).map((tip, index) => ui.row(tip, { lead: ui.letter(index + 1), height: 40 })),
    );
  }
  const weekday = width => ms =>
    new Date(ms).toLocaleDateString(ctx.locale, { weekday: width, timeZone: ctx.timeZone });
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 7 days", fontSize.title, "semibold"),
      ui.space(4),
      ui.secondary(sessions(total), fontSize.body, plain),
    ),
    ui.columns(counts, {
      max: Math.max(2, ...counts),
      height: 72,
      current: 6,
      labels: days.map(weekday("narrow")),
      names: days.map(weekday("long")),
    }),
  );
}

function renderSmall(ctx, now) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(now.kind === "idle" ? "Box breathing" : statusLine(ctx, now)),
    ui.gap(6),
    HStack(
      { spacing: 8, ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(stepWord(now), fontSize.title, "semibold"),
        timeLeft(now, 20),
      ),
      box(44, now),
    ),
    ui.space(8),
    goButton(now),
  );
}

function renderMedium(ctx, now) {
  return HStack(
    { ...ui.root, spacing: 20 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.secondary(statusLine(ctx, now)),
      ui.gap(2),
      word(now, fontSize.number),
      ui.gap(10),
      roundBar(now),
      ui.space(8),
      goButton(now),
    ),
    box(104, now, timeLeft(now, 20)),
  );
}

function renderLarge(ctx, now) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary("Box breathing"),
        word(now, fontSize.number),
        ui.secondary(statusLine(ctx, now), fontSize.body, { padding: { top: 2 } }),
        ui.gap(10),
        roundBar(now),
      ),
      box(120, now, timeLeft(now, fontSize.number)),
    ),
    ui.space(12),
    stepTiles(now),
    extraLarge ? [ui.space(16), week(ctx)] : null,
    ui.space(12),
    goButton(now),
  );
}

widget = {
  layout: 2,
  initialState: { start: 0, log: {} },
  refreshMinutes: 720,

  // Redraw at each step of a running session and when it ends, then at the next midnights.
  timeline(ctx) {
    const { start } = ctx.state;
    const steps = start
      ? Array.from({ length: ROUNDS }, (_, round) =>
          STEP_STARTS.map(offset => start + round * ROUND_MS + offset),
        ).flat()
      : [];
    const midnight = nextMidnight(ctx.now, ctx.timeZone);
    const midnights = [midnight, midnight + DAY];
    const ahead = [...steps, start ? start + SESSION_MS : 0]
      .filter(at => at > ctx.now)
      .slice(0, 40);
    return [...ahead, ...midnights.filter(at => at > ctx.now)]
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    start(ctx) {
      settle(ctx);
      ctx.state.start = ctx.now;
    },
    stop(ctx) {
      settle(ctx);
    },
  },

  render(ctx) {
    const now = phase(ctx);
    if (ctx.family === "small") return renderSmall(ctx, now);
    if (ctx.family === "medium") return renderMedium(ctx, now);
    return renderLarge(ctx, now);
  },

  lockScreen: {
    circular: ctx => {
      const now = phase(ctx);
      if (now.kind === "run") {
        return VStack(
          { spacing: 0 },
          Text(STEPS[now.step][0], { font: 13, lineLimit: 1, minScale: 0.6 }),
          Text(
            { timerInterval: [now.from, now.to], countsDown: true },
            { font: 15, weight: "semibold", ...plain },
          ),
        );
      }
      return VStack(
        { spacing: 0 },
        Icon("wind", { font: 17, label: "Breathing" }),
        Text(String(sessionsToday(ctx)), { font: 15, weight: "semibold", lineLimit: 1 }),
      );
    },
    rectangular: ctx => {
      const now = phase(ctx);
      let line = Text(`${ROUNDS} rounds of ${PATTERN}`, { font: 15, lineLimit: 1 });
      if (now.kind === "done") line = Text("All rounds done", { font: 15, lineLimit: 1 });
      if (now.kind === "run") {
        line = HStack(
          { spacing: 4 },
          Text(STEPS[now.step][0], { font: 15, lineLimit: 1 }),
          Text({ timerInterval: [now.from, now.to], countsDown: true }, { font: 15, ...plain }),
        );
      }
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("wind", { font: 14 }),
          Text("Box breathing", { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        line,
        Text(`${sessions(sessionsToday(ctx))} today`, { font: 15, lineLimit: 1 }),
      );
    },
    inline: ctx => {
      const now = phase(ctx);
      if (now.kind === "run") return Text(`${STEPS[now.step][0]}, round ${now.round + 1}`);
      return Text(`Breathing: ${sessions(sessionsToday(ctx))} today`);
    },
  },

  control: ctx =>
    phase(ctx).kind === "run"
      ? { title: "Stop", value: "Breathing", icon: "stop", action: "stop" }
      : { title: "Breathe", value: `${ROUNDS} rounds`, icon: "play", action: "start" },
};
