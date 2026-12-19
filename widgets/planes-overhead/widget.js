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

// Planes Overhead: aircraft near you, closest first, with callsign, altitude and heading, and a
// small radar with a dot for each one. Data from adsb.lol.

const RADIUS_NM = 14; // how far to look, in nautical miles; 14 is about 26 km. 1 to 250.
const KEEP = 20;
const LIVE_MAP = "https://globe.adsb.lol/?icao="; // a tap opens the plane on this live map

const ui = designSystem("blue");

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const COMPASS_WORDS = [
  "north",
  "northeast",
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest",
];
const BANDS = [
  { from: 0, to: 5000, feet: "Under 5k", km: "Under 1.5" },
  { from: 5000, to: 15000, feet: "5k to 15k", km: "1.5 to 4.5" },
  { from: 15000, to: 30000, feet: "15k to 30k", km: "4.5 to 9" },
  { from: 30000, to: Infinity, feet: "Over 30k", km: "Over 9" },
];

const radius = Math.min(250, Math.max(1, RADIUS_NM));
const octant = degrees => Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
const metric = ctx => ctx.units.system !== "us";
const number = (ctx, value) => new Intl.NumberFormat(ctx.locale).format(value);
const planes = ctx => ctx.state.planes;
const loaded = ctx => ctx.state.loadedAt > 0;
const planeCount = count => `${count} ${count === 1 ? "plane" : "planes"}`;

function altitude(ctx, feet) {
  if (metric(ctx)) return `${number(ctx, Math.round((feet * 0.3048) / 10) * 10)} m`;
  return `${number(ctx, Math.round(feet / 100) * 100)} ft`;
}

// Whole units only, at least 1: your location is good to about 1 km.
function distance(ctx, nauticalMiles) {
  const value = nauticalMiles * (metric(ctx) ? 1.852 : 1.15078);
  return `${Math.max(1, Math.round(value))} ${metric(ctx) ? "km" : "mi"}`;
}

const liveLink = plane => LIVE_MAP + encodeURIComponent(plane.hex);
const heading = plane => `${COMPASS[octant(plane.track)]} ${Math.round(plane.track)}°`;

// The radar: two rings, you in the middle, a dot per plane at its bearing and distance.
// The focus plane is solid and the rest at half strength.
function radar(ctx, size, focus = planes(ctx)[0]) {
  const spot = plane => {
    const reach = 0.5 * (1 - 12 / size) * Math.min(1, plane.distance / radius);
    const angle = (plane.bearing * Math.PI) / 180;
    return [0.5 + Math.sin(angle) * reach, 0.5 - Math.cos(angle) * reach];
  };
  const dots = (list, dot, opacity) =>
    list.length
      ? Path({
          d: list.flatMap(plane => [["A", ...spot(plane), dot / size, 0, 360], ["Z"]]),
          fill: ui.accent.fill,
          opacity,
          accentable: true,
          width: size,
          height: size,
        })
      : null;
  return ZStack(
    { width: size, height: size, label: "Radar of the planes around you" },
    Circle({ stroke: ui.track, lineWidth: 2, width: size - 2, height: size - 2 }),
    Circle({ stroke: ui.track, lineWidth: 2, width: size / 2, height: size / 2 }),
    Circle({ fill: palette.label, width: 8, height: 8 }),
    dots(
      planes(ctx).filter(plane => plane !== focus),
      4,
      0.5,
    ),
    focus ? dots([focus], 6, 1) : null,
  );
}

// A round badge with a plane turned to its heading.
const planeBadge = plane =>
  ZStack(
    { width: 30, height: 30 },
    Circle({ fill: ui.accent.fill, opacity: 0.18 }),
    Icon("airplane", {
      font: 15,
      style: "fill",
      color: ui.accent.text,
      rotation: plane.track,
      label: `Heading ${COMPASS_WORDS[octant(plane.track)]}`,
    }),
  );

const planeRow = (ctx, plane, height, narrow) =>
  Link(
    liveLink(plane),
    ui.row(plane.call, {
      lead: planeBadge(plane),
      detail: narrow
        ? `${altitude(ctx, plane.altitude)}, ${COMPASS[octant(plane.track)]}`
        : `${distance(ctx, plane.distance)}, ${heading(plane)}`,
      value: narrow ? null : altitude(ctx, plane.altitude),
      height,
    }),
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function planeList(ctx, title, room, rowHeight, narrow) {
  const list = planes(ctx);
  const header = ui.header(title, { icon: "airplane", trailing: refreshButton() });
  if (list.length === 0) {
    return VStack(
      { spacing: 0, ...stretch },
      header,
      ui.empty(
        "airplane-tilt",
        loaded(ctx) ? "Clear skies" : "Looking up",
        `Nothing within ${distance(ctx, radius)}`,
      ),
    );
  }
  const count = ui.rowsThatFit(room - 44, rowHeight, list.length);
  return VStack(
    { spacing: 0, ...stretch },
    header,
    ui.gap(4),
    list.slice(0, count).map(plane => planeRow(ctx, plane, rowHeight, narrow)),
    ui.space(),
  );
}

function top(ctx, size) {
  const list = planes(ctx);
  let status = "Finding you";
  if (list.length) status = `Nearest ${distance(ctx, list[0].distance)}`;
  else if (loaded(ctx)) status = "Clear skies";
  return HStack(
    { spacing: 16, ...fullWidth },
    ui.hero(`Within ${distance(ctx, radius)}`, loaded(ctx) ? planeCount(list.length) : "-", status),
    radar(ctx, size),
  );
}

function heightBands(ctx) {
  const counts = BANDS.map(
    band =>
      planes(ctx).filter(plane => plane.altitude >= band.from && plane.altitude < band.to).length,
  );
  const most = Math.max(1, ...counts);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text(metric(ctx) ? "By height, km" : "By height, ft", fontSize.title, "semibold", fullWidth),
    HStack(
      { spacing: 8, ...fullWidth },
      BANDS.map((band, index) =>
        VStack(
          { align: "leading", spacing: 6, maxWidth: "infinity" },
          ui.text(counts[index], fontSize.body, "semibold", plain),
          ui.bar(counts[index] / most),
          ui.tertiary(metric(ctx) ? band.km : band.feet),
        ),
      ),
    ),
  );
}

function renderSmall(ctx) {
  const nearest = planes(ctx)[0];
  if (!nearest) {
    return VStack(
      { ...ui.root, align: "leading", spacing: 4 },
      ui.secondary("Planes nearby"),
      ui.space(),
      radar(ctx, 56),
      ui.space(),
      ui.text(loaded(ctx) ? "Clear skies" : "Finding you", fontSize.body, "semibold", fullWidth),
    );
  }
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(planeCount(planes(ctx).length), { icon: "airplane" }),
    ui.space(4),
    Link(
      liveLink(nearest),
      ui.text(nearest.call, fontSize.title, "bold", { color: ui.accent.text, ...fullWidth }),
    ),
    ui.gap(4),
    HStack(
      { spacing: 8, ...fullWidth },
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.secondary(altitude(ctx, nearest.altitude), fontSize.caption),
        ui.tertiary(`${distance(ctx, nearest.distance)} ${COMPASS[octant(nearest.track)]}`),
      ),
      radar(ctx, 44, nearest),
    ),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40;
  if (extraLarge) {
    return VStack(
      { ...ui.root, spacing: 0 },
      top(ctx, 96),
      ui.gap(12),
      heightBands(ctx),
      ui.gap(12),
      planeList(ctx, "Closest first", room - 96 - 12 - 80 - 12, 52, false),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    top(ctx, 80),
    ui.gap(12),
    planeList(ctx, "Closest first", room - 80 - 12, 44, false),
  );
}

widget = {
  layout: 2,
  initialState: { planes: [], loadedAt: 0 },
  refreshMinutes: 15,

  // Your location goes to adsb.lol rounded to 2 decimals, about a kilometre.
  async load(ctx) {
    const here = await location.current({ maxAge: 300 });
    const url = `https://api.adsb.lol/v2/point/${here.latitude.toFixed(2)}/${here.longitude.toFixed(2)}/${radius}`;
    const reply = await fetch(url);
    if (!reply.ok) throw new Error(`adsb.lol answered ${reply.status}`);
    const body = await reply.json();
    if (!Array.isArray(body?.ac)) throw new Error("adsb.lol sent no aircraft list");
    // Planes on the ground report "ground" as their altitude and are left out.
    ctx.state.planes = body.ac
      .filter(
        plane => plane?.hex && typeof plane.alt_baro === "number" && typeof plane.dst === "number",
      )
      .sort((a, b) => a.dst - b.dst)
      .slice(0, KEEP)
      .map(plane => ({
        hex: String(plane.hex),
        call: String(plane.flight || plane.r || plane.hex).trim(),
        altitude: plane.alt_baro,
        track: Number(plane.track ?? plane.true_heading) || 0,
        distance: plane.dst,
        bearing: Number(plane.dir) || 0,
      }));
    ctx.state.loadedAt = ctx.now;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    if (!loaded(ctx) && ctx.loadError) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ui.empty(
          "airplane-tilt",
          "No planes right now",
          "Your location or adsb.lol did not answer.",
        ),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") {
      const title = loaded(ctx) ? planeCount(planes(ctx).length) : "Planes";
      return HStack(
        { ...ui.root, spacing: 16 },
        radar(ctx, 76),
        planeList(ctx, title, ctx.height - 40, 38, true),
      );
    }
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("airplane", { font: 17, label: "Planes nearby" }),
        Text(loaded(ctx) ? String(planes(ctx).length) : "-", {
          font: 17,
          weight: "semibold",
          lineLimit: 1,
        }),
      ),
    rectangular(ctx) {
      const nearest = planes(ctx)[0];
      let nearestLine = loaded(ctx) ? "Clear skies" : "Looking up";
      if (nearest) nearestLine = `${nearest.call} ${altitude(ctx, nearest.altitude)}`;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Planes nearby", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(
          loaded(ctx)
            ? `${planeCount(planes(ctx).length)} within ${distance(ctx, radius)}`
            : "Looking up",
          {
            font: 15,
            lineLimit: 1,
            minScale: 0.6,
          },
        ),
        Text(nearestLine, { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx =>
      Text(loaded(ctx) ? `${planeCount(planes(ctx).length)} overhead` : "Planes overhead"),
  },
};
