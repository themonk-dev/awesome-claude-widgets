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

// Workout Streak Calendar: this month as dots, one a day; days you trained fill in.

const DAYS_KEPT = 400;
const DAY = 86400000;

const ui = designSystem("green");

// A day as a whole number: days since 1 January 1970 in the widget's time zone.
function dayNumber(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ms);
  const part = type => Number(parts.find(item => item.type === type).value);
  return Math.round(Date.UTC(part("year"), part("month") - 1, part("day")) / DAY);
}

// Day numbers are read as UTC dates, so these never shift with time zones.
const asDate = day => new Date(day * DAY);
const monthStart = day => day - asDate(day).getUTCDate() + 1;
const monthLength = day => {
  const date = asDate(day);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
};
const yearStart = day => Math.round(Date.UTC(asDate(day).getUTCFullYear(), 0, 1) / DAY);
const weekdayFromMonday = day => (asDate(day).getUTCDay() + 6) % 7;
const dayName = (ctx, day, options) =>
  asDate(day).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
const daysText = count => `${count} ${count === 1 ? "day" : "days"}`;

const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const trained = (ctx, day) => Boolean(ctx.state.log[day]);

// Days in a row up to today, or up to yesterday while today is still open.
function streak(ctx) {
  let day = trained(ctx, today(ctx)) ? today(ctx) : today(ctx) - 1;
  let count = 0;
  while (trained(ctx, day) && count < DAYS_KEPT) {
    count += 1;
    day -= 1;
  }
  return count;
}

function bestStreak(ctx) {
  let best = 0;
  let run = 0;
  for (let day = today(ctx) - DAYS_KEPT + 1; day <= today(ctx); day += 1) {
    run = trained(ctx, day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

function trainedBetween(ctx, first, last) {
  let count = 0;
  for (let day = first; day <= last; day += 1) if (trained(ctx, day)) count += 1;
  return count;
}

function verdict(ctx) {
  if (trained(ctx, today(ctx))) return "Trained today";
  return streak(ctx) ? "Train today to keep it" : "Start a streak today";
}

// The month as 6 rows of 7, Monday first, so its frame keeps one size every month.
function month(ctx, pitch, withLetters) {
  const day = today(ctx);
  const first = monthStart(day);
  const offset = weekdayFromMonday(first);
  const length = monthLength(day);
  const data = Array.from({ length: 42 }, (_, index) => {
    const cell = first - offset + index;
    if (cell < first || cell >= first + length) return null;
    return trained(ctx, cell) ? 1 : 0;
  });
  // 5 January 1970 was a Monday: day numbers 4 to 10 give the weekday letters.
  return VStack(
    { spacing: 4, width: pitch * 7 },
    withLetters
      ? HStack(
          { spacing: 0 },
          [4, 5, 6, 7, 8, 9, 10].map(weekday =>
            ui.tertiary(dayName(ctx, weekday, { weekday: "narrow" }), fontSize.caption, {
              width: pitch,
              textAlign: "center",
              label: dayName(ctx, weekday, { weekday: "long" }),
            }),
          ),
        )
      : null,
    Dots({
      data,
      columns: 7,
      gap: 0.3,
      color: ui.accent.fill,
      today: day - first + offset,
      width: pitch * 7,
      height: pitch * 6,
      label: `${trainedBetween(ctx, first, day)} of ${day - first + 1} days trained this month`,
    }),
  );
}

const stat = (name, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(name, fontSize.caption),
    ui.text(value, fontSize.body, "semibold", { contentTransition: "numericText" }),
  );

function stats(ctx, inRow) {
  const day = today(ctx);
  const items = [
    stat(dayName(ctx, day, { month: "long" }), daysText(trainedBetween(ctx, monthStart(day), day))),
    stat("Best streak", daysText(bestStreak(ctx))),
    stat("This year", daysText(trainedBetween(ctx, yearStart(day), day))),
  ];
  return inRow
    ? HStack({ spacing: 12, align: "top", ...fullWidth }, items)
    : VStack({ spacing: 12, align: "leading", ...fullWidth }, items);
}

// Trained today, or a note that it's done, in the same place and size.
function buttons(ctx, long) {
  const done = trained(ctx, today(ctx));
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo", enabled: done }),
    done
      ? ui.chip(long ? "Done today" : "Done", {
          height: 40,
          maxWidth: "infinity",
          fixedSize: false,
        })
      : ui.primaryButton("train", {
          icon: "check",
          title: long ? "Trained today" : "Trained",
          label: "Trained today",
        }),
  );
}

// Workouts in each of the last 8 weeks, from Monday.
function perWeek(ctx) {
  const day = today(ctx);
  const monday = day - weekdayFromMonday(day);
  const starts = Array.from({ length: 8 }, (_, index) => monday - (7 - index) * 7);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Per week", fontSize.title, "semibold"),
      ui.secondary("last 8 weeks"),
      ui.space(0),
    ),
    ui.columns(
      starts.map(start => trainedBetween(ctx, start, Math.min(start + 6, day))),
      {
        max: 7,
        height: 44,
        current: 7,
        labels: starts.map(start => dayName(ctx, start, { day: "numeric" })),
        names: starts.map(
          start => `Week of ${dayName(ctx, start, { day: "numeric", month: "long" })}`,
        ),
      },
    ),
  );
}

const streakHero = (ctx, label, status) => ui.hero(label, daysText(streak(ctx)), status);

function renderSmall(ctx) {
  const inMonth = trainedBetween(ctx, monthStart(today(ctx)), today(ctx));
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      streakHero(ctx, "Streak", `${inMonth} in ${dayName(ctx, today(ctx), { month: "short" })}`),
      ui.icon("barbell", fontSize.title, "Workouts"),
    ),
    ui.space(8),
    buttons(ctx, false),
  );
}

function renderMedium(ctx) {
  const inMonth = trainedBetween(ctx, monthStart(today(ctx)), today(ctx));
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      streakHero(ctx, "Workout streak", `${inMonth} this month`),
      ui.space(8),
      buttons(ctx, false),
    ),
    month(ctx, 19, false),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const top = HStack(
    { spacing: 12, align: "top", ...fullWidth },
    streakHero(ctx, "Workout streak", verdict(ctx)),
    ui.icon("barbell", fontSize.number, "Workouts"),
  );
  if (extraLarge) {
    return VStack(
      { ...ui.root, spacing: 0 },
      top,
      ui.gap(16),
      month(ctx, 31, true),
      ui.gap(16),
      stats(ctx, true),
      ui.space(16),
      perWeek(ctx),
      ui.space(16),
      buttons(ctx, true),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    top,
    ui.gap(12),
    HStack({ spacing: 16, align: "top", ...fullWidth }, month(ctx, 25, true), stats(ctx, false)),
    ui.space(12),
    buttons(ctx, true),
  );
}

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,

  // A new day starts at midnight: redraw just after the next three.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const part = type => Number(parts.find(item => item.type === type).value);
    const elapsed = ((part("hour") * 60 + part("minute")) * 60 + part("second")) * 1000;
    const midnight = ctx.now - elapsed - (ctx.now % 1000) + DAY + 1000;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY, state: {} }));
  },

  actions: {
    train(ctx) {
      const day = today(ctx);
      ctx.state.log = Object.fromEntries(
        Object.entries({ ...ctx.state.log, [day]: 1 }).filter(
          ([key]) => Number(key) > day - DAYS_KEPT,
        ),
      );
    },
    undo(ctx) {
      const { [today(ctx)]: removed, ...rest } = ctx.state.log;
      if (removed) ctx.state.log = rest;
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
        Icon("barbell", { font: 15, label: "Workout streak" }),
        Text(String(streak(ctx)), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 }),
      ),
    rectangular: ctx => {
      const inMonth = trainedBetween(ctx, monthStart(today(ctx)), today(ctx));
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("barbell", { font: 14 }),
          Text("Workouts", { font: 15, weight: "semibold" }),
        ),
        Text(`Streak ${daysText(streak(ctx))}`, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(trained(ctx, today(ctx)) ? "Trained today" : `${inMonth} this month`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline: ctx => Text(`Streak ${daysText(streak(ctx))}`, { lineLimit: 1 }),
  },

  control: ctx => ({
    title: "Trained today",
    value: trained(ctx, today(ctx)) ? "Logged" : `${streak(ctx)} day streak`,
    icon: "barbell",
    action: "train",
  }),
};
