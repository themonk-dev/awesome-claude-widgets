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

// Destination Forecast: 5 days of weather where you are going. Tap a day for its hours.

const DESTINATION = "Lisbon"; // the city, as you would type it in a map search

const PLACE_SEARCH =
  "https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=";
const FORECAST = "https://api.open-meteo.com/v1/forecast";
const FORECAST_FIELDS =
  "&timezone=auto&forecast_days=5&current=temperature_2m,weather_code,is_day" +
  "&hourly=temperature_2m,weather_code,precipitation_probability,is_day" +
  "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max";
const HOUR = 3600000;
const DAY_COUNT = 5;

const ui = designSystem("teal");

async function getJson(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`Open-Meteo answered ${reply.status}`);
  return reply.json();
}

// WMO weather codes by range: the highest code each word covers, and its icon.
const WEATHER = [
  [0, "Clear", "sun"],
  [1, "Mostly clear", "sun"],
  [2, "Partly cloudy", "cloud-sun"],
  [3, "Cloudy", "cloud"],
  [48, "Fog", "cloud-fog"],
  [57, "Drizzle", "cloud-rain"],
  [63, "Rain", "cloud-rain"],
  [65, "Heavy rain", "cloud-rain"],
  [67, "Icy rain", "cloud-rain"],
  [77, "Snow", "cloud-snow"],
  [82, "Showers", "cloud-rain"],
  [86, "Snow showers", "cloud-snow"],
  [99, "Storm", "cloud-lightning"],
];
const NIGHT_ICONS = { sun: "moon", "cloud-sun": "cloud-moon" };

function weather(code, night = false) {
  const [, word, icon] = WEATHER.find(([last]) => code >= 0 && code <= last) ?? [
    0,
    "Weather",
    "cloud",
  ];
  return { word, icon: (night && NIGHT_ICONS[icon]) || icon };
}

const skyIcon = (code, night, size = fontSize.title) => {
  const { word, icon } = weather(code ?? -1, night);
  return Icon(icon, { font: size, style: "fill", color: ui.accent.text, label: word });
};

// Forecasts stay in °C; this shows them in the unit the iPhone uses.
const degrees = (ctx, celsius) => {
  if (typeof celsius !== "number") return "-";
  const value = ctx.units.temperature === "fahrenheit" ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(value)}°`;
};

// Open-Meteo gives the place's own dates ("2026-12-18") and hours ("2026-12-18T09:00").
const utcOf = text => Date.parse(`${String(text).slice(0, 16).padEnd(16, "T00:00")}Z`);
const dayAfter = date => new Date(utcOf(date) + 24 * HOUR).toISOString().slice(0, 10);
const weekdayOf = (ctx, date, width = "short") =>
  new Date(utcOf(date)).toLocaleDateString(ctx.locale, { weekday: width, timeZone: "UTC" });
const hourName = (ctx, hour) =>
  ctx.units.hours === 12
    ? `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`
    : String(hour).padStart(2, "0");

function hourAt(state, date, hour) {
  const hours = state.hours;
  if (!hours?.start) return null;
  const index = (utcOf(date) - utcOf(hours.start)) / HOUR + hour;
  if (index < 0 || typeof hours.temp[index] !== "number") return null;
  return {
    temp: hours.temp[index],
    code: hours.code[index],
    rain: hours.rain[index] ?? 0,
    night: hours.day[index] === 0,
  };
}

// Everything the sizes draw, worked out once per render.
function forecast(ctx) {
  const state = ctx.state;
  const local = new Date(ctx.now + (state.offset ?? 0) * 1000);
  const today = local.toISOString().slice(0, 10);
  const hour = local.getUTCHours();
  const days = (state.days ?? []).filter(day => day.date >= today).slice(0, DAY_COUNT);
  const first = days[0];
  const picked = days.find(day => day.date === state.picked) ?? null;
  const now = (first && hourAt(state, first.date, hour)) ?? state.current ?? null;
  const temps = days.flatMap(day => [day.low, day.high]).filter(value => typeof value === "number");
  return {
    state,
    today,
    hour,
    days,
    first,
    picked,
    shown: picked ?? first,
    now,
    place: state.place?.name ?? DESTINATION,
    word: weather(now?.code ?? first?.code ?? -1, now?.night).word,
    low: Math.min(...temps),
    high: Math.max(...temps),
  };
}

const dayName = (ctx, view, day, width) =>
  day.date === view.today ? "Today" : weekdayOf(ctx, day.date, width);
const highLow = (ctx, day) => `H ${degrees(ctx, day.high)}  L ${degrees(ctx, day.low)}`;

// What to wear, from the day's high in °C and its chance of rain.
function toWear(day) {
  const high = day.high ?? 15;
  const wet = (day.rain ?? 0) >= 50;
  const layer =
    high < 8 ? "Warm coat" : high < 15 ? "Jacket" : high < 22 ? "Light layer" : "T-shirt";
  return {
    icon: wet ? "umbrella" : high < 15 ? "hoodie" : "t-shirt",
    text: wet ? `${layer} and umbrella` : layer,
  };
}

// The day's low to high as a capsule on the range of all the days.
function range(view, day) {
  const span = Math.max(1, view.high - view.low);
  const from = toShare((day.low - view.low) / span);
  const to = Math.max(from + 0.04, toShare((day.high - view.low) / span));
  return ZStack(
    { height: 6, maxWidth: "infinity" },
    Capsule({ fill: ui.track, height: 6, maxWidth: "infinity" }),
    Path({
      d: [
        ["M", from, 0.5],
        ["L", Math.min(1, to), 0.5],
      ],
      stroke: ui.accent.fill,
      lineWidth: 6,
      lineCap: "round",
      accentable: true,
      ...stretch,
    }),
  );
}

// Hours of a day as columns: from now every 2 hours today, else every 3 hours from 6 AM.
function hourStrip(ctx, view, day, { count = 6, withRain = false } = {}) {
  const isToday = day.date === view.today;
  const start = isToday ? view.hour : 6;
  const step = isToday ? 2 : 3;
  const cells = [];
  for (let index = 0; index < count; index += 1) {
    const hour = start + index * step;
    const date = hour >= 24 ? dayAfter(day.date) : day.date;
    const slot = hourAt(view.state, date, hour % 24);
    if (slot) cells.push({ hour: hour % 24, slot, first: isToday && index === 0 });
  }
  if (cells.length === 0) return ui.tertiary("No hours for this day", fontSize.caption, fullWidth);
  return HStack(
    { spacing: 0, ...fullWidth },
    cells.map(({ hour, slot, first }) =>
      VStack(
        { spacing: 6, maxWidth: "infinity" },
        ui.tertiary(first ? "Now" : hourName(ctx, hour), fontSize.caption, plain),
        skyIcon(slot.code, slot.night),
        ui.text(degrees(ctx, slot.temp), fontSize.body, "semibold", plain),
        withRain
          ? ui.text(`${slot.rain}%`, fontSize.caption, "regular", {
              ...plain,
              color: slot.rain >= 30 ? ui.accent.text : palette.tertiaryLabel,
            })
          : null,
      ),
    ),
  );
}

const shownPanel = (props, shown, ...children) =>
  shown ? ui.panel({ padding: 0, ...props }, ...children) : VStack(props, ...children);

// A day row, like the Weather app: day, icon, rain, low, range and high. The row picks the day.
const dayRow = (ctx, view, day, height) =>
  Button(
    { action: "pickDay", args: { date: day.date } },
    shownPanel(
      { spacing: 0 },
      day === view.shown,
      HStack(
        { spacing: 10, height, padding: { horizontal: 8 }, ...fullWidth },
        ui.text(dayName(ctx, view, day), fontSize.body, "semibold", {
          width: 54,
          frameAlign: "leading",
        }),
        skyIcon(day.code, false),
        ui.text((day.rain ?? 0) >= 20 ? `${day.rain}%` : "", fontSize.caption, "semibold", {
          ...plain,
          color: ui.accent.text,
          width: 36,
          frameAlign: "leading",
        }),
        ui.secondary(degrees(ctx, day.low), fontSize.body, {
          ...plain,
          width: 34,
          frameAlign: "trailing",
        }),
        range(view, day),
        ui.text(degrees(ctx, day.high), fontSize.body, "semibold", {
          ...plain,
          width: 34,
          frameAlign: "trailing",
        }),
      ),
    ),
  );

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const nowTemp = (ctx, view, size) =>
  ui.text(view.now ? degrees(ctx, view.now.temp) : "-", size, "bold", {
    minScale: 0.6,
    accentable: true,
    ...plain,
  });

const summary = (ctx, view) =>
  HStack(
    { spacing: 12, ...fullWidth },
    nowTemp(ctx, view, fontSize.hero),
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.text(view.place, fontSize.body, "semibold"),
      ui.secondary(`${view.word}, ${highLow(ctx, view.first)}`, fontSize.body, { minScale: 0.8 }),
    ),
    refresh(),
  );

function wearPanel(ctx, view) {
  const wear = toWear(view.shown);
  const when =
    view.shown.date === view.today ? "today" : `on ${weekdayOf(ctx, view.shown.date, "long")}`;
  return ui.panel(
    { padding: 12 },
    HStack(
      { spacing: 10, ...fullWidth },
      ui.icon(wear.icon, fontSize.title),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.tertiary(`To wear ${when}`),
        ui.text(wear.text, fontSize.body, "semibold"),
      ),
    ),
  );
}

function renderSmall(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, align: "top", ...fullWidth },
      ui.text(view.place, fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
      skyIcon(view.now?.code ?? view.first.code, view.now?.night, fontSize.number),
    ),
    ui.space(0),
    nowTemp(ctx, view, 48),
    ui.secondary(highLow(ctx, view.first), fontSize.caption),
  );
}

function renderMediumDay(ctx, view, day) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 10, ...fullWidth },
      ui.iconButton("back", { icon: "caret-left", label: "Back to 5 days" }),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(`${dayName(ctx, view, day, "long")} in ${view.place}`, fontSize.body, "semibold", {
          minScale: 0.8,
        }),
        ui.secondary(weather(day.code ?? -1).word, fontSize.caption),
      ),
      ui.text(degrees(ctx, day.high), fontSize.number, "bold", plain),
      ui.secondary(degrees(ctx, day.low), fontSize.title, plain),
    ),
    ui.space(8),
    hourStrip(ctx, view, day),
  );
}

function renderMedium(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(view.place, fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
      refresh(),
    ),
    HStack(
      { spacing: 8, align: "top", ...stretch },
      VStack(
        { align: "leading", spacing: 4, width: 84 },
        nowTemp(ctx, view, fontSize.hero),
        ui.secondary(view.word, fontSize.caption, { minScale: 0.7 }),
      ),
      view.days.map(day =>
        Button(
          { action: "pickDay", args: { date: day.date } },
          VStack(
            { spacing: 4, maxWidth: "infinity" },
            ui.text(weekdayOf(ctx, day.date), fontSize.caption, "semibold"),
            skyIcon(day.code, false),
            ui.text(degrees(ctx, day.high), fontSize.body, "semibold", plain),
            ui.secondary(degrees(ctx, day.low), fontSize.caption, plain),
          ),
        ),
      ),
    ),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  const rowHeight = extraLarge ? 52 : 40;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    summary(ctx, view),
    ui.gap(12),
    extraLarge ? [wearPanel(ctx, view), ui.gap(12)] : null,
    hourStrip(ctx, view, view.shown, { withRain: extraLarge }),
    ui.space(8),
    VStack(
      { spacing: 0, ...fullWidth },
      view.days.map(day => dayRow(ctx, view, day, rowHeight)),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { place: null, days: [], hours: null, current: null, offset: 0, picked: null },
  refreshMinutes: 60,

  async load(ctx) {
    let place = ctx.state.place;
    // The city is looked up once, and again only if DESTINATION changes.
    if (!place || place.query !== DESTINATION) {
      const found = (await getJson(PLACE_SEARCH + encodeURIComponent(DESTINATION)))?.results?.[0];
      if (typeof found?.latitude !== "number") throw new Error(`No place found for ${DESTINATION}`);
      place = {
        query: DESTINATION,
        name: String(found.name ?? DESTINATION).slice(0, 24),
        latitude: Number(found.latitude.toFixed(2)),
        longitude: Number(found.longitude.toFixed(2)),
      };
    }
    const reply = await getJson(
      `${FORECAST}?latitude=${place.latitude}&longitude=${place.longitude}${FORECAST_FIELDS}`,
    );
    const daily = reply?.daily;
    if (!daily?.time?.length) throw new Error("No daily forecast in the reply");
    const hourly = reply.hourly ?? {};
    const first = list => (Array.isArray(list) ? list.slice(0, 24 * (DAY_COUNT + 1)) : []);
    const current = reply.current;
    return {
      place,
      days: daily.time.slice(0, DAY_COUNT).map((date, index) => ({
        date,
        code: daily.weather_code?.[index] ?? null,
        high: daily.temperature_2m_max?.[index] ?? null,
        low: daily.temperature_2m_min?.[index] ?? null,
        rain: daily.precipitation_probability_max?.[index] ?? null,
      })),
      hours: {
        start: hourly.time?.[0] ?? `${daily.time[0]}T00:00`,
        temp: first(hourly.temperature_2m),
        code: first(hourly.weather_code),
        rain: first(hourly.precipitation_probability),
        day: first(hourly.is_day),
      },
      current:
        typeof current?.temperature_2m === "number"
          ? {
              temp: current.temperature_2m,
              code: current.weather_code,
              rain: 0,
              night: current.is_day === 0,
            }
          : null,
      offset: reply.utc_offset_seconds ?? 0,
    };
  },

  actions: {
    pickDay(ctx, args) {
      if ((ctx.state.days ?? []).some(day => day.date === args?.date)) ctx.state.picked = args.date;
    },
    back(ctx) {
      ctx.state.picked = null;
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  // Redraw each hour so "now" moves on between loads.
  timeline(ctx) {
    const next = Math.ceil((ctx.now + 1) / HOUR) * HOUR;
    return Array.from({ length: 6 }, (_, index) => ({
      at: next + index * HOUR + 60000,
      state: {},
    }));
  },

  render(ctx) {
    const view = forecast(ctx);
    if (!view.first) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ctx.loadError
          ? ui.empty("cloud-sun", "No forecast right now", "Try again soon.")
          : ui.empty("cloud-sun", DESTINATION, "Loading"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") {
      return view.picked ? renderMediumDay(ctx, view, view.picked) : renderMedium(ctx, view);
    }
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular: ctx => {
      const view = forecast(ctx);
      return VStack(
        { spacing: 2 },
        view.first
          ? skyIcon(view.now?.code ?? view.first.code, view.now?.night)
          : Icon("cloud-sun", { font: 17, label: "Forecast" }),
        Text(view.now ? degrees(ctx, view.now.temp) : "-", {
          font: 15,
          weight: "bold",
          lineLimit: 1,
        }),
      );
    },
    rectangular: ctx => {
      const view = forecast(ctx);
      if (!view.first) {
        return VStack(
          { align: "leading", spacing: 0, ...fullWidth },
          Text(DESTINATION, { font: 15, weight: "semibold" }),
          Text("Forecast soon", { font: 15, lineLimit: 1 }),
        );
      }
      const tomorrow = view.days[1];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${view.place} ${view.now ? degrees(ctx, view.now.temp) : ""}`, {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(`${view.word}, ${highLow(ctx, view.first)}`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.8,
        }),
        tomorrow
          ? Text(
              `${weekdayOf(ctx, tomorrow.date)} ${weather(tomorrow.code ?? -1).word} ${degrees(ctx, tomorrow.high)}`,
              { font: 15, lineLimit: 1, minScale: 0.8 },
            )
          : null,
      );
    },
    inline: ctx => {
      const view = forecast(ctx);
      return Text(
        view.first && view.now
          ? `${view.place} ${degrees(ctx, view.now.temp)} ${view.word}`
          : `Forecast for ${DESTINATION}`,
      );
    },
  },
};
