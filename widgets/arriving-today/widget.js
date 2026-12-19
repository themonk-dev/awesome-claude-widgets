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

// Arriving Today: parcels due today, read from shipping mails by a scheduled task each morning.

const MAX_PARCELS = 8;
const MAIL = "https://mail.google.com/";
const HOUR = 3600000;
const DAY = 24 * HOUR;
const STALE_AFTER = 2 * DAY + HOUR; // two missed morning runs

const ui = designSystem("orange");

// Year, month, day and time of day in the given zone, as numbers.
function localParts(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const out = {};
  for (const { type, value } of format.formatToParts(ms)) {
    if (type !== "literal") out[type] = Number(value);
  }
  return out;
}

const pad = value => String(value).padStart(2, "0");

function dateKey(ms, timeZone) {
  const { year, month, day } = localParts(ms, timeZone);
  return `${year}-${pad(month)}-${pad(day)}`;
}

function nextMidnight(ms, timeZone) {
  const { hour, minute, second } = localParts(ms, timeZone);
  return ms - ((hour * 60 + minute) * 60 + second) * 1000 - (ms % 1000) + DAY;
}

const clean = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const safeLink = value =>
  typeof value === "string" && value.startsWith(MAIL) && !/\s|\\/.test(value) ? value : "";

const remaining = state => state.parcels.filter(parcel => !state.got.includes(parcel.id));
const parcels = count => `${count} ${count === 1 ? "parcel" : "parcels"}`;
const detail = parcel => (parcel.carrier ? `${parcel.carrier}, ${parcel.window}` : parcel.window);

// The list is old once two runs were missed or it was written for another day.
function staleNote(ctx) {
  const { at, day } = ctx.state;
  if (!at) return null;
  if (ctx.now - at < STALE_AFTER && day === dateKey(ctx.now, ctx.timeZone)) return null;
  const weekday = new Date(at).toLocaleDateString(ctx.locale, {
    weekday: "short",
    timeZone: ctx.timeZone,
  });
  return `From ${weekday}`;
}

const opens = (parcel, child) => (parcel.link ? Link(parcel.link, child) : child);
const gotIt = parcel => ui.quietButton("got", { title: "Got it", args: { id: parcel.id } });
const undo = ctx =>
  ui.iconButton("undo", {
    icon: "arrow-bend-up-left",
    label: "Undo",
    enabled: ctx.state.got.length > 0,
  });

const parcelRow = (parcel, height) =>
  HStack(
    { spacing: 8, ...fullWidth },
    opens(
      parcel,
      ui.row(parcel.item, { detail: detail(parcel), height, lead: ui.badge("package", "Parcel") }),
    ),
    gotIt(parcel),
  );

function parcelList(ctx, room, rowHeight) {
  const left = remaining(ctx.state);
  if (left.length === 0) {
    return ui.panel(
      {},
      ui.text("All in", fontSize.title, "semibold"),
      ui.secondary("Nothing left today"),
    );
  }
  const shown = left.slice(0, Math.max(1, ui.rowsThatFit(room, rowHeight)));
  return VStack(
    { spacing: 0, ...fullWidth },
    shown.map(parcel => parcelRow(parcel, rowHeight)),
  );
}

// One dot per parcel, filled while it is still to come.
const dots = state =>
  HStack(
    { spacing: 6, label: `${remaining(state).length} of ${state.parcels.length} still to come` },
    state.parcels.map(parcel =>
      Circle({
        width: 10,
        height: 10,
        fill: state.got.includes(parcel.id) ? ui.track : ui.accent.fill,
        accentable: true,
      }),
    ),
  );

function byCarrier(state) {
  const counts = new Map();
  for (const parcel of state.parcels) {
    const name = parcel.carrier || "Other";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const most = Math.max(...top.map(([, count]) => count));
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("By carrier", fontSize.title, "semibold", fullWidth),
    top.map(([name, count]) => ui.barRow(name, String(count), count / most)),
  );
}

function renderEmpty(ctx) {
  const note = staleNote(ctx);
  const [title, line] = ctx.state.at
    ? ["Nothing due", note ?? "No parcels today"]
    : ["Arriving today", "First check tomorrow morning"];
  return VStack({ ...ui.root, spacing: 0 }, ui.empty("package", title, line));
}

function renderSmall(ctx) {
  const left = remaining(ctx.state);
  const first = left[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(staleNote(ctx) ?? "Today", { icon: "package", trailing: `${left.length} left` }),
    ui.gap(8),
    first
      ? opens(
          first,
          VStack(
            { align: "leading", spacing: 2, ...fullWidth },
            ui.text(first.item, fontSize.body, "semibold", { lineLimit: 2, privacy: true }),
            ui.secondary(detail(first), fontSize.caption, { privacy: true }),
          ),
        )
      : VStack(
          { align: "leading", spacing: 2, ...fullWidth },
          ui.text("All in", fontSize.body, "semibold"),
          ui.secondary(`${parcels(ctx.state.parcels.length)} arrived`, fontSize.caption),
        ),
    ui.space(4),
    HStack({ spacing: 8, ...fullWidth }, first ? gotIt(first) : null, ui.space(), undo(ctx)),
  );
}

function renderMedium(ctx) {
  const left = remaining(ctx.state);
  return VStack(
    { ...ui.root, spacing: 4 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.header(staleNote(ctx) ?? (left.length > 0 ? `${parcels(left.length)} today` : "All in"), {
        icon: "package",
      }),
      undo(ctx),
    ),
    parcelList(ctx, ctx.height - 80, 40),
    ui.space(),
  );
}

function renderLarge(ctx) {
  const { state } = ctx;
  const left = remaining(state);
  const extraLarge = ctx.family === "extraLarge";
  const carriers = extraLarge ? 3 * 40 + 28 : 0;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      ui.hero(staleNote(ctx) ?? "Arriving today", parcels(left.length)),
      undo(ctx),
    ),
    ui.gap(8),
    HStack({ ...fullWidth }, dots(state)),
    ui.gap(16),
    extraLarge ? [byCarrier(state), ui.gap(16)] : null,
    parcelList(ctx, ctx.height - 140 - carriers, 48),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { at: 0, day: "", parcels: [], got: [] },
  refreshMinutes: 60,

  // The scheduled task writes data.json, which the iPhone keeps under "data".
  async load(ctx) {
    const data = storage.get("data", null) ?? {};
    const at = Date.parse(data.at);
    const day = /^\d{4}-\d{2}-\d{2}$/.test(data.day) ? data.day : "";
    const state = ctx.state;
    if (day !== state.day) state.got = [];
    state.at = Number.isNaN(at) ? 0 : at;
    state.day = day;
    state.parcels = (Array.isArray(data.parcels) ? data.parcels : [])
      .filter(parcel => clean(parcel?.item, 40))
      .slice(0, MAX_PARCELS)
      .map((parcel, index) => ({
        id: clean(parcel.id, 40) || `parcel-${index}`,
        item: clean(parcel.item, 40),
        carrier: clean(parcel.carrier, 20),
        window: clean(parcel.window, 20) || "Today",
        link: safeLink(parcel.link),
      }));
    state.got = state.got.filter(id => state.parcels.some(parcel => parcel.id === id));
  },

  // Redraw at midnight, and when the list turns old.
  timeline(ctx) {
    const times = [nextMidnight(ctx.now, ctx.timeZone)];
    if (ctx.state.at) times.push(ctx.state.at + STALE_AFTER);
    return times
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    // Hides the parcel for today. Nothing changes in the mail.
    got(ctx, args) {
      const { state } = ctx;
      const known = state.parcels.some(parcel => parcel.id === args?.id);
      if (known && !state.got.includes(args.id)) state.got.push(args.id);
    },
    undo(ctx) {
      ctx.state.got.pop();
    },
  },

  render(ctx) {
    if (ctx.state.parcels.length === 0) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular(ctx) {
      const { state } = ctx;
      const left = remaining(state).length;
      if (state.parcels.length === 0) return Icon("package", { font: 22, label: "No parcels" });
      return Gauge({
        value: state.parcels.length - left,
        max: state.parcels.length,
        valueLabel: String(left),
        label: "Parcels",
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      const { state } = ctx;
      const left = remaining(state);
      let line = "Nothing due";
      if (!state.at) line = "First check tomorrow";
      else if (left.length > 0) line = parcels(left.length);
      else if (state.parcels.length > 0) line = "All in";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Arriving today", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1 }),
        left[0]
          ? Text(detail(left[0]), { font: 15, lineLimit: 1, color: "secondary", privacy: true })
          : null,
      );
    },
    inline(ctx) {
      const left = remaining(ctx.state).length;
      if (left > 0) return Text(`${parcels(left)} today`);
      return Text(ctx.state.parcels.length > 0 ? "All parcels in" : "No parcels due");
    },
  },
};
