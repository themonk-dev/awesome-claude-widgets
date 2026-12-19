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

// Parked Car Spot: save where you parked, then see how far and which way it is. Go opens
// walking directions in Apple Maps.

const WALK_SPEED = 80; // metres a minute
const EARTH_RADIUS = 6371000; // metres
const MIN_ERROR = 15; // metres; a distance within the error reads "Close by"
const STALE_PLACE = 600000; // ms before "your place from" shows

const ui = designSystem("blue");
const DIRECTIONS = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
];
const SHORT = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

const radians = degrees => (degrees * Math.PI) / 180;

// Great-circle distance in metres and the compass bearing from `from` to `to`.
function distanceAndBearing(from, to) {
  const lat1 = radians(from.lat);
  const lat2 = radians(to.lat);
  const dLat = lat2 - lat1;
  const dLon = radians(to.lon - from.lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const distance = 2 * EARTH_RADIUS * Math.asin(Math.sqrt(a));
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return { distance, bearing };
}

// Where the car is from here, only as sharp as both fixes allow.
function whereIsCar(ctx) {
  const { spot, here } = ctx.state;
  if (!spot) return null;
  if (!here) return { spot, known: false };
  const { distance, bearing } = distanceAndBearing(here, spot);
  const error = Math.max(MIN_ERROR, (here.accuracy ?? 0) + (spot.accuracy ?? 0));
  const sector = Math.round(bearing / 45) % 8;
  return {
    spot,
    known: true,
    distance,
    bearing,
    error,
    close: distance <= error,
    direction: DIRECTIONS[sector],
    short: SHORT[sector],
  };
}

const pointsAway = car => Boolean(car?.known && !car.close);

// The distance rounded to what the fixes can tell, in the iPhone's units.
function distanceText(ctx, car) {
  const step = car.error < 30 ? 10 : car.error < 300 ? 50 : 100;
  const number = (value, digits) =>
    value.toLocaleString(ctx.locale, { maximumFractionDigits: digits });
  if (ctx.units.system === "us") {
    const feet = car.distance * 3.28084;
    if (car.distance < 160)
      return `${number(Math.max(step * 3, Math.round(feet / (step * 3)) * step * 3), 0)} ft`;
    return `${number(car.distance / 1609.34, car.error < 300 ? 1 : 0)} mi`;
  }
  if (car.distance < 1000)
    return `${number(Math.max(step, Math.round(car.distance / step) * step), 0)} m`;
  return `${number(car.distance / 1000, car.error < 500 ? 1 : 0)} km`;
}

// A short length for how sharp a fix is, rounded up.
const sharpness = (ctx, metres) =>
  ctx.units.system === "us"
    ? `${Math.ceil((metres * 3.28084) / 10) * 10} ft`
    : `${Math.ceil(metres / 5) * 5} m`;

const timeText = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: ctx.timeZone,
  }).format(ms);

function bigText(ctx, car) {
  if (!car) return "No spot";
  if (!car.known) return "Saved";
  return car.close ? "Close by" : distanceText(ctx, car);
}

function lineText(ctx, car, long) {
  if (!car) return long ? "Save it when you park" : "Not saved yet";
  if (!car.known)
    return long ? "Your place isn't known yet" : `Parked ${timeText(ctx, car.spot.at)}`;
  if (car.close)
    return long ? `Within ${sharpness(ctx, car.error)}` : `Parked ${timeText(ctx, car.spot.at)}`;
  return car.direction[0].toUpperCase() + car.direction.slice(1);
}

const walkText = car =>
  pointsAway(car) && car.distance > 2 * car.error
    ? `${Math.max(1, Math.round(car.distance / WALK_SPEED))} min`
    : "–";

const directionsUrl = spot =>
  `https://maps.apple.com/?daddr=${spot.lat.toFixed(6)},${spot.lon.toFixed(6)}&dirflg=w`;

// A ring with north at the top and an arrow in the middle pointing to the car.
function dial(car, diameter) {
  const lineWidth = Math.max(6, Math.round(diameter * 0.06));
  return ZStack(
    {
      width: diameter,
      height: diameter,
      label: pointsAway(car)
        ? `Car is ${car.direction}`
        : car
          ? "Car is close by"
          : "No spot saved",
    },
    Circle({
      stroke: ui.track,
      lineWidth,
      width: diameter - lineWidth,
      height: diameter - lineWidth,
    }),
    VStack(
      { spacing: 0, height: diameter, padding: { top: lineWidth + 4 } },
      ui.tertiary("N", fontSize.caption, { weight: "semibold" }),
      ui.space(),
    ),
    pointsAway(car)
      ? Icon("arrow-up", {
          font: Math.round(diameter * 0.3),
          weight: "bold",
          color: ui.accent.text,
          rotation: car.bearing,
          privacy: true,
        })
      : Icon(car ? "car-simple" : "map-pin-simple", {
          font: diameter >= 120 ? 28 : 20,
          style: "fill",
          color: car ? ui.accent.text : palette.tertiaryLabel,
        }),
  );
}

// Save and Go. With no spot Save is the main button and Go waits dim; once saved, Go leads.
const pill = (title, icon, filled) =>
  HStack(
    {
      spacing: 6,
      height: 40,
      maxWidth: "infinity",
      clip: "capsule",
      ...(filled
        ? { background: palette.label }
        : { border: { color: { color: palette.label, opacity: 0.25 }, width: 1 } }),
    },
    icon
      ? Icon(icon, {
          font: fontSize.title,
          weight: "semibold",
          color: filled ? palette.background : palette.label,
        })
      : null,
    ui.text(title, fontSize.body, "semibold", {
      color: filled ? palette.background : palette.label,
      ...plain,
    }),
  );

const buttons = (car, { saveTitle = "Save", icons = false } = {}) =>
  HStack(
    { spacing: 8, ...fullWidth },
    Button({ action: "save" }, pill(saveTitle, icons ? "map-pin-plus" : null, !car)),
    car
      ? Link(directionsUrl(car.spot), pill("Go", icons ? "person-simple-walk" : null, true))
      : Button({ action: "save", hidden: true }, pill("Go", null, false)),
  );

const summary = (ctx, car, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("Your car"),
    ui.text(bigText(ctx, car), size, "bold", {
      color: car ? ui.accent.text : palette.label,
      accentable: true,
      minScale: 0.8,
      privacy: Boolean(car),
    }),
    ui.secondary(lineText(ctx, car, size > fontSize.number), fontSize.body, {
      minScale: 0.8,
      privacy: Boolean(car),
    }),
  );

const fact = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.tertiary(label),
    ui.text(value, fontSize.body, "semibold", { minScale: 0.8 }),
  );

const facts = (ctx, car, stack = HStack) =>
  stack(
    { spacing: 12, ...fullWidth },
    fact("Parked", car ? timeText(ctx, car.spot.at) : "–"),
    fact("Walk", walkText(car)),
    fact("Saved within", car?.spot.accuracy ? sharpness(ctx, car.spot.accuracy) : "–"),
  );

// A note when your own place is old, so the distance is read with care.
function placeAge(ctx) {
  const here = ctx.state.here;
  if (!here || ctx.now - here.at < STALE_PLACE) return null;
  return HStack(
    { spacing: 4, ...fullWidth },
    ui.tertiary("Your place from", fontSize.caption, plain),
    Text(
      { date: here.at, style: "relative" },
      { font: 13, color: palette.tertiaryLabel, lineLimit: 1 },
    ),
  );
}

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function renderSmall(ctx, car) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.secondary("Your car", fontSize.caption, fullWidth),
      pointsAway(car)
        ? Icon("arrow-up", {
            font: fontSize.title,
            weight: "bold",
            color: ui.accent.text,
            rotation: car.bearing,
            label: `Toward the car, ${car.direction}`,
            privacy: true,
          })
        : null,
    ),
    ui.text(bigText(ctx, car), fontSize.number, "bold", {
      color: car ? ui.accent.text : palette.label,
      accentable: true,
      minScale: 0.8,
      privacy: Boolean(car),
    }),
    ui.secondary(lineText(ctx, car, false), fontSize.caption, { privacy: Boolean(car) }),
    ui.space(8),
    buttons(car),
  );
}

function renderMedium(ctx, car) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    dial(car, 122),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 8, align: "top", ...fullWidth },
        summary(ctx, car, fontSize.number),
        refreshButton(),
      ),
      ui.space(8),
      buttons(car),
    ),
  );
}

function renderLarge(ctx, car) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      summary(ctx, car, fontSize.hero),
      refreshButton(),
    ),
    ui.space(12),
    extraLarge
      ? [dial(car, 220), ui.space(12), facts(ctx, car)]
      : HStack({ spacing: 16, ...fullWidth }, facts(ctx, car, VStack), dial(car, 140)),
    ui.gap(4),
    placeAge(ctx),
    ui.gap(8),
    buttons(car, { saveTitle: "Save spot", icons: true }),
  );
}

const fixFrom = (position, ctx) => ({
  lat: position.latitude,
  lon: position.longitude,
  accuracy: position.accuracy ?? null,
  at: position.timestamp ?? ctx.now,
});

widget = {
  layout: 2,
  initialState: { spot: null, here: null },
  refreshMinutes: 15,

  async load(ctx) {
    try {
      return { here: fixFrom(await location.current({ maxAge: 60, precise: true }), ctx) };
    } catch (error) {
      // Keep the saved spot; forget where you were, since it's no longer known.
      if (ctx.state.spot) return { here: null };
      throw error;
    }
  },

  actions: {
    // Saves where the iPhone is now as the car's spot.
    async save(ctx) {
      const here = fixFrom(await location.current({ maxAge: 10, precise: true }), ctx);
      ctx.state.spot = { ...here, at: ctx.now };
      ctx.state.here = here;
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const car = whereIsCar(ctx);
    if (ctx.family === "small") return renderSmall(ctx, car);
    if (ctx.family === "medium") return renderMedium(ctx, car);
    return renderLarge(ctx, car);
  },

  lockScreen: {
    circular(ctx) {
      const car = whereIsCar(ctx);
      return VStack(
        { spacing: 0 },
        Icon(pointsAway(car) ? "arrow-up" : "car-simple", {
          font: 15,
          weight: "bold",
          rotation: pointsAway(car) ? car.bearing : 0,
          label: pointsAway(car) ? "Toward the car" : "Car",
        }),
        Text(pointsAway(car) ? distanceText(ctx, car).split(" ")[0] : car ? "Near" : "None", {
          font: 15,
          weight: "bold",
          minScale: 0.6,
          privacy: Boolean(car),
        }),
      );
    },
    rectangular(ctx) {
      const car = whereIsCar(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("car-simple", { font: 14, style: "fill" }),
          Text("Your car", { font: 15, weight: "semibold" }),
        ),
        Text(bigText(ctx, car), { font: 15, lineLimit: 1, privacy: Boolean(car) }),
        Text(lineText(ctx, car, false), { font: 15, lineLimit: 1, privacy: Boolean(car) }),
      );
    },
    inline(ctx) {
      const car = whereIsCar(ctx);
      if (!car) return Text("No car spot saved");
      if (!pointsAway(car)) return Text("Car: close by");
      return Text(`Car: ${distanceText(ctx, car)} ${car.short}`, { privacy: true });
    },
  },

  control: ctx => ({
    title: "Save spot",
    value: ctx.state.spot ? `Saved ${timeText(ctx, ctx.state.spot.at)}` : "No spot",
    icon: "car",
    action: "save",
  }),
};
