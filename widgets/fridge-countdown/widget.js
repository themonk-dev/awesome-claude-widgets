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

// Fridge Countdown: leftovers and opened items in the fridge, soonest to go off first.

// Your usual items and how many days each keeps once cooked or opened. Keep names short.
// The first three are buttons on medium, all six from large up.
const USUAL = [
  { name: "Leftovers", keeps: 3 },
  { name: "Milk", keeps: 5 },
  { name: "Rice", keeps: 1 },
  { name: "Soup", keeps: 3 },
  { name: "Salad", keeps: 2 },
  { name: "Sauce", keeps: 5 },
];
const MOST_ITEMS = 40;
const DAY = 86400000;

const ui = designSystem("teal");

// The calendar day in the widget's time zone, as a whole number of days since 1970.
function dayNumber(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ms);
  const value = type => Number(parts.find(part => part.type === type).value);
  return Date.UTC(value("year"), value("month") - 1, value("day")) / DAY;
}

const todayNumber = ctx => dayNumber(ctx.now, ctx.timeZone);

// Items with their days left, soonest first.
const fridge = ctx =>
  ctx.state.items
    .map(item => ({ ...item, left: item.day + item.keeps - todayNumber(ctx) }))
    .sort((a, b) => a.left - b.left || a.id - b.id);

const useFirst = ctx => fridge(ctx)[0] ?? null;
const isSoon = left => left <= 1;

function daysLeftText(left) {
  if (left < 0) return "Gone off";
  if (left === 0) return "Use today";
  if (left === 1) return "Use tomorrow";
  return `${left} days left`;
}

function shortText(left) {
  if (left < 0) return "Gone off";
  if (left === 0) return "Today";
  if (left === 1) return "Tomorrow";
  return `${left} days`;
}

const undoButton = ctx =>
  ui.iconButton("undo", {
    icon: "arrow-bend-up-left",
    label: "Undo",
    enabled: ctx.state.last !== null,
  });

const addButton = index =>
  ui.quietButton("add", { title: `+ ${USUAL[index].name}`, args: { index } });

// Add buttons in rows of three.
const addGrid = count =>
  VStack(
    { spacing: 8, ...fullWidth },
    Array.from({ length: Math.ceil(count / 3) }, (_, rowIndex) =>
      HStack(
        { spacing: 8, ...fullWidth },
        USUAL.slice(rowIndex * 3, Math.min(count, rowIndex * 3 + 3)).map((usual, column) =>
          addButton(rowIndex * 3 + column),
        ),
        ui.space(),
      ),
    ),
  );

function summary(ctx) {
  const item = useFirst(ctx);
  if (!item) return ui.hero("Use first", "All clear", "Nothing open");
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("Use first"),
    ui.text(item.name, fontSize.number, "bold", { minScale: 0.7 }),
    ui.text(daysLeftText(item.left), fontSize.body, isSoon(item.left) ? "semibold" : "regular", {
      color: isSoon(item.left) ? ui.accent.text : palette.secondaryLabel,
    }),
  );
}

// How fresh the first item still is, as a ring with its days left in the middle.
function freshRing(ctx, diameter) {
  const item = useFirst(ctx);
  const left = item ? Math.max(0, item.left) : 0;
  return ui.ring(
    diameter,
    item ? left / Math.max(1, item.keeps) : 0,
    ui.text(item ? left : "–", fontSize.title, "bold", {
      label: item ? daysLeftText(item.left) : "Nothing open",
    }),
  );
}

// Used on the first item, or Add when the fridge is empty.
function mainButton(ctx) {
  const item = useFirst(ctx);
  return Button(
    { action: item ? "used" : "add", args: item ? { id: item.id } : { index: 0 } },
    HStack(
      {
        spacing: 6,
        height: 40,
        maxWidth: "infinity",
        background: palette.label,
        clip: "capsule",
      },
      Icon(item ? "check" : "plus", {
        font: fontSize.title,
        weight: "semibold",
        color: palette.background,
      }),
      ui.text(item ? "Used" : "Add", fontSize.body, "semibold", { color: palette.background }),
    ),
  );
}

const itemRow = (item, index) =>
  HStack(
    { spacing: 10, height: 44, ...fullWidth },
    Button(
      { action: "used", args: { id: item.id } },
      Icon("circle", {
        font: 20,
        color: palette.tertiaryLabel,
        width: 32,
        height: 32,
        label: `Used, row ${index + 1}, ${item.name}`,
      }),
    ),
    ui.text(item.name, fontSize.body, "semibold", fullWidth),
    ui.text(shortText(item.left), fontSize.body, isSoon(item.left) ? "semibold" : "regular", {
      color: isSoon(item.left) ? ui.accent.text : palette.secondaryLabel,
      ...plain,
    }),
  );

function itemList(ctx) {
  const items = fridge(ctx);
  if (!items.length) {
    return VStack(
      { spacing: 0, ...stretch },
      HStack({ ...fullWidth }, ui.space(), undoButton(ctx)),
      ui.empty("bowl-food", "All clear", "Add what you open"),
    );
  }
  return VStack(
    { spacing: 0, ...stretch },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.header(`Fridge, ${items.length}`, { icon: "bowl-food" }),
      undoButton(ctx),
    ),
    List({ id: "fridge", spacing: 0 }, items.map(itemRow)),
  );
}

// Items used up each day, for the last 7 days.
function week(ctx) {
  const today = todayNumber(ctx);
  const days = Array.from({ length: 7 }, (_, index) => today - 6 + index);
  const weekday = width => day =>
    new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(day * DAY);
  return VStack(
    { spacing: 6, ...fullWidth },
    ui.text("Used up this week", fontSize.title, "semibold", fullWidth),
    ui.columns(
      days.map(day => ctx.state.used[day] ?? 0),
      {
        max: 4,
        height: 40,
        width: 14,
        current: 6,
        labels: days.map(weekday("narrow")),
        names: days.map(weekday("long")),
      },
    ),
  );
}

function renderMedium(ctx) {
  return HStack(
    { ...ui.root, spacing: 12, align: "top" },
    VStack(
      { spacing: 0, ...stretch },
      HStack({ spacing: 8, align: "top", ...fullWidth }, summary(ctx), freshRing(ctx, 52)),
      ui.space(8),
      HStack({ spacing: 8 }, undoButton(ctx), mainButton(ctx)),
    ),
    VStack({ spacing: 8, width: 112 }, [0, 1, 2].map(addButton)),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    itemList(ctx),
    ui.gap(12),
    addGrid(USUAL.length),
    extraLarge ? [ui.gap(16), week(ctx)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { items: [], used: {}, nextId: 1, last: null },
  refreshMinutes: 720,

  // Draw again just after the next few midnights, so days left count down.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const value = type => Number(parts.find(part => part.type === type).value);
    const sinceMidnight = (value("hour") * 3600 + value("minute") * 60 + value("second")) * 1000;
    const midnight = ctx.now - (ctx.now % 1000) - sinceMidnight + DAY + 1000;
    return [0, 1, 2].map(days => ({ at: midnight + days * DAY, state: {} }));
  },

  actions: {
    add(ctx, args) {
      const usual = USUAL[args?.index];
      if (!usual) return;
      const id = ctx.state.nextId;
      const item = { id, name: usual.name, keeps: usual.keeps, day: todayNumber(ctx) };
      ctx.state.items = [...ctx.state.items, item].slice(-MOST_ITEMS);
      ctx.state.nextId = id + 1;
      ctx.state.last = { kind: "add", id };
    },
    used(ctx, args) {
      const item = ctx.state.items.find(entry => entry.id === args?.id);
      if (!item) return;
      const today = todayNumber(ctx);
      ctx.state.items = ctx.state.items.filter(entry => entry.id !== item.id);
      const recent = Object.entries(ctx.state.used).filter(([day]) => Number(day) > today - 14);
      ctx.state.used = Object.fromEntries(recent);
      ctx.state.used[today] = (ctx.state.used[today] ?? 0) + 1;
      ctx.state.last = { kind: "used", item, day: today };
    },
    undo(ctx) {
      const last = ctx.state.last;
      if (!last) return;
      if (last.kind === "add") {
        ctx.state.items = ctx.state.items.filter(entry => entry.id !== last.id);
      } else {
        ctx.state.items = [...ctx.state.items, last.item];
        if (ctx.state.used[last.day]) ctx.state.used[last.day] -= 1;
      }
      ctx.state.last = null;
    },
  },

  render(ctx) {
    if (ctx.family === "small") {
      return VStack(
        { ...ui.root, spacing: 0 },
        summary(ctx),
        ui.space(8),
        HStack({ spacing: 8 }, undoButton(ctx), mainButton(ctx)),
      );
    }
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular(ctx) {
      const item = useFirst(ctx);
      const days = item ? (item.left < 0 ? "Off" : `${item.left}d`) : "–";
      return VStack(
        { spacing: 0 },
        Icon("bowl-food", { font: 17, label: "Use first" }),
        Text(days, { font: 15, weight: "semibold", lineLimit: 1 }),
      );
    },
    rectangular(ctx) {
      const item = useFirst(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Use first", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(item ? item.name : "Nothing open", { font: 15, lineLimit: 1 }),
        Text(item ? daysLeftText(item.left) : "Add from the widget", { font: 15, lineLimit: 1 }),
      );
    },
    inline(ctx) {
      const item = useFirst(ctx);
      return Text(
        item ? `${item.name}: ${daysLeftText(item.left).toLowerCase()}` : "Fridge: all clear",
      );
    },
  },

  control: ctx => ({
    title: `Add ${USUAL[0].name.toLowerCase()}`,
    value: `${ctx.state.items.length} in the fridge`,
    icon: "fork-knife",
    action: "add",
    args: { index: 0 },
  }),
};
