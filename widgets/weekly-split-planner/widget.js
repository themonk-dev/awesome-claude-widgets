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

// Weekly Split Planner: which workout of your split is today. Done moves on to the next day of
// the split.

// Your split, in order: a short name and what it trains. Rest days count as days.
const SPLIT = [
  { name: "Push", focus: "Chest, triceps" },
  { name: "Pull", focus: "Back, biceps" },
  { name: "Legs", focus: "Quads, hamstrings" },
  { name: "Rest", focus: "Walk and stretch" },
  { name: "Upper", focus: "Chest, back, arms" },
  { name: "Lower", focus: "Legs and core" },
  { name: "Rest", focus: "Easy day" },
];
const DAY = 86400000;

const ui = designSystem("green");
const LENGTH = SPLIT.length;

// The calendar day in the time zone as a whole number, so days can be counted.
const dayNumber = (ms, timeZone) =>
  Date.parse(new Date(ms).toLocaleDateString("en-CA", { timeZone })) / DAY;
const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const doneToday = ctx => ctx.state.log.filter(entry => entry.day === today(ctx));
const trainedToday = ctx => doneToday(ctx).length > 0;
const position = ctx => ctx.state.at % LENGTH;
const upNow = ctx => SPLIT[position(ctx)];
const heading = ctx => (trainedToday(ctx) ? "Up next" : "Today");

const doneLine = ctx => {
  const done = doneToday(ctx);
  return done.length > 0 ? `${SPLIT[done.at(-1).index].name} done today` : upNow(ctx).focus;
};

const weekdayIn = (ctx, days) =>
  new Date(ctx.now + days * DAY).toLocaleDateString(ctx.locale, {
    timeZone: ctx.timeZone,
    weekday: "short",
  });

const controls = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", {
      icon: "arrow-bend-up-left",
      label: "Undo",
      enabled: trainedToday(ctx),
    }),
    ui.primaryButton("done", { icon: "check", title: "Done", label: `${upNow(ctx).name} done` }),
  );

const summary = (ctx, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(heading(ctx)),
    ui.text(upNow(ctx).name, size, "bold", {
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.8,
    }),
    ui.text(doneLine(ctx), fontSize.body, trainedToday(ctx) ? "semibold" : "regular", {
      color: trainedToday(ctx) ? ui.accent.text : palette.secondaryLabel,
      minScale: 0.8,
    }),
  );

// How far this round of the split has come, with the day in the middle.
const dial = (ctx, size) =>
  ui.ring(
    size,
    position(ctx) / LENGTH,
    VStack(
      { spacing: 2 },
      ui.text(`Day ${position(ctx) + 1}`, size >= 100 ? 20 : fontSize.body, "bold", {
        minScale: 0.8,
      }),
      ui.secondary(`of ${LENGTH}`, fontSize.caption),
    ),
  );

// A round mark per split day: a check when done this round, ringed when up now.
function splitStrip(ctx, size) {
  const at = position(ctx);
  return HStack(
    { spacing: 0, ...fullWidth },
    SPLIT.map((day, index) => {
      const label = `${day.name}, day ${index + 1}${index < at ? ", done" : index === at ? ", up now" : ""}`;
      const mark =
        index < at
          ? ui.badge("check", label, { size })
          : ui.letter(day.name[0], { size, done: index !== at, label });
      return [index > 0 ? ui.space(4) : null, mark];
    }),
  );
}

// The next days of the split, each with the weekday it falls on.
function plan(ctx, room) {
  const at = position(ctx);
  const skip = trainedToday(ctx) ? 1 : 0;
  const count = ui.rowsThatFit(room - 20, 32, LENGTH);
  return VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.header(`Next ${count} days`),
    Array.from({ length: count }, (_, offset) => {
      const index = (at + offset) % LENGTH;
      const day = SPLIT[index];
      const when = offset + skip === 0 ? "Today" : weekdayIn(ctx, offset + skip);
      return HStack(
        { spacing: 12, height: 32, ...fullWidth },
        ui.letter(String(index + 1), { size: 24, done: day.name === "Rest" }),
        ui.text(day.name, fontSize.caption, "semibold", { width: 48, frameAlign: "leading" }),
        ui.secondary(day.focus, fontSize.caption, fullWidth),
        ui.text(when, fontSize.caption, "semibold", {
          color: offset === 0 ? ui.accent.text : palette.secondaryLabel,
          fixedSize: true,
        }),
      );
    }),
  );
}

// The last 4 weeks: a dot for each day a workout was marked done.
function month(ctx) {
  const first = today(ctx) - 27;
  const trained = new Set(ctx.state.log.map(entry => entry.day));
  const data = Array.from({ length: 28 }, (_, index) => (trained.has(first + index) ? 1 : 0));
  const count = data.filter(Boolean).length;
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Last 4 weeks", fontSize.title, "semibold", fullWidth),
      ui.secondary(`${count} ${count === 1 ? "day" : "days"} trained`),
    ),
    Dots({
      data,
      columns: 14,
      gap: 0.3,
      shape: "circle",
      color: ui.accent.fill,
      empty: ui.track,
      height: 40,
      maxWidth: "infinity",
      label: `${count} days trained in 4 weeks`,
    }),
  );
}

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(trainedToday(ctx) ? "Up next" : "Today's workout", fontSize.body, {
      minScale: 0.8,
    }),
    ui.text(upNow(ctx).name, fontSize.number, "bold", {
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.8,
    }),
    ui.text(doneLine(ctx), fontSize.caption, trainedToday(ctx) ? "semibold" : "regular", {
      color: trainedToday(ctx) ? ui.accent.text : palette.secondaryLabel,
      lineLimit: 2,
      ...fullWidth,
    }),
    ui.space(8),
    controls(ctx),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      summary(ctx, fontSize.number),
      ui.space(8),
      controls(ctx),
    ),
    dial(ctx, 104),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const used = 84 + 12 + 40 + 16 + (extraLarge ? 30 + 16 + 72 + 16 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 12, ...fullWidth }, summary(ctx, fontSize.hero), dial(ctx, 84)),
    ui.gap(12),
    controls(ctx),
    ui.gap(16),
    extraLarge ? [splitStrip(ctx, 30), ui.gap(16), month(ctx), ui.gap(16)] : null,
    plan(ctx, ctx.height - 40 - used),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { at: 0, log: [] },
  refreshMinutes: 720,

  // "Today" turns into the next day at midnight, so draw the next 3 midnights ahead.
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
      DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 2000, state: {} }));
  },

  actions: {
    done(ctx) {
      const state = ctx.state;
      const day = today(ctx);
      // Keep about two months of training days, for the 4-week dots.
      state.log = [
        ...state.log.filter(entry => entry.day > day - 60),
        { day, index: position(ctx) },
      ].slice(-80);
      state.at = (position(ctx) + 1) % LENGTH;
    },
    undo(ctx) {
      const state = ctx.state;
      const last = state.log.at(-1);
      if (!last || last.day !== today(ctx)) return;
      state.at = last.index;
      state.log = state.log.slice(0, -1);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("barbell", { font: 17, label: "Workout" }),
        Text(upNow(ctx).name, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("barbell", { font: 14, style: "fill" }),
          Text(heading(ctx), { font: 15, weight: "semibold" }),
        ),
        Text(upNow(ctx).name, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(upNow(ctx).focus, { font: 15, lineLimit: 1, minScale: 0.6 }),
      ),
    inline: ctx => Text(`${heading(ctx)}: ${upNow(ctx).name}`),
  },

  control: ctx => ({
    title: "Workout done",
    value: `${heading(ctx)}: ${upNow(ctx).name}`,
    icon: "barbell",
    action: "done",
  }),
};
