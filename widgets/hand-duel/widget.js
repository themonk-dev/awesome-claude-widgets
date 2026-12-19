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

// Hand Duel: rock, paper, scissors against the widget. Each tap plays a round, and the first
// to WIN rounds takes the match.

const WIN = 3; // rounds needed to take a match; 3 makes it best of five

const ui = designSystem("orange");

const HANDS = {
  rock: { name: "Rock", icon: "hand-fist", beats: "scissors" },
  paper: { name: "Paper", icon: "hand-palm", beats: "rock" },
  scissors: { name: "Scissors", icon: "hand-peace", beats: "paper" },
};
const ORDER = Object.keys(HANDS);
const RESULT = {
  win: { short: "You win", icon: "check", name: "Won" },
  loss: { short: "Bot wins", icon: "x", name: "Lost" },
  draw: { short: "Draw", icon: "minus", name: "Draw" },
};

const matchOver = state => state.you >= WIN || state.bot >= WIN;
const score = state => `${state.you} : ${state.bot}`;
const youTookIt = state =>
  matchOver(state) ? state.you > state.bot : state.last?.result === "win";
const verdictColor = state => (youTookIt(state) ? ui.accent.text : palette.label);

function beatsLine(hand) {
  const { name, beats } = HANDS[hand];
  return `${name} ${hand === "scissors" ? "beat" : "beats"} ${HANDS[beats].name.toLowerCase()}`;
}

function shortVerdict(state) {
  if (!state.last) return `First to ${WIN}`;
  if (matchOver(state)) return state.you > state.bot ? "Match won" : "Match lost";
  return RESULT[state.last.result].short;
}

function longVerdict(state) {
  const last = state.last;
  if (!last) return `First to ${WIN} takes the match`;
  if (matchOver(state)) {
    return `${state.you > state.bot ? "You take" : "Bot takes"} the match ${score(state)}`;
  }
  if (last.result === "draw") return `Both ${HANDS[last.you].name.toLowerCase()}, a draw`;
  const winner = last.result === "win" ? last.you : last.bot;
  return `${beatsLine(winner)}, ${last.result === "win" ? "you win" : "bot wins"}`;
}

// A small seeded random number, so a round's draw is kept in state and stays the same on redraw.
function nextRandom(state) {
  state.seed = (state.seed * 16807) % 2147483647;
  return state.seed / 2147483647;
}

// One hand in a round badge: yours in the accent, the bot's greyed. A question mark before round 1.
function handBadge(state, who, size) {
  const hand = state.last?.[who];
  const name = who === "you" ? "You" : "Bot";
  return ui.badge(
    hand ? HANDS[hand].icon : "question",
    `${name}: ${hand ? HANDS[hand].name : "no hand yet"}`,
    {
      size,
      done: who === "bot",
    },
  );
}

const bothHands = (state, size, named) =>
  HStack(
    { spacing: 8 },
    ["you", "bot"].map(who =>
      VStack(
        { spacing: 4 },
        handBadge(state, who, size),
        named ? ui.tertiary(who === "you" ? "You" : "Bot") : null,
      ),
    ),
  );

const bigScore = state =>
  VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.secondary("You : Bot"),
    ui.text(score(state), 48, "bold", {
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.7,
    }),
  );

// The three hands as keys. Small uses square tiles with the icon alone.
const handKeys = mode =>
  HStack(
    { spacing: 8, ...fullWidth },
    ORDER.map(hand =>
      mode === "tiles"
        ? Button(
            { action: "play", args: { hand } },
            Icon(HANDS[hand].icon, {
              font: fontSize.title,
              color: palette.label,
              label: HANDS[hand].name,
              height: 40,
              maxWidth: "infinity",
              background: { color: palette.label, opacity: 0.06 },
              cornerRadius: 12,
            }),
          )
        : HStack(
            { maxWidth: "infinity" },
            ui.quietButton("play", {
              icon: mode === "icons" ? HANDS[hand].icon : null,
              title: HANDS[hand].name,
              args: { hand },
            }),
          ),
    ),
  );

const newMatch = () =>
  ui.primaryButton("newMatch", {
    icon: "arrow-counter-clockwise",
    title: "New match",
    label: "New match",
  });

const keysOrAgain = (state, mode) => (matchOver(state) ? newMatch() : handKeys(mode));

// This match: a badge per round played, then dots for the rounds a match needs at least.
function thisMatch(state) {
  const played = state.rounds.slice(-8);
  const left = Math.min(Math.max(0, 2 * WIN - 1 - state.rounds.length), 8 - played.length);
  const round = Math.min(state.rounds.length + (matchOver(state) ? 0 : 1), 99);
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("This match", fontSize.title, "semibold", fullWidth),
      ui.secondary(`Round ${round}`, fontSize.body, plain),
    ),
    HStack(
      { spacing: 8, height: 30, ...fullWidth },
      played.map((result, index) =>
        ui.badge(RESULT[result].icon, `Round ${index + 1}, ${RESULT[result].name}`, {
          done: result !== "win",
        }),
      ),
      Array.from({ length: left }, () => Circle({ fill: ui.track, width: 30, height: 30 })),
    ),
  );
}

function matchTally(state) {
  const [mine, bots] = state.matches;
  const total = Math.max(1, mine + bots);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.barRow("Matches you won", String(mine), mine / total),
    ui.barRow("Matches the bot won", String(bots), bots / total),
  );
}

const rules = () =>
  VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.text("Which hand wins", fontSize.title, "semibold", fullWidth),
    ORDER.map(hand =>
      ui.row(beatsLine(hand), { lead: ui.badge(HANDS[hand].icon, HANDS[hand].name), height: 38 }),
    ),
  );

function renderSmall(state) {
  const last = state.last;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, align: "bottom", ...fullWidth },
      ui.secondary("You", fontSize.caption),
      ui.text(`${state.you}:${state.bot}`, fontSize.number, "bold", {
        contentTransition: "numericText",
        accentable: true,
      }),
      ui.secondary("Bot", fontSize.caption),
    ),
    ui.gap(4),
    HStack(
      { spacing: 6, ...fullWidth },
      last
        ? [
            Icon(HANDS[last.you].icon, {
              font: fontSize.title,
              style: "fill",
              color: ui.accent.text,
              label: `You: ${HANDS[last.you].name}`,
            }),
            Icon(HANDS[last.bot].icon, {
              font: fontSize.title,
              style: "fill",
              color: palette.tertiaryLabel,
              label: `Bot: ${HANDS[last.bot].name}`,
            }),
          ]
        : null,
      ui.text(shortVerdict(state), fontSize.caption, "semibold", {
        color: verdictColor(state),
        minScale: 0.8,
        ...fullWidth,
      }),
    ),
    ui.space(8),
    keysOrAgain(state, "tiles"),
  );
}

function renderMedium(state) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      bigScore(state),
      VStack(
        { spacing: 4, width: 96 },
        bothHands(state, 44, false),
        ui.text(shortVerdict(state), fontSize.caption, "semibold", {
          color: verdictColor(state),
          minScale: 0.8,
        }),
      ),
    ),
    ui.space(6),
    keysOrAgain(state, "words"),
  );
}

function renderLarge(ctx, state) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 16, ...fullWidth }, bigScore(state), bothHands(state, 52, true)),
    ui.gap(8),
    ui.text(longVerdict(state), fontSize.body, "semibold", {
      color: verdictColor(state),
      minScale: 0.8,
      ...fullWidth,
    }),
    ui.gap(12),
    thisMatch(state),
    ui.gap(12),
    matchTally(state),
    ctx.family === "extraLarge" ? [ui.gap(16), rules()] : null,
    ui.space(12),
    keysOrAgain(state, "icons"),
  );
}

widget = {
  layout: 2,
  initialState: {
    you: 0,
    bot: 0,
    rounds: [],
    last: null,
    matches: [0, 0],
    seed: 4242,
    mixed: false,
  },

  actions: {
    play(ctx, args) {
      const state = ctx.state;
      const hand = args?.hand;
      if (matchOver(state) || !HANDS[hand]) return;
      // Mix the clock into the seed once, so each install plays its own game.
      if (!state.mixed) {
        state.seed = ((state.seed + ctx.now) % 2147483646) + 1;
        state.mixed = true;
      }
      const bot = ORDER[Math.floor(nextRandom(state) * 3)];
      let result = "loss";
      if (hand === bot) result = "draw";
      else if (HANDS[hand].beats === bot) result = "win";
      state.last = { you: hand, bot, result };
      state.rounds = [...state.rounds, result].slice(-20);
      if (result === "win") state.you += 1;
      if (result === "loss") state.bot += 1;
      if (matchOver(state)) state.matches[state.you > state.bot ? 0 : 1] += 1;
    },
    newMatch(ctx) {
      Object.assign(ctx.state, { you: 0, bot: 0, rounds: [], last: null });
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx, ctx.state);
  },
};
