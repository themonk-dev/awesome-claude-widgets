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

// Time Progress Bars: how much of today, this week, this month and this year has gone.

const WEEK_START = 1; // the first day of the week: 1 is Monday, 0 is Sunday

const ui = designSystem("green");

const DAY = 86400000;
const STEP = 15 * 60000; // the widget moves in 15 minute steps, the same as its timeline
const SPANS = ["day", "week", "month", "year"];
const NAMES = { day: "Day", week: "Week", month: "Month", year: "Year" };

// The wall clock where the widget is, written as if it were UTC, so each span starts at local
// midnight and plain UTC date maths works on it.
function wallClock(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const found = {};
  for (const { type, value } of parts) if (type !== "literal") found[type] = Number(value);
  return Date.UTC(found.year, found.month - 1, found.day, found.hour, found.minute);
}

// ISO week number of a UTC date.
function weekNumber(date) {
  const thursday = new Date(date);
  thursday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7) + 3);
  const firstOfYear = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return 1 + Math.floor((thursday - firstOfYear) / (7 * DAY));
}

// A whole percent, kept off 0 and 100 until the span really starts or ends.
const percent = (part, whole) =>
  part <= 0 ? 0 : part >= whole ? 100 : Math.min(99, Math.max(1, Math.round((part / whole) * 100)));

function leftText(span, left) {
  const hours = Math.floor(left / 3600000);
  const days = Math.floor(left / DAY);
  if (span === "day" || left < DAY) return hours >= 1 ? `${hours} h left` : "Under 1 h left";
  if (span === "week") return `${days} d ${Math.floor((left - days * DAY) / 3600000)} h left`;
  return `${days} ${days === 1 ? "day" : "days"} left`;
}

function spans(ctx) {
  const wall = wallClock(Math.floor(ctx.now / STEP) * STEP, ctx.timeZone);
  const today = new Date(Math.floor(wall / DAY) * DAY);
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const weekStart = today.getTime() - ((today.getUTCDay() - WEEK_START + 7) % 7) * DAY;
  const edges = {
    day: [today.getTime(), today.getTime() + DAY],
    week: [weekStart, weekStart + 7 * DAY],
    month: [Date.UTC(year, month, 1), Date.UTC(year, month + 1, 1)],
    year: [Date.UTC(year, 0, 1), Date.UTC(year + 1, 0, 1)],
  };
  const named = options => today.toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
  const titles = {
    day: ["Today", named({ weekday: "short", month: "short", day: "numeric" })],
    week: ["This week", `Week ${weekNumber(today)}`],
    month: [named({ month: "long" }), "Month"],
    year: [String(year), "Year"],
  };
  const all = SPANS.map(span => {
    const [start, end] = edges[span];
    return {
      span,
      name: NAMES[span],
      share: (wall - start) / (end - start),
      percent: percent(wall - start, end - start),
      left: leftText(span, end - wall),
      label: titles[span][0],
      title: `${titles[span][0]}, ${titles[span][1]}`,
    };
  });
  const picked = all.find(item => item.span === ctx.state.span) ?? all[0];
  const dayOfYear = Math.round((today.getTime() - edges.year[0]) / DAY) + 1;
  const daysInYear = Math.round((edges.year[1] - edges.year[0]) / DAY);
  return { all, picked, rest: all.filter(item => item !== picked), dayOfYear, daysInYear, year };
}

const bigPercent = item =>
  ui.text(`${item.percent}%`, 48, "bold", {
    contentTransition: "numericText",
    accentable: true,
    minScale: 0.7,
    ...fullWidth,
  });

// Each span keeps its own colour wherever it shows, so day, week, month and year never blur.
const colorOf = item => ui.accentSeries[SPANS.indexOf(item.span) % ui.accentSeries.length];

const pickRow = (item, value) =>
  Button(
    { action: "show", args: { value: item.span } },
    ui.barRow(item.name, value ?? `${item.percent}% gone`, item.share, { color: colorOf(item) }),
  );

const hero = (item, heading, barHeight) => [
  ui.secondary(heading, fontSize.body, { minScale: 0.8, ...fullWidth }),
  bigPercent(item),
  ui.gap(12),
  ui.bar(item.share, { height: barHeight, color: colorOf(item) }),
  ui.gap(8),
  ui.secondary(item.left, fontSize.caption, fullWidth),
];

const otherRows = s =>
  VStack(
    { spacing: 12, ...fullWidth },
    s.rest.map(item => pickRow(item, `${item.percent}%, ${item.left}`)),
  );

// The year as dots: one a day, the days gone filled.
function yearDots(s, width) {
  const columns = 28;
  const rows = Math.ceil(s.daysInYear / columns);
  const dot = width / (columns + (columns - 1) * 0.3);
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.secondary(
      `${s.year} in days: ${s.dayOfYear - 1} gone, ${s.daysInYear - s.dayOfYear + 1} to go`,
      fontSize.caption,
      fullWidth,
    ),
    Dots({
      data: Array.from({ length: s.daysInYear }, (_, index) => (index < s.dayOfYear - 1 ? 1 : 0)),
      columns,
      gap: 0.3,
      color: ui.accent.fill,
      today: s.dayOfYear - 1,
      width,
      height: Math.floor(dot * (rows + (rows - 1) * 0.3)),
      label: "The days of the year, the days gone filled",
    }),
  );
}

function renderSmall(s) {
  const next = SPANS[(SPANS.indexOf(s.picked.span) + 1) % SPANS.length];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(s.picked.label, fontSize.body, { minScale: 0.8, ...fullWidth }),
      ui.quietButton("show", {
        icon: "arrow-right",
        label: `Show ${NAMES[next].toLowerCase()}`,
        args: { value: next },
      }),
    ),
    ui.space(),
    bigPercent(s.picked),
    ui.gap(12),
    ui.bar(s.picked.share, { color: colorOf(s.picked) }),
    ui.gap(8),
    ui.secondary(s.picked.left, fontSize.caption, fullWidth),
  );
}

widget = {
  layout: 2,
  initialState: { span: "day" },
  refreshMinutes: 120,

  timeline(ctx) {
    const step = Math.floor(ctx.now / STEP) * STEP;
    return Array.from({ length: 16 }, (_, index) => ({
      at: step + (index + 1) * STEP + 1000,
      state: {},
    }));
  },

  actions: {
    show(ctx, args) {
      if (SPANS.includes(args?.value)) ctx.state.span = args.value;
    },
  },

  render(ctx) {
    const s = spans(ctx);
    if (ctx.family === "small") return renderSmall(s);
    if (ctx.family === "medium") {
      return HStack(
        { ...ui.root, spacing: 20 },
        VStack({ align: "leading", spacing: 0, ...stretch }, hero(s.picked, s.picked.label, 10)),
        VStack(
          { spacing: 6, ...stretch },
          s.rest.map(item => pickRow(item)),
        ),
      );
    }
    const extraLarge = ctx.family === "extraLarge";
    return VStack(
      { ...ui.root, spacing: 0 },
      hero(s.picked, s.picked.title, 12),
      ui.gap(20),
      otherRows(s),
      extraLarge ? [ui.gap(20), yearDots(s, ctx.width - 40)] : null,
      ui.space(),
    );
  },

  lockScreen: {
    circular: ctx => {
      const { picked } = spans(ctx);
      return Gauge({
        value: picked.share,
        min: 0,
        max: 1,
        valueLabel: `${picked.percent}%`,
        label: picked.name,
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const [day, week, month, year] = spans(ctx).all;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`Day ${day.percent}%, ${day.left}`, {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(`Week ${week.percent}%, month ${month.percent}%`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(`Year ${year.percent}%, ${year.left}`, { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const [day, , , year] = spans(ctx).all;
      return Text(`Day ${day.percent}%, year ${year.percent}%`);
    },
  },
};
