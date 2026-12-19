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

// Laundry Dry Window: the best hours to dry washing outside today or tomorrow, where you are.

const GOOD = 50; // drying score, 0 to 100, that counts as a good hour
const FAIR = 35; // and as a fair one
const HOUR = 3600000;
const DAYS = [
  ["today", "Today"],
  ["tomorrow", "Tomorrow"],
];
const API = "https://api.open-meteo.com/v1/forecast";
const FIELDS =
  "temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m,shortwave_radiation";

const ui = designSystem("teal");

const share = (value, top) => Math.min(1, Math.max(0, value / top));

// How well one hour dries: sun, wind, dry air and warmth, cut by the chance of rain. Rain falling: 0.
function score(hour) {
  if (hour.rainMm > 0.1 || hour.rainChance >= 50) return 0;
  const weather =
    0.35 * share(hour.sun, 400) +
    0.25 * share(hour.wind, 20) +
    0.25 * share(100 - hour.humidity, 50) +
    0.15 * share(hour.temp - 2, 18);
  return Math.round(100 * weather * (1 - (0.8 * hour.rainChance) / 100));
}

// A time in the forecast's own time zone, in the iPhone's 12 or 24 hour style.
function clock(ctx, ms, withMinutes = true) {
  const text = new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    ...(withMinutes ? { minute: "2-digit" } : {}),
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: ctx.state.weather?.zone ?? ctx.timeZone,
  });
  return text.replace(":00 ", " ");
}

const windText = (ctx, kmh) =>
  ctx.units.system === "us" ? `${Math.round(kmh * 0.621)} mph` : `${Math.round(kmh)} km/h`;
const tempText = (ctx, celsius) =>
  ctx.units.temperature === "fahrenheit"
    ? `${Math.round((celsius * 9) / 5 + 32)}°F`
    : `${Math.round(celsius)}°C`;

// The longest run of hours at or above `min`, among the hours still open.
function longestRun(hours, isOpen, min) {
  let best = null;
  for (let start = 0; start < hours.length; start++) {
    if (!isOpen(start) || hours[start].score < min) continue;
    let end = start;
    while (end + 1 < hours.length && hours[end + 1].score >= min) end++;
    if (!best || end - start > best.end - best.start) best = { start, end };
    start = end;
  }
  return best;
}

const average = (hours, key) =>
  hours.reduce((sum, hour) => sum + hour[key], 0) / Math.max(1, hours.length);

// One day's daylight hours with their scores, and its best drying window still to come.
function plan(ctx, which) {
  const weather = ctx.state.weather;
  const day = weather?.days[which === "tomorrow" ? 1 : 0];
  if (!day) return null;
  const hours = weather.hours
    .filter(hour => hour.at + HOUR > day.rise && hour.at < day.set)
    .map(hour => ({ ...hour, score: score(hour) }));
  const from = which === "today" ? ctx.now - HOUR : 0;
  const isOpen = index => hours[index].at > from;
  const good = longestRun(hours, isOpen, GOOD);
  const run = good ?? longestRun(hours, isOpen, FAIR);
  const open = hours.filter((_, index) => isOpen(index));
  const slot = run && {
    ...run,
    grade: good ? "good" : "fair",
    from: hours[run.start].at,
    to: Math.min(hours[run.end].at + HOUR, day.set),
  };
  const part = slot ? hours.slice(slot.start, slot.end + 1) : open;
  const wet = open.find(hour => hour.rainChance >= 50 || hour.rainMm > 0.1);
  let why = wet ? `Rain from ${clock(ctx, wet.at)}` : "Too damp and still";
  if (slot) {
    why = `${slot.grade === "good" ? "Good" : "Fair"}, ${average(part, "wind") >= 15 ? "breezy" : "light wind"}`;
  }
  return {
    which,
    hours,
    from,
    window: slot,
    late: open.length === 0,
    part,
    why,
    rainChance: Math.max(0, ...part.map(hour => hour.rainChance)),
    wind: average(part, "wind"),
    humidity: Math.round(average(part, "humidity")),
    warmest: Math.max(...part.map(hour => hour.temp)),
  };
}

const today = ctx => plan(ctx, "today");
const chosenDay = ctx => ctx.state.day ?? (today(ctx)?.late ? "tomorrow" : "today");
const lockPlan = ctx => (today(ctx)?.late ? plan(ctx, "tomorrow") : today(ctx));

// `short` is the status line for small, which has room for about 18 characters.
function words(ctx, p) {
  if (p.late)
    return { label: "Today", value: "Too late", line: "The light is gone", short: "Light gone" };
  const label = p.which === "today" ? "Dry today from" : "Dry tomorrow from";
  if (!p.window) return { label, value: "Indoors", line: p.why, short: p.why };
  return {
    label,
    value: clock(ctx, p.window.from),
    line: `Until ${clock(ctx, p.window.to)}, ${p.window.grade}`,
    short: `Until ${clock(ctx, p.window.to)}`,
  };
}

// The day's hours as capsules: taller dries better, the window in full colour, past hours small.
function hourBars(ctx, p, height, labels) {
  const every = Math.max(2, Math.ceil(p.hours.length / 6));
  return HStack(
    { spacing: 0, align: "bottom", maxWidth: "infinity" },
    p.hours.map((hour, index) => {
      const inWindow = p.window && index >= p.window.start && index <= p.window.end;
      const past = hour.at <= p.from;
      return [
        index > 0 ? ui.space(2) : null,
        VStack(
          { spacing: 6 },
          ZStack(
            { align: "bottom", width: 8, height },
            Capsule({
              fill: inWindow
                ? ui.accent.fill
                : past
                  ? ui.track
                  : { color: ui.accent.fill, opacity: 0.35 },
              width: 8,
              height: past ? 8 : Math.max(8, (height * hour.score) / 100),
              accentable: inWindow,
            }),
          ),
          labels
            ? ui.tertiary(index % every ? " " : clock(ctx, hour.at, false), fontSize.caption, {
                fixedSize: true,
              })
            : null,
        ),
      ];
    }),
  );
}

const fact = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(value, fontSize.title, "semibold", plain),
  );

function facts(ctx, p) {
  const known = p.part.length > 0;
  const show = text => (known ? text : "None");
  return VStack(
    { spacing: 12, ...fullWidth },
    HStack(
      { spacing: 16 },
      fact("Rain chance", show(`${p.rainChance}%`)),
      fact("Wind", show(windText(ctx, p.wind))),
    ),
    HStack(
      { spacing: 16 },
      fact("Humidity", show(`${p.humidity}%`)),
      fact("Warmest", show(tempText(ctx, p.warmest))),
    ),
  );
}

function hourList(ctx, p, room) {
  const first = Math.max(
    0,
    p.hours.findIndex(hour => hour.at > p.from),
  );
  const count = ui.rowsThatFit(room - 24, 32, p.hours.length - first);
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Hour by hour", { icon: "clock" }),
    p.hours.slice(first, first + count).map(hour =>
      HStack(
        { spacing: 12, height: 32, ...fullWidth },
        ui.text(clock(ctx, hour.at, false), fontSize.body, "semibold", {
          width: 56,
          frameAlign: "leading",
          ...plain,
        }),
        ui.bar(hour.score / 100),
        ui.secondary(`${hour.rainChance}%`, fontSize.body, {
          width: 44,
          frameAlign: "trailing",
          ...plain,
        }),
        ui.secondary(windText(ctx, hour.wind), fontSize.body, {
          width: 64,
          frameAlign: "trailing",
          ...plain,
        }),
      ),
    ),
  );
}

const dayTabs = which => ui.tabs(DAYS, which, "show");
const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function renderSmall(ctx, p) {
  const shown = words(ctx, p);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.hero(shown.label, shown.value),
    ui.secondary(shown.short, fontSize.body, { minScale: 0.7, padding: { top: 2 }, ...fullWidth }),
    ui.space(6),
    dayTabs(p.which),
  );
}

function renderMedium(ctx, p) {
  const shown = words(ctx, p);
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.hero(shown.label, shown.value, shown.line),
      ui.space(6),
      dayTabs(p.which),
    ),
    VStack(
      { align: "trailing", spacing: 0, width: 120, maxHeight: "infinity" },
      refresh(),
      ui.space(8),
      p.hours.length ? hourBars(ctx, p, 56, false) : ui.icon("t-shirt", 40, "Laundry"),
    ),
  );
}

function renderLarge(ctx, p) {
  const shown = words(ctx, p);
  const top = HStack(
    { spacing: 8, align: "top" },
    ui.hero(shown.label, shown.value, shown.line),
    refresh(),
  );
  if (ctx.family === "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      top,
      ui.gap(16),
      facts(ctx, p),
      ui.gap(16),
      hourList(ctx, p, ctx.height - 40 - 76 - 16 - 104 - 16 - 16 - 28),
      ui.space(16),
      dayTabs(p.which),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    top,
    ui.gap(16),
    p.hours.length ? hourBars(ctx, p, 56, true) : null,
    ui.gap(16),
    facts(ctx, p),
    ui.space(8),
    dayTabs(p.which),
  );
}

async function loadForecast() {
  const here = await location.current({ maxAge: 1800 });
  const query =
    `?latitude=${here.latitude.toFixed(2)}&longitude=${here.longitude.toFixed(2)}` +
    `&hourly=${FIELDS}&daily=sunrise,sunset&forecast_days=2&timezone=auto&timeformat=unixtime`;
  const response = await fetch(API + query);
  if (!response.ok) throw new Error(`Forecast request failed: ${response.status}`);
  const body = await response.json();
  const hourly = body.hourly;
  const daily = body.daily;
  if (!Array.isArray(hourly?.time) || !Array.isArray(daily?.time)) {
    throw new Error("No forecast in the reply");
  }
  return {
    weather: {
      zone: body.timezone,
      days: daily.time.map((_, index) => ({
        rise: daily.sunrise[index] * 1000,
        set: daily.sunset[index] * 1000,
      })),
      hours: hourly.time.map((time, index) => ({
        at: time * 1000,
        temp: hourly.temperature_2m[index],
        humidity: hourly.relative_humidity_2m[index],
        rainChance: hourly.precipitation_probability?.[index] ?? 0,
        rainMm: hourly.precipitation?.[index] ?? 0,
        wind: hourly.wind_speed_10m[index],
        sun: hourly.shortwave_radiation?.[index] ?? 0,
      })),
    },
  };
}

widget = {
  layout: 2,
  initialState: { weather: null, day: null },
  refreshMinutes: 60,

  load: loadForecast,

  // Redraw each hour, so past hours drop out of the window.
  timeline(ctx) {
    const nextHour = Math.floor(ctx.now / HOUR) * HOUR + HOUR;
    return Array.from({ length: 12 }, (_, index) => ({
      at: nextHour + index * HOUR + 1000,
      state: {},
    }));
  },

  actions: {
    show(ctx, args) {
      ctx.state.day = args?.value === "tomorrow" ? "tomorrow" : "today";
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await loadForecast());
    },
  },

  render(ctx) {
    const p = plan(ctx, chosenDay(ctx));
    if (!p) {
      return VStack(
        ui.root,
        ctx.loadError
          ? ui.empty("cloud-slash", "No forecast now", "Check location access")
          : ui.empty("t-shirt", "Drying hours", "Finding you"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, p);
    if (ctx.family === "medium") return renderMedium(ctx, p);
    return renderLarge(ctx, p);
  },

  lockScreen: {
    circular: ctx => {
      const p = lockPlan(ctx);
      return VStack(
        { spacing: 0 },
        Icon("t-shirt", { font: 17, label: "Laundry" }),
        Text(p?.window ? clock(ctx, p.window.from) : "None", {
          font: 15,
          weight: "semibold",
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const p = lockPlan(ctx);
      const range = p?.window && `${clock(ctx, p.window.from)} to ${clock(ctx, p.window.to)}`;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(p?.which === "tomorrow" ? "Laundry tomorrow" : "Laundry today", {
          font: 15,
          weight: "semibold",
        }),
        Text(range ? `Dry ${range}` : p ? "Dry indoors" : "No forecast yet", {
          font: 15,
          lineLimit: 1,
        }),
        Text(p ? p.why : "Waiting", { font: 15, lineLimit: 1 }),
      );
    },
    inline: ctx => {
      const p = lockPlan(ctx);
      return Text(p?.window ? `Dry from ${clock(ctx, p.window.from)}` : "Dry indoors");
    },
  },
};
