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

// Mind Reader: think of something, answer yes or no questions, and Claude guesses it.

const TOPIC = "something"; // "an animal" for a kids' version
const MAX_QUESTIONS = 10; // questions before Claude must guess
const DAILY_ASKS = 30; // Claude answers a widget gets per day
const FIRST_QUESTION = "Is it alive?"; // fixed, so it costs no ask
const ANSWERS = [
  ["Yes", "check"],
  ["No", "x"],
  ["Not sure", "question"],
];
const RULES = [
  `Think of ${TOPIC}`,
  `Answer up to ${MAX_QUESTIONS} questions`,
  "Not sure is fine too",
  "Claude makes a guess",
  "Say if the guess is right",
];
const SYSTEM = [
  `You play a guessing game in a phone widget. The player thinks of ${TOPIC}.`,
  "You ask yes or no questions, then guess. Keep it friendly for all ages.",
  "Reply with one line only: a new yes or no question of at most 8 words,",
  "or GUESS: and the thing in at most 4 words. Guess once you are fairly sure.",
].join(" ");

const ui = designSystem("purple");

function dayKey(ctx) {
  const parts = {};
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  for (const part of format.formatToParts(ctx.now)) parts[part.type] = part.value;
  return `${parts.year}-${parts.month}-${parts.day}`;
}

const asksLeft = ctx =>
  Math.max(0, DAILY_ASKS - (ctx.state.day === dayKey(ctx) ? ctx.state.used : 0));
const questions = count => `${count} ${count === 1 ? "question" : "questions"}`;
const scoreLine = state => `Claude ${state.score[0]}, you ${state.score[1]}`;

// One ask: Claude's next question, or its guess.
async function nextStep(ctx, answers) {
  const { state } = ctx;
  state.answers = answers;
  if (asksLeft(ctx) <= 0) {
    state.phase = "ready";
    state.note = "Out of questions until tomorrow";
    return;
  }
  const mustGuess = answers.length >= MAX_QUESTIONS || asksLeft(ctx) <= 1;
  const day = dayKey(ctx);
  if (state.day !== day) {
    state.day = day;
    state.used = 0;
  }
  state.used += 1;
  const history = answers.map((item, index) => `${index + 1}. ${item.question} ${item.answer}`);
  const ask = mustGuess ? "Guess now." : `Ask question ${answers.length + 1} of ${MAX_QUESTIONS}.`;
  const reply = await claude.ask(`Answers so far:\n${history.join("\n")}\n${ask}`, {
    system: SYSTEM,
    maxTokens: 40,
  });
  const line = String(reply)
    .trim()
    .split("\n")[0]
    .replace(/^["'*\s]+|["'*.\s]+$/g, "");
  const guess = /^guess\s*:?\s*/i.exec(line);
  // A line ending in "?" is a question; anything else is the guess.
  if (!guess && !mustGuess && line.endsWith("?")) {
    state.question = line.slice(0, 80);
    state.phase = "asking";
  } else {
    state.guess = (guess ? line.slice(guess[0].length) : line).slice(0, 40) || "No idea";
    state.phase = "guess";
  }
}

// The label, the main words and an optional note for each phase.
function words(state) {
  if (state.phase === "asking") {
    return [
      `Question ${state.answers.length + 1} of ${MAX_QUESTIONS}`,
      state.question,
      state.note || null,
    ];
  }
  if (state.phase === "guess")
    return [`Guess after ${questions(state.answers.length)}`, state.guess, null];
  return ["Mind Reader", `Think of ${TOPIC}`, state.note || scoreLine(state)];
}

function progressRing(state, diameter) {
  const games = state.score[0] + state.score[1];
  const filled =
    state.phase === "ready"
      ? games
        ? state.score[0] / games
        : 0
      : state.answers.length / MAX_QUESTIONS;
  const name = state.phase === "guess" ? "sparkle" : "brain";
  return ui.ring(diameter, filled, ui.icon(name, diameter >= 72 ? 28 : 17, "Mind Reader"));
}

// Buttons for each phase. With titles in medium and up; icons only in small.
function controls(state, titled) {
  if (state.phase === "asking") {
    return HStack(
      { spacing: 8, ...fullWidth },
      titled
        ? ui.iconButton("undo", {
            icon: "arrow-bend-up-left",
            label: "Undo",
            enabled: state.answers.length > 0,
          })
        : null,
      ANSWERS.slice(1).map(([answer, icon]) =>
        titled
          ? ui.quietButton("answer", { title: answer, args: { answer } })
          : ui.quietButton("answer", { icon, label: answer, args: { answer } }),
      ),
      ui.primaryButton("answer", { icon: "check", title: titled ? "Yes" : null, label: "Yes" }),
    );
  }
  if (state.phase === "guess") {
    return HStack(
      { spacing: 8, ...fullWidth },
      ui.quietButton("wrong", { icon: "x", title: titled ? "Wrong" : null, label: "Wrong" }),
      ui.primaryButton("right", { icon: "check", title: "Right", label: "Right" }),
    );
  }
  return ui.primaryButton("start", { icon: "play", title: "New game", label: "New game" });
}

function howItWorks(room) {
  const count = Math.min(RULES.length, Math.max(3, Math.floor((room - 28) / 36)));
  return VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.text("How it works", fontSize.title, "semibold", { height: 28, ...fullWidth }),
    RULES.slice(0, count).map((rule, index) =>
      ui.row(rule, { lead: ui.letter(index + 1), height: 36 }),
    ),
  );
}

// Answers so far, or past games, or how it works.
function trail(state, room) {
  const fits = Math.max(1, Math.floor((room - 24) / 40));
  if (state.phase === "ready" && state.games.length > 0) {
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("Past games"),
      state.games.slice(0, fits).map(game =>
        ui.row(game.guess, {
          height: 40,
          lead: ui.badge(
            game.right ? "check" : "x",
            game.right ? "Claude got it" : "Claude missed",
            {
              done: !game.right,
            },
          ),
          value: game.right ? "Got it" : "Missed",
        }),
      ),
    );
  }
  if (state.phase !== "ready" && state.answers.length > 0) {
    const icons = Object.fromEntries(ANSWERS);
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("Your answers"),
      state.answers.slice(-fits).map(item =>
        ui.row(item.question, {
          height: 40,
          lead: ui.badge(icons[item.answer] ?? "question", item.answer, {
            done: item.answer !== "Yes",
          }),
          value: item.answer,
        }),
      ),
    );
  }
  return howItWorks(room);
}

const scoreCell = (label, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label, fontSize.caption),
    ui.text(value, fontSize.body, "semibold", plain),
  );

const scoreBox = ctx =>
  ui.panel(
    {},
    HStack(
      { spacing: 8, ...fullWidth },
      scoreCell("Claude", String(ctx.state.score[0])),
      scoreCell("You", String(ctx.state.score[1])),
      scoreCell("Asks left", String(asksLeft(ctx))),
    ),
  );

function mainWords(state, size) {
  const [label, main, note] = words(state);
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    ui.text(main, size, "bold", { lineLimit: 2, minScale: 0.75, accentable: true }),
    note ? ui.secondary(note, fontSize.body, { padding: { top: 4 } }) : null,
  );
}

function renderSmall(state) {
  const [label, main] = words(state);
  const ready = state.phase === "ready";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(state.phase === "asking" ? `Question ${state.answers.length + 1}` : label),
    ui.gap(2),
    ui.text(main, ready ? fontSize.title : fontSize.body, ready ? "bold" : "semibold", {
      lineLimit: ready ? 2 : 3,
      minScale: 0.8,
      accentable: true,
    }),
    ui.space(6),
    controls(state, false),
  );
}

function renderMedium(state) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      progressRing(state, 56),
      mainWords(state, 20),
    ),
    ui.space(8),
    controls(state, true),
  );
}

function renderLarge(ctx) {
  const { state } = ctx;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 16, ...fullWidth }, mainWords(state, 24), progressRing(state, 72)),
    ui.gap(16),
    controls(state, true),
    ui.gap(16),
    extraLarge ? [scoreBox(ctx), ui.gap(16)] : null,
    trail(state, ctx.height - (extraLarge ? 280 : 210)),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: {
    phase: "ready",
    answers: [],
    question: "",
    guess: "",
    score: [0, 0],
    games: [],
    note: "",
    day: "",
    used: 0,
  },
  refreshMinutes: 720,

  actions: {
    start(ctx) {
      Object.assign(ctx.state, {
        phase: "asking",
        answers: [],
        question: FIRST_QUESTION,
        guess: "",
        note: "",
      });
    },
    async answer(ctx, args) {
      const { state } = ctx;
      if (state.phase !== "asking") return;
      // The main button is Yes and sends no args.
      const answer = ANSWERS.some(([name]) => name === args?.answer) ? args.answer : "Yes";
      const before = state.answers;
      state.note = "";
      try {
        await nextStep(ctx, [...before, { question: state.question, answer }]);
      } catch {
        // No answer from Claude: keep the question so the player can answer it again.
        state.answers = before;
        state.note = "Claude didn't answer. Try again";
      }
    },
    undo(ctx) {
      const { state } = ctx;
      if (state.phase === "asking" && state.answers.length > 0) {
        state.question = state.answers.pop().question;
      }
    },
    right: ctx => scoreGuess(ctx, true),
    wrong: ctx => scoreGuess(ctx, false),
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx);
  },
};

function scoreGuess(ctx, right) {
  const { state } = ctx;
  if (state.phase !== "guess") return;
  state.score[right ? 0 : 1] += 1;
  state.games = [{ guess: state.guess, right }, ...state.games].slice(0, 20);
  state.phase = "ready";
}
