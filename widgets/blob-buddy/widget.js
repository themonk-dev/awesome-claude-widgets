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

// Blob Buddy: a desk pet, a soft blob with a sprout. Feed it, play with it, put it to sleep.
// Food, fun and energy run down over the hours, and its mood follows the time of day.

const HOURS_PER_FOOD = 3; // one point of food lasts 3 hours
const HOURS_PER_FUN = 4;
const HOURS_PER_ENERGY = 5; // awake; sleep gives back one point an hour
const HOUR = 3600000;
const MAX = 4;
const SAY_FOR = 60000; // how long a reply like "Yum!" shows

const ui = designSystem("teal");
const FACE = both("#073B40", "#073B40"); // the face stays dark on the blob in both modes

const LEVELS = ["Empty", "Low", "Half", "Good", "Full"];
const NEEDS = [
  { key: "food", name: "Food", icon: "bowl-food" },
  { key: "fun", name: "Fun", icon: "tennis-ball" },
  { key: "energy", name: "Energy", icon: "lightning" },
];
const EVENTS = {
  hello: ["Arrived", "sparkle"],
  meal: ["Meal", "bowl-food"],
  play: ["Played", "tennis-ball"],
  nap: ["Went to sleep", "moon"],
  wake: ["Woke up", "sun"],
};
const PARTS_OF_DAY = [
  { mood: "Bright", face: "bright", icon: "sun-horizon", from: 6, to: 11, hours: "6 to 11" },
  { mood: "Content", face: "content", icon: "sun", from: 11, to: 17, hours: "11 to 5" },
  { mood: "Cozy", face: "cozy", icon: "cloud-moon", from: 17, to: 21, hours: "5 to 9" },
  { mood: "Sleepy", face: "sleepy", icon: "moon-stars", from: 21, to: 30, hours: "9 to 6" },
];

const limit = value => Math.max(0, Math.min(MAX, value));

function localTime(ctx, ms = ctx.now) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ctx.timeZone,
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const value = type => Number(parts.find(part => part.type === type).value);
  return { hour: value("hour"), minute: value("minute") };
}

const partOfDay = ctx => {
  const { hour } = localTime(ctx);
  const shifted = hour < 6 ? hour + 24 : hour;
  return PARTS_OF_DAY.find(part => shifted >= part.from && shifted < part.to);
};

// Needs right now, worked out from when each was last topped up.
function needs(ctx) {
  const state = ctx.state;
  const since = at => (state.born ? ctx.now - at : 0) / HOUR;
  return {
    food: limit(state.food - since(state.fedAt) / HOURS_PER_FOOD),
    fun: limit(state.fun - since(state.playAt) / HOURS_PER_FUN),
    energy: state.asleep
      ? limit(state.energy + since(state.sleptAt))
      : limit(state.energy - since(state.restAt) / HOURS_PER_ENERGY),
  };
}

// Whole steps, so the bars move at set times.
const levels = ctx => {
  const now = needs(ctx);
  return { food: Math.round(now.food), fun: Math.round(now.fun), energy: Math.round(now.energy) };
};

function mood(ctx) {
  const state = ctx.state;
  const level = levels(ctx);
  if (state.asleep) return { word: "Asleep", face: "asleep" };
  if (state.said && ctx.now - state.saidAt < SAY_FOR) return { word: state.said, face: "bright" };
  if (level.food < 1) return { word: "Hungry", face: "hungry" };
  if (level.energy < 1) return { word: "Tired", face: "tired" };
  if (level.fun < 1) return { word: "Bored", face: "bored" };
  const part = partOfDay(ctx);
  return { word: part.mood, face: part.face };
}

function hatch(ctx) {
  const state = ctx.state;
  if (state.born) return;
  Object.assign(state, {
    born: ctx.now,
    fedAt: ctx.now,
    playAt: ctx.now,
    restAt: ctx.now,
    log: [{ kind: "hello", at: ctx.now }],
  });
}

function remember(ctx, kind, said) {
  const state = ctx.state;
  if (kind) state.log = [{ kind, at: ctx.now }, ...state.log].slice(0, 12);
  state.said = said;
  state.saidAt = ctx.now;
}

const timeOf = (ctx, at) => {
  const sameDay =
    new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(at) ===
    new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(ctx.now);
  return new Intl.DateTimeFormat(ctx.locale, {
    timeZone: ctx.timeZone,
    weekday: sameDay ? undefined : "short",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
  }).format(at);
};

function subtitle(ctx) {
  const state = ctx.state;
  if (state.asleep) return `Asleep since ${timeOf(ctx, state.sleptAt)}`;
  const meal = state.log.find(entry => entry.kind === "meal");
  return meal ? `Last meal ${timeOf(ctx, meal.at)}` : "No meal yet";
}

// The blob, drawn in a square of `size` from a few paths: body, sprout, cheeks, eyes and mouth.
function blob(face, size) {
  const stroke = Math.max(2, Math.round(size * 0.035));
  const shape = (d, props) => Path({ d, ...stretch, ...props });
  const line = (d, color = FACE) =>
    shape(d, { stroke: color, lineWidth: stroke, lineCap: "round" });
  const dot = (x, y, radius, fill) => shape([["A", x, y, radius, 0, 360], ["Z"]], { fill });

  const wideEyes = ["bright", "content", "hungry", "bored"].includes(face);
  const closedEyes = face === "asleep" || face === "cozy";
  let eyes;
  if (wideEyes) {
    eyes = [0.39, 0.61].flatMap(x => [
      dot(x, 0.5, 0.055, FACE),
      dot(x + 0.016, 0.484, 0.018, "#FFFFFF"),
    ]);
  } else if (closedEyes) {
    eyes = [0.39, 0.61].map(x =>
      line([
        ["M", x - 0.06, 0.49],
        ["Q", x, 0.55, x + 0.06, 0.49],
      ]),
    );
  } else {
    eyes = [0.39, 0.61].map(x =>
      line([
        ["M", x - 0.06, 0.51],
        ["L", x + 0.06, 0.51],
      ]),
    );
  }
  const smile = depth =>
    line([
      ["M", 0.5 - depth, 0.64],
      ["Q", 0.5, 0.64 + depth * 1.2, 0.5 + depth, 0.64],
    ]);
  const mouths = {
    bright: smile(0.1),
    content: smile(0.07),
    cozy: smile(0.07),
    asleep: smile(0.04),
    hungry: dot(0.5, 0.67, 0.05, FACE),
    sleepy: dot(0.5, 0.67, 0.03, FACE),
    tired: line([
      ["M", 0.44, 0.67],
      ["L", 0.56, 0.67],
    ]),
    bored: line([
      ["M", 0.44, 0.67],
      ["L", 0.56, 0.67],
    ]),
  };

  return ZStack(
    { width: size, height: size },
    // A soft shadow, the body and the sprout.
    shape([["M", 0.2, 0.94], ["Q", 0.5, 0.99, 0.8, 0.94], ["Q", 0.5, 0.89, 0.2, 0.94], ["Z"]], {
      fill: { color: palette.label, opacity: 0.08 },
    }),
    shape(
      [
        ["M", 0.13, 0.87],
        ["C", 0.03, 0.6, 0.17, 0.18, 0.5, 0.18],
        ["C", 0.83, 0.18, 0.97, 0.6, 0.87, 0.87],
        ["Q", 0.5, 0.96, 0.13, 0.87],
        ["Z"],
      ],
      { fill: ui.accent.fill, accentable: true },
    ),
    line(
      [
        ["M", 0.5, 0.18],
        ["Q", 0.49, 0.1, 0.55, 0.07],
      ],
      ui.accent.fill,
    ),
    shape(
      [["M", 0.55, 0.07], ["Q", 0.67, 0.02, 0.67, 0.12], ["Q", 0.57, 0.13, 0.55, 0.07], ["Z"]],
      { fill: ui.accent.fill },
    ),
    dot(0.28, 0.62, 0.045, { color: "#FFFFFF", opacity: 0.3 }),
    dot(0.72, 0.62, 0.045, { color: "#FFFFFF", opacity: 0.3 }),
    eyes,
    mouths[face],
    face === "asleep"
      ? line(
          [
            ["M", 0.78, 0.1],
            ["L", 0.88, 0.1],
            ["L", 0.78, 0.2],
            ["L", 0.88, 0.2],
          ],
          palette.tertiaryLabel,
        )
      : null,
  );
}

const sleepButton = ctx =>
  ui.iconButton("sleep", {
    icon: ctx.state.asleep ? "sun" : "moon",
    label: ctx.state.asleep ? "Wake" : "Sleep",
  });
const playButton = () => ui.iconButton("play", { icon: "tennis-ball", label: "Play" });

// Small has room for two keys: Feed, then Play by day, or Sleep and Wake when it is late or tired.
function smallKeys(ctx) {
  const { hour } = localTime(ctx);
  const late = hour >= 21 || hour < 6;
  const rest = ctx.state.asleep || late || needs(ctx).energy < 1.5;
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.primaryButton("feed", { icon: "bowl-food", title: "Feed", label: "Feed" }),
    rest ? sleepButton(ctx) : playButton(),
  );
}

const wideKeys = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.primaryButton("feed", { icon: "bowl-food", title: "Feed", label: "Feed" }),
    ui.quietButton("play", { icon: "tennis-ball", title: "Play" }),
    ui.quietButton("sleep", {
      icon: ctx.state.asleep ? "sun" : "moon",
      title: ctx.state.asleep ? "Wake" : "Sleep",
    }),
  );

const needBars = ctx => {
  const now = needs(ctx);
  const level = levels(ctx);
  return VStack(
    { spacing: 12, ...fullWidth },
    NEEDS.map(need => ui.barRow(need.name, LEVELS[level[need.key]], now[need.key] / MAX)),
  );
};

function diary(ctx, room) {
  const count = ui.rowsThatFit(room - 28, 44, ctx.state.log.length);
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Diary", { icon: "notebook" }),
    ui.gap(6),
    ctx.state.log.slice(0, count).map(entry => {
      const [title, icon] = EVENTS[entry.kind];
      return ui.row(title, { lead: ui.badge(icon, title), value: timeOf(ctx, entry.at) });
    }),
  );
}

// The four moods of the day, the one of now in the accent. Shown while the diary is short.
function itsDay(ctx) {
  const now = partOfDay(ctx);
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Its day", { icon: "clock" }),
    ui.gap(6),
    PARTS_OF_DAY.map(part =>
      ui.row(part.mood, {
        lead: ui.badge(part.icon, part.mood, { done: part !== now }),
        detail: part === now ? "Now" : null,
        value: part.hours,
      }),
    ),
  );
}

const heading = (ctx, word) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("Blob Buddy"),
    ui.text(word, fontSize.hero, "bold", { minScale: 0.7 }),
    ui.secondary(subtitle(ctx), fontSize.body, { minScale: 0.8 }),
  );

function renderSmall(ctx) {
  const { word, face } = mood(ctx);
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.text(word, fontSize.title, "bold", { minScale: 0.8, ...fullWidth }),
    ui.space(),
    blob(face, ctx.height - 40 - 22 - 40 - 12),
    ui.space(),
    smallKeys(ctx),
  );
}

function renderMedium(ctx) {
  const { word, face } = mood(ctx);
  const now = needs(ctx);
  const level = levels(ctx);
  return HStack(
    { ...ui.root, spacing: 14 },
    blob(face, ctx.height - 48),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.text(word, fontSize.number, "bold", { minScale: 0.7 }),
      ui.secondary(subtitle(ctx), fontSize.caption, { minScale: 0.8 }),
      ui.space(8),
      HStack(
        { spacing: 10, ...fullWidth },
        NEEDS.map(need =>
          VStack(
            { spacing: 6, maxWidth: "infinity" },
            Icon(need.icon, {
              font: fontSize.body,
              color: palette.secondaryLabel,
              label: `${need.name} ${LEVELS[level[need.key]]}`,
            }),
            ui.bar(now[need.key] / MAX, { height: 6 }),
          ),
        ),
      ),
    ),
    VStack(
      { spacing: 8, maxHeight: "infinity" },
      ui.iconButton("feed", { icon: "bowl-food", label: "Feed" }),
      playButton(),
      sleepButton(ctx),
    ),
  );
}

function renderLarge(ctx) {
  const { word, face } = mood(ctx);
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 16, ...fullWidth }, blob(face, 112), heading(ctx, word)),
    ui.gap(16),
    needBars(ctx),
    ui.gap(16),
    extraLarge
      ? ctx.state.log.length >= 3
        ? diary(ctx, ctx.height - 40 - 112 - 16 - 108 - 16 - 32 - 24)
        : itsDay(ctx)
      : null,
    ui.space(12),
    wideKeys(ctx),
  );
}

// The next times a need drops (or, asleep, energy rises) by a shown step.
function stepTimes(ctx) {
  const now = needs(ctx);
  const asleep = ctx.state.asleep;
  const steps = [];
  const rates = [
    ["food", -1, HOURS_PER_FOOD],
    ["fun", -1, HOURS_PER_FUN],
    ["energy", asleep ? 1 : -1, asleep ? 1 : HOURS_PER_ENERGY],
  ];
  for (const [key, direction, hours] of rates) {
    for (let edge = 0.5; edge < MAX; edge += 1) {
      const ahead = direction < 0 ? edge < now[key] : edge > now[key];
      if (ahead) steps.push(ctx.now + Math.abs(now[key] - edge) * hours * HOUR + 1000);
    }
  }
  return steps;
}

// The next starts of each part of the day, and midnight, over two days.
function hourTimes(ctx) {
  const { hour, minute } = localTime(ctx);
  const nextHour = ctx.now - (ctx.now % 60000) + (60 - minute) * 60000;
  const times = [];
  for (let offset = 0; offset < 48; offset += 1) {
    const local = (hour + 1 + offset) % 24;
    if ([0, 6, 11, 17, 21].includes(local)) times.push(nextHour + offset * HOUR + 1000);
  }
  return times;
}

widget = {
  layout: 2,
  initialState: {
    born: 0,
    food: 3,
    fun: 3,
    energy: 3,
    fedAt: 0,
    playAt: 0,
    restAt: 0,
    asleep: false,
    sleptAt: 0,
    said: "",
    saidAt: 0,
    log: [],
  },
  refreshMinutes: 720,

  async load(ctx) {
    hatch(ctx);
  },

  timeline(ctx) {
    const times = [...hourTimes(ctx), ...stepTimes(ctx)];
    if (ctx.state.said) times.push(ctx.state.saidAt + SAY_FOR + 1000);
    return [...new Set(times)]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 16)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    feed(ctx) {
      hatch(ctx);
      const now = needs(ctx);
      if (ctx.state.asleep) return remember(ctx, null, "Zzz");
      if (now.food > 3.5) return remember(ctx, null, "Full!");
      Object.assign(ctx.state, { food: Math.min(MAX, now.food + 1.5), fedAt: ctx.now });
      remember(ctx, "meal", "Yum!");
    },
    play(ctx) {
      hatch(ctx);
      const now = needs(ctx);
      if (ctx.state.asleep) return remember(ctx, null, "Zzz");
      if (now.energy < 0.5) return remember(ctx, null, "Too tired");
      Object.assign(ctx.state, {
        fun: Math.min(MAX, now.fun + 1.5),
        playAt: ctx.now,
        energy: Math.max(0, now.energy - 0.5),
        restAt: ctx.now,
      });
      remember(ctx, "play", "Whee!");
    },
    sleep(ctx) {
      hatch(ctx);
      const now = needs(ctx);
      if (ctx.state.asleep) {
        Object.assign(ctx.state, { asleep: false, energy: now.energy, restAt: ctx.now });
        return remember(ctx, "wake", "Hi again");
      }
      Object.assign(ctx.state, { asleep: true, energy: now.energy, sleptAt: ctx.now });
      remember(ctx, "nap", "");
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular(ctx) {
      const level = levels(ctx);
      const lowest = Math.min(level.food, level.fun, level.energy);
      return Gauge({
        value: lowest,
        max: MAX,
        valueLabel: ctx.state.asleep ? "Zzz" : LEVELS[lowest],
        label: `Blob is ${mood(ctx).word.toLowerCase()}`,
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      const level = levels(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`Blob: ${mood(ctx).word}`, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(
          NEEDS.map(need => `${need.name} ${LEVELS[level[need.key]].toLowerCase()}`).join(", "),
          { font: 15, lineLimit: 2, minScale: 0.8 },
        ),
      );
    },
    inline: ctx => Text(`Blob is ${mood(ctx).word.toLowerCase()}`, { lineLimit: 1 }),
  },

  control: ctx => ({
    title: "Feed Blob",
    value: mood(ctx).word,
    icon: "bowl-food",
    action: "feed",
  }),
};
