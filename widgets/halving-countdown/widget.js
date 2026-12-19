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

// Halving Countdown: blocks and estimated days to the next Bitcoin halving.

const SITE = "https://mempool.space/"; // where a tap on the count goes
const EPOCH = 210000; // blocks between halvings
const DAY = 86400000;
const TEN_MINUTES = 600000;

const ui = designSystem("orange");
const VIEWS = [
  ["blocks", "Blocks"],
  ["days", "Days"],
];
// Past halvings: block height and the UTC day it was mined.
const PAST = [
  [210000, "2012-11-28"],
  [420000, "2016-07-09"],
  [630000, "2020-05-11"],
  [840000, "2024-04-20"],
];

const whole = (ctx, value) => Math.round(value).toLocaleString(ctx.locale);
const coins = value => `${value} BTC`;
const dateText = (ctx, ms, { day = true, timeZone = ctx.timeZone } = {}) =>
  new Date(ms).toLocaleDateString(ctx.locale, {
    month: "short",
    year: "numeric",
    timeZone,
    ...(day ? { day: "numeric" } : {}),
  });
const blockTime = ms => {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
};

// Where the chain stands: blocks left, the share of this epoch done, the estimated day.
function chain(ctx) {
  const tip = ctx.state.tip;
  if (!tip) return null;
  const epoch = Math.floor(tip.height / EPOCH);
  const next = (epoch + 1) * EPOCH;
  const left = next - tip.height;
  const at = tip.at + left * tip.blockTime;
  return {
    height: tip.height,
    next,
    left,
    share: (tip.height % EPOCH) / EPOCH,
    at,
    days: Math.max(0, Math.round((at - ctx.now) / DAY)),
    reward: 50 / 2 ** epoch,
    after: 50 / 2 ** (epoch + 1),
    blockTime: tip.blockTime,
  };
}

const viewOf = ctx => (ctx.state.view === "days" ? "days" : "blocks");

function countWords(ctx, state, withDate) {
  if (!state) return { value: "–", line: ctx.loadError ? "No data now" : "Loading" };
  const days = viewOf(ctx) === "days";
  const amount = days ? state.days : state.left;
  const unit = `${days ? "day" : "block"}${amount === 1 ? "" : "s"}`;
  const line = withDate
    ? `${unit}, about ${dateText(ctx, state.at, { day: false })}`
    : `${unit} left`;
  return { value: whole(ctx, amount), line };
}

function countBlock(ctx, state, { withDate = true, linked = true } = {}) {
  const words = countWords(ctx, state, withDate);
  const body = ui.hero("Halving in", words.value, words.line);
  return linked ? Link(SITE, body) : body;
}

const epochRing = state =>
  ui.ring(
    108,
    state ? state.share : 0,
    VStack(
      { spacing: 0 },
      ui.text(state ? `${Math.floor(state.share * 100)}%` : "–", fontSize.number, "bold"),
      ui.secondary("done"),
    ),
  );

const fact = (name, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(name),
    ui.text(value, fontSize.title, "semibold", { minScale: 0.8, ...plain }),
  );

function facts(ctx, state, rows) {
  const show = read => (state ? read(state) : "–");
  const all = [
    [
      ["Block height", show(item => whole(ctx, item.height))],
      ["Halving block", show(item => whole(ctx, item.next))],
    ],
    [
      ["Reward now", show(item => coins(item.reward))],
      ["Reward after", show(item => coins(item.after))],
    ],
    [
      ["Block time", show(item => blockTime(item.blockTime))],
      ["Estimated", show(item => dateText(ctx, item.at))],
    ],
  ];
  return VStack(
    { spacing: 12, ...fullWidth },
    all.slice(0, rows).map(pair =>
      HStack(
        { spacing: 16, ...fullWidth },
        pair.map(([name, value]) => fact(name, value)),
      ),
    ),
  );
}

const refreshButton = ui.quietButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
const controls = ctx =>
  HStack({ spacing: 8, ...fullWidth }, ui.tabs(VIEWS, viewOf(ctx), "show"), refreshButton);

// Halvings so far and the next one, each a link to its block.
function halvings(ctx, state, room) {
  const list = PAST.map(([height, day]) => ({
    height,
    at: Date.parse(`${day}T12:00:00Z`),
    done: true,
  }));
  if (state) list.push({ height: state.next, at: state.at, done: false });
  const shown = list.slice(-ui.rowsThatFit(room - 24, 40, list.length) || list.length);
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Halvings", { icon: "currency-btc" }),
    ui.gap(4),
    shown.map(item =>
      Link(
        `${SITE}block/${item.height}`,
        ui.row(
          item.done
            ? dateText(ctx, item.at, { timeZone: "UTC" })
            : `About ${dateText(ctx, item.at)}`,
          {
            lead: ui.letter(String(Math.round(item.height / EPOCH)), { done: item.done }),
            value: `#${whole(ctx, item.height)}`,
            height: 40,
          },
        ),
      ),
    ),
  );
}

function renderSmall(ctx, state) {
  const other = viewOf(ctx) === "days" ? "blocks" : "days";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    countBlock(ctx, state, { withDate: false, linked: false }),
    ui.space(6),
    Button(
      { action: "show", args: { value: other } },
      ui.text(other === "days" ? "Show days" : "Show blocks", fontSize.body, "semibold", {
        color: palette.background,
        background: palette.label,
        height: 36,
        maxWidth: "infinity",
        textAlign: "center",
        clip: "capsule",
      }),
    ),
  );
}

function renderMedium(ctx, state) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      countBlock(ctx, state),
      ui.space(6),
      ui.tabs(VIEWS, viewOf(ctx), "show"),
    ),
    epochRing(state),
  );
}

function renderLarge(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 16, align: "top", ...fullWidth }, countBlock(ctx, state), epochRing(state)),
    ui.gap(16),
    facts(ctx, state, extraLarge ? 2 : 3),
    extraLarge
      ? [ui.gap(16), halvings(ctx, state, ctx.height - 40 - 108 - 16 - 96 - 32 - 32)]
      : null,
    ui.space(8),
    controls(ctx),
  );
}

widget = {
  layout: 2,
  initialState: { tip: null, view: "blocks" },
  refreshMinutes: 30,

  async load(ctx) {
    const [heightReply, timingReply] = await Promise.all([
      fetch("https://mempool.space/api/blocks/tip/height"),
      fetch("https://mempool.space/api/v1/difficulty-adjustment"),
    ]);
    if (!heightReply.ok) throw new Error(`mempool.space answered ${heightReply.status}`);
    if (!timingReply.ok) throw new Error(`mempool.space answered ${timingReply.status}`);
    const height = Number.parseInt(await heightReply.text(), 10);
    const timing = await timingReply.json();
    if (!Number.isFinite(height)) throw new Error("No block height in the reply");
    // The recent average block time gives the estimate; ten minutes if it's missing.
    const average = timing?.timeAvg > 0 ? timing.timeAvg : TEN_MINUTES;
    ctx.state.tip = { height, blockTime: average, at: ctx.now };
  },

  // The day count moves on at midnight: redraw just after the next three.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const part = type => Number(parts.find(item => item.type === type).value);
    const elapsed = ((part("hour") * 60 + part("minute")) * 60 + part("second")) * 1000;
    const midnight = ctx.now - elapsed - (ctx.now % 1000) + DAY + 1000;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY, state: {} }));
  },

  actions: {
    show(ctx, args) {
      ctx.state.view = args?.value === "days" ? "days" : "blocks";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const state = chain(ctx);
    if (ctx.family === "small") return renderSmall(ctx, state);
    if (ctx.family === "medium") return renderMedium(ctx, state);
    return renderLarge(ctx, state);
  },

  lockScreen: {
    circular: ctx => {
      const state = chain(ctx);
      return Gauge({
        value: state ? state.share : 0,
        min: 0,
        max: 1,
        valueLabel: state ? `${Math.floor(state.share * 100)}%` : "–",
        label: "Epoch",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const state = chain(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Bitcoin halving", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(state ? `${whole(ctx, state.left)} blocks` : "No data yet", { font: 15, ...plain }),
        Text(state ? `About ${whole(ctx, state.days)} days` : "Waiting", {
          font: 15,
          lineLimit: 1,
          color: palette.secondaryLabel,
        }),
      );
    },
    inline: ctx => {
      const state = chain(ctx);
      return Text(state ? `Halving in ${whole(ctx, state.days)} days` : "Bitcoin halving");
    },
  },
};
