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

// Airport Conditions: the latest airport weather report (METAR) in plain words, with its flight
// category in the colour pilots know it by.

const AIRPORTS = [
  { icao: "EGLL", code: "LHR", name: "Heathrow" },
  { icao: "EGKK", code: "LGW", name: "Gatwick" },
];

const ui = designSystem("teal");
const REPORTS_URL = `https://aviationweather.gov/api/data/metar?ids=${AIRPORTS.map(a => a.icao).join(",")}&format=json`;

// Flight categories: a colour, what they mean, and how good the flying weather is from 0 to 1.
const CATEGORIES = {
  VFR: { ui: designSystem("green"), meaning: "Good to fly by sight", level: 1 },
  MVFR: { ui: designSystem("blue"), meaning: "Marginal, low cloud or haze", level: 0.75 },
  IFR: { ui: designSystem("red"), meaning: "Instruments only", level: 0.5 },
  LIFR: { ui: designSystem("pink"), meaning: "Very low, instruments only", level: 0.25 },
};

const WEATHER = {
  TS: "thunderstorms",
  RA: "rain",
  DZ: "drizzle",
  SN: "snow",
  SG: "snow grains",
  PL: "ice pellets",
  GR: "hail",
  GS: "small hail",
  FG: "fog",
  BR: "mist",
  HZ: "haze",
  FU: "smoke",
  DU: "dust",
  SA: "sand",
  FZ: "freezing",
  SQ: "squalls",
  SH: "showers",
};
const COVER = {
  FEW: "A few clouds",
  SCT: "Some clouds",
  BKN: "Mostly cloudy",
  OVC: "Overcast",
  OVX: "Sky hidden",
};
const CEILING = new Set(["BKN", "OVC", "OVX"]);
const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

const numberOr = (value, fallback = null) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const feet = value => `${Math.round(value).toLocaleString("en-US")} ft`;
const capital = words => words.charAt(0).toUpperCase() + words.slice(1);

// "-SHRA" reads "light rain showers".
function weatherWords(code) {
  const group = String(code ?? "").split(" ")[0];
  const words = (group.replace(/^[+-]/, "").match(/[A-Z]{2}/g) ?? [])
    .map(pair => WEATHER[pair])
    .filter(Boolean)
    .sort((a, b) => (a === "showers") - (b === "showers"));
  if (words.length === 0) return "";
  const strength = group.startsWith("+") ? "heavy " : group.startsWith("-") ? "light " : "";
  return strength + words.join(" ");
}

// Cloud layers with a known cover, lowest first.
const layersOf = clouds =>
  (Array.isArray(clouds) ? clouds : [])
    .filter(layer => COVER[layer?.cover])
    .map(layer => ({ cover: layer.cover, base: numberOr(layer.base) }))
    .sort((a, b) => (a.base ?? Infinity) - (b.base ?? Infinity));

function categoryOf(report, ceiling, miles) {
  if (CATEGORIES[report.fltCat]) return report.fltCat;
  if (ceiling === null && miles === null) return null;
  const feetUp = ceiling ?? Infinity;
  const seen = miles ?? Infinity;
  if (feetUp < 500 || seen < 1) return "LIFR";
  if (feetUp < 1000 || seen < 3) return "IFR";
  if (feetUp <= 3000 || seen <= 5) return "MVFR";
  return "VFR";
}

// One report from the API, kept small: only what the widget shows.
function readReport(report) {
  const layers = layersOf(report.clouds);
  const ceilingLayer = layers.find(layer => CEILING.has(layer.cover) && layer.base !== null);
  const skyLayer = ceilingLayer ?? layers.at(-1);
  const miles = numberOr(report.visib);
  return {
    time: numberOr(report.obsTime, 0) * 1000,
    temp: numberOr(report.temp),
    dew: numberOr(report.dewp),
    direction: report.wdir === "VRB" ? null : numberOr(report.wdir),
    speed: numberOr(report.wspd),
    gust: numberOr(report.wgst),
    miles,
    milesOrMore: String(report.visib ?? "").includes("+"),
    weather: weatherWords(report.wxString),
    sky: skyLayer ? COVER[skyLayer.cover] : "Clear sky",
    skyBase: skyLayer?.base ?? null,
    ceiling: ceilingLayer?.base ?? null,
    raw: String(report.rawOb ?? "").slice(0, 160),
    category: categoryOf(report, ceilingLayer?.base ?? null, miles),
  };
}

const chosen = ctx => AIRPORTS[ctx.state.at] ?? AIRPORTS[0];
const reportFor = (ctx, airport = chosen(ctx)) => ctx.state.reports[airport.icao] ?? null;
const categoryFor = report => CATEGORIES[report?.category] ?? null;
const categoryColour = report => categoryFor(report)?.ui.accent.text ?? palette.secondaryLabel;

function temperature(ctx, celsius) {
  if (celsius === null) return "–";
  return ctx.units.temperature === "fahrenheit"
    ? `${Math.round((celsius * 9) / 5 + 32)}°F`
    : `${Math.round(celsius)}°C`;
}

function windWords(report) {
  if (report.speed === null) return "Wind not given";
  if (report.speed === 0) return "Calm";
  const from =
    report.direction === null ? "variable" : COMPASS[Math.round(report.direction / 45) % 8];
  return `Wind ${from} ${report.speed} kt${report.gust ? `, gusts ${report.gust}` : ""}`;
}

function visibility(ctx, report) {
  if (report.miles === null) return "–";
  const more = report.milesOrMore ? "+" : "";
  if (ctx.units.system === "us") return `${report.miles}${more} mi`;
  const km = report.miles * 1.609;
  // 6+ miles is the top of the scale, which reads 10 km or more.
  if (report.milesOrMore && km >= 9.6) return "10+ km";
  return `${km >= 10 ? Math.round(km) : Math.round(km * 10) / 10}${more} km`;
}

// The report as a sentence. Short leaves out the cloud height.
function sentence(report, short) {
  const sky =
    !short && report.skyBase !== null ? `${report.sky} at ${feet(report.skyBase)}` : report.sky;
  const start = report.weather ? `${capital(report.weather)}, ${sky.toLowerCase()}` : sky;
  return `${start}. ${windWords(report)}.`;
}

const summaryLine = (ctx, report) =>
  report
    ? `${report.weather ? capital(report.weather) : report.sky}, ${temperature(ctx, report.temp)}`
    : "No report yet";

const timeOf = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    timeZone: ctx.timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
  }).format(ms);

const categoryText = (report, size) =>
  ui.text(report?.category ?? "–", size, "bold", {
    color: categoryColour(report),
    contentTransition: "numericText",
    accentable: true,
    minScale: 0.8,
  });

const meaningText = (report, props = {}) =>
  ui.text(categoryFor(report)?.meaning ?? "Waiting for the report", fontSize.body, "semibold", {
    color: categoryColour(report),
    minScale: 0.8,
    ...props,
  });

// A bar in the category's colour: full for VFR, a quarter for LIFR.
const levelBar = report => (categoryFor(report)?.ui ?? ui).bar(categoryFor(report)?.level ?? 0);

const airportTabs = ctx =>
  ui.tabs(
    AIRPORTS.map((airport, index) => [index, airport.code]),
    ctx.state.at,
    "pick",
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const fact = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(value, fontSize.title, "semibold", { minScale: 0.8 }),
  );

function facts(ctx, report) {
  const direction =
    report.direction === null
      ? "Variable"
      : `${String(Math.round(report.direction)).padStart(3, "0")}°`;
  const wind =
    report.speed === null
      ? "–"
      : report.speed === 0
        ? "Calm"
        : `${direction} ${report.speed} kt${report.gust ? ` G${report.gust}` : ""}`;
  return Grid(
    { hSpacing: 16, vSpacing: 12 },
    GridRow(fact("Wind", wind), fact("Visibility", visibility(ctx, report))),
    GridRow(
      fact("Cloud base", report.ceiling === null ? "None low" : feet(report.ceiling)),
      fact("Temp and dew", `${temperature(ctx, report.temp)} / ${temperature(ctx, report.dew)}`),
    ),
  );
}

function otherAirport(ctx) {
  const airport = AIRPORTS.find((_, index) => index !== ctx.state.at) ?? AIRPORTS[0];
  const report = reportFor(ctx, airport);
  return ui.row(airport.name, {
    lead: ui.letter(airport.code.slice(0, 2), { done: true }),
    detail: summaryLine(ctx, report),
    value: report?.category ?? "–",
  });
}

function renderEmpty(ctx) {
  const failed = Boolean(ctx.loadError);
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.empty(
      "airplane-tilt",
      failed ? "No report now" : chosen(ctx).name,
      failed
        ? "Aviation Weather didn't answer"
        : ctx.state.checked
          ? "No recent report"
          : "The latest report loads soon",
    ),
  );
}

function renderSmall(ctx, report) {
  const index = (ctx.state.at + 1) % AIRPORTS.length;
  const next = AIRPORTS[index];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(chosen(ctx).name, fontSize.body, { minScale: 0.8 }),
    categoryText(report, fontSize.number),
    ui.secondary(summaryLine(ctx, report), fontSize.caption, { lineLimit: 2, ...fullWidth }),
    ui.space(6),
    ui.quietButton("pick", {
      icon: "airplane-tilt",
      title: next.code,
      label: `Show ${next.name}`,
      args: { value: index },
    }),
  );
}

function renderMedium(ctx, report) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 2, width: 128, maxHeight: "infinity" },
      ui.secondary(chosen(ctx).name, fontSize.body, { minScale: 0.8 }),
      HStack(
        { spacing: 8, align: "firstTextBaseline" },
        categoryText(report, fontSize.number),
        ui.text(temperature(ctx, report.temp), fontSize.body, "semibold", plain),
      ),
      ui.gap(4),
      levelBar(report),
      ui.space(8),
      airportTabs(ctx),
    ),
    VStack(
      { align: "leading", spacing: 8, ...stretch },
      HStack(
        { spacing: 8, align: "top", ...fullWidth },
        meaningText(report, { lineLimit: 2, ...fullWidth }),
        refreshButton(),
      ),
      ui.secondary(sentence(report, true), fontSize.caption, { lineLimit: 3, ...fullWidth }),
    ),
  );
}

function renderLarge(ctx, report) {
  const extraLarge = ctx.family === "extraLarge";
  const airport = chosen(ctx);
  const reported = ui.tertiary(`Reported at ${timeOf(ctx, report.time)}`);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(`${airport.name}, ${airport.icao}`),
        categoryText(report, fontSize.hero),
        meaningText(report),
      ),
      VStack(
        { align: "trailing", spacing: 8 },
        refreshButton(),
        ui.text(temperature(ctx, report.temp), fontSize.title, "semibold", plain),
      ),
    ),
    ui.gap(12),
    levelBar(report),
    ui.gap(12),
    ui.text(sentence(report, false), fontSize.body, "regular", { lineLimit: 3, ...fullWidth }),
    ui.gap(12),
    facts(ctx, report),
    ui.space(12),
    extraLarge
      ? [
          ui.panel(
            {},
            ui.tertiary("Raw report"),
            ui.secondary(report.raw || "No raw report", fontSize.caption, { lineLimit: 3 }),
          ),
          ui.gap(8),
          otherAirport(ctx),
          ui.space(12),
        ]
      : null,
    HStack({ spacing: 8, ...fullWidth }, airportTabs(ctx), reported),
  );
}

widget = {
  layout: 2,
  initialState: { at: 0, reports: {}, checked: false },
  refreshMinutes: 30,

  async load(ctx) {
    const response = await fetch(REPORTS_URL);
    if (!response.ok) throw new Error(`Aviation Weather answered ${response.status}`);
    const list = await response.json();
    if (!Array.isArray(list)) throw new Error("No list of reports in the reply");
    const reports = {};
    for (const airport of AIRPORTS) {
      const newest = list
        .filter(report => report?.icaoId === airport.icao)
        .sort((a, b) => numberOr(b.obsTime, 0) - numberOr(a.obsTime, 0))[0];
      if (newest) reports[airport.icao] = readReport(newest);
    }
    ctx.state.reports = reports;
    ctx.state.checked = true;
  },

  actions: {
    pick(ctx, args) {
      const index = Number(args?.value);
      if (index >= 0 && index < AIRPORTS.length) ctx.state.at = index;
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const report = reportFor(ctx);
    if (!report) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, report);
    if (ctx.family === "medium") return renderMedium(ctx, report);
    return renderLarge(ctx, report);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("airplane-tilt", { font: 17, label: "Airport" }),
        Text(reportFor(ctx)?.category ?? "–", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular: ctx => {
      const report = reportFor(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("airplane-tilt", { font: 14 }),
          Text(chosen(ctx).name, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(
          report ? `${report.category ?? "–"}, ${temperature(ctx, report.temp)}` : "No report yet",
          {
            font: 15,
            lineLimit: 1,
            minScale: 0.6,
          },
        ),
        Text(report ? report.sky : "Loads soon", { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const report = reportFor(ctx);
      const words = report
        ? `${report.category ?? "–"} ${temperature(ctx, report.temp)}`
        : "weather";
      return Text(`${chosen(ctx).code} ${words}`, { lineLimit: 1, minScale: 0.6 });
    },
  },
};
