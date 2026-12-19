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

// Tap Flashcards: a deck of flash cards kept in the code. Flip to see the back, then Got it or
// Again; a card you miss comes back a few cards later.

// Your deck: each card is [front, back].
const DECK = [
  ["el gato", "the cat"],
  ["la casa", "the house"],
  ["el agua", "the water"],
  ["la luna", "the moon"],
  ["el libro", "the book"],
  ["la playa", "the beach"],
  ["el pan", "the bread"],
  ["la calle", "the street"],
  ["el árbol", "the tree"],
  ["la noche", "the night"],
];
const NAME = "Spanish"; // the deck's name
const AGAIN_AFTER = 3; // a missed card comes back after this many other cards

const ui = designSystem("purple");

const SIZE = DECK.length;
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// A fixed shuffle for each round, so the order stays put between redraws.
const shuffleKey = (index, round) => ((index + 1) * 7919 + round * 104729) % 997;

const line = state => state.queue.filter(index => index < SIZE);
const knownCount = state => state.known.filter(index => index < SIZE).length;
const current = state => {
  const queue = line(state);
  return queue.length > 0 ? DECK[queue[0]] : null;
};
const misses = (state, index) => state.misses[index] ?? 0;

const knownRing = (state, size, center) =>
  ZStack(
    { label: `${knownCount(state)} of ${SIZE} cards known` },
    ui.ring(size, knownCount(state) / SIZE, center),
  );

// The card: the front in bold, and the back in the accent once flipped.
function face(state, big, small) {
  const card = current(state);
  let back = card ? "Answer hidden" : `All ${SIZE} known`;
  if (card && state.flipped) back = card[1];
  return VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.text(card ? card[0] : "Deck done", big, "bold", { minScale: 0.8, ...fullWidth }),
    ui.text(back, small, card && state.flipped ? "semibold" : "regular", {
      color: card && state.flipped ? ui.accent.text : palette.tertiaryLabel,
      minScale: 0.8,
      ...fullWidth,
    }),
  );
}

// Again (only once flipped), and the main step: Flip, Got it or Start again.
function buttons(state, words) {
  const card = current(state);
  const open = Boolean(card) && state.flipped;
  let main = ui.primaryButton("flip", {
    icon: "arrows-clockwise",
    title: "Flip",
    label: "Flip the card",
  });
  if (!card) {
    main = ui.primaryButton("restart", {
      icon: "arrow-counter-clockwise",
      title: words ? "Start again" : null,
      label: "Start again",
    });
  } else if (open) {
    main = ui.primaryButton("got", {
      icon: "check",
      title: words ? "Got it" : null,
      label: "Got it",
    });
  }
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("again", { icon: "x", label: "Again", enabled: open }),
    main,
  );
}

const summary = state =>
  HStack(
    { spacing: 16, ...fullWidth },
    ui.hero(
      `${NAME} deck`,
      `${knownCount(state)} of ${SIZE} known`,
      current(state) ? `${plural(line(state).length, "card")} to learn` : "Deck done",
    ),
    knownRing(state, 72, ui.icon("cards", 26, "Flash cards")),
  );

function cardPanel(state, big) {
  const queue = line(state);
  const missed = queue.length > 0 ? misses(state, queue[0]) : 0;
  let note = missed ? `Missed ${plural(missed, "time")} before` : "New card";
  if (queue.length === 0) note = `Round ${state.round}`;
  return ui.panel(
    { spacing: 6, padding: 14 },
    ui.tertiary(note, fontSize.body),
    face(state, big, 20),
  );
}

function upNext(state, room) {
  const rest = line(state).slice(1);
  if (rest.length === 0) {
    return ui.secondary(
      current(state) ? "Last card of the deck" : "All cards known",
      fontSize.body,
      fullWidth,
    );
  }
  return VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.header(`${plural(rest.length, "card")} after this`),
    rest.slice(0, ui.rowsThatFit(room - 20, 36)).map(index =>
      ui.row(DECK[index][0], {
        value: misses(state, index) ? `Missed ${misses(state, index)}x` : "New",
        height: 36,
      }),
    ),
  );
}

function renderSmall(state) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(NAME, fontSize.body, fullWidth),
      knownRing(state, 24),
    ),
    ui.space(4),
    face(state, 20, fontSize.body),
    ui.space(8),
    buttons(state, false),
  );
}

function renderMedium(state) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.secondary(
        `${NAME}, ${current(state) ? `${line(state).length} to learn` : "done"}`,
        fontSize.body,
        fullWidth,
      ),
      ui.space(2),
      face(state, fontSize.number, fontSize.title),
      ui.space(8),
      buttons(state, true),
    ),
    knownRing(
      state,
      96,
      VStack(
        { spacing: 0 },
        ui.text(knownCount(state), fontSize.number, "bold", { contentTransition: "numericText" }),
        ui.tertiary("known", fontSize.body),
      ),
    ),
  );
}

function renderLarge(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    summary(state),
    ui.space(12),
    cardPanel(state, extraLarge ? fontSize.number : fontSize.hero),
    ui.space(12),
    buttons(state, true),
    extraLarge ? [ui.gap(16), upNext(state, ctx.height - 40 - 290)] : null,
  );
}

widget = {
  layout: 2,
  initialState: {
    queue: DECK.map((_, index) => index),
    known: [],
    misses: {},
    flipped: false,
    round: 1,
  },

  actions: {
    flip(ctx) {
      if (current(ctx.state)) ctx.state.flipped = true;
    },
    got(ctx) {
      const state = ctx.state;
      const queue = line(state);
      if (queue.length === 0 || !state.flipped) return;
      state.known = [...state.known.filter(index => index !== queue[0] && index < SIZE), queue[0]];
      state.queue = queue.slice(1);
      state.flipped = false;
    },
    again(ctx) {
      const state = ctx.state;
      const queue = line(state);
      if (queue.length === 0 || !state.flipped) return;
      const rest = queue.slice(1);
      state.queue = [...rest.slice(0, AGAIN_AFTER), queue[0], ...rest.slice(AGAIN_AFTER)];
      state.misses = { ...state.misses, [queue[0]]: misses(state, queue[0]) + 1 };
      state.flipped = false;
    },
    restart(ctx) {
      const state = ctx.state;
      state.round += 1;
      state.queue = DECK.map((_, index) => index).sort(
        (a, b) => shuffleKey(a, state.round) - shuffleKey(b, state.round),
      );
      state.known = [];
      state.misses = {};
      state.flipped = false;
    },
  },

  render(ctx) {
    const state = ctx.state;
    if (ctx.family === "small") return renderSmall(state);
    if (ctx.family === "medium") return renderMedium(state);
    return renderLarge(ctx, state);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: knownCount(ctx.state),
        max: SIZE,
        valueLabel: String(knownCount(ctx.state)),
        label: "Known",
        style: "circularCapacity",
      }),
    rectangular: ctx => {
      const card = current(ctx.state);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("cards", { font: 14, style: "fill" }),
          Text(NAME, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(card ? card[0] : "Deck done", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(card ? `${line(ctx.state).length} to learn` : `All ${SIZE} known`, {
          font: 15,
          lineLimit: 1,
        }),
      );
    },
    inline: ctx => {
      const card = current(ctx.state);
      return Text(`${NAME}: ${card ? card[0] : "deck done"}`);
    },
  },
};
