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

// Pomodoro Focus: a focus timer that runs live once started, and today's sessions.

const FOCUS = 25; // minutes in a focus session
const BREAK = 5; // minutes of the short break suggested after a session
const SET = 4; // sessions in a set; after a set, take a longer break
const MINUTE = 60000;
const DAY = 86400000;
const LENGTH = FOCUS * MINUTE;

const ui = designSystem("red");

const dayKey = (ms, timeZone) => new Date(ms).toLocaleDateString("en-CA", { timeZone });

const clockTime = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    timeZone: ctx.timeZone,
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
  });

const minutesSeconds = ms => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

// running, paused, done (the timer ran out and nothing was tapped since) or idle.
function phaseOf(ctx) {
  const { end, left } = ctx.state;
  if (end > ctx.now) return "running";
  if (end) return "done";
  return left > 0 ? "paused" : "idle";
}

// Finished sessions by their end times. A timer that ran out counts before the next tap logs it.
const finished = ctx => {
  const { end, log } = ctx.state;
  return end && end <= ctx.now ? [...log, end] : log;
};
const sessionsOn = (ctx, ms) =>
  finished(ctx).filter(at => dayKey(at, ctx.timeZone) === dayKey(ms, ctx.timeZone));
const todayCount = ctx => sessionsOn(ctx, ctx.now).length;
const sessions = count => (count === 1 ? "1 session" : `${count} sessions`);

// Before each tap: log a session that ran out, and keep only the last 8 days.
function settle(ctx) {
  const state = ctx.state;
  if (state.end && state.end <= ctx.now) {
    state.log = [...state.log, state.end];
    state.end = 0;
  }
  state.log = state.log.filter(at => at > ctx.now - 8 * DAY);
}

const statusLine = ctx =>
  ({
    running: `Focus until ${clockTime(ctx, ctx.state.end)}`,
    paused: "Paused",
    done: `Session done, take ${BREAK} min`,
    idle: "Ready to focus",
  })[phaseOf(ctx)];

// The time left: live while running, still otherwise.
function timeLeft(ctx, size) {
  const phase = phaseOf(ctx);
  if (phase === "running") return ui.timer(ctx.state.end, { start: ctx.now, size });
  const still = { paused: minutesSeconds(ctx.state.left), done: "0:00", idle: `${FOCUS}:00` }[
    phase
  ];
  return ui.text(still, size, "bold", {
    color: ui.accent.text,
    accentable: true,
    minScale: 0.8,
    ...plain,
  });
}

// A bar that fills as the session runs; the iPhone moves it on its own while running.
function progressBar(ctx) {
  const phase = phaseOf(ctx);
  if (phase === "running") {
    return Progress({
      timerInterval: [ctx.state.end - LENGTH, ctx.state.end],
      tint: ui.accent.fill,
    });
  }
  const done = { paused: LENGTH - ctx.state.left, done: LENGTH, idle: 0 }[phase];
  return ui.bar(done / LENGTH);
}

function buttons(ctx, words) {
  const phase = phaseOf(ctx);
  const running = phase === "running";
  let title = "Start";
  if (running) title = "Pause";
  else if (phase === "paused") title = "Resume";
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("reset", {
      icon: "arrow-counter-clockwise",
      label: "Reset",
      enabled: phase !== "idle",
    }),
    ui.primaryButton(running ? "pause" : "start", {
      icon: running ? "pause" : "play",
      title: words ? title : null,
      label: title,
    }),
  );
}

// A filled dot for each session done today, an outlined one for each left in the set.
const sessionDots = (count, size) =>
  HStack(
    { spacing: 8, label: `${count} of ${SET} sessions today` },
    Array.from({ length: Math.max(SET, count) }, (_, index) =>
      index < count
        ? Circle({ fill: ui.accent.fill, width: size, height: size, accentable: true })
        : Circle({ stroke: ui.track, lineWidth: 2, width: size - 2, height: size - 2 }),
    ),
  );

const todayBlock = ctx =>
  HStack(
    { spacing: 12, ...fullWidth },
    ui.hero("Today", sessions(todayCount(ctx))),
    sessionDots(todayCount(ctx), 12),
  );

const timerBlock = (ctx, size) =>
  VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.secondary(statusLine(ctx), fontSize.body, { minScale: 0.85 }),
    timeLeft(ctx, size),
    ui.gap(4),
    progressBar(ctx),
  );

// The last 7 days as columns of sessions, today in full colour.
function week(ctx) {
  const days = Array.from({ length: 7 }, (_, index) => ctx.now - (6 - index) * DAY);
  const counts = days.map(ms => sessionsOn(ctx, ms).length);
  const weekday = width => ms =>
    new Date(ms).toLocaleDateString(ctx.locale, { timeZone: ctx.timeZone, weekday: width });
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.secondary("Last 7 days"),
    ui.columns(counts, {
      max: Math.max(SET, ...counts),
      height: 36,
      current: 6,
      labels: days.map(weekday("narrow")),
      names: days.map(weekday("long")),
    }),
  );
}

const HOW = [
  `Tap Start for ${FOCUS} minutes of focus`,
  `Take a ${BREAK} minute break after`,
  `After ${SET} sessions, rest longer`,
];

// Today's sessions with their times, or how it works on a day with none.
function sessionList(ctx, room) {
  const done = sessionsOn(ctx, ctx.now);
  if (done.length === 0) {
    return VStack(
      { align: "leading", spacing: 0, ...fullWidth },
      ui.header("How it works"),
      HOW.map((step, index) => ui.row(step, { lead: ui.letter(index + 1), height: 40 })),
    );
  }
  return VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.header("Today's sessions"),
    [...done]
      .reverse()
      .slice(0, ui.rowsThatFit(room - 20, 44))
      .map((at, index) =>
        ui.row(`Session ${done.length - index}`, {
          detail: `${clockTime(ctx, at - LENGTH)} to ${clockTime(ctx, at)}`,
          value: `${FOCUS} min`,
        }),
      ),
  );
}

function renderSmall(ctx) {
  const running = phaseOf(ctx) === "running";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(
      running ? `Until ${clockTime(ctx, ctx.state.end)}` : `${todayCount(ctx)} done today`,
      fontSize.body,
      {
        minScale: 0.85,
      },
    ),
    timeLeft(ctx, fontSize.hero),
    ui.gap(6),
    progressBar(ctx),
    ui.space(8),
    buttons(ctx, false),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 20 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      timerBlock(ctx, fontSize.hero),
      ui.space(6),
      buttons(ctx, true),
    ),
    VStack(
      { align: "leading", spacing: 4, width: 84 },
      ui.secondary("Today"),
      ui.text(todayCount(ctx), fontSize.hero, "bold", { contentTransition: "numericText" }),
      ui.gap(4),
      sessionDots(todayCount(ctx), 10),
    ),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    timerBlock(ctx, 44),
    ui.space(12),
    todayBlock(ctx),
    ui.space(12),
    week(ctx),
    ui.space(16),
    buttons(ctx, true),
    extraLarge ? [ui.gap(16), sessionList(ctx, ctx.height - 40 - 360)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { end: 0, left: 0, log: [] },
  refreshMinutes: 720,

  actions: {
    start(ctx) {
      settle(ctx);
      const state = ctx.state;
      if (state.end > ctx.now) return;
      state.end = ctx.now + (state.left > 0 ? state.left : LENGTH);
      state.left = 0;
    },
    pause(ctx) {
      settle(ctx);
      const state = ctx.state;
      if (state.end > ctx.now) {
        state.left = state.end - ctx.now;
        state.end = 0;
      }
    },
    reset(ctx) {
      settle(ctx);
      ctx.state.end = 0;
      ctx.state.left = 0;
    },
  },

  // Draw again when the session ends, when the break is over, and at the next midnights.
  timeline(ctx) {
    const { end } = ctx.state;
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const part = type => Number(parts.find(item => item.type === type).value);
    const midnight =
      ctx.now -
      (ctx.now % 1000) -
      ((part("hour") * 60 + part("minute")) * 60 + part("second")) * 1000 +
      DAY;
    return [end, end + BREAK * MINUTE, midnight + 1000, midnight + DAY + 1000]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      phaseOf(ctx) === "running"
        ? VStack(
            { spacing: 0 },
            Icon("timer", { font: 14 }),
            Text(
              { timerInterval: [ctx.now, ctx.state.end] },
              { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6, ...plain },
            ),
          )
        : Gauge({
            value: Math.min(todayCount(ctx), SET),
            max: SET,
            valueLabel: String(todayCount(ctx)),
            label: "Focus",
            style: "circularCapacity",
          }),
    rectangular: ctx => {
      const phase = phaseOf(ctx);
      const still = {
        paused: `Paused at ${minutesSeconds(ctx.state.left)}`,
        done: "Session done",
        idle: `${FOCUS} min, ready`,
      }[phase];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("timer", { font: 14, style: "fill" }),
          Text("Focus", { font: 15, weight: "semibold" }),
        ),
        phase === "running"
          ? Text({ timerInterval: [ctx.now, ctx.state.end] }, { font: 15, lineLimit: 1, ...plain })
          : Text(still, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(`${todayCount(ctx)} of ${SET} today`, { font: 15, lineLimit: 1 }),
      );
    },
    inline: ctx =>
      phaseOf(ctx) === "running"
        ? HStack(Text("Focus "), Text({ timerInterval: [ctx.now, ctx.state.end] }))
        : Text(`Focus: ${todayCount(ctx)} today`),
  },

  control: ctx =>
    phaseOf(ctx) === "running"
      ? {
          title: "Pause focus",
          value: `Until ${clockTime(ctx, ctx.state.end)}`,
          icon: "pause",
          action: "pause",
        }
      : {
          title: "Start focus",
          value: phaseOf(ctx) === "paused" ? "Paused" : `${FOCUS} min`,
          icon: "play",
          action: "start",
        },
};
