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

// Departure Board: the next departures from one Swiss stop, with platform and delay.

const STOP = "Bern"; // your stop as SBB names it, such as "Zürich HB" or "Lausanne, Flon"
const TIME_ZONE = "Europe/Zurich"; // times show as on the station clock
const KEEP = 14;
const MINUTE = 60000;

const ui = designSystem("blue");
const LATE = accents.red.text;
const BOARD_URL = `https://transport.opendata.ch/v1/stationboard?station=${encodeURIComponent(STOP)}&limit=${KEEP}`;

// Hours and minutes of a moment on the station clock, plus its date for links.
function stationClock(ms) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(ms);
  return Object.fromEntries(parts.map(part => [part.type, part.value]));
}

const clockText = ms => {
  const { hour, minute } = stationClock(ms);
  return `${hour}:${minute}`;
};

// The connection on search.ch, for a tap on a row.
function connectionLink(departure) {
  const { year, month, day, hour, minute } = stationClock(departure.at);
  const query = [
    `from=${encodeURIComponent(STOP)}`,
    `to=${encodeURIComponent(departure.to)}`,
    `date=${day}.${month}.${year}`,
    `time=${hour}:${minute}`,
  ];
  return `https://search.ch/fahrplan/?${query.join("&")}`;
}

function lineName(item) {
  const category = String(item.category ?? "").trim();
  const number = String(item.number ?? "").trim();
  const name = number && number.length <= 3 ? category + number : category || number || "–";
  return name.slice(0, 5);
}

function readBoard(body) {
  if (!Array.isArray(body?.stationboard)) throw new Error("No departures in the reply");
  return body.stationboard
    .filter(item => item?.stop?.departureTimestamp && item.to)
    .slice(0, KEEP)
    .map(item => {
      const stop = item.stop;
      const delay = typeof stop.delay === "number" ? stop.delay : null;
      const at = stop.departureTimestamp * 1000;
      const planned = stop.platform || "";
      const expected = stop.prognosis?.platform || "";
      return {
        line: lineName(item),
        to: String(item.to),
        at,
        leaves: at + (delay ?? 0) * MINUTE,
        delay,
        platform: expected || planned,
        moved: Boolean(expected && planned && expected !== planned),
      };
    });
}

const upcoming = ctx => (ctx.state.departures ?? []).filter(item => item.leaves > ctx.now - 30000);
const shortName = to => to.split("/")[0].trim(); // "Biel/Bienne" becomes "Biel"
const platformText = item => `Platform ${item.platform || "–"}${item.moved ? " (new)" : ""}`;

function delayText(item) {
  if (item.delay > 0) return `+${item.delay} min`;
  return item.delay === 0 ? "On time" : "";
}

const delayLine = item =>
  ui.text(delayText(item) || " ", fontSize.caption, item.delay > 0 ? "semibold" : "regular", {
    color: item.delay > 0 ? LATE : palette.tertiaryLabel,
    fixedSize: true,
  });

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

// A row: line chip, destination over platform, time over delay. The row opens the connection.
const departureRow = (item, height) =>
  Link(
    connectionLink(item),
    HStack(
      { spacing: 12, height, ...fullWidth },
      ui.chip(item.line, { width: 52, padding: { horizontal: 4 }, minScale: 0.8 }),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(shortName(item.to), fontSize.body, "semibold"),
        ui.secondary(platformText(item), fontSize.caption),
      ),
      VStack(
        { align: "trailing", spacing: 2 },
        ui.text(clockText(item.at), fontSize.body, "semibold", plain),
        delayLine(item),
      ),
    ),
  );

function rows(ctx, list, room, rowHeight) {
  const shown = list.slice(0, ui.rowsThatFit(room, rowHeight, list.length));
  return shown.map(item => departureRow(item, rowHeight));
}

function nextTrain(item) {
  let status = "Planned";
  if (item.delay !== null) status = item.delay > 0 ? `${delayText(item)} late` : "On time";
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(`Next: ${item.line} to ${shortName(item.to)}, platform ${item.platform || "–"}`),
    HStack(
      { spacing: 12, align: "firstTextBaseline", ...fullWidth },
      ui.timer(item.leaves),
      ui.text(status, fontSize.body, "semibold", {
        color: item.delay > 0 ? LATE : palette.secondaryLabel,
      }),
      ui.space(0),
    ),
  );
}

// How many leave in each 10 minutes of the next hour.
function nextHour(ctx, list) {
  const counts = Array.from(
    { length: 6 },
    (_, slot) =>
      list.filter(
        item =>
          item.leaves >= ctx.now + slot * 10 * MINUTE &&
          item.leaves < ctx.now + (slot + 1) * 10 * MINUTE,
      ).length,
  );
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Next hour", fontSize.title, "semibold", fullWidth),
    ui.columns(counts, {
      max: Math.max(1, ...counts),
      height: 64,
      current: 0,
      labels: ["Now", "+10", "+20", "+30", "+40", "+50"],
      names: [0, 10, 20, 30, 40, 50].map(from => `${from} to ${from + 10} minutes from now`),
    }),
  );
}

function nothingSoon(ctx) {
  if (ctx.loadError && !ctx.state.departures) {
    return ui.empty("train", "No board now", `Couldn't load ${STOP}`);
  }
  if (!ctx.state.departures) return ui.empty("train", STOP, "One moment");
  return ui.empty("train", STOP, "No departures soon");
}

function renderSmall(ctx, list) {
  const shown = list.slice(0, ui.rowsThatFit(ctx.height - 40 - 24, 44, list.length));
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(STOP, { icon: "train" }),
    ui.gap(6),
    shown.map(item =>
      VStack(
        { align: "leading", spacing: 2, height: 44, ...fullWidth },
        ui.text(shortName(item.to), fontSize.body, "semibold"),
        HStack(
          { spacing: 6, ...fullWidth },
          ui.secondary(clockText(item.at), fontSize.caption, plain),
          delayLine(item),
          ui.space(0),
        ),
      ),
    ),
    ui.space(0),
  );
}

function renderBoard(ctx, list) {
  const room = ctx.height - 40 - 36;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { height: 32, ...fullWidth },
      ui.header(`From ${STOP}`, { icon: "train", trailing: refreshButton }),
    ),
    ui.gap(4),
    rows(ctx, list, room, 42),
    ui.space(0),
  );
}

function renderLarge(ctx, list) {
  const extraLarge = ctx.family === "extraLarge";
  const [next, ...rest] = list;
  const then = rest.length ? rest : list;
  const room = ctx.height - 40 - 62 - 16 - 36 - (extraLarge ? 118 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    nextTrain(next),
    ui.gap(16),
    HStack({ height: 32, ...fullWidth }, ui.header("Then", { trailing: refreshButton })),
    ui.gap(4),
    rows(ctx, then, room, 48),
    ui.space(0),
    extraLarge ? [ui.gap(16), nextHour(ctx, list)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { departures: null },
  refreshMinutes: 15,

  async load(ctx) {
    const reply = await fetch(BOARD_URL);
    if (!reply.ok) throw new Error(`The board answered ${reply.status}`);
    ctx.state.departures = readBoard(await reply.json());
  },

  // Redraw as each train in the next hour leaves, at most every 5 minutes.
  timeline(ctx) {
    const entries = [];
    for (const item of upcoming(ctx)) {
      const at = item.leaves + 30000;
      const last = entries.at(-1)?.at ?? ctx.now;
      if (at > ctx.now + 60 * MINUTE || entries.length >= 8) break;
      if (at - last >= 5 * MINUTE) entries.push({ at, state: {} });
    }
    return entries;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const list = upcoming(ctx);
    if (list.length === 0) return VStack({ ...ui.root, spacing: 0 }, nothingSoon(ctx));
    if (ctx.family === "small") return renderSmall(ctx, list);
    if (ctx.family === "medium") return renderBoard(ctx, list);
    return renderLarge(ctx, list);
  },

  lockScreen: {
    circular: ctx => {
      const next = upcoming(ctx)[0];
      return VStack(
        { spacing: 0 },
        Text(next ? next.line : "Train", {
          font: 13,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(next ? clockText(next.leaves) : "–", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const next = upcoming(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("train", { font: 14 }),
          Text(next ? `${next.line} to ${shortName(next.to)}` : STOP, {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
            minScale: 0.6,
          }),
        ),
        Text(next ? `${clockText(next.at)}, ${platformText(next)}` : "No departures soon", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        next ? Text(delayText(next) || "Planned", { font: 15, lineLimit: 1 }) : null,
      );
    },
    inline: ctx => {
      const next = upcoming(ctx)[0];
      const words = next
        ? `${next.line} ${shortName(next.to)} ${clockText(next.leaves)}`
        : `Departures ${STOP}`;
      return Text(words, { lineLimit: 1, minScale: 0.6 });
    },
  },
};
