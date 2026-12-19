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

// Push-up Tally: push-ups done today against a daily goal, with the last 7 days.

const GOAL = 100; // push-ups a day
const SMALL_STEP = 5;
const BIG_STEP = 10;
const DAYS_KEPT = 35;
const DAY = 86400000;

const ui = designSystem("orange");

// A day as a whole number since 1970, in the widget's time zone.
function dayNumber(ctx, ms = ctx.now) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone })
    .format(ms)
    .split("-")
    .map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
}

const weekday = (ctx, day, width) =>
  new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(day * DAY);

const today = ctx => dayNumber(ctx);
const repsOn = (ctx, day) => ctx.state.log[day] ?? 0;
const repsToday = ctx => repsOn(ctx, today(ctx));
const tapsToday = ctx => (ctx.state.day === today(ctx) ? ctx.state.taps : []);
const lastDays = (ctx, count) =>
  Array.from({ length: count }, (_, index) => today(ctx) - count + 1 + index);
const reached = reps => reps >= GOAL;
const toGo = reps => (reached(reps) ? "Goal reached" : `${GOAL - reps} to go`);
const plural = (count, word) => `${count.toLocaleString()} ${word}${count === 1 ? "" : "s"}`;

const goalRing = (diameter, reps, center) => ui.ring(diameter, Math.min(reps, GOAL) / GOAL, center);

const ringIcon = reps =>
  reached(reps)
    ? Icon("check", {
        font: fontSize.number,
        weight: "bold",
        color: ui.accent.text,
        label: "Goal reached",
      })
    : ui.icon("barbell", fontSize.number, "Push-ups");

function addButtons(ctx, { withSmall = true } = {}) {
  const reps = repsToday(ctx);
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", {
      icon: "arrow-bend-up-left",
      label: "Undo",
      enabled: tapsToday(ctx).length > 0,
    }),
    withSmall
      ? ui.quietButton("add", {
          title: `+${SMALL_STEP}`,
          label: `Add ${SMALL_STEP}`,
          args: { by: SMALL_STEP },
        })
      : null,
    ui.primaryButton("addBig", {
      icon: "plus",
      title: String(BIG_STEP),
      label: `Add ${BIG_STEP}${reached(reps) ? ", goal reached" : ""}`,
    }),
  );
}

function week(ctx, height, width, title) {
  const days = lastDays(ctx, 7);
  const values = days.map(day => repsOn(ctx, day));
  return VStack(
    { spacing: 8, ...fullWidth },
    title ? ui.text(title, fontSize.title, "semibold", fullWidth) : null,
    ui.columns(values, {
      max: Math.max(GOAL, ...values),
      height,
      width,
      current: 6,
      labels: days.map(day => weekday(ctx, day, "narrow")),
      names: days.map(day => weekday(ctx, day, "long")),
    }),
  );
}

function lastMonth(ctx) {
  const days = lastDays(ctx, 28);
  const atGoal = days.filter(day => reached(repsOn(ctx, day))).length;
  const total = days.reduce((sum, day) => sum + repsOn(ctx, day), 0);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 4 weeks", fontSize.title, "semibold", fullWidth),
      ui.secondary(`${plural(atGoal, "day")} at goal`, fontSize.body, plain),
    ),
    Dots({
      data: days.map(day => Math.min(1, repsOn(ctx, day) / GOAL)),
      columns: 14,
      gap: 0.3,
      color: ui.accent.fill,
      today: 27,
      maxWidth: "infinity",
      label: `${plural(atGoal, "day")} at goal in 4 weeks`,
    }),
    ui.secondary(`${total.toLocaleString(ctx.locale)} push-ups in total`, fontSize.body, fullWidth),
  );
}

function renderSmall(ctx) {
  const reps = repsToday(ctx);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary("Push-ups"),
        ui.text(reps, fontSize.hero, "bold", {
          contentTransition: "numericText",
          accentable: true,
          minScale: 0.7,
        }),
        ui.secondary(`of ${GOAL}`),
      ),
      goalRing(44, reps),
    ),
    ui.space(8),
    addButtons(ctx, { withSmall: false }),
  );
}

function renderMedium(ctx) {
  const reps = repsToday(ctx);
  return HStack(
    { ...ui.root, spacing: 16 },
    goalRing(
      106,
      reps,
      VStack(
        { spacing: 0 },
        ui.text(reps, fontSize.number, "bold", {
          contentTransition: "numericText",
          accentable: true,
          minScale: 0.6,
        }),
        ui.secondary(`of ${GOAL}`),
      ),
    ),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.text("Push-ups", fontSize.body, "semibold", fullWidth),
        ui.secondary(
          toGo(reps),
          fontSize.body,
          reached(reps) ? { color: ui.accent.text, ...plain } : plain,
        ),
      ),
      ui.space(8),
      week(ctx, 28, 8),
      ui.space(8),
      addButtons(ctx),
    ),
  );
}

function renderLarge(ctx) {
  const reps = repsToday(ctx);
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      ui.hero("Push-ups today", `${reps} of ${GOAL}`, toGo(reps)),
      goalRing(extraLarge ? 120 : 100, reps, ringIcon(reps)),
    ),
    ui.space(16),
    week(ctx, extraLarge ? 80 : 64, extraLarge ? 14 : 12, "Last 7 days"),
    ui.space(16),
    extraLarge ? [lastMonth(ctx), ui.space(16)] : null,
    addButtons(ctx),
  );
}

function add(ctx, by) {
  const state = ctx.state;
  const day = today(ctx);
  if (state.day !== day) {
    state.day = day;
    state.taps = [];
  }
  state.log[day] = Math.min(9999, repsOn(ctx, day) + by);
  state.taps = [...state.taps.slice(-49), by];
  state.log = Object.fromEntries(
    Object.entries(state.log).filter(([key]) => Number(key) > day - DAYS_KEPT),
  );
}

widget = {
  layout: 2,
  initialState: { log: {}, day: 0, taps: [] },
  refreshMinutes: 720,

  // Draw again just after the next three midnights, when the count starts at 0.
  timeline(ctx) {
    const [hour, minute, second] = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      timeStyle: "medium",
      hourCycle: "h23",
    })
      .format(ctx.now)
      .split(":")
      .map(Number);
    const midnight = ctx.now - (ctx.now % 1000) - ((hour * 60 + minute) * 60 + second) * 1000 + DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 1000, state: {} }));
  },

  actions: {
    add(ctx, args) {
      const by = Number(args?.by);
      add(ctx, [SMALL_STEP, BIG_STEP].includes(by) ? by : SMALL_STEP);
    },
    addBig(ctx) {
      add(ctx, BIG_STEP);
    },
    undo(ctx) {
      const taps = tapsToday(ctx);
      if (taps.length === 0) return;
      const day = today(ctx);
      ctx.state.log[day] = Math.max(0, repsOn(ctx, day) - taps.at(-1));
      ctx.state.taps = taps.slice(0, -1);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: Math.min(repsToday(ctx), GOAL),
        max: GOAL,
        valueLabel: String(repsToday(ctx)),
        label: "Push-ups",
        style: "circularCapacity",
      }),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("barbell", { font: 14, style: "fill" }),
          Text("Push-ups", { font: 15, weight: "semibold" }),
        ),
        Text(`${repsToday(ctx)} of ${GOAL} today`, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: Math.min(repsToday(ctx), GOAL), total: GOAL }),
      ),
    inline: ctx => Text(`${repsToday(ctx)} of ${GOAL} push-ups`, { lineLimit: 1, minScale: 0.6 }),
  },

  control: ctx => ({
    title: `Add ${BIG_STEP}`,
    value: `${repsToday(ctx)} of ${GOAL}`,
    icon: "barbell",
    action: "addBig",
  }),
};
