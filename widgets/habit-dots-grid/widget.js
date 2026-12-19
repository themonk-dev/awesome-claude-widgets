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

// Habit Dots Grid: up to 3 habits, each with 12 weeks of dots that fill as you tick them.

const HABITS = ["Read", "Walk", "Stretch"]; // 1 to 3 short names
const WEEKS = 12;
const DAY = 86400000;

const ui = designSystem("green");
const habits = HABITS.slice(0, 3);

// Today as days since 1970 in the widget's time zone, plus the clock, for midnight redraws.
function localDay(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const parts = {};
  for (const part of format.formatToParts(ms)) parts[part.type] = Number(part.value);
  return {
    day: Date.UTC(parts.year, parts.month - 1, parts.day) / DAY,
    sinceMidnight: ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1000 + (ms % 1000),
  };
}

const today = ctx => localDay(ctx.now, ctx.timeZone).day;
// Monday of the week that holds `day` (1 Jan 1970 was a Thursday).
const mondayOf = day => day - ((day + 3) % 7);
const weekdayName = (ctx, day, style) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { weekday: style, timeZone: "UTC" });

// The log keeps one number per day; bit `index` is set when that habit was ticked.
const isDone = (ctx, day, index) => Boolean(((ctx.state.log[day] ?? 0) >> index) & 1);
const doneCount = (ctx, day) => habits.filter((_, index) => isDone(ctx, day, index)).length;
const nextHabit = ctx => habits.findIndex((_, index) => !isDone(ctx, today(ctx), index));

function streak(ctx, index) {
  let day = today(ctx);
  if (!isDone(ctx, day, index)) day -= 1;
  let count = 0;
  while (isDone(ctx, day, index) && count < 1000) {
    count += 1;
    day -= 1;
  }
  return count;
}

const days = count => `${count} ${count === 1 ? "day" : "days"}`;

function toggle(ctx, index) {
  const { state } = ctx;
  const day = today(ctx);
  const oldest = day - WEEKS * 7 - 14;
  state.log = Object.fromEntries(Object.entries(state.log).filter(([key]) => Number(key) > oldest));
  state.log[day] = (state.log[day] ?? 0) ^ (1 << index);
  state.last = isDone(ctx, day, index) ? index : -1;
  state.lastDay = day;
}

// 12 weeks of dots, a column per week starting Monday. Days to come stay empty.
function grid(ctx, index, pitch) {
  const end = today(ctx);
  const first = mondayOf(end) - (WEEKS - 1) * 7;
  const values = Array.from({ length: WEEKS * 7 }, (_, offset) => {
    const day = first + offset;
    if (day > end) return 0;
    return index === undefined
      ? doneCount(ctx, day) / habits.length
      : Number(isDone(ctx, day, index));
  });
  const ticked = values.filter(value => value > 0).length;
  return Dots({
    data: values,
    rows: 7,
    gap: 0.3,
    shape: "circle",
    color: ui.accent.fill,
    today: end - first,
    width: Math.round(pitch * WEEKS),
    height: Math.round(pitch * 7),
    accentable: true,
    label: `${index === undefined ? "All habits" : habits[index]}, ${days(ticked)} in ${WEEKS} weeks`,
  });
}

// A round tick: an empty ring, or a filled check once done today.
function tick(ctx, index) {
  const on = isDone(ctx, today(ctx), index);
  const label = `${habits[index]}, ${on ? "done today" : "not done today"}`;
  return Button(
    { action: "tick", args: { index } },
    on
      ? ui.badge("check", label, { size: 30 })
      : ZStack(
          { width: 30, height: 30, label },
          Circle({
            stroke: { color: palette.label, opacity: 0.3 },
            lineWidth: 2,
            width: 26,
            height: 26,
          }),
        ),
  );
}

const streakText = (ctx, index) => {
  const count = streak(ctx, index);
  return count ? `${days(count)} in a row` : "Not started";
};

const habitBlock = (ctx, index, pitch) =>
  HStack(
    { spacing: 12, ...fullWidth },
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        tick(ctx, index),
        ui.text(habits[index], fontSize.body, "semibold", fullWidth),
      ),
      ui.secondary(streakText(ctx, index), fontSize.caption, fullWidth),
    ),
    grid(ctx, index, pitch),
  );

function thisWeek(ctx) {
  const now = today(ctx);
  const week = Array.from({ length: 7 }, (_, offset) => mondayOf(now) + offset);
  const nameWidth = { width: 96, frameAlign: "leading" };
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 0, ...fullWidth },
      ui.text("This week", fontSize.title, "semibold", nameWidth),
      week.map(day =>
        ui.text(
          weekdayName(ctx, day, "narrow"),
          fontSize.caption,
          day === now ? "semibold" : "regular",
          {
            color: day === now ? palette.label : palette.tertiaryLabel,
            maxWidth: "infinity",
            textAlign: "center",
          },
        ),
      ),
    ),
    habits.map((name, index) =>
      HStack(
        { spacing: 0, height: 24, ...fullWidth },
        ui.secondary(name, fontSize.body, nameWidth),
        week.map(day => {
          const done = isDone(ctx, day, index);
          const state = done ? "done" : day > now ? "to come" : "not done";
          return ZStack(
            {
              maxWidth: "infinity",
              height: 24,
              label: `${weekdayName(ctx, day, "long")}, ${name}, ${state}`,
            },
            Circle({
              fill: done
                ? ui.accent.fill
                : day > now
                  ? { color: palette.label, opacity: 0.06 }
                  : ui.track,
              width: 16,
              height: 16,
              accentable: done,
            }),
          );
        }),
      ),
    ),
  );
}

function todayHero(ctx) {
  const next = nextHabit(ctx);
  return ui.hero(
    "Today",
    `${doneCount(ctx, today(ctx))} of ${habits.length} done`,
    next < 0 ? "All habits ticked" : `Next: ${habits[next]}`,
  );
}

function renderSmall(ctx) {
  const now = today(ctx);
  const next = nextHabit(ctx);
  const canUndo =
    ctx.state.lastDay === now && ctx.state.last >= 0 && isDone(ctx, now, ctx.state.last);
  const week = Array.from({ length: 7 }, (_, offset) => mondayOf(now) + offset);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.hero("Habits today", `${doneCount(ctx, now)} of ${habits.length}`),
    ui.space(6),
    Dots({
      data: week.map(day => (day > now ? 0 : doneCount(ctx, day) / habits.length)),
      columns: 7,
      gap: 0.5,
      color: ui.accent.fill,
      today: week.indexOf(now),
      height: 16,
      maxWidth: "infinity",
      label: "This week",
    }),
    ui.space(8),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo", enabled: canUndo }),
      next >= 0
        ? ui.primaryButton("tickNext", {
            icon: "check",
            title: habits[next],
            label: `Tick ${habits[next]}`,
          })
        : ui.text("All done", fontSize.body, "semibold", { color: ui.accent.text, ...fullWidth }),
    ),
  );
}

function renderMedium(ctx) {
  const pitch = Math.min((ctx.width - 40 - 12 * (habits.length - 1)) / habits.length / WEEKS, 7.5);
  return HStack(
    { ...ui.root, spacing: 12, align: "top" },
    habits.map((name, index) =>
      VStack(
        { align: "leading", spacing: 4, ...stretch },
        HStack(
          { spacing: 6, ...fullWidth },
          tick(ctx, index),
          ui.text(name, fontSize.body, "semibold", fullWidth),
        ),
        ui.secondary(streak(ctx, index) ? days(streak(ctx, index)) : "No streak", fontSize.caption),
        ui.space(),
        grid(ctx, index, pitch),
      ),
    ),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const pitch = extraLarge ? 11.5 : 12;
  return VStack(
    { ...ui.root, spacing: 0 },
    extraLarge
      ? todayHero(ctx)
      : HStack(
          { spacing: 8, ...fullWidth },
          ui.text(`Last ${WEEKS} weeks`, fontSize.title, "semibold", fullWidth),
          ui.secondary(
            `${doneCount(ctx, today(ctx))} of ${habits.length} today`,
            fontSize.body,
            plain,
          ),
        ),
    ui.gap(12),
    VStack(
      { spacing: 12, ...fullWidth },
      habits.map((_, index) => habitBlock(ctx, index, pitch)),
    ),
    extraLarge ? [ui.gap(16), thisWeek(ctx)] : null,
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { log: {}, last: -1, lastDay: 0 },
  refreshMinutes: 720,

  timeline(ctx) {
    const midnight = ctx.now - localDay(ctx.now, ctx.timeZone).sinceMidnight;
    return [1, 2, 3].map(count => ({ at: midnight + count * DAY + 1000, state: {} }));
  },

  actions: {
    tick(ctx, args) {
      const index = args?.index;
      if (Number.isInteger(index) && index >= 0 && index < habits.length) toggle(ctx, index);
    },
    tickNext(ctx) {
      const next = nextHabit(ctx);
      if (next >= 0) toggle(ctx, next);
    },
    // Takes back the last tick made today.
    undo(ctx) {
      const { state } = ctx;
      const day = today(ctx);
      if (state.lastDay !== day || state.last < 0 || !isDone(ctx, day, state.last)) return;
      toggle(ctx, state.last);
      state.last = -1;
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
        value: doneCount(ctx, today(ctx)),
        max: habits.length,
        valueLabel: `${doneCount(ctx, today(ctx))}/${habits.length}`,
        label: "Habits",
        style: "circularCapacity",
      }),
    rectangular(ctx) {
      const next = nextHabit(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Habits", { font: 15, weight: "semibold" }),
        Text(`${doneCount(ctx, today(ctx))} of ${habits.length} done today`, {
          font: 15,
          lineLimit: 1,
        }),
        Text(next < 0 ? "All ticked" : `Next: ${habits[next]}`, {
          font: 15,
          lineLimit: 1,
          color: "secondary",
        }),
      );
    },
    inline: ctx => Text(`Habits ${doneCount(ctx, today(ctx))} of ${habits.length} today`),
  },

  control(ctx) {
    const next = nextHabit(ctx);
    const value = `${doneCount(ctx, today(ctx))} of ${habits.length} today`;
    if (next < 0) return { title: "All ticked", value, icon: "check", action: "tickNext" };
    return { title: `Tick ${habits[next]}`, value, icon: "check", action: "tickNext" };
  },
};
