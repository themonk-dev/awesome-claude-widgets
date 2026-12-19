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

// Pollen Watch: grass, birch and ragweed pollen where you are now, with the next 12 hours.
// Europe only: the CAMS forecast through Open-Meteo.

// Grains per m³ where Low, Moderate, High and Very high start. A rough guide; change them to
// your local scale.
const PLANTS = [
  { key: "grass", name: "Grass", starts: [1, 20, 50, 200] },
  { key: "birch", name: "Birch", starts: [1, 10, 100, 1000] },
  { key: "ragweed", name: "Ragweed", starts: [1, 5, 20, 50] },
];
const API = "https://air-quality-api.open-meteo.com/v1/air-quality";
const HOURS = 13; // now and the next 12

const ui = designSystem("green");
const BANDS = ["None", "Low", "Moderate", "High", "Very high"];

const plantOf = key => PLANTS.find(plant => plant.key === key) ?? PLANTS[0];
const bandOf = (plant, value) =>
  value === null || !(value >= plant.starts[0])
    ? 0
    : plant.starts.filter(start => value >= start).length;

// 0 to 1 over the four bands: each band takes a quarter; Very high fills at twice its start.
function shareOf(plant, value) {
  const band = bandOf(plant, value);
  if (!band) return 0;
  const low = plant.starts[band - 1];
  const high = band < 4 ? plant.starts[band] : low * 2;
  return toShare((band - 1 + Math.min(1, (value - low) / (high - low))) / 4);
}

function grains(value) {
  if (value === null) return "-";
  return `${value > 0 && value < 10 ? Math.round(value * 10) / 10 : Math.round(value)} grains/m³`;
}

const hourText = (ctx, ms, timeZone) =>
  new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    hour12: ctx.units.hours === 12,
    timeZone,
  }).format(ms);

// Everything a size shows, for the plant picked.
function reading(ctx) {
  const { forecast, place } = ctx.state;
  const plant = plantOf(ctx.state.plant);
  if (!forecast?.hours.length) {
    let word = "Finding you";
    if (forecast) word = "Not covered";
    else if (ctx.loadError) word = "No reading";
    return { plant, value: null, band: 0, word, hours: [], values: [], place };
  }
  const values = forecast.hours.map(hour => hour[plant.key] ?? 0);
  const value = forecast.hours[0][plant.key];
  const peak = Math.max(...values);
  return {
    plant,
    value,
    band: bandOf(plant, value),
    word: value === null ? "Out of season" : BANDS[bandOf(plant, value)],
    hours: forecast.hours,
    values,
    peak,
    peakAt: values.indexOf(peak),
    timeZone: forecast.timeZone,
    place,
  };
}

function peakLine(ctx, now) {
  if (!now.hours.length) return "Pollen data covers Europe only";
  if (now.peak <= 0) return "None in the next 12 hours";
  const when =
    now.peakAt === 0 ? "now" : `at ${hourText(ctx, now.hours[now.peakAt].at, now.timeZone)}`;
  return `Peak ${grains(now.peak)} ${when}`;
}

const bandWord = (now, size) =>
  ui.text(now.word, size, "bold", {
    color: now.band >= 3 ? ui.accent.text : palette.label,
    accentable: true,
    contentTransition: "numericText",
    minScale: 0.8,
  });

const levelLine = (now, size) =>
  HStack(
    { spacing: 8, align: "firstTextBaseline", ...fullWidth },
    bandWord(now, size),
    ui.secondary(now.value === null ? "" : grains(now.value), fontSize.body, plain),
    ui.space(0),
  );

const plantTabs = ctx =>
  ui.tabs(
    PLANTS.map(plant => [plant.key, plant.name]),
    plantOf(ctx.state.plant).key,
    "pick",
  );

const refreshButton = Button(
  { action: "refresh" },
  Icon("arrow-clockwise", {
    font: fontSize.caption,
    weight: "semibold",
    color: palette.secondaryLabel,
    label: "Refresh",
    width: 32,
    height: 32,
  }),
);

function nextHours(ctx, now, height) {
  const label = (hour, index) => {
    if (index === 0) return "Now";
    return index % 3 ? "" : hourText(ctx, hour.at, now.timeZone);
  };
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Next 12 hours", fontSize.title, "semibold", fullWidth),
    now.hours.length
      ? ui.columns(now.values, {
          max: Math.max(now.plant.starts[1], now.peak),
          height,
          width: 10,
          current: 0,
          labels: now.hours.map(label),
          names: now.hours.map(hour => hourText(ctx, hour.at, now.timeZone)),
        })
      : ui.secondary("Pollen data covers Europe only", fontSize.body, fullWidth),
    ui.secondary(peakLine(ctx, now), fontSize.body, { minScale: 0.8, ...fullWidth }),
  );
}

function allPlants(now) {
  return VStack(
    { spacing: 12, ...fullWidth },
    ui.text("All three now", fontSize.title, "semibold", fullWidth),
    PLANTS.map(plant => {
      const value = now.hours[0]?.[plant.key] ?? null;
      const words = value === null ? "-" : `${BANDS[bandOf(plant, value)]}, ${grains(value)}`;
      return ui.barRow(plant.name, words, shareOf(plant, value));
    }),
  );
}

function renderSmall(ctx, now) {
  const next = PLANTS[(PLANTS.indexOf(now.plant) + 1) % PLANTS.length];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(now.plant.name, fontSize.body, fullWidth),
      Button(
        { action: "pick", args: { value: next.key } },
        Icon("arrows-left-right", {
          font: fontSize.body,
          weight: "semibold",
          color: palette.label,
          width: 32,
          height: 32,
          border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
          clip: "circle",
          label: `Show ${next.name.toLowerCase()}`,
        }),
      ),
    ),
    ui.space(4),
    bandWord(now, 20),
    ui.gap(4),
    ui.secondary(now.value === null ? "Europe only" : grains(now.value)),
    ui.gap(8),
    ui.bar(shareOf(now.plant, now.value)),
  );
}

function renderMedium(ctx, now) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack({ spacing: 8, ...fullWidth }, plantTabs(ctx), refreshButton),
    ui.space(8),
    levelLine(now, fontSize.number),
    ui.gap(6),
    ui.bar(shareOf(now.plant, now.value), { height: 10 }),
    ui.gap(8),
    ui.secondary(peakLine(ctx, now), fontSize.caption, fullWidth),
  );
}

function renderTall(ctx, now) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(now.place ? `Pollen in ${now.place}` : "Pollen", {
      icon: "flower",
      trailing: refreshButton,
    }),
    ui.gap(4),
    plantTabs(ctx),
    ui.gap(12),
    ui.secondary(`${now.plant.name} pollen now`),
    levelLine(now, fontSize.hero),
    ui.gap(8),
    ui.bar(shareOf(now.plant, now.value), { height: 10 }),
    ui.space(16),
    nextHours(ctx, now, extraLarge ? 96 : 56),
    extraLarge ? [ui.space(16), allPlants(now)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { forecast: null, place: "", plant: "grass" },
  refreshMinutes: 60,

  async load(ctx) {
    const here = await location.current({ maxAge: 900, place: true });
    // Two decimals is about 1 km, close enough for pollen.
    const query = [
      `latitude=${here.latitude.toFixed(2)}`,
      `longitude=${here.longitude.toFixed(2)}`,
      `hourly=${PLANTS.map(plant => `${plant.key}_pollen`).join(",")}`,
      `forecast_hours=${HOURS}`,
      "timezone=auto",
      "timeformat=unixtime",
    ].join("&");
    const response = await fetch(`${API}?${query}`);
    if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
    const body = await response.json();
    const hourly = body?.hourly;
    if (!Array.isArray(hourly?.time)) throw new Error("Open-Meteo sent no hourly pollen");
    const hours = hourly.time
      .map((time, index) => ({
        at: time * 1000,
        ...Object.fromEntries(
          PLANTS.map(plant => [plant.key, hourly[`${plant.key}_pollen`]?.[index] ?? null]),
        ),
      }))
      .filter(hour => hour.at >= ctx.now - 3600000)
      .slice(0, HOURS);
    // Outside Europe every value is empty: keep no hours, so the widget says so.
    const covered = hours.some(hour => PLANTS.some(plant => hour[plant.key] !== null));
    ctx.state.forecast = { timeZone: body.timezone ?? ctx.timeZone, hours: covered ? hours : [] };
    ctx.state.place = here.place?.city ?? here.place?.name ?? "";
  },

  actions: {
    pick(ctx, args) {
      ctx.state.plant = plantOf(args?.value).key;
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const now = reading(ctx);
    if (ctx.loadError && !ctx.state.forecast) {
      return VStack(
        { ...ui.root },
        ui.empty("cloud-slash", "No pollen reading", "Location or Open-Meteo didn't answer"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, now);
    if (ctx.family === "medium") return renderMedium(ctx, now);
    return renderTall(ctx, now);
  },

  lockScreen: {
    circular(ctx) {
      const now = reading(ctx);
      return Gauge({
        value: shareOf(now.plant, now.value),
        max: 1,
        valueLabel: now.value === null ? "-" : BANDS[now.band].split(" ")[0].slice(0, 4),
        label: now.plant.name,
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      const now = reading(ctx);
      const others = now.hours.length
        ? PLANTS.filter(plant => plant !== now.plant)
            .map(
              plant =>
                `${plant.name} ${BANDS[bandOf(plant, now.hours[0][plant.key])].toLowerCase()}`,
            )
            .join(", ")
        : "Europe only";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${now.plant.name} pollen`, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(now.value === null ? now.word : `${now.word}, ${grains(now.value)}`, {
          font: 15,
          lineLimit: 1,
        }),
        Text(others, { font: 15, color: palette.secondaryLabel, lineLimit: 1 }),
      );
    },
    inline(ctx) {
      const now = reading(ctx);
      return Text(
        now.value === null ? `Pollen: ${now.word}` : `${now.plant.name} pollen: ${now.word}`,
      );
    },
  },
};
