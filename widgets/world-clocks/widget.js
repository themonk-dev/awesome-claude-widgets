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

// World Clocks: up to 4 cities with their local time and whether it is day or night there.

// Up to 4 cities, each [name shown, IANA time zone]. The first one starts big.
const CITIES = [
  ["London", "Europe/London"],
  ["New York", "America/New_York"],
  ["Tokyo", "Asia/Tokyo"],
  ["Sydney", "Australia/Sydney"],
];
const WORK_START = 9; // work hours in each city, for the strip on extra large
const WORK_END = 17;
const MINUTE = 60000;
const HOUR = 60 * MINUTE;

const ui = designSystem("blue");
const cities = CITIES.slice(0, 4);
const tileBorder = { color: { color: palette.label, opacity: 0.25 }, width: 1 };

// The wall clock in a time zone as numbers, and the same moment as if it were UTC,
// so two zones can be compared by plain subtraction.
function wallClock(zone, ms) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const value = type => Number(parts.find(part => part.type === type).value);
  const clock = {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour"),
    minute: value("minute"),
  };
  clock.asUtc = Date.UTC(clock.year, clock.month - 1, clock.day, clock.hour, clock.minute);
  clock.date = Date.UTC(clock.year, clock.month - 1, clock.day);
  return clock;
}

const timeIn = (ctx, zone) =>
  new Intl.DateTimeFormat(ctx.locale, {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
  }).format(ctx.now);

function offsetText(minutes) {
  if (minutes === 0) return "Same time";
  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  const amount = rest ? `${hours}:${String(rest).padStart(2, "0")}` : String(hours);
  return `${amount} h ${minutes > 0 ? "ahead" : "behind"}`;
}

function city(ctx, index) {
  const [name, zone] = cities[index];
  const there = wallClock(zone, ctx.now);
  const here = wallClock(ctx.timeZone, ctx.now);
  const days = Math.round((there.date - here.date) / (24 * HOUR));
  return {
    index,
    name,
    zone,
    time: timeIn(ctx, zone),
    night: there.hour < 6 || there.hour >= 18,
    day: days > 0 ? "Tomorrow" : days < 0 ? "Yesterday" : "Today",
    offset: offsetText(Math.round((there.asUtc - here.asUtc) / MINUTE)),
  };
}

const bigIndex = ctx => Math.min(cities.length - 1, Math.max(0, ctx.state.big ?? 0));
const bigCity = ctx => city(ctx, bigIndex(ctx));
const otherCities = ctx =>
  cities
    .map((_, index) => index)
    .filter(index => index !== bigIndex(ctx))
    .map(index => city(ctx, index));
const dayOrNight = place => (place.night ? "Night" : "Day");

// A city as an outlined tile; a tap makes it the big clock.
const cityTile = (place, lines, height) =>
  Button(
    { action: "pick", args: { index: place.index } },
    VStack(
      {
        align: "leading",
        spacing: 2,
        height,
        padding: { horizontal: 12 },
        border: tileBorder,
        cornerRadius: 12,
        ...fullWidth,
        label: `Make ${place.name} the big clock`,
      },
      ui.text(place.name, fontSize.caption, "semibold", fullWidth),
      lines.map(line => ui.secondary(line, fontSize.caption, { minScale: 0.8, ...fullWidth })),
    ),
  );

const bigTime = (place, size) =>
  ui.text(place.time, size, "bold", {
    contentTransition: "numericText",
    accentable: true,
    minScale: 0.7,
    ...fullWidth,
  });

const cityTitle = place =>
  ui.text(`${place.name}, ${dayOrNight(place).toLowerCase()}`, fontSize.title, "semibold", {
    color: ui.accent.text,
    minScale: 0.8,
    ...fullWidth,
  });

const bigInfo = place => (place.day === "Today" ? place.offset : `${place.day}, ${place.offset}`);

// Work hours of each city across the big city's day: a row of dots per city, one per hour.
function workHours(ctx, order, width) {
  const there = wallClock(order[0].zone, ctx.now);
  const start = ctx.now - (there.hour * 60 + there.minute) * MINUTE;
  const data = order.flatMap(place =>
    Array.from({ length: 24 }, (_, hour) => {
      const local = wallClock(place.zone, start + hour * HOUR).hour;
      if (local >= WORK_START && local < WORK_END) return 1;
      return local >= 7 && local < 21 ? 0.3 : 0;
    }),
  );
  const dot = width / (24 + 23 * 0.25);
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text(`Work hours across ${order[0].name}'s day`, fontSize.body, "semibold", fullWidth),
    Dots({
      data,
      columns: 24,
      gap: 0.25,
      shape: "rounded",
      color: ui.accent.fill,
      today: there.hour,
      width,
      height: Math.floor(dot * (order.length + (order.length - 1) * 0.25)),
      label: "Work hours of each city across the day",
    }),
    ui.tertiary(order.map(place => place.name).join(", "), fontSize.caption, fullWidth),
  );
}

function renderSmall(ctx) {
  const big = bigCity(ctx);
  const next = otherCities(ctx)[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.text(`${big.name}, ${dayOrNight(big).toLowerCase()}`, fontSize.body, "semibold", {
      color: ui.accent.text,
      minScale: 0.8,
      ...fullWidth,
    }),
    bigTime(big, fontSize.hero),
    ui.secondary(big.offset === "Same time" ? big.day : big.offset, fontSize.caption, fullWidth),
    ui.space(6),
    next ? cityTile(next, [next.time], 40) : null,
  );
}

function renderMedium(ctx) {
  const big = bigCity(ctx);
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 2, ...stretch },
      ui.icon(big.night ? "moon" : "sun", fontSize.number, dayOrNight(big)),
      ui.space(4),
      cityTitle(big),
      bigTime(big, fontSize.hero),
      ui.secondary(bigInfo(big), fontSize.body, { minScale: 0.8, ...fullWidth }),
    ),
    VStack(
      { spacing: 6, width: 140, maxHeight: "infinity" },
      otherCities(ctx).map(place =>
        cityTile(place, [`${place.time}, ${dayOrNight(place).toLowerCase()}`], 38),
      ),
    ),
  );
}

function renderLarge(ctx) {
  const big = bigCity(ctx);
  const rest = otherCities(ctx);
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      cityTitle(big),
      ui.icon(big.night ? "moon" : "sun", fontSize.title, dayOrNight(big)),
    ),
    bigTime(big, 48),
    ui.secondary(bigInfo(big), fontSize.body, fullWidth),
    ui.gap(12),
    VStack(
      { spacing: 8, ...fullWidth },
      rest.map(place =>
        cityTile(
          place,
          [`${place.time}, ${place.day.toLowerCase()}, ${dayOrNight(place).toLowerCase()}`],
          extraLarge ? 58 : 50,
        ),
      ),
    ),
    ui.space(12),
    extraLarge ? workHours(ctx, [big, ...rest], ctx.width - 40) : null,
  );
}

widget = {
  layout: 2,
  initialState: { big: 0 },
  refreshMinutes: 60,

  // A drawing for each of the next 60 minutes, so the clocks move on.
  timeline(ctx) {
    const next = Math.floor(ctx.now / MINUTE) * MINUTE + MINUTE;
    return Array.from({ length: 60 }, (_, index) => ({ at: next + index * MINUTE, state: {} }));
  },

  actions: {
    pick(ctx, args) {
      const index = Number(args?.index);
      if (Number.isInteger(index) && index >= 0 && index < cities.length) ctx.state.big = index;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular(ctx) {
      const big = bigCity(ctx);
      return VStack(
        { spacing: 0 },
        Text(big.name, { font: 13, lineLimit: 1, minScale: 0.6 }),
        Text(big.time, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      );
    },
    rectangular(ctx) {
      const big = bigCity(ctx);
      const next = otherCities(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${big.name}, ${dayOrNight(big).toLowerCase()}`, {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(`${big.time}, ${big.day.toLowerCase()}`, { font: 15, lineLimit: 1 }),
        next ? Text(`${next.name} ${next.time}`, { font: 15, lineLimit: 1, minScale: 0.6 }) : null,
      );
    },
    inline(ctx) {
      const big = bigCity(ctx);
      return Text(`${big.name} ${big.time}`);
    },
  },
};
