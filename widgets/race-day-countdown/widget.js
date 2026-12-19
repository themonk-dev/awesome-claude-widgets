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

// Race Day Countdown: days to your race, or the weeks of training left.

const RACE = "Spring marathon";
const RACE_DATE = "2027-04-25"; // year-month-day
const PLAN_WEEKS = 16; // weeks the training plan runs
const TAPER_WEEKS = 3; // of them, the weeks of taper before race day
const DAY = 86400000;

const ui = designSystem("orange");
const VIEWS = [
  ["days", "Days"],
  ["weeks", "Weeks"],
];

// Days since 1970 of a "YYYY-MM-DD" date, and of a moment's day in a time zone.
const dayOfDate = date => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY);
const dayOfMoment = (ms, timeZone) =>
  dayOfDate(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(ms),
  );

const RACE_DAY = dayOfDate(RACE_DATE);
const PLAN_START = RACE_DAY - PLAN_WEEKS * 7;
const TAPER_START = RACE_DAY - TAPER_WEEKS * 7;

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const today = ctx => dayOfMoment(ctx.now, ctx.timeZone);
const daysLeft = ctx => RACE_DAY - today(ctx);
const weeksLeft = ctx => Math.min(PLAN_WEEKS, Math.ceil(Math.max(0, daysLeft(ctx)) / 7));
const planDone = ctx => toShare((today(ctx) - PLAN_START) / (PLAN_WEEKS * 7));
const showWeeks = ctx => ctx.state.view === "weeks";

const dateText = (ctx, day, long = true) =>
  new Intl.DateTimeFormat(ctx.locale, {
    ...(long ? { weekday: "short" } : {}),
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(day * DAY);

function bigValue(ctx) {
  const left = daysLeft(ctx);
  if (left < 0) return "Done";
  if (left === 0) return "Race day";
  return showWeeks(ctx) ? plural(weeksLeft(ctx), "week") : plural(left, "day");
}

function statusLine(ctx) {
  const left = daysLeft(ctx);
  const now = today(ctx);
  if (left < 0) return `Raced ${dateText(ctx, RACE_DAY, false)}`;
  if (!showWeeks(ctx) || left === 0) return dateText(ctx, RACE_DAY);
  if (now < PLAN_START) return `Starts ${dateText(ctx, PLAN_START, false)}`;
  if (now >= TAPER_START)
    return `Taper ${Math.floor((now - TAPER_START) / 7) + 1} of ${TAPER_WEEKS}`;
  return `Week ${Math.floor((now - PLAN_START) / 7) + 1} of ${PLAN_WEEKS}`;
}

const summary = (ctx, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(showWeeks(ctx) && daysLeft(ctx) > 0 ? "Training left" : RACE),
    ui.text(bigValue(ctx), size, "bold", {
      contentTransition: "numericText",
      minScale: 0.7,
      accentable: true,
    }),
    ui.text(statusLine(ctx), fontSize.body, "semibold", {
      color: daysLeft(ctx) < 0 ? palette.secondaryLabel : ui.accent.text,
      padding: { top: 2 },
    }),
  );

const planRing = (ctx, diameter) =>
  ui.ring(
    diameter,
    planDone(ctx),
    Icon("flag-checkered", {
      font: diameter > 100 ? fontSize.number : fontSize.title,
      style: "fill",
      color: ui.accent.text,
      label: `Training plan, ${Math.round(planDone(ctx) * 100)}% done`,
    }),
  );

const viewTabs = ctx => ui.tabs(VIEWS, ctx.state.view, "show");

// The three dates that matter, each with its date, or Done once past.
const milestones = (ctx, height) =>
  [
    ["play", "Plan starts", PLAN_START],
    ["trend-down", "Taper starts", TAPER_START],
    ["flag-checkered", "Race day", RACE_DAY],
  ].map(([icon, name, day]) => {
    const ahead = day - today(ctx);
    let value = dateText(ctx, day, false);
    if (ahead < 0) value = "Done";
    else if (ahead === 0) value = "Today";
    return ui.row(name, { lead: ui.badge(icon, name, { done: ahead < 0 }), value, height });
  });

// A dot for every day from today to race day: plan days soft, taper days stronger, race day full.
function everyDay(ctx) {
  const from = Math.max(today(ctx), RACE_DAY - 167);
  const count = Math.max(1, RACE_DAY - from + 1);
  const data = Array.from({ length: count }, (_, index) => {
    const day = from + index;
    if (day === RACE_DAY) return 1;
    if (day >= TAPER_START) return 0.7;
    return day >= PLAN_START ? 0.35 : 0;
  });
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Every day to the race", fontSize.title, "semibold", fullWidth),
      ui.secondary(plural(Math.max(0, daysLeft(ctx)), "day"), fontSize.body, plain),
    ),
    Dots({
      data,
      columns: 21,
      gap: 0.3,
      shape: "circle",
      color: ui.accent.fill,
      today: 0,
      maxWidth: "infinity",
      height: Math.ceil(count / 21) * 14,
      label: "Days to the race: plan days, taper days and race day",
    }),
  );
}

function renderSmall(ctx) {
  const [value, title] = showWeeks(ctx) ? VIEWS[0] : VIEWS[1];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    summary(ctx, fontSize.number),
    ui.space(8),
    Button(
      { action: "show", args: { value } },
      HStack(
        {
          spacing: 6,
          height: 32,
          padding: { horizontal: 12 },
          border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
          clip: "capsule",
        },
        ui.text(title, fontSize.caption, "semibold"),
      ),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { view: "days" },
  refreshMinutes: 720,

  // Redraw at each of the next few midnights, found by the date changing.
  timeline(ctx) {
    const times = [];
    let day = today(ctx);
    for (
      let at = ctx.now - (ctx.now % 900000) + 900000;
      times.length < 4 && at < ctx.now + 5 * DAY;
      at += 900000
    ) {
      const next = dayOfMoment(at, ctx.timeZone);
      if (next !== day) {
        times.push(at + 1000);
        day = next;
      }
    }
    return times.map(at => ({ at, state: {} }));
  },

  actions: {
    show(ctx, args) {
      if (VIEWS.some(([value]) => value === args?.value)) ctx.state.view = args.value;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") {
      return HStack(
        { ...ui.root, spacing: 16 },
        VStack(
          { align: "leading", spacing: 0, ...stretch },
          summary(ctx, fontSize.hero),
          ui.space(8),
          viewTabs(ctx),
        ),
        planRing(ctx, 104),
      );
    }
    const extraLarge = ctx.family === "extraLarge";
    return VStack(
      { ...ui.root, spacing: 0 },
      HStack(
        { spacing: 16, align: "top", ...fullWidth },
        summary(ctx, fontSize.hero),
        planRing(ctx, extraLarge ? 112 : 96),
      ),
      ui.gap(16),
      milestones(ctx, extraLarge ? 48 : 44),
      extraLarge ? [ui.gap(16), everyDay(ctx)] : null,
      ui.space(12),
      viewTabs(ctx),
    );
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: planDone(ctx),
        max: 1,
        valueLabel: daysLeft(ctx) < 0 ? "Done" : String(daysLeft(ctx)),
        label: "Days",
        style: "circularCapacity",
      }),
    rectangular(ctx) {
      const left = daysLeft(ctx);
      let line = `${plural(left, "day")}, ${dateText(ctx, RACE_DAY, false)}`;
      if (left < 0) line = `Raced ${dateText(ctx, RACE_DAY, false)}`;
      else if (left === 0) line = "Race day";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(RACE, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1 }),
        Progress({ value: planDone(ctx), total: 1 }),
      );
    },
    inline(ctx) {
      const left = daysLeft(ctx);
      if (left < 0) return Text("Race done");
      return Text(left === 0 ? "Race day" : `${plural(left, "day")} to race`);
    },
  },
};
