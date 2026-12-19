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

// Packing Checklist: tick each item as it goes in the bag. Reset clears the ticks for the
// next trip.

// Your packing list, 1 to 12 short names, in the order you pack.
const LIST = [
  "Passport",
  "Tickets",
  "Wallet",
  "Phone charger",
  "Headphones",
  "Toothbrush",
  "Clothes",
  "Pyjamas",
  "Shoes",
  "Sunglasses",
];

const ui = designSystem("blue");

const ITEMS = LIST.slice(0, 12);

const isPacked = (state, item) => state.packed.includes(item);
const packedCount = state => ITEMS.filter(item => isPacked(state, item)).length;
const leftCount = state => ITEMS.length - packedCount(state);
const nextItem = state => ITEMS.find(item => !isPacked(state, item));
const leftText = state => (leftCount(state) ? `${leftCount(state)} left` : "All packed");
const progressText = state => `${packedCount(state)} of ${ITEMS.length} packed`;

// Parts

// An empty circle to pack, a check once packed.
const tick = packed =>
  packed
    ? ui.badge("check", "Packed")
    : ZStack(
        { width: 30, height: 30, label: "Not packed" },
        Circle({
          stroke: { color: palette.label, opacity: 0.3 },
          lineWidth: 2,
          width: 24,
          height: 24,
        }),
      );

// A list row: the whole row ticks or unticks the item. Packed rows go quiet.
const itemRow = (state, item, height) => {
  const packed = isPacked(state, item);
  return Button(
    { action: "tick", args: { item } },
    HStack(
      { spacing: 12, height, ...fullWidth },
      ui.text(item, fontSize.body, packed ? "regular" : "semibold", {
        color: packed ? palette.tertiaryLabel : palette.label,
        ...fullWidth,
      }),
      tick(packed),
    ),
  );
};

const itemList = (state, height, title) =>
  List(
    { id: "items", spacing: 0 },
    title
      ? Header({ height: 40 }, ui.header(`${ITEMS.length} items`, { icon: "suitcase-rolling" }))
      : null,
    ITEMS.map(item => itemRow(state, item, height)),
  );

// Row height that fills the room with whole rows, 36 to `most` points.
function rowPitch(room, most = 48) {
  const all = room / ITEMS.length;
  if (all >= 36) return Math.min(most, all);
  return Math.min(most, room / Math.max(1, Math.floor(room / 36)));
}

const suitcaseRing = (state, size) =>
  ui.ring(
    size,
    packedCount(state) / ITEMS.length,
    ui.icon("suitcase-rolling", size >= 100 ? 40 : fontSize.number, progressText(state)),
  );

const resetButton = state =>
  leftCount(state)
    ? ui.quietButton("reset", { icon: "arrow-counter-clockwise", title: "Reset" })
    : ui.primaryButton("reset", {
        icon: "arrow-counter-clockwise",
        title: "New trip",
        label: "New trip",
      });

const leftNumber = (state, size) =>
  ui.text(leftText(state), size, "bold", {
    color: leftCount(state) ? palette.label : ui.accent.text,
    contentTransition: "numericText",
    accentable: true,
    minScale: 0.8,
  });

function renderSmall(state) {
  const next = nextItem(state);
  const canUndo = Boolean(state.last && isPacked(state, state.last) && next);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary("Packing list", fontSize.caption),
    leftNumber(state, fontSize.number),
    ui.space(4),
    ui.text(next ? `Next: ${next}` : progressText(state), fontSize.caption, "semibold", {
      color: palette.secondaryLabel,
      minScale: 0.8,
      ...fullWidth,
    }),
    ui.gap(8),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.iconButton("untick", { icon: "arrow-bend-up-left", label: "Undo", enabled: canUndo }),
      next
        ? Button(
            { action: "tick", args: { item: next } },
            HStack(
              {
                spacing: 6,
                height: 40,
                maxWidth: "infinity",
                background: palette.label,
                clip: "capsule",
              },
              Icon("check", {
                font: fontSize.title,
                weight: "semibold",
                color: palette.background,
              }),
              ui.text("Packed", fontSize.body, "semibold", { color: palette.background }),
            ),
          )
        : ui.primaryButton("reset", {
            icon: "arrow-counter-clockwise",
            title: "New trip",
            label: "New trip",
          }),
    ),
  );
}

function renderMedium(ctx) {
  const state = ctx.state;
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 112, maxHeight: "infinity" },
      ui.secondary("Packing list"),
      leftNumber(state, leftCount(state) ? fontSize.number : 20),
      ui.gap(8),
      ui.bar(packedCount(state) / ITEMS.length),
      ui.space(8),
      resetButton(state),
    ),
    itemList(state, Math.floor((ctx.height - 40) / 3), false),
  );
}

function renderLarge(ctx) {
  const state = ctx.state;
  const top = 76;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, height: top, ...fullWidth },
      suitcaseRing(state, 72),
      ui.hero("Packing list", leftText(state), progressText(state)),
      leftCount(state)
        ? ui.iconButton("reset", {
            icon: "arrow-counter-clockwise",
            label: "Reset for the next trip",
          })
        : null,
    ),
    ui.gap(12),
    leftCount(state) ? null : [resetButton(state), ui.gap(12)],
    itemList(state, rowPitch(ctx.height - 40 - top - 12 - 40), true),
  );
}

widget = {
  layout: 2,
  initialState: { packed: [], last: null },

  actions: {
    tick(ctx, { item } = {}) {
      if (!ITEMS.includes(item)) return;
      const state = ctx.state;
      const packing = !isPacked(state, item);
      state.packed = packing ? [...state.packed, item] : state.packed.filter(each => each !== item);
      state.last = packing ? item : null;
    },
    untick(ctx) {
      const last = ctx.state.last;
      if (last && isPacked(ctx.state, last)) widget.actions.tick(ctx, { item: last });
    },
    reset(ctx) {
      ctx.state.packed = [];
      ctx.state.last = null;
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: packedCount(ctx.state),
        max: ITEMS.length,
        valueLabel: String(leftCount(ctx.state)),
        label: "Left",
        style: "circularCapacity",
      }),
    rectangular(ctx) {
      const next = nextItem(ctx.state);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("suitcase-rolling", { font: 14, style: "fill" }),
          Text("Packing", { font: 15, weight: "semibold" }),
        ),
        Text(progressText(ctx.state), { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(next ? `Next: ${next}` : "All packed", {
          font: 15,
          color: palette.secondaryLabel,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline: ctx =>
      Text(leftCount(ctx.state) ? `Packing: ${leftText(ctx.state)}` : "Packing: all packed", {
        lineLimit: 1,
        minScale: 0.6,
      }),
  },
};
