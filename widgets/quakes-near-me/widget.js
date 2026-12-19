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

// Quakes Near Me: earthquakes near where you are in the past week, from the USGS.

const RADIUS_KM = 500;
const MIN_MAGNITUDE = 2.5;
const DAYS = 7;

const QUERY =
  "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&orderby=time&limit=40";
const EVENT_PAGE = "https://earthquake.usgs.gov/earthquakes/eventpage/";
const DAY = 86400000;

const ui = designSystem("orange");

// Days since 1970 on the calendar in a time zone.
const dayIn = (ms, timeZone) => {
  const key = new Intl.DateTimeFormat("en-CA", { timeZone }).format(ms);
  return Date.parse(`${key}T00:00:00Z`) / DAY;
};

// Great-circle distance in km between two points.
function distanceKm(from, to) {
  const radians = degrees => (degrees * Math.PI) / 180;
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const distance = (ctx, km) => {
  const miles = ctx.units.system === "us";
  const value = Math.max(10, Math.round((miles ? km * 0.621371 : km) / 10) * 10);
  return `${value.toLocaleString(ctx.locale)} ${miles ? "mi" : "km"}`;
};

function ago(ctx, time) {
  const minutes = Math.max(0, (ctx.now - time) / 60000);
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} min ago`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} days ago`;
}

// "12 km NNE of Dover, United Kingdom" becomes "Dover, United Kingdom"; a long name keeps its town.
function placeName(place) {
  const name = String(place || "Unnamed place")
    .replace(/^\d+(\.\d+)?\s*km\s+[NSEW]{1,3}\s+of\s+/i, "")
    .trim();
  return name.length > 28 && name.includes(",") ? name.split(",")[0] : name;
}

const magnitude = quake => quake.magnitude.toFixed(1);
const quakeCount = count => `${count} ${count === 1 ? "quake" : "quakes"}`;

// The week is today and the 6 days before it, so the count and the columns agree.
function thisWeek(ctx) {
  const today = dayIn(ctx.now, ctx.timeZone);
  return (ctx.state.quakes ?? []).filter(quake => dayIn(quake.time, ctx.timeZone) > today - DAYS);
}
const strongest = quakes =>
  quakes.reduce((best, quake) => (!best || quake.magnitude > best.magnitude ? quake : best), null);

// A row: the magnitude on a chip, the place over its time and distance. It opens the USGS page.
const quakeRow = (ctx, quake, height, size) =>
  Link(
    quake.url,
    HStack(
      { spacing: 12, height, ...fullWidth },
      ui.chip(magnitude(quake), { width: size > fontSize.caption ? 48 : 40 }),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(quake.name, size, "semibold", fullWidth),
        ui.secondary(
          `${ago(ctx, quake.time)}, ${distance(ctx, quake.km)}`,
          size === fontSize.body ? fontSize.caption : size,
        ),
      ),
    ),
  );

function quakeList(ctx, quakes, room, height, size) {
  let count = ui.rowsThatFit(room, height, quakes.length);
  if (count < quakes.length) count = ui.rowsThatFit(room - 16, height, quakes.length);
  return VStack(
    { spacing: 0, ...fullWidth },
    quakes.slice(0, count).map(quake => quakeRow(ctx, quake, height, size)),
    count < quakes.length
      ? ui.tertiary(`${quakes.length - count} more`, fontSize.caption, fullWidth)
      : null,
  );
}

const allQuiet = () =>
  ui.empty("check-circle", "All quiet", `Nothing of ${MIN_MAGNITUDE} or more this week`);

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// How many quakes on each of the last 7 days, today in full colour.
function perDay(ctx, quakes) {
  const today = dayIn(ctx.now, ctx.timeZone);
  const days = Array.from({ length: DAYS }, (_, index) => today - DAYS + 1 + index);
  const counts = days.map(
    day => quakes.filter(quake => dayIn(quake.time, ctx.timeZone) === day).length,
  );
  const weekday = (day, width) =>
    new Date(day * DAY).toLocaleDateString(ctx.locale, { weekday: width, timeZone: "UTC" });
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text("Per day", fontSize.title, "semibold", fullWidth),
    ui.columns(counts, {
      max: Math.max(1, ...counts),
      height: 44,
      width: 10,
      current: DAYS - 1,
      labels: days.map(day => weekday(day, "narrow")),
      names: days.map(day => `${weekday(day, "long")}, quakes`),
    }),
  );
}

function renderWaiting(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.empty(
      "globe-hemisphere-west",
      ctx.state.noLocation ? "No location" : ctx.loadError ? "No quake list right now" : "Quakes",
      ctx.state.noLocation || ctx.loadError ? "Try again soon." : "Looking",
    ),
  );
}

function renderSmall(ctx, quakes) {
  if (quakes.length === 0) return VStack({ ...ui.root, spacing: 0 }, allQuiet());
  const room = ctx.height - 40 - 24;
  const count = ui.rowsThatFit(room, 44, quakes.length);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(quakeCount(quakes.length), { icon: "globe-hemisphere-west" }),
    ui.gap(6),
    quakes.slice(0, count).map(quake =>
      Link(
        quake.url,
        VStack(
          { align: "leading", spacing: 2, height: 44, ...fullWidth },
          ui.text(`${magnitude(quake)}, ${ago(ctx, quake.time)}`, fontSize.caption, "semibold", {
            color: ui.accent.text,
          }),
          ui.secondary(quake.name.split(",")[0], fontSize.caption, { minScale: 0.8 }),
        ),
      ),
    ),
    ui.space(0),
  );
}

function renderMedium(ctx, quakes) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 4 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.header(`${quakeCount(quakes.length)} this week`, { icon: "globe-hemisphere-west" }),
      refresh(),
    ),
    quakes.length > 0
      ? quakeList(ctx, quakes, ctx.height - 40 - 44, 40, fontSize.caption)
      : allQuiet(),
    ui.space(0),
  );
}

function renderLarge(ctx, quakes) {
  const extraLarge = ctx.family === "extraLarge";
  const best = strongest(quakes);
  const top = extraLarge ? 96 + 16 + 82 + 12 : 44 + 12;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    extraLarge
      ? [
          HStack(
            { spacing: 8, align: "top", ...fullWidth },
            ui.hero(
              `Within ${distance(ctx, RADIUS_KM)}, ${DAYS} days`,
              quakeCount(quakes.length),
              best
                ? `Strongest ${magnitude(best)}, ${best.name}`
                : `None of ${MIN_MAGNITUDE} or more`,
            ),
            refresh(),
          ),
          ui.gap(16),
          perDay(ctx, quakes),
        ]
      : HStack(
          { spacing: 10, height: 44, ...fullWidth },
          ui.text(quakes.length, fontSize.hero, "bold", {
            contentTransition: "numericText",
            accentable: true,
            ...plain,
          }),
          VStack(
            { align: "leading", spacing: 2, ...fullWidth },
            ui.secondary(`${quakes.length === 1 ? "quake" : "quakes"} in ${DAYS} days`),
            ui.text(
              best ? `Strongest ${magnitude(best)}` : "All quiet",
              fontSize.body,
              "semibold",
              {
                color: ui.accent.text,
              },
            ),
          ),
          refresh(),
        ),
    ui.gap(12),
    ui.header(extraLarge ? "Latest" : `Within ${distance(ctx, RADIUS_KM)}`),
    ui.gap(4),
    quakes.length > 0
      ? quakeList(ctx, quakes, ctx.height - 40 - top - 22, 52, fontSize.body)
      : allQuiet(),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { quakes: null, loadedAt: 0, noLocation: false },
  refreshMinutes: 30,

  async load(ctx) {
    let here;
    try {
      here = await location.current({ maxAge: 1800, precise: false });
    } catch {
      // Without a location, drop quakes found near an earlier place.
      return { quakes: null, loadedAt: 0, noLocation: true };
    }
    // Rounded to about 10 km before it is sent.
    const latitude = Math.round(here.latitude * 10) / 10;
    const longitude = Math.round(here.longitude * 10) / 10;
    const since = new Date(ctx.now - DAYS * DAY).toISOString().slice(0, 10);
    const reply = await fetch(
      `${QUERY}&starttime=${since}&latitude=${latitude}&longitude=${longitude}` +
        `&maxradiuskm=${RADIUS_KM}&minmagnitude=${MIN_MAGNITUDE}`,
    );
    if (!reply.ok) throw new Error(`The USGS answered ${reply.status}`);
    const features = (await reply.json())?.features;
    if (!Array.isArray(features)) throw new Error("No quake list in the reply");
    const quakes = features
      .filter(
        item =>
          typeof item?.properties?.mag === "number" && Array.isArray(item.geometry?.coordinates),
      )
      .slice(0, 40)
      .map(item => {
        const [lon, lat] = item.geometry.coordinates;
        const url = String(item.properties.url ?? "");
        return {
          magnitude: item.properties.mag,
          name: placeName(item.properties.place).slice(0, 60),
          time: Number(item.properties.time),
          url: url.startsWith("https://earthquake.usgs.gov/")
            ? url
            : EVENT_PAGE + encodeURIComponent(item.id),
          km: distanceKm(here, { latitude: lat, longitude: lon }),
        };
      });
    return { quakes, loadedAt: ctx.now, noLocation: false };
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    if (!ctx.state.quakes) return renderWaiting(ctx);
    const quakes = thisWeek(ctx);
    if (ctx.family === "small") return renderSmall(ctx, quakes);
    if (ctx.family === "medium") return renderMedium(ctx, quakes);
    return renderLarge(ctx, quakes);
  },
};
