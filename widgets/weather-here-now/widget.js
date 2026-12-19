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

// Weather Here Now: the temperature and sky where you are, the next 12 hours and the chance
// of rain, from the Open-Meteo forecast.

const RAINY = 30; // a rain chance from this percent up counts as rain

const ui = designSystem("teal");

const API = "https://api.open-meteo.com/v1/forecast";
const HOUR = 3600000;
const VIEWS = [
  ["now", "Now"],
  ["hours", "Hours"],
  ["tomorrow", "Tomorrow"],
];

// WMO weather codes, grouped: the highest code of each group, its words and its icon.
const SKIES = [
  [0, "Clear", "clear"],
  [1, "Mostly clear", "partly"],
  [2, "Partly cloudy", "partly"],
  [3, "Overcast", "cloud"],
  [48, "Fog", "fog"],
  [57, "Drizzle", "drizzle"],
  [67, "Rain", "rain"],
  [77, "Snow", "snow"],
  [82, "Showers", "rain"],
  [86, "Snow showers", "snow"],
  [99, "Thunderstorm", "storm"],
];
const ICONS = {
  partly: "cloud-sun",
  cloud: "cloud",
  fog: "cloud-fog",
  drizzle: "cloud-rain",
  rain: "cloud-rain",
  snow: "cloud-snow",
  storm: "cloud-lightning",
};

const skyOf = code => SKIES.find(([top]) => code <= top) ?? SKIES.at(-1);
const skyWord = code => skyOf(code)[1];
const skyIcon = (code, isDay = true) => {
  const kind = skyOf(code)[2];
  if (kind === "clear") return isDay ? "sun" : "moon";
  return ICONS[kind];
};

const present = value => typeof value === "number" && Number.isFinite(value);
const degrees = (ctx, value) =>
  present(value)
    ? `${Math.round(value)}°${ctx.units.temperature === "fahrenheit" ? "F" : "C"}`
    : "–";

// Times are told in the forecast's own time zone.
function clockText(ctx, ms, withMinutes = true) {
  const twelve = ctx.units.hours === 12;
  return new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    ...(withMinutes || !twelve ? { minute: "2-digit" } : {}),
    hourCycle: twelve ? "h12" : "h23",
    timeZone: ctx.state.forecast?.zone ?? ctx.timeZone,
  }).format(ms);
}

// What a view shows: the big value with its label and line, the rain chance for the ring, the
// hours for the strip and the list, and the sun times.
function factsFor(ctx, view) {
  const forecast = ctx.state.forecast;
  if (!forecast) {
    return { label: "Weather", value: "–", line: "Finding you", rain: null, hours: [], title: "" };
  }
  const { hours, days } = forecast;
  const today = days.findLast(day => day.at <= ctx.now) ?? days[0];
  const tomorrow = days.find(day => day.at > ctx.now);
  if (view === "tomorrow" && tomorrow) {
    const daytime = hours.filter(
      (hour, index) =>
        hour.at >= tomorrow.at + 6 * HOUR && hour.at < tomorrow.at + 24 * HOUR && index % 2 === 0,
    );
    return {
      label: "Tomorrow",
      value: `${Math.round(tomorrow.high)}° / ${degrees(ctx, tomorrow.low)}`,
      line: skyWord(tomorrow.code),
      more: `High ${degrees(ctx, tomorrow.high)}, low ${degrees(ctx, tomorrow.low)}`,
      rain: tomorrow.rain,
      hours: daytime,
      title: "Tomorrow by the hour",
      sun: tomorrow,
      fromNow: false,
    };
  }
  const now = hours.findLast(hour => hour.at <= ctx.now) ?? hours[0];
  const fresh = ctx.now - forecast.at < HOUR;
  const next = hours.filter(hour => hour.at > ctx.now - HOUR).slice(0, 12);
  const wettest = next.reduce(
    (best, hour) => (hour.rain > best.rain ? hour : best),
    next[0] ?? { rain: 0 },
  );
  return {
    label: ctx.state.place || "Here",
    value: degrees(ctx, fresh ? forecast.temperature : now?.temperature),
    line: skyWord(fresh ? forecast.code : now?.code),
    more: today ? `High ${degrees(ctx, today.high)}, low ${degrees(ctx, today.low)}` : "",
    rain: next.length ? wettest.rain : null,
    hours: next,
    title:
      next.length && wettest.rain >= RAINY
        ? `Rain ${wettest.rain}% at ${clockText(ctx, wettest.at)}`
        : "Dry next 12 hours",
    sun: today,
    fromNow: true,
  };
}

// Parts

const rainColor = chance => (chance >= RAINY ? ui.accent.text : palette.tertiaryLabel);

function rainRing(facts, size) {
  const center =
    size < 60
      ? ui.icon("drop", fontSize.title, "Rain chance")
      : VStack(
          { spacing: 2 },
          ui.text(present(facts.rain) ? `${facts.rain}%` : "–", fontSize.title, "bold", {
            contentTransition: "numericText",
          }),
          ui.secondary("Rain"),
        );
  return ui.ring(size, (facts.rain ?? 0) / 100, center);
}

const summary = (facts, { size, big }) =>
  HStack(
    { spacing: 16, ...fullWidth },
    VStack(
      { align: "leading", spacing: 6, ...fullWidth },
      ui.hero(facts.label, facts.value, facts.line),
      big && facts.more ? ui.secondary(facts.more, fontSize.body, plain) : null,
    ),
    rainRing(facts, size),
  );

const viewBar = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.tabs(VIEWS, ctx.state.view, "show"),
    ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" }),
  );

// One hour in the strip: time, sky, temperature and rain chance.
const hourSlot = (ctx, hour, label) =>
  VStack(
    { spacing: 4, width: 46 },
    ui.tertiary(label ?? clockText(ctx, hour.at, false), fontSize.caption, plain),
    Icon(skyIcon(hour.code, hour.isDay), {
      font: fontSize.title,
      color: palette.secondaryLabel,
      label: skyWord(hour.code),
    }),
    ui.text(degrees(ctx, hour.temperature), fontSize.body, "semibold", plain),
    ui.text(`${hour.rain}%`, fontSize.caption, "semibold", {
      color: rainColor(hour.rain),
      ...plain,
    }),
  );

function hourStrip(ctx, facts) {
  if (facts.hours.length === 0)
    return ui.secondary("Hours come with the forecast", fontSize.body, fullWidth);
  const shown = facts.fromNow ? facts.hours.filter((_, index) => index % 2 === 0) : facts.hours;
  return HStack(
    { spacing: 0, ...fullWidth },
    shown
      .slice(0, 6)
      .map((hour, index) => [
        index ? ui.space() : null,
        hourSlot(ctx, hour, facts.fromNow && index === 0 ? "Now" : undefined),
      ]),
  );
}

const hourRow = (ctx, hour) =>
  HStack(
    { spacing: 12, height: 36, ...fullWidth },
    ui.text(clockText(ctx, hour.at), fontSize.body, "semibold", {
      width: 64,
      frameAlign: "leading",
      ...plain,
    }),
    Icon(skyIcon(hour.code, hour.isDay), {
      font: fontSize.title,
      color: palette.secondaryLabel,
      width: 24,
      label: skyWord(hour.code),
    }),
    ui.bar(hour.rain / 100),
    ui.text(`${hour.rain}%`, fontSize.body, "regular", {
      color: rainColor(hour.rain),
      width: 44,
      frameAlign: "trailing",
      ...plain,
    }),
    ui.text(degrees(ctx, hour.temperature), fontSize.body, "semibold", {
      width: 52,
      frameAlign: "trailing",
      ...plain,
    }),
  );

const hourList = (ctx, facts) =>
  facts.hours.length
    ? List(
        { id: "hours", spacing: 0 },
        Header({ height: 28 }, ui.header(facts.title || "Next 12 hours")),
        facts.hours.map(hour => hourRow(ctx, hour)),
      )
    : ui.empty("cloud-sun", "No hours yet", "They come with the forecast");

const sunLine = (ctx, facts) =>
  facts.sun?.sunrise && facts.sun.sunset
    ? ui.tertiary(
        `Sunrise ${clockText(ctx, facts.sun.sunrise)}, sunset ${clockText(ctx, facts.sun.sunset)}`,
        fontSize.caption,
        fullWidth,
      )
    : null;

function renderSmall(ctx) {
  const facts = factsFor(ctx, "now");
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(facts.label, fontSize.body, { minScale: 0.7, ...fullWidth }),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(facts.value, fontSize.hero, "bold", {
        contentTransition: "numericText",
        accentable: true,
        minScale: 0.8,
        ...fullWidth,
      }),
      rainRing(facts, 44),
    ),
    ui.space(4),
    ui.text(facts.line, fontSize.body, "semibold", fullWidth),
    ui.secondary(facts.title, fontSize.caption, { minScale: 0.9, ...fullWidth }),
  );
}

function renderMedium(ctx) {
  const view = ctx.state.view;
  const facts = factsFor(ctx, view);
  return VStack(
    { ...ui.root, spacing: 8 },
    viewBar(ctx),
    view === "hours" ? hourStrip(ctx, facts) : summary(facts, { size: 82, big: false }),
  );
}

function renderLarge(ctx) {
  const view = ctx.state.view;
  const facts = factsFor(ctx, view);
  if (ctx.family === "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      viewBar(ctx),
      ui.gap(16),
      summary(facts, { size: 104, big: true }),
      ui.gap(16),
      hourList(ctx, facts),
      ui.gap(8),
      sunLine(ctx, facts),
    );
  }
  if (view === "hours") {
    return VStack({ ...ui.root, spacing: 0 }, viewBar(ctx), ui.gap(12), hourList(ctx, facts));
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    viewBar(ctx),
    ui.gap(16),
    summary(facts, { size: 96, big: true }),
    ui.gap(16),
    ui.text(facts.fromNow ? facts.title : "Through the day", fontSize.title, "semibold", fullWidth),
    ui.gap(8),
    hourStrip(ctx, facts),
    ui.space(8),
    sunLine(ctx, facts),
  );
}

widget = {
  layout: 2,
  initialState: { forecast: null, place: "", view: "now" },
  refreshMinutes: 30,

  async load(ctx) {
    const here = await location.current({ maxAge: 900, place: true });
    // Two decimals is about 1 km, close enough for a forecast.
    const query = [
      `latitude=${here.latitude.toFixed(2)}`,
      `longitude=${here.longitude.toFixed(2)}`,
      "current=temperature_2m,weather_code,is_day",
      "hourly=temperature_2m,weather_code,precipitation_probability,is_day",
      "daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,sunrise,sunset",
      "forecast_days=2",
      "timezone=auto",
      "timeformat=unixtime",
      `temperature_unit=${ctx.units.temperature === "fahrenheit" ? "fahrenheit" : "celsius"}`,
    ].join("&");
    const response = await fetch(`${API}?${query}`);
    if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
    const { current, hourly, daily, timezone } = await response.json();
    if (!current || !Array.isArray(hourly?.time) || !Array.isArray(daily?.time)) {
      throw new Error("No forecast in the reply");
    }
    return {
      forecast: {
        zone: typeof timezone === "string" ? timezone : null,
        at: current.time * 1000,
        temperature: current.temperature_2m,
        code: current.weather_code,
        hours: hourly.time.map((time, index) => ({
          at: time * 1000,
          temperature: hourly.temperature_2m?.[index] ?? null,
          code: hourly.weather_code?.[index] ?? 3,
          rain: hourly.precipitation_probability?.[index] ?? 0,
          isDay: hourly.is_day?.[index] === 1,
        })),
        days: daily.time.map((time, index) => ({
          at: time * 1000,
          high: daily.temperature_2m_max?.[index] ?? null,
          low: daily.temperature_2m_min?.[index] ?? null,
          code: daily.weather_code?.[index] ?? 3,
          rain: daily.precipitation_probability_max?.[index] ?? 0,
          sunrise: (daily.sunrise?.[index] ?? 0) * 1000,
          sunset: (daily.sunset?.[index] ?? 0) * 1000,
        })),
      },
      place: here.place?.city ?? here.place?.name ?? "",
    };
  },

  actions: {
    show(ctx, { value } = {}) {
      if (VIEWS.some(([key]) => key === value)) ctx.state.view = value;
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  // Draw ahead at each hour so "now" moves on between loads.
  timeline(ctx) {
    const next = Math.ceil((ctx.now + 1000) / HOUR) * HOUR;
    return Array.from({ length: 6 }, (_, index) => ({ at: next + index * HOUR, state: {} }));
  },

  render(ctx) {
    if (!ctx.state.forecast) {
      return VStack(
        ui.root,
        ctx.loadError
          ? ui.empty("wifi-slash", "No forecast now", "Check your connection or location access")
          : ui.empty("cloud-sun", "Finding you", "The forecast loads once your location is known"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular(ctx) {
      const forecast = ctx.state.forecast;
      const facts = factsFor(ctx, "now");
      return VStack(
        { spacing: 0 },
        Icon(forecast ? skyIcon(forecast.code) : "thermometer", {
          font: 17,
          label: forecast ? facts.line : "Weather",
        }),
        Text(facts.value, { font: 17, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      );
    },
    rectangular(ctx) {
      const facts = factsFor(ctx, "now");
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(facts.label, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(`${facts.value} ${facts.line}`, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(present(facts.rain) ? `Rain ${facts.rain}% next 12 h` : "Rain chance soon", {
          font: 15,
          color: palette.secondaryLabel,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline(ctx) {
      const facts = factsFor(ctx, "now");
      return Text(ctx.state.forecast ? `${facts.value} ${facts.line}` : "Weather here");
    },
  },
};
