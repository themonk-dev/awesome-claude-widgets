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

// Plant Watering: days since each plant was watered. Thirsty ones turn orange; a tap waters one.

// Your plants. every: water it every this many days. last: when you last watered it, if known.
const PLANTS = [
  { name: "Monstera", every: 7, last: "2026-12-12" },
  { name: "Fern", every: 3, last: "2026-12-14" },
  { name: "Snake plant", every: 14, last: "2026-12-06" },
  { name: "Basil", every: 2, last: "2026-12-15" },
  { name: "Pothos", every: 7, last: "2026-12-16" },
];
const DAY = 86400000;

const ui = designSystem("orange");

function zoneParts(ms, timeZone) {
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

// Days are whole days since 1970, from a date or from a moment in the zone.
const dayOfDate = text =>
  /^\d{4}-\d{2}-\d{2}$/.test(text ?? "")
    ? Date.UTC(+text.slice(0, 4), +text.slice(5, 7) - 1, +text.slice(8, 10)) / DAY
    : null;
const today = ctx => {
  const { year, month, day } = zoneParts(ctx.now, ctx.timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
};
const days = count => `${count} ${count === 1 ? "day" : "days"}`;
const plantCount = count => `${count} ${count === 1 ? "plant" : "plants"}`;

// Each plant: days since watering (null when unknown), days left, and whether it's thirsty.
function plants(ctx) {
  const now = today(ctx);
  return PLANTS.map((plant, index) => {
    const last = ctx.state.watered[plant.name] ?? dayOfDate(plant.last);
    const since = last === null || last > now ? null : now - last;
    return {
      ...plant,
      index,
      since,
      left: since === null ? Infinity : plant.every - since,
      thirsty: since !== null && since >= plant.every,
    };
  });
}

const mostInNeed = list => [...list].sort((a, b) => a.left - b.left || a.index - b.index);
const thirsty = list => list.filter(plant => plant.thirsty);

function statusText(plant) {
  if (plant.since === null) return "No date yet";
  if (plant.thirsty) return plant.left < 0 ? `${days(-plant.left)} late` : "Thirsty";
  return plant.left === 1 ? "Tomorrow" : `In ${days(plant.left)}`;
}

function nextLine(list) {
  const next = mostInNeed(list).find(plant => !plant.thirsty && plant.since !== null);
  if (!next) return "All logged";
  return `Next: ${next.name} ${next.left === 1 ? "tomorrow" : `in ${days(next.left)}`}`;
}

// A small ring per plant that fills as the days pass, with the days since in the middle.
const plantRing = plant =>
  ui.ring(
    40,
    plant.since === null ? 0 : plant.since / plant.every,
    ui.text(plant.since === null ? "-" : Math.min(plant.since, 99), fontSize.body, "bold", {
      color: plant.thirsty ? ui.accent.text : palette.label,
      label: plant.since === null ? "No date" : `${days(plant.since)} since watering`,
      ...plain,
    }),
  );

const plantRow = (plant, height) =>
  Button(
    { action: "water", args: { name: plant.name } },
    HStack(
      { spacing: 12, height, ...fullWidth },
      plantRing(plant),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(plant.name, fontSize.body, "semibold"),
        ui.secondary(`Every ${days(plant.every)}`, fontSize.caption),
      ),
      ui.text(statusText(plant), fontSize.body, plant.thirsty ? "semibold" : "regular", {
        color: plant.thirsty ? ui.accent.text : palette.secondaryLabel,
        ...plain,
      }),
    ),
  );

const undoButton = ctx =>
  ui.iconButton("undo", {
    icon: "arrow-bend-up-left",
    label: "Undo",
    enabled: Boolean(ctx.state.undo),
  });

// Plants due on each of the next 7 days; today counts the thirsty ones.
function week(ctx, list) {
  const first = today(ctx);
  const due = Array.from(
    { length: 7 },
    (_, index) =>
      list.filter(
        plant => plant.since !== null && (index === 0 ? plant.left <= 0 : plant.left === index),
      ).length,
  );
  const weekday = width => index =>
    new Date((first + index) * DAY).toLocaleDateString(ctx.locale, {
      weekday: width,
      timeZone: "UTC",
    });
  const indexes = due.map((_, index) => index);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Due this week", fontSize.title, "semibold", fullWidth),
    ui.columns(due, {
      max: Math.max(2, ...due),
      height: 48,
      current: 0,
      labels: indexes.map(weekday("narrow")),
      names: indexes.map(weekday("long")),
    }),
  );
}

function renderSmall(ctx, list) {
  const first = mostInNeed(list)[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary("Thirsty"),
      ui.text(`${thirsty(list).length} of ${PLANTS.length}`, fontSize.number, "bold", {
        contentTransition: "numericText",
        accentable: true,
      }),
      ui.text(first.name, fontSize.body, "semibold", {
        color: first.thirsty ? ui.accent.text : palette.secondaryLabel,
        padding: { top: 2 },
      }),
    ),
    ui.space(8),
    HStack(
      { spacing: 8 },
      undoButton(ctx),
      Button(
        { action: "water", args: { name: first.name } },
        HStack(
          {
            spacing: 6,
            height: 40,
            maxWidth: "infinity",
            padding: { horizontal: 12 },
            background: palette.label,
            clip: "capsule",
          },
          Icon("drop", { font: fontSize.title, weight: "semibold", color: palette.background }),
          ui.text("Water", fontSize.body, "semibold", { color: palette.background }),
        ),
      ),
    ),
  );
}

function renderMedium(ctx, list) {
  const count = thirsty(list).length;
  const shown = mostInNeed(list).slice(0, 2);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.header(count ? `${plantCount(count)} thirsty` : "No plant thirsty", { icon: "plant" }),
      undoButton(ctx),
    ),
    ui.space(0),
    shown.map(plant => plantRow(plant, 48)),
  );
}

function renderLarge(ctx, list) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 84 - 12 - (extraLarge ? 100 + 16 : 0);
  const rowHeight = Math.min(56, Math.floor(room / PLANTS.length));
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      ui.hero("Thirsty plants", `${thirsty(list).length} of ${PLANTS.length}`, nextLine(list)),
      undoButton(ctx),
    ),
    ui.gap(12),
    extraLarge ? [week(ctx, list), ui.gap(16)] : null,
    list.map(plant => plantRow(plant, rowHeight)),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { watered: {}, undo: null },
  refreshMinutes: 720,

  // Redraw just after the next midnights, as the days move on.
  timeline(ctx) {
    const { hour, minute, second } = zoneParts(ctx.now, ctx.timeZone);
    const midnight = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 - (ctx.now % 1000) + DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 1000, state: {} }));
  },

  actions: {
    water(ctx, args) {
      const name = args?.name;
      if (!PLANTS.some(plant => plant.name === name)) return;
      const { watered } = ctx.state;
      ctx.state.undo = { name, before: Object.hasOwn(watered, name) ? watered[name] : null };
      watered[name] = today(ctx);
    },
    undo(ctx) {
      const last = ctx.state.undo;
      if (!last) return;
      if (last.before === null) delete ctx.state.watered[last.name];
      else ctx.state.watered[last.name] = last.before;
      ctx.state.undo = null;
    },
  },

  render(ctx) {
    const list = plants(ctx);
    if (ctx.family === "small") return renderSmall(ctx, list);
    if (ctx.family === "medium") return renderMedium(ctx, list);
    return renderLarge(ctx, list);
  },

  lockScreen: {
    circular: ctx => {
      const count = thirsty(plants(ctx)).length;
      return Gauge({
        value: count,
        max: PLANTS.length,
        valueLabel: String(count),
        label: "Thirsty",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const list = plants(ctx);
      const dry = mostInNeed(thirsty(list));
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("plant", { font: 14, style: "fill" }),
          Text(dry.length ? `${plantCount(dry.length)} thirsty` : "Plants", {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
          }),
        ),
        Text(
          dry.length
            ? `${dry[0].name}${dry.length > 1 ? ` and ${dry.length - 1} more` : ""}`
            : "None thirsty",
          {
            font: 15,
            lineLimit: 1,
            minScale: 0.6,
          },
        ),
        Text(nextLine(list), { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const count = thirsty(plants(ctx)).length;
      return Text(count ? `${plantCount(count)} thirsty` : "No plant thirsty");
    },
  },
};
