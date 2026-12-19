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

// Pantry Low: your staples as keys. Tap one when it runs low and it joins the shopping list;
// Bought clears the low ones after a shop.

const STAPLES = ["Milk", "Eggs", "Bread", "Butter", "Rice", "Pasta", "Coffee", "Oil"]; // 4 to 8 short names
const DAY = 86400000;

const ui = designSystem("orange");

const dayKey = (ms, timeZone) => new Date(ms).toLocaleDateString("en-CA", { timeZone });
const daysAgo = (ctx, ms) =>
  Math.round(
    (Date.parse(dayKey(ctx.now, ctx.timeZone)) - Date.parse(dayKey(ms, ctx.timeZone))) / DAY,
  );

// Today, yesterday, a weekday in the last week, or a date.
function sinceWhen(ctx, ms) {
  const days = daysAgo(ctx, ms);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  const options = days < 7 ? { weekday: "long" } : { month: "short", day: "numeric" };
  return new Date(ms).toLocaleDateString(ctx.locale, { timeZone: ctx.timeZone, ...options });
}

const lowMark = (state, name) => state.low.find(item => item.name === name);
const lowNames = state => STAPLES.filter(name => lowMark(state, name));
const staples = count => (count === 1 ? "1 staple" : `${count} staples`);

const lastShop = (ctx, state) =>
  state.last
    ? `Last shop ${sinceWhen(ctx, state.last.at)}, ${staples(state.last.count)}`
    : "Tap a staple when it runs low";

// A key: quiet when in stock, tinted with a check when low. Tall keys add since when.
function key(ctx, name, height, tall) {
  const mark = lowMark(ctx.state, name);
  const tint = mark ? ui.accent.text : palette.label;
  const title = HStack(
    { spacing: 6, ...fullWidth },
    ui.text(name, fontSize.body, "semibold", { color: tint, minScale: 0.7, ...fullWidth }),
    Icon(mark ? "check-circle" : "circle", {
      font: fontSize.body,
      style: mark ? "fill" : "regular",
      color: mark ? ui.accent.text : palette.tertiaryLabel,
      label: mark ? `${name}, low` : `${name}, in stock`,
    }),
  );
  return Button(
    { action: "toggle", args: { name } },
    VStack(
      {
        align: "leading",
        spacing: 2,
        height,
        maxWidth: "infinity",
        padding: { horizontal: 10 },
        background: mark
          ? { color: ui.accent.fill, opacity: 0.18 }
          : { color: palette.label, opacity: 0.06 },
        cornerRadius: 12,
      },
      title,
      tall
        ? ui.secondary(mark ? `Low since ${sinceWhen(ctx, mark.at)}` : "In stock", fontSize.caption)
        : null,
    ),
  );
}

function keyGrid(ctx, height, tall) {
  const rows = [];
  for (let index = 0; index < STAPLES.length; index += 2)
    rows.push(STAPLES.slice(index, index + 2));
  return VStack(
    { spacing: 6, ...fullWidth },
    rows.map(pair =>
      HStack(
        { spacing: 6, ...fullWidth },
        pair.map(name => key(ctx, name, height, tall)),
      ),
    ),
  );
}

const boughtButton = state =>
  state.low.length > 0
    ? ui.primaryButton("bought", {
        icon: "shopping-cart",
        title: `Bought ${staples(state.low.length)}`,
        label: "Bought the low staples",
      })
    : HStack({ height: 40, ...fullWidth }, ui.secondary("Nothing to buy"));

const controls = state =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", {
      icon: "arrow-bend-up-left",
      label: "Undo",
      enabled: Boolean(state.previous),
    }),
    boughtButton(state),
  );

const summary = (ctx, state) =>
  ui.hero(
    state.low.length > 0 ? "Running low" : "Pantry",
    state.low.length > 0 ? staples(state.low.length) : "All stocked",
    lastShop(ctx, state),
  );

// Small: one staple at a time, with a button to mark it and one to move to the next.
function renderSmall(ctx, state) {
  const name = STAPLES[state.page % STAPLES.length];
  const mark = lowMark(state, name);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(state.low.length > 0 ? `${state.low.length} low` : "Stocked"),
    ui.space(4),
    ui.text(name, 22, "bold", {
      color: mark ? ui.accent.text : palette.label,
      minScale: 0.7,
      ...fullWidth,
    }),
    ui.secondary(
      mark ? `Low since ${sinceWhen(ctx, mark.at)}` : "In stock",
      fontSize.caption,
      fullWidth,
    ),
    ui.space(8),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.primaryButton("toggle", {
        icon: mark ? "check" : "plus",
        label: mark ? `Bought ${name}` : `${name} is low`,
      }),
      ui.iconButton("nextStaple", { icon: "arrow-right", label: "Next staple" }),
    ),
  );
}

function renderMedium(ctx, state) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, width: 104, maxHeight: "infinity" },
      ui.hero("Staples low", String(state.low.length)),
      ui.space(8),
      state.low.length > 0
        ? ui.quietButton("bought", {
            icon: "shopping-cart",
            title: "Bought",
            label: "Bought the low staples",
          })
        : ui.secondary("Nothing to buy", fontSize.caption),
    ),
    keyGrid(ctx, (ctx.height - 40 - 18) / Math.ceil(STAPLES.length / 2), false),
  );
}

function renderLarge(ctx, state) {
  const tall = ctx.family === "extraLarge";
  const rows = Math.ceil(STAPLES.length / 2);
  const room = ctx.height - 40 - 90 - 16 - 12 - 40;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    summary(ctx, state),
    ui.gap(16),
    keyGrid(ctx, Math.min(tall ? 72 : 44, (room - (rows - 1) * 6) / rows), tall),
    ui.space(12),
    controls(state),
  );
}

widget = {
  layout: 2,
  initialState: { low: [], last: null, previous: null, page: 0 },
  refreshMinutes: 720,

  actions: {
    toggle(ctx, args) {
      const state = ctx.state;
      const name = STAPLES.includes(args?.name) ? args.name : STAPLES[state.page % STAPLES.length];
      state.previous = null;
      state.low = lowMark(state, name)
        ? state.low.filter(item => item.name !== name)
        : [...state.low, { name, at: ctx.now }];
    },
    bought(ctx) {
      const state = ctx.state;
      if (state.low.length === 0) return;
      state.previous = { low: state.low, last: state.last };
      state.last = { at: ctx.now, count: state.low.length };
      state.low = [];
    },
    undo(ctx) {
      const state = ctx.state;
      if (!state.previous) return;
      state.low = state.previous.low;
      state.last = state.previous.last;
      state.previous = null;
    },
    nextStaple(ctx) {
      ctx.state.page = (ctx.state.page + 1) % STAPLES.length;
    },
  },

  // "Low since" words change at midnight, so draw the next 3 midnights ahead.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const part = type => Number(parts.find(item => item.type === type).value);
    const midnight =
      ctx.now -
      (ctx.now % 1000) -
      ((part("hour") * 60 + part("minute")) * 60 + part("second")) * 1000 +
      DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 1000, state: {} }));
  },

  render(ctx) {
    const state = ctx.state;
    if (ctx.family === "small") return renderSmall(ctx, state);
    if (ctx.family === "medium") return renderMedium(ctx, state);
    return renderLarge(ctx, state);
  },

  lockScreen: {
    circular: ctx => {
      const count = ctx.state.low.length;
      return VStack(
        { spacing: 0 },
        Icon("basket", { font: 17, style: count > 0 ? "fill" : "regular", label: "Pantry" }),
        Text(count > 0 ? `${count} low` : "OK", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.7,
        }),
      );
    },
    rectangular: ctx => {
      const low = lowNames(ctx.state);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("basket", { font: 14 }),
          Text(low.length > 0 ? `${staples(low.length)} low` : "Pantry stocked", {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
          }),
        ),
        Text(low.length > 0 ? low.join(", ") : "Nothing to buy", {
          font: 15,
          lineLimit: 2,
          minScale: 0.7,
        }),
      );
    },
    inline: ctx => {
      const count = ctx.state.low.length;
      return Text(count > 0 ? `Pantry: ${count} low` : "Pantry stocked");
    },
  },
};
