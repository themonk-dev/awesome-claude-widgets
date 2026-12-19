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

// Set and Rep Counter: today's lift, the set you are on and your reps, then a live rest timer.

// Your workout: each lift with its sets and reps per set.
const PLAN = [
  { name: "Squat", sets: 4, reps: 8 },
  { name: "Bench press", sets: 4, reps: 8 },
  { name: "Barbell row", sets: 3, reps: 10 },
  { name: "Overhead press", sets: 3, reps: 10 },
];
const REST = 90; // rest between sets, in seconds

const ui = designSystem("orange");

const ALL_SETS = PLAN.reduce((sum, lift) => sum + lift.sets, 0);
const ALL_REPS = PLAN.reduce((sum, lift) => sum + lift.sets * lift.reps, 0);

const dayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
const fresh = () => ({
  lift: 0,
  done: PLAN.map(() => 0),
  reps: 0,
  total: 0,
  restUntil: 0,
  undo: null,
});
const SAVED = ["lift", "done", "reps", "total", "restUntil"];

// Today's workout; yesterday's starts over.
const today = ctx => (ctx.state.day === dayKey(ctx) ? ctx.state : { ...ctx.state, ...fresh() });

// Before each tap: start a new day if needed and keep what Undo goes back to.
function beginTap(ctx) {
  const state = ctx.state;
  if (state.day !== dayKey(ctx)) Object.assign(state, fresh(), { day: dayKey(ctx) });
  state.undo = Object.fromEntries(
    SAVED.map(key => [key, Array.isArray(state[key]) ? [...state[key]] : state[key]]),
  );
  return state;
}

// Where the workout stands now.
function where(ctx) {
  const state = today(ctx);
  const lift = PLAN[state.lift];
  const setsDone = state.done[state.lift];
  const liftDone = setsDone >= lift.sets;
  return {
    state,
    lift,
    setsDone,
    liftDone,
    all: liftDone && state.lift === PLAN.length - 1,
    resting: state.restUntil > ctx.now,
    totalSets: state.done.reduce((sum, count) => sum + count, 0),
  };
}

function statusLine(now) {
  if (now.all) return "Workout done";
  if (now.liftDone) return `All ${now.lift.sets} sets done`;
  if (now.resting) return `Rest, then set ${now.setsDone + 1} of ${now.lift.sets}`;
  return `Set ${now.setsDone + 1} of ${now.lift.sets}, ${now.lift.reps} reps`;
}

// A dot per set of the lift, filled when done.
const setDots = (now, size) =>
  HStack(
    { spacing: Math.round(size * 0.6), label: `${now.setsDone} of ${now.lift.sets} sets done` },
    Array.from({ length: now.lift.sets }, (_, index) =>
      Circle({
        fill: index < now.setsDone ? ui.accent.fill : ui.track,
        width: size,
        height: size,
        accentable: index < now.setsDone,
      }),
    ),
  );

const restTimer = (now, size) =>
  ui.timer(now.state.restUntil, { start: now.state.restUntil - REST * 1000, size });

function ringCenter(now, size) {
  if (now.resting) return restTimer(now, size > 90 ? 20 : fontSize.body);
  if (now.all || now.liftDone)
    return Icon("check", {
      font: fontSize.number,
      weight: "bold",
      color: ui.accent.text,
      label: "Done",
    });
  return ui.text(now.state.reps, fontSize.number, "bold", {
    contentTransition: "numericText",
    accentable: true,
    label: `${now.state.reps} reps`,
  });
}

const dial = (now, size) =>
  ui.ring(size, now.liftDone ? 1 : now.state.reps / now.lift.reps, ringCenter(now, size));

function mainButton(now, short) {
  if (now.all)
    return ui.primaryButton("again", {
      icon: "arrow-counter-clockwise",
      title: short ? null : "Again",
      label: "Start again",
    });
  if (now.liftDone)
    return ui.primaryButton("next", {
      icon: "arrow-right",
      title: short ? "Next" : "Next lift",
      label: "Next lift",
    });
  return ui.primaryButton("rep", { icon: "plus", title: short ? null : "Rep", label: "Add a rep" });
}

const setButton = now =>
  now.liftDone ? null : ui.iconButton("setDone", { icon: "check", label: "Set done" });

const buttons = (now, { undo = true, short = false } = {}) =>
  HStack(
    { spacing: 8, ...fullWidth },
    undo
      ? ui.iconButton("undo", {
          icon: "arrow-bend-up-left",
          label: "Undo",
          enabled: Boolean(now.state.undo),
        })
      : null,
    setButton(now),
    mainButton(now, short),
  );

const planRows = (now, height) =>
  VStack(
    { spacing: 0, ...fullWidth },
    PLAN.map((lift, index) => {
      const count = now.state.done[index];
      const done = count >= lift.sets;
      const current = index === now.state.lift && !done;
      return ui.row(lift.name, {
        lead: ui.badge(
          done ? "check" : "barbell",
          `${lift.name}, ${done ? "done" : current ? "now" : "to do"}`,
          { done: !current },
        ),
        value:
          current || (count > 0 && !done)
            ? `${count} of ${lift.sets} sets`
            : `${lift.sets} × ${lift.reps}`,
        height,
      });
    }),
  );

const totals = now =>
  VStack(
    { align: "leading", spacing: 10, ...fullWidth },
    ui.text("Today", fontSize.title, "semibold", fullWidth),
    ui.barRow("Sets", `${now.totalSets} of ${ALL_SETS}`, now.totalSets / ALL_SETS),
    ui.barRow("Reps", `${now.state.total} of ${ALL_REPS}`, now.state.total / ALL_REPS),
  );

function heroBlock(now, size) {
  let value = `${now.state.reps} of ${now.lift.reps}`;
  if (now.all) value = "Done";
  else if (now.liftDone) value = `${now.lift.sets} sets`;
  let line = `Reps, set ${now.setsDone + 1} of ${now.lift.sets}`;
  if (now.all) line = `${PLAN.length} lifts today`;
  else if (now.liftDone) line = "All sets done";
  else if (now.resting) line = `Rest, then set ${now.setsDone + 1}`;
  return HStack(
    { spacing: 20, ...fullWidth },
    dial(now, size),
    ui.hero(now.all ? "Workout" : now.lift.name, value, line),
  );
}

function renderSmall(now) {
  let big = now.state.reps;
  if (now.all) big = "Done";
  else if (now.liftDone) big = now.lift.sets;
  let small = `of ${now.lift.reps} reps`;
  if (now.all) small = "workout";
  else if (now.resting) small = "rest";
  else if (now.liftDone) small = "sets done";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.text(now.all ? "Workout" : now.lift.name, fontSize.body, "semibold", {
      minScale: 0.8,
      ...fullWidth,
    }),
    ui.space(4),
    HStack(
      { spacing: 8, ...fullWidth },
      now.resting
        ? restTimer(now, 20)
        : ui.text(big, now.all ? fontSize.number : fontSize.hero, "bold", {
            contentTransition: "numericText",
            accentable: true,
          }),
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.secondary(small, fontSize.caption),
        setDots(now, 8),
      ),
    ),
    ui.space(8),
    buttons(now, { undo: false, short: true }),
  );
}

function renderMedium(now) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      dial(now, 72),
      VStack(
        { align: "leading", spacing: 6, ...fullWidth },
        ui.text(now.all ? "Workout" : now.lift.name, fontSize.title, "semibold"),
        ui.secondary(statusLine(now)),
        setDots(now, 10),
      ),
    ),
    ui.space(8),
    buttons(now),
  );
}

function renderLarge(ctx, now) {
  const extraLarge = ctx.family === "extraLarge";
  const ring = extraLarge ? 132 : 96;
  const room = ctx.height - 40 - ring - 32 - 40 - (extraLarge ? 120 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    heroBlock(now, ring),
    ui.space(16),
    planRows(now, Math.max(36, Math.min(52, Math.floor(room / PLAN.length)))),
    ui.space(16),
    extraLarge ? [totals(now), ui.space(16)] : null,
    buttons(now),
  );
}

widget = {
  layout: 2,
  initialState: { day: "", ...fresh() },
  refreshMinutes: 720,

  // Draw again when the rest ends and at the next midnights, when the day starts over.
  timeline(ctx) {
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
      86400000;
    const restEnd = today(ctx).restUntil;
    return [restEnd + 500, midnight + 1000, midnight + 86401000]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    rep(ctx) {
      const state = beginTap(ctx);
      if (state.done[state.lift] >= PLAN[state.lift].sets) return;
      state.reps = Math.min(99, state.reps + 1);
      state.restUntil = 0;
    },
    setDone(ctx) {
      const state = beginTap(ctx);
      const lift = PLAN[state.lift];
      if (state.done[state.lift] >= lift.sets) return;
      state.done = state.done.map((count, index) => (index === state.lift ? count + 1 : count));
      // Without rep taps, the set counts its target reps.
      state.total += state.reps || lift.reps;
      state.reps = 0;
      const finished = state.lift === PLAN.length - 1 && state.done[state.lift] >= lift.sets;
      state.restUntil = finished ? 0 : ctx.now + REST * 1000;
    },
    next(ctx) {
      const state = beginTap(ctx);
      if (state.lift < PLAN.length - 1) {
        state.lift += 1;
        state.reps = 0;
      }
    },
    again(ctx) {
      const state = beginTap(ctx);
      const undo = state.undo;
      Object.assign(state, fresh(), { undo });
    },
    undo(ctx) {
      const state = ctx.state;
      if (!state.undo || state.day !== dayKey(ctx)) return;
      Object.assign(state, state.undo, { undo: null });
    },
  },

  render(ctx) {
    const now = where(ctx);
    if (ctx.family === "small") return renderSmall(now);
    if (ctx.family === "medium") return renderMedium(now);
    return renderLarge(ctx, now);
  },

  lockScreen: {
    circular: ctx => {
      const now = where(ctx);
      return Gauge({
        value: now.liftDone ? now.lift.reps : Math.min(now.state.reps, now.lift.reps),
        max: now.lift.reps,
        valueLabel: now.liftDone ? "Done" : String(now.state.reps),
        label: "Reps",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const now = where(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("barbell", { font: 14, style: "fill" }),
          Text(now.all ? "Workout" : now.lift.name, {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
            minScale: 0.6,
          }),
        ),
        now.resting
          ? HStack(
              { spacing: 4 },
              Text("Rest", { font: 15 }),
              Text(
                { timerInterval: [now.state.restUntil - REST * 1000, now.state.restUntil] },
                { font: 15, ...plain },
              ),
            )
          : Text(statusLine(now), { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: Math.min(now.setsDone, now.lift.sets), total: now.lift.sets }),
      );
    },
    inline: ctx => {
      const now = where(ctx);
      return Text(
        now.all
          ? "Workout done"
          : `${now.lift.name} set ${Math.min(now.setsDone + 1, now.lift.sets)} of ${now.lift.sets}`,
      );
    },
  },

  control: ctx => {
    const now = where(ctx);
    if (now.all)
      return {
        title: "Start again",
        value: `${now.totalSets} sets`,
        icon: "arrow-counter-clockwise",
        action: "again",
      };
    if (now.liftDone)
      return {
        title: "Next lift",
        value: `${now.lift.sets} sets done`,
        icon: "arrow-right",
        action: "next",
      };
    return {
      title: "Set done",
      value: `Set ${now.setsDone + 1} of ${now.lift.sets}`,
      icon: "barbell",
      action: "setDone",
    };
  },
};
