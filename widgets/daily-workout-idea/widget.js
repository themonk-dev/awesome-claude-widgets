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

// Daily Workout Idea: a short no-equipment workout each day, planned by Claude. Done keeps a streak.

const MINUTES = 15; // how long the workout lasts
const SWAPS = 4; // swaps a day
const KEEP_DAYS = 60;

const ui = designSystem("orange");

const SYSTEM =
  "You plan short home workouts with no equipment for a healthy adult. Use safe, common moves " +
  "and give no medical advice. Reply with JSON only: " +
  '{"name": "a title of at most 4 words", "moves": [{"move": "at most 20 characters", "min": whole minutes}]} ' +
  `with 4 or 5 moves whose minutes add up to ${MINUTES}.`;

// Used when Claude gives no usable answer.
const SPARE = [
  ["Full body basics", ["Jumping jacks", "Squats", "Push-ups", "Lunges", "Plank"]],
  ["Core and legs", ["March in place", "Glute bridges", "Wall sit", "Dead bugs", "Side plank"]],
  ["Cardio ladder", ["High knees", "Skaters", "Mountain climbers", "Squat jumps", "Easy stretch"]],
].map(([name, moves]) => ({
  name,
  moves: moves.map(move => ({ move, min: Math.max(1, Math.round(MINUTES / moves.length)) })),
}));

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
const doneOn = (ctx, dayIndex) => Boolean(ctx.state.log[dayIndex]);
const doneToday = ctx => doneOn(ctx, today(ctx));

// Days in a row with a workout done, up to today (or yesterday, while today is still open).
function streak(ctx) {
  let dayIndex = doneToday(ctx) ? today(ctx) : today(ctx) - 1;
  let count = 0;
  while (doneOn(ctx, dayIndex) && count < KEEP_DAYS) {
    count += 1;
    dayIndex -= 1;
  }
  return count;
}

const days = count => (count === 1 ? "1 day" : `${count} days`);
const streakLine = ctx => (streak(ctx) ? `${days(streak(ctx))} streak` : "Start a streak");

// Asks Claude for a workout and keeps it only if it reads as one.
async function ask(prompt) {
  try {
    const answer = String(await claude.ask(prompt, { system: SYSTEM, maxTokens: 300 }));
    const parsed = JSON.parse(answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1));
    const name = String(parsed.name ?? "")
      .trim()
      .slice(0, 32);
    const moves = (Array.isArray(parsed.moves) ? parsed.moves : [])
      .map(item => ({
        move: String(item?.move ?? "")
          .trim()
          .slice(0, 24),
        min: Math.min(MINUTES, Math.max(1, Math.round(Number(item?.min) || 0))),
      }))
      .filter(item => item.move)
      .slice(0, 6);
    return name && moves.length >= 3 ? { name, moves } : null;
  } catch {
    return null;
  }
}

const avoid = recent => (recent.length ? ` Not one of: ${recent.join(", ")}.` : "");
const remember = (recent, name) => [name, ...recent.filter(item => item !== name)].slice(0, 10);

const flame = ctx =>
  HStack(
    { spacing: 6, ...fullWidth },
    ui.icon("fire", fontSize.body, "Streak"),
    ui.text(streakLine(ctx), fontSize.body, "semibold", { color: ui.accent.text }),
  );

const doneButton = (ctx, title) =>
  doneToday(ctx)
    ? HStack(
        { spacing: 8, ...fullWidth },
        ui.chip("Done today", { height: 40, maxWidth: "infinity", fixedSize: false }),
        ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo" }),
      )
    : ui.primaryButton("done", { icon: "check", title, label: "Mark today's workout done" });

const swapButton = ctx =>
  ui.iconButton("swap", {
    icon: "shuffle",
    label: "Swap workout",
    enabled: ctx.state.swaps < SWAPS && !doneToday(ctx),
  });

const buttons = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    doneToday(ctx) ? null : swapButton(ctx),
    doneButton(ctx, "Done"),
  );

function moveRows(ctx, room, rowHeight) {
  const moves = ctx.state.workout.moves;
  const shown = moves.slice(0, ui.rowsThatFit(room, rowHeight, moves.length));
  return VStack(
    { spacing: 0, ...fullWidth },
    shown.map((item, index) =>
      ui.row(item.move, {
        lead: rowHeight >= 40 ? ui.letter(index + 1, { done: doneToday(ctx) }) : null,
        value: `${item.min} min`,
        height: rowHeight,
      }),
    ),
  );
}

// The last 7 days: a filled dot with a check for each day done.
function week(ctx) {
  const last = today(ctx);
  return HStack(
    { spacing: 0, ...fullWidth },
    Array.from({ length: 7 }, (_, index) => last - 6 + index).map((dayIndex, index) => {
      const done = doneOn(ctx, dayIndex);
      const name = dayName(dayIndex, ctx.locale, { weekday: "long" });
      return [
        index > 0 ? ui.space(2) : null,
        VStack(
          { spacing: 4 },
          ZStack(
            { width: 28, height: 28 },
            Circle({ fill: done ? ui.accent.fill : ui.track, accentable: done }),
            done
              ? Icon("check", { font: fontSize.caption, weight: "bold", color: palette.background })
              : null,
          ),
          ui.text(
            dayName(dayIndex, ctx.locale, { weekday: "narrow" }),
            fontSize.caption,
            "regular",
            {
              color: dayIndex === last ? palette.label : palette.tertiaryLabel,
              label: `${name}, ${done ? "done" : "not done"}`,
            },
          ),
        ),
      ];
    }),
  );
}

const summary = ctx => `${ctx.state.workout.moves.length} moves, ${MINUTES} min`;

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    flame(ctx),
    ui.gap(6),
    ui.text(ctx.state.workout.name, fontSize.title, "bold", {
      lineLimit: 2,
      minScale: 0.8,
      ...fullWidth,
    }),
    ui.secondary(summary(ctx), fontSize.caption, fullWidth),
    ui.space(6),
    doneButton(ctx, "Done"),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, width: 136, maxHeight: "infinity" },
      flame(ctx),
      ui.gap(4),
      ui.text(ctx.state.workout.name, fontSize.title, "bold", {
        lineLimit: 2,
        minScale: 0.8,
        ...fullWidth,
      }),
      ui.space(6),
      buttons(ctx),
    ),
    VStack({ spacing: 0, ...stretch }, moveRows(ctx, ctx.height - 40, 26), ui.space(0)),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const top = 76 + 12 + 40 + 12 + (extraLarge ? 52 + 16 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.hero(streakLine(ctx), ctx.state.workout.name, summary(ctx)),
    ui.gap(12),
    extraLarge ? [week(ctx), ui.gap(16)] : null,
    buttons(ctx),
    ui.gap(12),
    moveRows(ctx, ctx.height - 40 - top, extraLarge ? 48 : 40),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { workout: null, day: null, log: {}, swaps: 0, recent: [] },
  refreshMinutes: 120,

  // One workout a day. Days older than KEEP_DAYS leave the log.
  async load(ctx) {
    const day = today(ctx);
    const state = ctx.state;
    if (state.day === day && state.workout) return null;
    const workout =
      (await ask(`Plan today's ${MINUTES} minute workout.${avoid(state.recent)}`)) ??
      SPARE[day % SPARE.length];
    const log = Object.fromEntries(
      Object.entries(state.log).filter(([key]) => Number(key) > day - KEEP_DAYS),
    );
    return { workout, day, swaps: 0, log, recent: remember(state.recent, workout.name) };
  },

  timeline: ctx => midnights(ctx, 3),

  actions: {
    done(ctx) {
      ctx.state.log = { ...ctx.state.log, [today(ctx)]: 1 };
    },
    undo(ctx) {
      const log = { ...ctx.state.log };
      delete log[today(ctx)];
      ctx.state.log = log;
    },
    async swap(ctx) {
      const state = ctx.state;
      if (!state.workout || state.swaps >= SWAPS) return;
      state.swaps += 1;
      const workout = await ask(
        `Plan another ${MINUTES} minute workout, not ${state.workout.name}.${avoid(state.recent)}`,
      );
      if (!workout) return;
      state.workout = workout;
      state.recent = remember(state.recent, workout.name);
    },
  },

  render(ctx) {
    if (!ctx.state.workout) {
      return VStack(ui.root, ui.empty("barbell", "Today's workout", `Planning ${MINUTES} minutes`));
    }
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("fire", { font: 17, label: "Workout streak" }),
        Text(String(streak(ctx)), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(doneToday(ctx) ? "Workout done" : "Workout", { font: 15, weight: "semibold" }),
        Text(ctx.state.workout?.name ?? `${MINUTES} minutes`, { font: 15, lineLimit: 1 }),
        Text(streak(ctx) ? `${days(streak(ctx))} streak` : "No streak yet", {
          font: 15,
          lineLimit: 1,
        }),
      ),
    inline: ctx =>
      Text(
        doneToday(ctx)
          ? `Workout done, ${days(streak(ctx))}`
          : `Workout: ${ctx.state.workout?.name ?? `${MINUTES} min`}`,
      ),
  },

  control: ctx => ({
    title: doneToday(ctx) ? "Workout done" : "Log workout",
    value: streak(ctx) ? `${days(streak(ctx))} streak` : "No streak yet",
    icon: doneToday(ctx) ? "check" : "barbell",
    action: "done",
  }),
};
