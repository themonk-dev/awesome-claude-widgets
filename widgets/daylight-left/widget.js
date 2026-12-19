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

// Daylight Left: a live countdown to sunset, or to sunrise at night, with golden hour.

const ui = designSystem("yellow");

const API = "https://api.sunrise-sunset.org/json";
const HOUR = 3600000;
const STEP = 15 * 60000; // the ring moves in 15 minute steps

const timeText = (ctx, ms) =>
  ms
    ? new Date(ms).toLocaleTimeString(ctx.locale, {
        hour: "numeric",
        minute: "2-digit",
        hour12: ctx.units.hours === 12,
        timeZone: ctx.timeZone,
      })
    : "-";

// The API sends a 1970 date when the sun doesn't rise or set that day.
const moment = value => {
  const ms = Date.parse(value ?? "");
  return ms > Date.UTC(2000, 0, 1) ? ms : null;
};

// Golden hour lasts about as long as civil twilight, so it is mirrored from it.
function sunDay(reply) {
  const times = reply?.results;
  if (reply?.status !== "OK" || !times) {
    throw new Error(`No sun times in the reply: ${String(reply?.status).slice(0, 40)}`);
  }
  const rise = moment(times.sunrise);
  const set = moment(times.sunset);
  const dawn = moment(times.civil_twilight_begin);
  const dusk = moment(times.civil_twilight_end);
  return {
    rise,
    set,
    dusk,
    noon: moment(times.solar_noon),
    length: Number(times.day_length) || 0,
    goldenEnds: rise && dawn ? 2 * rise - dawn : null,
    goldenStarts: set && dusk ? 2 * set - dusk : null,
  };
}

const hoursAndMinutes = seconds =>
  `${Math.floor(seconds / 3600)}h ${Math.round((seconds % 3600) / 60)}m`;

function changeLine(seconds) {
  const size = Math.abs(Math.round(seconds));
  const amount =
    size < 60 ? `${size} s` : `${Math.floor(size / 60)} min${size % 60 ? ` ${size % 60} s` : ""}`;
  return `${amount} ${seconds < 0 ? "shorter" : "longer"} tomorrow`;
}

// What to count to now: the next sunset by day, the next sunrise by night, or the one picked.
function sun(ctx) {
  const days = ctx.state.days ?? [];
  if (days.length === 0) return null;
  const now = ctx.now;
  const step = Math.floor(now / STEP) * STEP;
  const sets = days.map(day => day.set).filter(Boolean);
  const rises = days.map(day => day.rise).filter(Boolean);
  const nextSet = sets.find(at => at > now) ?? null;
  const nextRise = rises.find(at => at > now) ?? null;
  const lastSet = sets.findLast(at => at <= now) ?? (sets[0] ? sets[0] - 24 * HOUR : null);
  const lastRise = rises.findLast(at => at <= now) ?? (rises[0] ? rises[0] - 24 * HOUR : null);
  const isDay = nextSet !== null && (nextRise === null || nextSet < nextRise);
  const picked = ctx.state.view && now < ctx.state.until ? ctx.state.view : null;
  const view = picked ?? (isDay ? "set" : "rise");
  const target = view === "set" ? nextSet : nextRise;
  const day = days.find(item => item.set === target || item.rise === target) ?? days[0];
  let share = 0;
  if (view === "set") share = isDay && lastRise ? (nextSet - step) / (nextSet - lastRise) : 1;
  else if (!isDay && lastSet && nextRise) share = (step - lastSet) / (nextRise - lastSet);
  let golden = "";
  if (view === "set" && day.goldenStarts) {
    golden =
      now < day.goldenStarts ? `Golden hour ${timeText(ctx, day.goldenStarts)}` : "Golden hour now";
  } else if (view === "rise" && day.goldenEnds) {
    golden = `Golden till ${timeText(ctx, day.goldenEnds)}`;
  }
  const ends = [nextSet, nextRise, now + 12 * HOUR].filter(Boolean);
  return { view, target, share, golden, until: Math.min(...ends) };
}

const countingTo = s => (!s ? "Daylight" : s.view === "set" ? "Until sunset" : "Until sunrise");
const sunIcon = s => (s?.view === "rise" ? "moon-stars" : "sun-horizon");
const eventLine = (ctx, s) =>
  `${s.view === "set" ? "Sunset" : "Sunrise"} ${timeText(ctx, s.target)}`;

const countdown = (s, size) =>
  s?.target ? ui.timer(s.target, { size }) : ui.text("-", size, "bold", { color: ui.accent.text });

const sunRing = (ctx, s, diameter) =>
  ui.ring(
    diameter,
    s?.share ?? 0,
    diameter < 100
      ? ui.icon(sunIcon(s), diameter < 60 ? 17 : 28, "Sun")
      : VStack(
          { spacing: 4 },
          ui.icon(sunIcon(s), fontSize.title, "Sun"),
          ui.text(s ? timeText(ctx, s.target) : "-", fontSize.body, "semibold", plain),
          ui.tertiary(s?.view === "rise" ? "Sunrise" : "Sunset"),
        ),
  );

const summary = (ctx, s, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(countingTo(s)),
    countdown(s, size),
    ui.secondary(s ? s.golden || " " : ctx.loadError ? "No place or times yet" : "Finding you"),
  );

const switcher = s =>
  ui.tabs(
    [
      ["set", "Sunset"],
      ["rise", "Sunrise"],
    ],
    s?.view ?? "set",
    "flip",
  );

const cell = (name, value) =>
  VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.tertiary(name),
    ui.text(value, fontSize.body, "semibold", plain),
  );

const grid = (title, rows) =>
  VStack(
    { align: "leading", spacing: 10, ...fullWidth },
    ui.text(title, fontSize.title, "semibold"),
    rows.map(cells =>
      HStack(
        { spacing: 8, ...fullWidth },
        cells.map(([name, value]) => cell(name, value)),
      ),
    ),
  );

function today(ctx) {
  const day = ctx.state.days?.[0] ?? {};
  const place = ctx.state.place;
  return grid(place ? `Today in ${place}` : "Today", [
    [
      ["Sunrise", timeText(ctx, day.rise)],
      ["Golden till", timeText(ctx, day.goldenEnds)],
      ["Noon", timeText(ctx, day.noon)],
    ],
    [
      ["Golden from", timeText(ctx, day.goldenStarts)],
      ["Sunset", timeText(ctx, day.set)],
      ["Dusk", timeText(ctx, day.dusk)],
    ],
  ]);
}

function tomorrow(ctx) {
  const [first, second] = ctx.state.days ?? [];
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    grid("Tomorrow", [
      [
        ["Sunrise", timeText(ctx, second?.rise)],
        ["Sunset", timeText(ctx, second?.set)],
        ["Daylight", second?.length ? hoursAndMinutes(second.length) : "-"],
      ],
    ]),
    first?.length && second?.length ? ui.secondary(changeLine(second.length - first.length)) : null,
  );
}

const dayLength = ctx => {
  const first = ctx.state.days?.[0];
  return first?.length ? `${hoursAndMinutes(first.length)} of daylight today` : "Day length soon";
};

function renderSmall(ctx, s) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      sunRing(ctx, s, 44),
      ui.space(),
      ui.iconButton("flip", { icon: "swap", label: "Sunset or sunrise", enabled: Boolean(s) }),
    ),
    ui.space(6),
    ui.secondary(countingTo(s)),
    countdown(s, fontSize.number),
    ui.text(s ? eventLine(ctx, s) : "Finding you", fontSize.body, "semibold", { minScale: 0.8 }),
  );
}

function renderLarge(ctx, s) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      summary(ctx, s, fontSize.hero),
      sunRing(ctx, s, extraLarge ? 136 : 100),
    ),
    ui.gap(16),
    today(ctx),
    ui.gap(12),
    ui.secondary(dayLength(ctx), fontSize.body, fullWidth),
    extraLarge ? [ui.gap(20), tomorrow(ctx)] : null,
    ui.space(16),
    switcher(s),
  );
}

widget = {
  layout: 2,
  initialState: { days: [], place: "", view: null, until: 0 },
  refreshMinutes: 60,

  async load(ctx) {
    const here = await location.current({ maxAge: 1800, place: true });
    const query =
      `&lat=${here.latitude.toFixed(2)}&lng=${here.longitude.toFixed(2)}` +
      `&formatted=0&tzid=${encodeURIComponent(ctx.timeZone)}`;
    const day = async when => {
      const response = await fetch(`${API}?date=${when}${query}`);
      if (!response.ok) throw new Error(`Sun times: HTTP ${response.status}`);
      return sunDay(await response.json());
    };
    ctx.state.days = await Promise.all([day("today"), day("tomorrow")]);
    ctx.state.place = here.place?.city ?? here.place?.name ?? "";
  },

  // Draw at each step of the ring for 3 hours, and at each sun time.
  timeline(ctx) {
    const step = Math.floor(ctx.now / STEP) * STEP;
    const steps = Array.from({ length: 12 }, (_, index) => step + (index + 1) * STEP);
    const sunTimes = (ctx.state.days ?? []).flatMap(day => [
      day.goldenEnds,
      day.goldenStarts,
      day.set,
      day.rise,
    ]);
    return [...steps, ...sunTimes]
      .filter(at => at && at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 20)
      .map(at => ({ at: at + 1000, state: {} }));
  },

  actions: {
    flip(ctx, args) {
      const s = sun(ctx);
      if (!s) return;
      const asked = args?.value === "set" || args?.value === "rise" ? args.value : null;
      ctx.state.view = asked ?? (s.view === "set" ? "rise" : "set");
      ctx.state.until = s.until;
    },
  },

  render(ctx) {
    const s = sun(ctx);
    if (ctx.family === "small") return renderSmall(ctx, s);
    if (ctx.family === "medium") {
      return HStack(
        { ...ui.root, spacing: 16 },
        VStack(
          { align: "leading", spacing: 0, ...stretch },
          summary(ctx, s, fontSize.hero),
          ui.space(8),
          switcher(s),
        ),
        sunRing(ctx, s, 108),
      );
    }
    return renderLarge(ctx, s);
  },

  lockScreen: {
    circular: ctx => {
      const s = sun(ctx);
      return VStack(
        { spacing: 0 },
        Icon(sunIcon(s), { font: 17, label: "Sun" }),
        Text(s ? timeText(ctx, s.target) : "-", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const s = sun(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(s ? eventLine(ctx, s) : "Daylight", { font: 15, weight: "semibold", lineLimit: 1 }),
        s?.target
          ? Text({ date: s.target, style: "timer" }, { font: 15, lineLimit: 1 })
          : Text("Finding you", { font: 15, lineLimit: 1 }),
        Text(s?.golden || " ", { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const s = sun(ctx);
      if (!s?.target) return Text("Daylight left");
      return HStack(
        Text(s.view === "set" ? "Sunset in " : "Sunrise in "),
        Text({ date: s.target, style: "timer" }),
      );
    },
  },
};
