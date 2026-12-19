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

// Saved Places Go: your places with how far and which way they are, and directions in Maps.

// Your places: name, icon, latitude and longitude. The sample uses public spots in London.
const PLACES = [
  { name: "Home", icon: "house", latitude: 51.5226, longitude: -0.1571 },
  { name: "Work", icon: "briefcase", latitude: 51.5155, longitude: -0.0922 },
  { name: "Gym", icon: "barbell", latitude: 51.5033, longitude: -0.1196 },
];
const HERE_METERS = 50; // closer than this counts as being there

const ui = designSystem("blue");
const MODES = [
  ["w", "Walk"],
  ["d", "Drive"],
  ["r", "Transit"],
];
const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const POINT_WORDS = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
];
const EARTH_DIAMETER = 12742000;

const radians = degrees => (degrees * Math.PI) / 180;

// Straight-line distance in meters, by the haversine formula.
function distance(from, to) {
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return EARTH_DIAMETER * Math.asin(Math.sqrt(a));
}

// The compass bearing from one point to another, 0 to 360 degrees.
function bearing(from, to) {
  const dLon = radians(to.longitude - from.longitude);
  const y = Math.sin(dLon) * Math.cos(radians(to.latitude));
  const x =
    Math.cos(radians(from.latitude)) * Math.sin(radians(to.latitude)) -
    Math.sin(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// Each place as seen from here. Distance is null until the iPhone's place is known.
function places(ctx) {
  const here = ctx.state.here;
  return PLACES.map(place => {
    if (!here) return { ...place, meters: null };
    const meters = distance(here, place);
    const heading = bearing(here, place);
    const point = Math.round(heading / 45) % 8;
    return {
      ...place,
      meters,
      heading,
      near: meters <= Math.max(HERE_METERS, here.accuracy || 0),
      point: POINTS[point],
      pointWord: POINT_WORDS[point],
    };
  });
}

function distanceText(ctx, place) {
  if (place.meters === null) return "–";
  if (place.near) return "Here";
  const format = (value, digits) =>
    new Intl.NumberFormat(ctx.locale, { maximumFractionDigits: digits }).format(value);
  if (ctx.units.system === "metric") {
    if (place.meters < 1000)
      return `${format(Math.max(50, Math.round(place.meters / 50) * 50), 0)} m`;
    return `${format(place.meters / 1000, place.meters < 20000 ? 1 : 0)} km`;
  }
  const miles = place.meters / 1609.34;
  return `${format(miles, miles < 20 ? 1 : 0)} mi`;
}

function whereText(ctx, place) {
  if (place.meters === null) return ctx.loadError ? "Location off" : "Finding you";
  if (place.near) return "You're there";
  return `${distanceText(ctx, place)} ${place.point}`;
}

const modeOf = ctx => (MODES.some(([key]) => key === ctx.state.mode) ? ctx.state.mode : "w");
const modeName = ctx => MODES.find(([key]) => key === modeOf(ctx))[1];
const directions = (ctx, place) =>
  `https://maps.apple.com/?daddr=${place.latitude},${place.longitude}&dirflg=${modeOf(ctx)}`;

// An arrow in a soft circle, turned toward the place. A pin when the way isn't known.
function arrow(place, size = 30) {
  if (place.meters === null || place.near) return ui.badge("map-pin", "Place", { size });
  return ZStack(
    {
      width: size,
      height: size,
      background: { color: ui.accent.fill, opacity: 0.18 },
      clip: "circle",
    },
    Icon("arrow-up", {
      font: Math.round(size * 0.55),
      weight: "bold",
      color: ui.accent.text,
      rotation: place.heading,
      privacy: true,
      label: `Toward ${place.name}`,
    }),
  );
}

// A small dot drawn as a path, centred on x and y in a square of unit size.
const dot = (x, y, radius) =>
  Path({
    d: [
      ["M", x - radius, y],
      ["L", x, y - radius],
      ["L", x + radius, y],
      ["L", x, y + radius],
      ["Z"],
    ],
    fill: ui.accent.fill,
    accentable: true,
    privacy: true,
    ...stretch,
  });

// A compass with north at the top, each place as a dot at its bearing on the ring.
function compass(ctx, diameter) {
  const line = Math.max(6, Math.round(diameter * 0.05));
  const reach = 0.5 - line / 2 / diameter;
  const seen = places(ctx).filter(place => place.meters !== null && !place.near);
  return ZStack(
    { width: diameter, height: diameter, label: "Compass of your places" },
    Circle({ stroke: ui.track, lineWidth: line, width: diameter - line, height: diameter - line }),
    VStack({ height: diameter, padding: { top: line + 6 } }, ui.tertiary("N"), ui.space(0)),
    seen.map(place =>
      ZStack(
        { width: diameter, height: diameter },
        dot(
          0.5 + reach * Math.sin(radians(place.heading)),
          0.5 - reach * Math.cos(radians(place.heading)),
          0.07,
        ),
      ),
    ),
    Icon("user", {
      font: fontSize.title,
      style: "fill",
      color: palette.tertiaryLabel,
      label: "You",
    }),
  );
}

const compassKey = ctx =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    places(ctx).map(place =>
      HStack(
        { spacing: 8, ...fullWidth },
        ui.icon(place.icon, fontSize.body),
        ui.text(place.name, fontSize.body, "semibold", {
          width: 56,
          frameAlign: "leading",
          minScale: 0.8,
        }),
        ui.secondary(
          place.meters === null ? "–" : place.near ? "Here" : place.pointWord,
          fontSize.body,
          {
            privacy: true,
          },
        ),
      ),
    ),
  );

// Refresh: a small glyph in a 32 pt tap target.
const refreshButton = Button(
  { action: "refresh" },
  Icon("arrow-clockwise", {
    font: fontSize.caption,
    weight: "semibold",
    color: palette.secondaryLabel,
    width: 32,
    height: 32,
    label: "Refresh",
  }),
);

const placeRow = (ctx, place, height) =>
  Link(
    directions(ctx, place),
    HStack(
      { spacing: 12, height, ...fullWidth },
      ui.badge(place.icon, place.name),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(place.name, fontSize.body, "semibold"),
        ui.secondary(whereText(ctx, place), fontSize.caption, { privacy: true }),
      ),
      arrow(place),
    ),
  );

// Small: the nearest place, its distance and the way, with a round link for directions.
function renderSmall(ctx) {
  const list = places(ctx);
  const known = list.filter(place => place.meters !== null);
  const place = known.length ? known.sort((a, b) => a.meters - b.meters)[0] : list[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(modeOf(ctx) === "r" ? "Ride to" : `${modeName(ctx)} to`, {
      icon: "navigation-arrow",
    }),
    ui.gap(6),
    HStack(
      { spacing: 6, ...fullWidth },
      ui.icon(place.icon, fontSize.body),
      ui.text(place.name, fontSize.body, "semibold"),
    ),
    ui.text(distanceText(ctx, place), fontSize.number, "bold", {
      color: ui.accent.text,
      minScale: 0.7,
      privacy: true,
      accentable: true,
      ...fullWidth,
    }),
    ui.space(4),
    HStack(
      { spacing: 6, ...fullWidth },
      ui.secondary(
        place.meters === null ? whereText(ctx, place) : place.near ? "Here" : place.pointWord,
        fontSize.caption,
        { privacy: true, minScale: 0.8, ...fullWidth },
      ),
      Link(
        directions(ctx, place),
        Icon("arrow-up-right", {
          label: "Directions",
          font: fontSize.title,
          weight: "semibold",
          color: palette.background,
          width: 40,
          height: 40,
          background: palette.label,
          clip: "circle",
        }),
      ),
    ),
  );
}

// Medium: the places as one-line links, the modes stacked at the right.
function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 12 },
    VStack(
      { spacing: 4, ...stretch },
      places(ctx).map(place =>
        Link(
          directions(ctx, place),
          HStack(
            { spacing: 10, height: 38, ...fullWidth },
            arrow(place, 32),
            ui.text(place.name, fontSize.body, "semibold", { fixedSize: true }),
            ui.text(whereText(ctx, place), fontSize.body, "bold", {
              color: ui.accent.text,
              privacy: true,
              accentable: true,
              ...fullWidth,
            }),
          ),
        ),
      ),
    ),
    VStack(
      { spacing: 8 },
      MODES.map(mode => ui.tabs([mode], modeOf(ctx), "mode")),
    ),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 8, ...fullWidth }, ui.tabs(MODES, modeOf(ctx), "mode"), refreshButton),
    ui.gap(12),
    ui.header(`${modeName(ctx)} from here`, { icon: "navigation-arrow" }),
    ui.gap(4),
    places(ctx).map(place => placeRow(ctx, place, 56)),
    ui.space(12),
    extraLarge ? HStack({ spacing: 20, ...fullWidth }, compass(ctx, 170), compassKey(ctx)) : null,
  );
}

widget = {
  layout: 2,
  initialState: { here: null, mode: "w" },
  refreshMinutes: 15,

  async load(ctx) {
    try {
      const fix = await location.current({ maxAge: 120, precise: true });
      ctx.state.here = {
        latitude: fix.latitude,
        longitude: fix.longitude,
        accuracy: fix.accuracy ?? 0,
        at: fix.timestamp || ctx.now,
      };
    } catch (error) {
      // An old place would show wrong distances: drop it, and say so on the next draw.
      ctx.state.here = null;
      throw error;
    }
  },

  actions: {
    mode(ctx, args) {
      if (MODES.some(([key]) => key === args?.value)) ctx.state.mode = args.value;
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },
};
