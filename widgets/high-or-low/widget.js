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

// High or Low: guess if the next card is higher or lower than the one showing. A right guess adds
// to the streak, a wrong one ends the run. Aces are high, and the same rank is a free pass.

const FIRST_SEED = 2026; // the first deal is the same for everyone; later deals are random

const ui = designSystem("red");

const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const RANK_NAMES = [
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Jack",
  "Queen",
  "King",
  "Ace",
];
const SUITS = [
  { icon: "spade", name: "spades" },
  { icon: "heart", name: "hearts" },
  { icon: "diamond", name: "diamonds" },
  { icon: "club", name: "clubs" },
];

// A card is a number from 0 to 51: rank is card % 13, suit is card / 13.
const rankOf = card => card % 13;
const suitOf = card => SUITS[Math.floor(card / 13)];
const isRed = card => ["hearts", "diamonds"].includes(suitOf(card).name);
const cardName = card => `${RANK_NAMES[rankOf(card)]} of ${suitOf(card).name}`;

// A small seeded random source, so the first deal is the same on every iPhone.
function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 48271) % 2147483647;
    return value / 2147483647;
  };
}

function shuffledDeck(random) {
  const deck = Array.from({ length: 52 }, (_, index) => index);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}

const newGame = (random, best = 0) => {
  const deck = shuffledDeck(random);
  return { deck, next: 1, run: [deck[0]], streak: 0, best, over: false, last: "" };
};

const current = state => state.run.at(-1);
const cardsLeft = state => state.deck.slice(state.next);

// Chances for the next card, from the cards still in the deck.
function chances(state) {
  const rank = rankOf(current(state));
  const rest = cardsLeft(state);
  const total = Math.max(1, rest.length);
  const share = test => rest.filter(card => test(rankOf(card))).length / total;
  return [
    ["Higher", share(other => other > rank)],
    ["Lower", share(other => other < rank)],
    ["Same rank", share(other => other === rank)],
  ];
}

function statusLine(state) {
  if (state.over) return `Wrong, it went ${state.last}`;
  if (state.last === "same") return "Same rank, free pass";
  if (state.last === "right") return "Right, keep going";
  return "Higher or lower?";
}

function guess(ctx, higher) {
  const state = ctx.state;
  if (state.over) return;
  // Out of cards: shuffle the rest back in under the card showing.
  if (state.next >= state.deck.length) {
    const showing = current(state);
    state.deck = [showing, ...shuffledDeck(Math.random).filter(card => card !== showing)];
    state.next = 1;
  }
  const before = current(state);
  const drawn = state.deck[state.next];
  state.next += 1;
  state.run = [...state.run, drawn].slice(-12);
  const change = rankOf(drawn) - rankOf(before);
  if (change === 0) {
    state.last = "same";
  } else if (change > 0 === higher) {
    state.streak += 1;
    state.best = Math.max(state.best, state.streak);
    state.last = "right";
  } else {
    state.over = true;
    state.last = change > 0 ? "higher" : "lower";
  }
}

// A playing card: rank over suit on a pale card, red suits in the accent.
function playingCard(card, width, height) {
  let size = 28;
  if (height >= 140) size = 48;
  else if (height >= 100) size = fontSize.hero;
  const color = isRed(card) ? ui.accent.text : palette.label;
  return ZStack(
    {
      width,
      height,
      background: { color: palette.label, opacity: 0.06 },
      cornerRadius: 14,
      label: cardName(card),
    },
    VStack(
      { spacing: 4 },
      ui.text(RANKS[rankOf(card)], size, "bold", { color, contentTransition: "numericText" }),
      Icon(suitOf(card).icon, { font: size >= 48 ? 28 : fontSize.title, style: "fill", color }),
    ),
  );
}

const miniCard = (card, last) =>
  VStack(
    {
      spacing: 0,
      width: 32,
      height: 44,
      background: { color: palette.label, opacity: 0.06 },
      cornerRadius: 8,
      opacity: last ? 1 : 0.6,
      label: cardName(card),
    },
    ui.text(RANKS[rankOf(card)], fontSize.body, "bold", {
      color: isRed(card) ? ui.accent.text : palette.label,
    }),
    Icon(suitOf(card).icon, {
      font: fontSize.caption,
      style: "fill",
      color: isRed(card) ? ui.accent.text : palette.label,
    }),
  );

// An outlined capsule, as wide as its share of the row.
const choiceButton = (action, title, icon) =>
  Button(
    { action },
    HStack(
      {
        spacing: 6,
        height: 40,
        maxWidth: "infinity",
        border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
        clip: "capsule",
      },
      Icon(icon, { font: fontSize.body, weight: "semibold" }),
      ui.text(title, fontSize.body, "semibold"),
    ),
  );

const againButton = title =>
  ui.primaryButton("again", { icon: "arrow-counter-clockwise", title, label: "New game" });

const guessButtons = state =>
  state.over
    ? againButton("New game")
    : HStack(
        { spacing: 8, ...fullWidth },
        choiceButton("lower", "Lower", "arrow-down"),
        choiceButton("higher", "Higher", "arrow-up"),
      );

const streakText = (state, size) =>
  ui.text(state.streak, size, "bold", {
    color: state.over ? palette.label : ui.accent.text,
    contentTransition: "numericText",
    accentable: true,
  });

const streakBlock = (state, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(state.over ? "Final streak" : "Streak"),
    streakText(state, size),
    ui.secondary(statusLine(state), fontSize.body, { padding: { top: 2 }, minScale: 0.8 }),
  );

const bestLine = state =>
  HStack(
    { spacing: 6, ...fullWidth },
    Icon("trophy", { font: fontSize.body, style: "fill", color: palette.tertiaryLabel }),
    ui.secondary(`Best ${state.best}`),
    ui.space(4),
    ui.tertiary(`${cardsLeft(state).length} left`, fontSize.caption, plain),
  );

const runRow = state =>
  VStack(
    { spacing: 8, ...fullWidth },
    ui.text("This run", fontSize.title, "semibold", fullWidth),
    HStack(
      { spacing: 6, ...fullWidth },
      state.run.slice(-8).map((card, index, shown) => miniCard(card, index === shown.length - 1)),
    ),
  );

const chanceBars = state =>
  VStack(
    { spacing: 10, ...fullWidth },
    ui.text("Chances for the next card", fontSize.title, "semibold", fullWidth),
    chances(state).map(([name, share]) => ui.barRow(name, `${Math.round(share * 100)}%`, share)),
  );

function renderSmall(state) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      playingCard(current(state), 52, 70),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(state.over ? "Final" : "Streak"),
        streakText(state, fontSize.number),
      ),
    ),
    ui.space(8),
    state.over
      ? againButton("Again")
      : HStack(
          { spacing: 8, ...fullWidth },
          ui.iconButton("lower", { icon: "arrow-down", label: "Lower" }),
          ui.space(0),
          ui.iconButton("higher", { icon: "arrow-up", label: "Higher" }),
        ),
  );
}

function renderMedium(state) {
  return HStack(
    { ...ui.root, spacing: 16 },
    playingCard(current(state), 86, 122),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      streakBlock(state, fontSize.number),
      ui.space(8),
      guessButtons(state),
    ),
  );
}

function renderLarge(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  const height = extraLarge ? 176 : 150;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      playingCard(current(state), Math.round(height * 0.7), height),
      VStack(
        { align: "leading", spacing: 0, height, ...fullWidth },
        streakBlock(state, 48),
        ui.space(8),
        bestLine(state),
      ),
    ),
    ui.space(16),
    extraLarge ? [chanceBars(state), ui.space(16)] : null,
    runRow(state),
    ui.space(16),
    guessButtons(state),
  );
}

widget = {
  layout: 2,
  initialState: newGame(seeded(FIRST_SEED)),

  actions: {
    higher(ctx) {
      guess(ctx, true);
    },
    lower(ctx) {
      guess(ctx, false);
    },
    again(ctx) {
      Object.assign(ctx.state, newGame(Math.random, ctx.state.best));
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx, ctx.state);
  },
};
