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

// Solstice Countdown: days to the next solstice or equinox, and how daylight is changing.

const LATITUDE = 51.51; // for daylight and the season names; below 0 is the southern hemisphere
const PLACE = "London"; // the name shown with the daylight line

const DAY = 86400000;
const RAD = Math.PI / 180;
const NORTH = LATITUDE >= 0;

const ui = designSystem("orange");

// Mean solstice and equinox times as Julian days, from the published series in Meeus,
// Astronomical Algorithms, table 27.B: good to a few minutes for the years 2000 to 3000.
const SEASONS = [
  {
    month: 3,
    kind: "equinox",
    name: NORTH ? "Spring equinox" : "Autumn equinox",
    terms: [2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057],
  },
  {
    month: 6,
    kind: "solstice",
    name: NORTH ? "Summer solstice" : "Winter solstice",
    terms: [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.0003],
  },
  {
    month: 9,
    kind: "equinox",
    name: NORTH ? "Autumn equinox" : "Spring equinox",
    terms: [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078],
  },
  {
    month: 12,
    kind: "solstice",
    name: NORTH ? "Winter solstice" : "Summer solstice",
    terms: [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032],
  },
];
const JULIAN_EPOCH = 2440587.5; // the Julian day of 1 January 1970

function seasonMoment(terms, year) {
  const millennia = (year - 2000) / 1000;
  const julian = terms.reduce((sum, term, power) => sum + term * millennia ** power, 0);
  return Math.round((julian - JULIAN_EPOCH) * DAY);
}

// Days since 1970 on the calendar in the widget's time zone.
const dayIn = (ms, timeZone) => {
  const key = new Intl.DateTimeFormat("en-CA", { timeZone }).format(ms);
  return Date.parse(`${key}T00:00:00Z`) / DAY;
};
const today = ctx => dayIn(ctx.now, ctx.timeZone);

// Every turning point from last year to next year, in order.
function turningPoints(ctx) {
  const year = new Date(today(ctx) * DAY).getUTCFullYear();
  return [year - 1, year, year + 1]
    .flatMap(each => SEASONS.map(season => ({ ...season, at: seasonMoment(season.terms, each) })))
    .sort((a, b) => a.at - b.at);
}

const kindShown = ctx => (ctx.state.kind === "equinox" ? "equinox" : "solstice");
const daysTo = (ctx, point) => dayIn(point.at, ctx.timeZone) - today(ctx);
const ahead = ctx => turningPoints(ctx).filter(point => daysTo(ctx, point) >= 0);
const nextShown = ctx => ahead(ctx).find(point => point.kind === kindShown(ctx));

// How far through the gap since the last turning point of the same kind.
function progress(ctx, point) {
  const before = turningPoints(ctx)
    .filter(other => other.kind === point.kind && other.at < point.at)
    .at(-1);
  const total = dayIn(point.at, ctx.timeZone) - dayIn(before.at, ctx.timeZone);
  return 1 - daysTo(ctx, point) / total;
}

// Sunrise to sunset in seconds at LATITUDE on a day, from the sun's declination at noon,
// with 0.833 degrees for the sun's rim and refraction.
function daylight(day) {
  const sinceJ2000 = day + 0.5 + JULIAN_EPOCH - 2451545;
  const anomaly = (357.529 + 0.98560028 * sinceJ2000) * RAD;
  const meanLongitude = 280.459 + 0.98564736 * sinceJ2000;
  const longitude =
    (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const declination = Math.asin(Math.sin(23.44 * RAD) * Math.sin(longitude));
  const cosHour =
    (Math.sin(-0.833 * RAD) - Math.sin(LATITUDE * RAD) * Math.sin(declination)) /
    (Math.cos(LATITUDE * RAD) * Math.cos(declination));
  if (cosHour >= 1) return 0;
  if (cosHour <= -1) return 86400;
  return ((2 * Math.acos(cosHour)) / RAD / 15) * 3600;
}

const daylightChange = ctx => Math.round(daylight(today(ctx)) - daylight(today(ctx) - 1));
const hoursMinutes = seconds =>
  `${Math.floor(seconds / 3600)}h ${Math.round((seconds % 3600) / 60)}m`;
const minutesSeconds = seconds => {
  const size = Math.abs(seconds);
  return `${size >= 60 ? `${Math.floor(size / 60)}m ` : ""}${size % 60}s`;
};

function changeText(ctx, short = false) {
  const change = daylightChange(ctx);
  if (change === 0) return short ? "Daylight same" : "Same daylight as yesterday";
  if (short) return `Daylight ${change > 0 ? "+" : "-"}${minutesSeconds(change)}`;
  return `${minutesSeconds(change)} ${change > 0 ? "more" : "less"} daylight`;
}

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const daysText = days => (days === 0 ? "Today" : plural(days, "day"));
const dateOf = (ctx, point, options = { weekday: "short", month: "short", day: "numeric" }) =>
  new Date(dayIn(point.at, ctx.timeZone) * DAY).toLocaleDateString(ctx.locale, {
    ...options,
    timeZone: "UTC",
  });
const timeOf = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });
const iconOf = point => (point.kind === "solstice" ? "sun" : "circle-half");

const kindTabs = ctx =>
  ui.tabs(
    [
      ["solstice", "Solstice"],
      ["equinox", "Equinox"],
    ],
    kindShown(ctx),
    "toggle",
  );

// The days left inside a ring that fills as the day comes closer.
function dial(ctx, point, diameter, size) {
  const days = daysTo(ctx, point);
  const center =
    days === 0
      ? ui.icon(iconOf(point), size, `${point.name} today`)
      : VStack(
          { spacing: 0, label: `${plural(days, "day")} to go` },
          ui.text(days, size, "bold", {
            minScale: 0.6,
            contentTransition: "numericText",
            accentable: true,
            ...plain,
          }),
          ui.tertiary(days === 1 ? "day" : "days", fontSize.body),
        );
  return ui.ring(diameter, progress(ctx, point), center);
}

const facts = (ctx, point) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(`Next ${point.kind}`),
    ui.text(point.name, fontSize.number, "bold", { minScale: 0.7 }),
    ui.text(`${dateOf(ctx, point)}, ${timeOf(ctx, point.at)}`, fontSize.body, "semibold", {
      minScale: 0.8,
    }),
    ui.text(changeText(ctx), fontSize.body, "regular", { color: ui.accent.text, minScale: 0.8 }),
  );

function upcomingList(ctx, room) {
  const points = ahead(ctx).slice(0, 4);
  const height = Math.max(32, Math.min(48, Math.floor(room / points.length)));
  const shown = nextShown(ctx);
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("The year's turning points"),
    points.map(point =>
      HStack(
        { spacing: 12, height, ...fullWidth },
        ui.text(point.name, fontSize.body, "semibold", fullWidth),
        ui.secondary(dateOf(ctx, point, { month: "short", day: "numeric" }), fontSize.body, plain),
        ui.text(daysText(daysTo(ctx, point)), fontSize.body, "semibold", {
          ...plain,
          color: point === shown ? ui.accent.text : palette.label,
          width: 72,
          textAlign: "trailing",
          frameAlign: "trailing",
        }),
      ),
    ),
  );
}

// Daylight through the year, one point every two weeks.
function daylightYear(ctx, height) {
  const year = new Date(today(ctx) * DAY).getUTCFullYear();
  const first = Date.UTC(year, 0, 1) / DAY;
  const hours = Array.from({ length: 27 }, (_, index) => daylight(first + index * 14) / 3600);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(`Daylight in ${PLACE}`, fontSize.body, "semibold", fullWidth),
      ui.secondary(`${hoursMinutes(daylight(today(ctx)))} today`, fontSize.body, plain),
    ),
    ui.curve(hours, { height }),
  );
}

function renderSmall(ctx, point) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.text(point.name, fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
    ui.space(2),
    ui.text(daysText(daysTo(ctx, point)), fontSize.hero, "bold", {
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.7,
      ...fullWidth,
    }),
    ui.space(4),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(
        dateOf(ctx, point, { month: "short", day: "numeric" }),
        fontSize.body,
        fullWidth,
      ),
      ui.iconButton("toggle", {
        icon: kindShown(ctx) === "solstice" ? "circle-half" : "sun",
        label: kindShown(ctx) === "solstice" ? "Show the next equinox" : "Show the next solstice",
      }),
    ),
  );
}

function renderMedium(ctx, point) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 6, ...stretch },
      ui.text(point.name, 20, "bold", { minScale: 0.8 }),
      ui.secondary(`${dateOf(ctx, point)}, ${timeOf(ctx, point.at)}`, fontSize.body, {
        minScale: 0.8,
      }),
      ui.text(changeText(ctx), fontSize.body, "regular", { color: ui.accent.text, minScale: 0.8 }),
      ui.space(0),
      kindTabs(ctx),
    ),
    dial(ctx, point, 104, fontSize.number),
  );
}

function renderLarge(ctx, point) {
  const extraLarge = ctx.family === "extraLarge";
  const diameter = extraLarge ? 128 : 100;
  const used = diameter + 12 + 28 + 12 + (extraLarge ? 132 + 16 : 0) + 20;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      facts(ctx, point),
      dial(ctx, point, diameter, fontSize.hero),
    ),
    ui.gap(12),
    kindTabs(ctx),
    ui.gap(12),
    extraLarge ? [daylightYear(ctx, 96), ui.gap(16)] : null,
    upcomingList(ctx, ctx.height - 40 - used),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { kind: "solstice" },
  refreshMinutes: 720,

  // Redraw just after the next three midnights.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(ctx.now)
      .filter(part => part.type !== "literal")
      .map(part => Number(part.value));
    const [hour, minute, second] = parts;
    const midnight = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 - (ctx.now % 1000);
    return [1, 2, 3].map(days => ({ at: midnight + days * DAY + 1000, state: {} }));
  },

  actions: {
    // Tabs pass { value }; the small button flips to the other kind.
    toggle(ctx, args) {
      const chosen = args?.value;
      ctx.state.kind =
        chosen === "solstice" || chosen === "equinox"
          ? chosen
          : kindShown(ctx) === "solstice"
            ? "equinox"
            : "solstice";
    },
  },

  render(ctx) {
    const point = nextShown(ctx);
    if (ctx.family === "small") return renderSmall(ctx, point);
    if (ctx.family === "medium") return renderMedium(ctx, point);
    return renderLarge(ctx, point);
  },

  lockScreen: {
    circular: ctx => {
      const point = nextShown(ctx);
      const days = daysTo(ctx, point);
      return VStack(
        { spacing: 0 },
        Icon(iconOf(point), { font: 17, label: point.name }),
        Text(days === 0 ? "Today" : `${days}d`, {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const point = nextShown(ctx);
      const days = daysTo(ctx, point);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon(iconOf(point), { font: 14 }),
          Text(point.name, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(
          `${days === 0 ? "Today" : `In ${plural(days, "day")}`}, ${dateOf(ctx, point, { month: "short", day: "numeric" })}`,
          {
            font: 15,
            lineLimit: 1,
          },
        ),
        Text(changeText(ctx, true), { font: 15, lineLimit: 1 }),
      );
    },
    inline: ctx => {
      const point = nextShown(ctx);
      const days = daysTo(ctx, point);
      return Text(
        `${point.kind === "solstice" ? "Solstice" : "Equinox"} ${days === 0 ? "today" : `in ${plural(days, "day")}`}`,
      );
    },
  },
};
