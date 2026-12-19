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

// Pickup Scoreboard: two teams, plus and minus for each, and Reset keeps the game in the history.

const TEAMS = ["Foxes", "Owls"]; // up to 8 letters each
const GAME = "Pickup game"; // what you play, shown as the title
const MAX_GAMES = 40;

const ui = designSystem("blue");

const lead = scores => scores[0] - scores[1];
const leader = scores => TEAMS[lead(scores) > 0 ? 0 : 1];

function verdict(scores) {
  const gap = Math.abs(lead(scores));
  if (gap) return `${leader(scores)} lead by ${gap}`;
  return scores[0] ? `Level at ${scores[0]}` : "Fresh game";
}

function shortVerdict(scores) {
  const gap = Math.abs(lead(scores));
  if (gap) return `${leader(scores)} +${gap}`;
  return scores[0] ? "Level" : "Fresh game";
}

const firstShare = scores => (scores[0] + scores[1] ? scores[0] / (scores[0] + scores[1]) : 0.5);
const leads = (scores, team) => (team ? -lead(scores) : lead(scores)) > 0;
const dateOf = (ctx, at) =>
  new Date(at).toLocaleDateString(ctx.locale, {
    month: "short",
    day: "numeric",
    timeZone: ctx.timeZone,
  });

// The leader's score takes the accent.
const scoreText = (scores, team, size) =>
  ui.text(scores[team], size, "bold", {
    color: leads(scores, team) ? ui.accent.text : palette.label,
    accentable: true,
    contentTransition: "numericText",
    minScale: 0.6,
  });

const side = (scores, team, size, nameSize) =>
  VStack(
    {
      align: team ? "trailing" : "leading",
      spacing: 2,
      maxWidth: "infinity",
      frameAlign: team ? "trailing" : "leading",
    },
    ui.secondary(TEAMS[team], nameSize),
    scoreText(scores, team, size),
  );

const scoreLine = (scores, size, nameSize) =>
  HStack(
    { spacing: 16, ...fullWidth },
    side(scores, 0, size, nameSize),
    side(scores, 1, size, nameSize),
  );

// The first team's share of all points in the accent, the second's on the track.
const shareBar = (scores, height) =>
  ZStack(
    { label: `${TEAMS[0]} ${scores[0]}, ${TEAMS[1]} ${scores[1]}` },
    ui.bar(firstShare(scores), { height }),
  );

// A filled plus button that adds a point for one team. primaryButton takes no args, so it is drawn here.
const plusButton = (team, height) =>
  Button(
    { action: "add", args: { team } },
    Icon("plus", {
      font: fontSize.title,
      weight: "semibold",
      color: palette.background,
      label: `Point for ${TEAMS[team]}`,
      height,
      maxWidth: "infinity",
      background: palette.label,
      clip: "capsule",
    }),
  );

const minusButton = team =>
  ui.quietButton("take", {
    icon: "minus",
    label: `Take a point from ${TEAMS[team]}`,
    args: { team },
  });

const resetButton = () =>
  ui.iconButton("reset", { icon: "arrow-counter-clockwise", label: "Reset" });

const pads = (height, middle) =>
  HStack(
    { spacing: 8, ...fullWidth },
    minusButton(0),
    plusButton(0, height),
    middle ?? ui.gap(8),
    plusButton(1, height),
    minusButton(1),
  );

function pastGames(ctx, room) {
  const { games } = ctx.state;
  if (games.length === 0) {
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("Past games"),
      ui.secondary("Reset ends a game and keeps it here.", fontSize.caption, {
        padding: { top: 6 },
      }),
    );
  }
  const count = Math.max(1, ui.rowsThatFit(room - 24, 40, games.length));
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Past games"),
    games.slice(0, count).map(game => {
      const draw = game.first === game.second;
      const winner = draw ? "Draw" : TEAMS[game.first > game.second ? 0 : 1];
      return ui.row(winner, {
        height: 40,
        lead: ui.badge("trophy", draw ? "Draw" : `${winner} won`, { done: draw }),
        detail: dateOf(ctx, game.at),
        value: `${game.first} to ${game.second}`,
      });
    }),
  );
}

const wins = state => `Won: ${TEAMS[0]} ${state.won[0]}, ${TEAMS[1]} ${state.won[1]}`;

function renderSmall(ctx) {
  const { scores } = ctx.state;
  const tile = team =>
    Button(
      { action: "add", args: { team } },
      ui.panel(
        { label: `Point for ${TEAMS[team]}`, maxHeight: "infinity" },
        ui.secondary(TEAMS[team], fontSize.body, { minScale: 0.8 }),
        ui.space(),
        scoreText(scores, team, fontSize.hero),
      ),
    );
  return VStack(
    { ...ui.root, spacing: 8 },
    HStack({ spacing: 8, ...stretch }, tile(0), tile(1)),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(shortVerdict(scores), fontSize.body, { minScale: 0.8, ...fullWidth }),
      resetButton(),
    ),
  );
}

function renderMedium(ctx) {
  const { scores } = ctx.state;
  return VStack(
    { ...ui.root, spacing: 0 },
    scoreLine(scores, fontSize.hero, fontSize.body),
    ui.gap(8),
    shareBar(scores, 8),
    ui.space(8),
    pads(36, resetButton()),
  );
}

function renderLarge(ctx) {
  const { state } = ctx;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.hero(GAME, verdict(state.scores)),
    ui.gap(16),
    scoreLine(state.scores, 48, fontSize.title),
    ui.gap(12),
    shareBar(state.scores, 10),
    ui.gap(16),
    pads(40),
    ui.space(16),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(wins(state), fontSize.body, { minScale: 0.8, ...fullWidth }),
      ui.quietButton("reset", { icon: "arrow-counter-clockwise", title: "Reset" }),
    ),
    extraLarge ? [ui.gap(16), pastGames(ctx, ctx.height - 380), ui.space()] : null,
  );
}

widget = {
  layout: 2,
  initialState: { scores: [0, 0], won: [0, 0], games: [] }, // games: newest first

  actions: {
    add(ctx, args) {
      const team = args?.team ? 1 : 0;
      ctx.state.scores[team] = Math.min(999, ctx.state.scores[team] + 1);
    },
    take(ctx, args) {
      const team = args?.team ? 1 : 0;
      ctx.state.scores[team] = Math.max(0, ctx.state.scores[team] - 1);
    },
    // Ends the game: one that isn't 0 to 0 goes into the history, and a win counts for the leader.
    reset(ctx) {
      const { state } = ctx;
      const [first, second] = state.scores;
      if (first + second > 0) {
        state.games = [{ first, second, at: ctx.now }, ...state.games].slice(0, MAX_GAMES);
        if (first !== second) state.won[first > second ? 0 : 1] += 1;
      }
      state.scores = [0, 0];
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Text(`${TEAMS[0].slice(0, 3)} ${TEAMS[1].slice(0, 3)}`, {
          font: 13,
          color: "secondary",
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(ctx.state.scores.join(" "), { font: 17, weight: "bold", lineLimit: 1, minScale: 0.6 }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(GAME, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(`${TEAMS[0]} ${ctx.state.scores[0]}, ${TEAMS[1]} ${ctx.state.scores[1]}`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(verdict(ctx.state.scores), { font: 15, color: "secondary", lineLimit: 1 }),
      ),
    inline: ctx => Text(`${TEAMS[0]} ${ctx.state.scores[0]}, ${TEAMS[1]} ${ctx.state.scores[1]}`),
  },
};
