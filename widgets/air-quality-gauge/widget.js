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

// Air Quality Gauge: the air quality index where you are, with its band, the main pollutant
// and the next 12 hours.

const SCALE = "european"; // "european" (0 to 100) or "us" (0 to 500)
const HOURS_AHEAD = 12;
const API = "https://air-quality-api.open-meteo.com/v1/air-quality";

const SCALES = {
  european: {
    key: "european_aqi",
    edges: [0, 20, 40, 60, 80, 100],
    words: ["Good", "Fair", "Moderate", "Poor", "Very poor", "Extremely poor"],
    tones: ["green", "teal", "yellow", "orange", "red", "purple"],
  },
  us: {
    key: "us_aqi",
    edges: [0, 50, 100, 150, 200, 300],
    words: ["Good", "Moderate", "Unhealthy for some", "Unhealthy", "Very unhealthy", "Hazardous"],
    tones: ["green", "yellow", "orange", "red", "purple", "purple"],
  },
};
const scale = SCALES[SCALE];
const top = scale.edges.at(-1);

// The pollutants the index is made of: API field, short name, name in words.
const POLLUTANTS = [
  ["pm2_5", "PM2.5", "fine dust"],
  ["pm10", "PM10", "coarse dust"],
  ["nitrogen_dioxide", "NO₂", "nitrogen dioxide"],
  ["ozone", "O₃", "ozone"],
  ["sulphur_dioxide", "SO₂", "sulphur dioxide"],
];

const ui = designSystem("teal");

function bandOf(value) {
  const next = scale.edges.findIndex((edge, index) => index > 0 && value < edge);
  return next < 0 ? scale.words.length - 1 : next - 1;
}

const hourText = (ctx, ms, zone, withMinutes) =>
  new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    ...(withMinutes && ctx.units.hours === 24 ? { minute: "2-digit" } : {}),
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: zone,
  }).format(ms);

// Everything the sizes show, worked out from the saved reading.
function facts(ctx) {
  const reading = ctx.state.reading;
  if (!reading) return null;
  const band = bandOf(reading.value);
  const ranked = POLLUTANTS.filter(([key]) => (reading.parts[key]?.index ?? null) !== null).sort(
    ([a], [b]) => reading.parts[b].index - reading.parts[a].index,
  );
  const peak = reading.hours.reduce((best, hour) => (hour.value > best.value ? hour : best), {
    value: -1,
  });
  return {
    ...reading,
    band,
    word: scale.words[band],
    look: designSystem(scale.tones[band]),
    main: ranked[0] ?? null,
    peak: peak.value >= 0 ? peak : null,
  };
}

const mainLine = (air, long) =>
  air.main ? `Mainly ${long ? air.main[2] : air.main[1]}` : "No main pollutant";

function peakLine(ctx, air) {
  if (!air.peak) return "No forecast";
  const when =
    air.peak === air.hours[0] ? "now" : `at ${hourText(ctx, air.peak.at, air.zone, true)}`;
  return `Peak ${air.peak.value} ${when}`;
}

// Five bars in a row, one per band, each filled as far as the index reaches into it.
const bandBar = (air, height = 8) =>
  HStack(
    { spacing: 3, maxWidth: "infinity", label: air.word },
    scale.edges
      .slice(1)
      .map((edge, index) =>
        air.look.bar((air.value - scale.edges[index]) / (edge - scale.edges[index]), { height }),
      ),
  );

const reading = (air, size) =>
  HStack(
    { spacing: 8, align: "firstTextBaseline", ...fullWidth },
    air.look.text(air.value, size, "bold", { ...plain, accentable: true }),
    air.look.text(air.word, fontSize.title, "semibold", {
      color: air.look.accent.text,
      minScale: 0.7,
    }),
  );

function nextHours(ctx, air, height, labelled) {
  const values = air.hours.map(hour => hour.value);
  return air.look.columns(values, {
    max: Math.max(scale.edges[2], ...values),
    height,
    width: labelled ? 10 : 6,
    current: 0,
    labels: air.hours.map((hour, index) => {
      if (!labelled) return "";
      if (index === 0) return "Now";
      return index % 3 ? "" : hourText(ctx, hour.at, air.zone, false);
    }),
    names: air.hours.map((hour, index) =>
      index === 0 ? "Now" : hourText(ctx, hour.at, air.zone, true),
    ),
  });
}

const refreshButton = air =>
  air.look.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const pollutantRow = (air, [key, name]) => {
  const part = air.parts[key];
  return HStack(
    { spacing: 12, height: 32, ...fullWidth },
    air.look.text(name, fontSize.body, "semibold", { width: 56, frameAlign: "leading" }),
    air.look.bar((part?.index ?? 0) / top),
    air.look.secondary(
      (part?.amount ?? null) === null ? "No data" : `${Math.round(part.amount)} µg/m³`,
      15,
      {
        width: 84,
        frameAlign: "trailing",
        ...plain,
      },
    ),
  );
};

function renderSmall(ctx, air) {
  const showHours = ctx.state.view === "hours";
  const look = air.look;
  return VStack(
    { ...look.root, align: "leading", spacing: 0 },
    look.header(showHours ? "Next 12 h" : "Air quality", {
      trailing: look.iconButton("toggle", {
        icon: showHours ? "gauge" : "chart-bar",
        label: showHours ? "Show the gauge" : "Show the next 12 hours",
      }),
    }),
    look.space(4),
    showHours
      ? [nextHours(ctx, air, 52, false), look.gap(8), look.secondary(peakLine(ctx, air), 13)]
      : [
          reading(air, fontSize.hero),
          look.gap(6),
          bandBar(air),
          look.gap(8),
          look.secondary(mainLine(air), 13),
        ],
  );
}

const title = air => (air.place ? `Air in ${air.place}` : "Air quality");

function renderMedium(ctx, air) {
  const look = air.look;
  return HStack(
    { ...look.root, spacing: 20, align: "top" },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      look.secondary(title(air), fontSize.body, { minScale: 0.8 }),
      look.gap(4),
      reading(air, fontSize.hero),
      look.gap(6),
      bandBar(air, 10),
      look.space(8),
      look.secondary(mainLine(air), 13),
    ),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      look.header("Next 12 h", { trailing: refreshButton(air) }),
      look.space(6),
      nextHours(ctx, air, 48, false),
      look.gap(8),
      look.secondary(peakLine(ctx, air), 13),
    ),
  );
}

function renderLarge(ctx, air) {
  const look = air.look;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...look.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      look.secondary(title(air), fontSize.body, { minScale: 0.8, ...fullWidth }),
      refreshButton(air),
    ),
    reading(air, 48),
    look.gap(8),
    bandBar(air, 10),
    look.gap(8),
    look.secondary(mainLine(air, true), fontSize.body, fullWidth),
    look.space(16),
    look.header("Next 12 hours", { trailing: peakLine(ctx, air) }),
    look.gap(8),
    nextHours(ctx, air, extraLarge ? 90 : 60, true),
    extraLarge
      ? [
          look.space(16),
          look.header("Pollutants", { trailing: "µg/m³ now" }),
          POLLUTANTS.map(pollutant => pollutantRow(air, pollutant)),
        ]
      : null,
  );
}

const waiting = ctx =>
  VStack(
    { ...ui.root },
    ctx.loadError
      ? ui.empty("wifi-slash", "No reading", "Check your connection or location access")
      : ui.empty("wind", "Finding you", "Air quality loads once your location is known"),
  );

widget = {
  layout: 2,
  initialState: { reading: null, view: "gauge" },
  refreshMinutes: 60,

  async load() {
    const here = await location.current({ maxAge: 900, place: true });
    const fields = [scale.key, ...POLLUTANTS.flatMap(([key]) => [`${scale.key}_${key}`, key])];
    // Two decimals is about 1 km, close enough for air quality.
    const query = [
      `latitude=${here.latitude.toFixed(2)}`,
      `longitude=${here.longitude.toFixed(2)}`,
      `current=${fields.join(",")}`,
      `hourly=${scale.key}`,
      `forecast_hours=${HOURS_AHEAD + 1}`,
      "timezone=auto",
      "timeformat=unixtime",
    ].join("&");
    const response = await fetch(`${API}?${query}`);
    if (!response.ok) throw new Error(`Air quality answered ${response.status}`);
    const { current, hourly, timezone } = await response.json();
    if (typeof current?.[scale.key] !== "number")
      throw new Error("No air quality index in the reply");
    const now = current.time * 1000;
    const hours = (hourly?.time ?? [])
      .map((time, index) => ({ at: time * 1000, value: Math.round(hourly[scale.key][index]) }))
      .filter(hour => hour.at >= now - 3600000 && Number.isFinite(hour.value))
      .slice(0, HOURS_AHEAD + 1);
    const parts = Object.fromEntries(
      POLLUTANTS.map(([key]) => [
        key,
        { index: current[`${scale.key}_${key}`] ?? null, amount: current[key] ?? null },
      ]),
    );
    return {
      reading: {
        value: Math.round(current[scale.key]),
        zone: timezone,
        hours,
        parts,
        place: here.place?.city ?? here.place?.name ?? "",
      },
    };
  },

  actions: {
    toggle(ctx) {
      ctx.state.view = ctx.state.view === "hours" ? "gauge" : "hours";
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const air = facts(ctx);
    if (!air) return waiting(ctx);
    if (ctx.family === "small") return renderSmall(ctx, air);
    if (ctx.family === "medium") return renderMedium(ctx, air);
    return renderLarge(ctx, air);
  },

  lockScreen: {
    circular(ctx) {
      const air = facts(ctx);
      return Gauge({
        value: Math.min(air?.value ?? 0, top),
        max: top,
        valueLabel: air ? String(air.value) : "–",
        label: "AQI",
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      const air = facts(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Air quality", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(air ? `${air.value}, ${air.word}` : "No reading", { font: 15, lineLimit: 1 }),
        air ? Text(mainLine(air), { font: 15, lineLimit: 1, minScale: 0.7 }) : null,
      );
    },
    inline(ctx) {
      const air = facts(ctx);
      return Text(air ? `Air ${air.value}, ${air.word}` : "Air quality");
    },
  },
};
