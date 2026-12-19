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

// Synonym Match: one word, four answers, one of them means the same. Synonyms come from the
// Datamuse API, with no key; a few built-in words cover the first run and no network.

const API = "https://api.datamuse.com/words?max=6&rel_syn=";
// Words to ask about. Edit for a harder or easier set.
const WORDS = [
  "brave",
  "quick",
  "happy",
  "angry",
  "tiny",
  "huge",
  "calm",
  "smart",
  "bright",
  "quiet",
  "odd",
  "brief",
  "eager",
  "weary",
  "bold",
  "vast",
  "gloomy",
  "sturdy",
  "swift",
  "tidy",
  "fierce",
  "gentle",
  "rich",
  "keen",
];
const BUILT_IN = [
  {
    word: "brisk",
    answer: "lively",
    options: ["sleepy", "lively", "heavy", "costly"],
    builtIn: true,
  },
  { word: "vacant", answer: "empty", options: ["empty", "proud", "noisy", "late"], builtIn: true },
  { word: "tidy", answer: "neat", options: ["loud", "rare", "neat", "sour"], builtIn: true },
];
const QUEUE_MOST = 12;
const PAST_KEPT = 8;

const ui = designSystem("teal");
const LETTERS = ["A", "B", "C", "D"];

// The next number from a seeded source kept in state, so shuffles survive a redraw.
function nextRandom(state) {
  state.seed = (state.seed * 48271) % 2147483647;
  return state.seed / 2147483647;
}

function shuffled(state, list) {
  const out = [...list];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const other = Math.floor(nextRandom(state) * (index + 1));
    [out[index], out[other]] = [out[other], out[index]];
  }
  return out;
}

// Plain short words only, and none that shares a stem with the word asked.
const synonymsOf = (reply, word) =>
  [
    ...new Set(
      (Array.isArray(reply) ? reply : []).map(item => String(item?.word ?? "").toLowerCase()),
    ),
  ].filter(
    candidate => /^[a-z]{3,9}$/.test(candidate) && candidate.slice(0, 4) !== word.slice(0, 4),
  );

// Each word's top synonym is its answer; the others' synonyms are the wrong answers.
function buildQuestions(state, words, lists) {
  const questions = [];
  words.forEach((word, index) => {
    const own = lists[index];
    if (!own.length) return;
    const others = lists.filter((list, other) => other !== index && list.length);
    const wrong = [
      ...new Set([...others.map(list => list[0]), ...others.flatMap(list => list.slice(1))]),
    ]
      .filter(candidate => !own.includes(candidate) && candidate !== word)
      .slice(0, 3);
    if (wrong.length === 3)
      questions.push({ word, answer: own[0], options: shuffled(state, [own[0], ...wrong]) });
  });
  return questions;
}

const scoreText = state => `${state.right} of ${state.played} right`;
const picked = state => state.pick !== null;
const isRight = state =>
  picked(state) && state.question.options[state.pick] === state.question.answer;

// A plain answer key. After a pick the right answer is tinted.
function answerKey(state, index, height, size) {
  const option = state.question.options[index];
  const tinted = picked(state) && option === state.question.answer;
  const face = ui.text(option, size, "semibold", {
    color: state.pick === index && !tinted ? palette.tertiaryLabel : palette.label,
    textAlign: "center",
    height,
    maxWidth: "infinity",
    padding: { horizontal: 4 },
    background: tinted
      ? { color: ui.accent.fill, opacity: 0.22 }
      : { color: palette.label, opacity: 0.06 },
    cornerRadius: 12,
  });
  return picked(state) ? face : Button({ action: "pick", args: { index } }, face);
}

// A large tile: a letter and the word. After a pick the letter turns to a check or a cross.
function answerTile(state, index) {
  const option = state.question.options[index];
  const isAnswer = option === state.question.answer;
  const done = picked(state);
  let lead = ui.letter(LETTERS[index], { done });
  if (done && isAnswer) lead = ui.badge("check", "Right answer");
  else if (done && state.pick === index) lead = ui.badge("x", "Your pick", { done: true });
  const face = HStack(
    {
      spacing: 8,
      height: 56,
      maxWidth: "infinity",
      padding: { horizontal: 10 },
      background:
        done && isAnswer
          ? { color: ui.accent.fill, opacity: 0.22 }
          : { color: palette.label, opacity: 0.06 },
      cornerRadius: 12,
    },
    lead,
    ui.text(option, fontSize.body, "semibold", {
      color: done && !isAnswer ? palette.tertiaryLabel : palette.label,
      ...fullWidth,
    }),
  );
  return done ? face : Button({ action: "pick", args: { index } }, face);
}

const answerGrid = (state, cell, spacing = 8) =>
  VStack(
    { spacing, ...fullWidth },
    [0, 2].map(first => HStack({ spacing }, cell(state, first), cell(state, first + 1))),
  );

const scoreRing = (state, diameter) =>
  ui.ring(
    diameter,
    state.played ? state.right / state.played : 0,
    diameter >= 40
      ? ui.text(state.right, fontSize.body, "bold", { label: scoreText(state) })
      : null,
  );

const question = (state, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("Same as"),
    ui.text(state.question.word, size, "bold", {
      color: ui.accent.text,
      accentable: true,
      minScale: 0.7,
    }),
  );

const verdictMark = state =>
  Icon(isRight(state) ? "check-circle" : "x-circle", {
    font: fontSize.title,
    style: "fill",
    color: isRight(state) ? ui.accent.text : palette.tertiaryLabel,
    label: isRight(state) ? "Right" : "Not quite",
  });

const verdict = (state, size = fontSize.body) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    HStack(
      { spacing: 6 },
      verdictMark(state),
      ui.text(isRight(state) ? "Right" : "Not quite", size, "bold", {
        color: isRight(state) ? ui.accent.text : palette.label,
      }),
    ),
    ui.secondary(`${state.question.word} means ${state.question.answer}`, fontSize.caption, {
      lineLimit: 2,
    }),
  );

// Skip before a pick, Next after it.
const nextButton = state =>
  ui.iconButton("next", { icon: "arrow-right", label: picked(state) ? "Next" : "Skip" });

const scoreRow = state =>
  HStack(
    { spacing: 12, ...fullWidth },
    VStack(
      { align: "leading", spacing: 0, ...fullWidth },
      ui.secondary("Score"),
      ui.text(scoreText(state), fontSize.title, "semibold"),
    ),
    scoreRing(state, 40),
  );

const footer = state =>
  HStack(
    { spacing: 12, ...fullWidth },
    picked(state)
      ? verdict(state)
      : ui.secondary("Pick the word that means the same", fontSize.body, {
          minScale: 0.8,
          ...fullWidth,
        }),
    nextButton(state),
  );

// Earlier words with their matches, or how to play before there are any.
function earlier(state, room) {
  const past = picked(state) ? state.past.slice(1) : state.past;
  const count = Math.max(1, Math.floor((room - 24) / 48));
  const height = Math.floor((room - 24) / count);
  const rowOf = (lead, title, detail) =>
    HStack(
      { spacing: 12, height, ...fullWidth },
      lead,
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(title, fontSize.caption, "semibold"),
        ui.secondary(detail, fontSize.caption),
      ),
    );
  if (!past.length) {
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("How it works", { icon: "lightbulb" }),
      rowOf(
        ui.badge("hand-pointing", "Tap a word"),
        "Tap a word",
        "One of the four means the same",
      ),
      rowOf(ui.badge("check", "See the match"), "See the match", "Right or not, it shows"),
      rowOf(ui.badge("arrow-right", "Tap Next"), "Tap Next", "A new word each time"),
    );
  }
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Earlier words", { icon: "clock-counter-clockwise" }),
    List(
      { id: "earlier", spacing: 0 },
      past.map(item =>
        rowOf(
          ui.badge(item.right ? "check" : "x", item.right ? "Right" : "Wrong", {
            done: !item.right,
          }),
          item.word,
          `means ${item.answer}`,
        ),
      ),
    ),
  );
}

function renderSmall(state) {
  if (picked(state)) {
    return VStack(
      { ...ui.root, align: "leading", spacing: 0 },
      verdict(state, fontSize.title),
      ui.space(6),
      HStack(
        { spacing: 6, ...fullWidth },
        ui.tertiary(scoreText(state), fontSize.caption, { minScale: 0.8, ...fullWidth }),
        nextButton(state),
      ),
    );
  }
  // Small shows the four answers two to a page, under the word.
  if (state.face === "answers") {
    return VStack(
      { ...ui.root, spacing: 0 },
      ui.header(state.question.word, { icon: "text-aa" }),
      List(
        { id: "answers", spacing: 4 },
        [0, 1, 2, 3].map(index => answerKey(state, index, 40, fontSize.body)),
      ),
    );
  }
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    question(state, fontSize.number),
    ui.space(6),
    HStack(
      { spacing: 6 },
      ui.primaryButton("answers", { icon: "list", title: "Answers", label: "Show the answers" }),
      nextButton(state),
    ),
  );
}

function renderMedium(state) {
  return HStack(
    { ...ui.root, spacing: 12, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 104, maxHeight: "infinity" },
      picked(state)
        ? [
            verdict(state),
            ui.space(6),
            ui.primaryButton("next", { icon: "arrow-right", title: "Next", label: "Next word" }),
          ]
        : [
            question(state, fontSize.number),
            ui.space(6),
            HStack(
              { spacing: 6 },
              scoreRing(state, 28),
              ui.tertiary(`${state.right} of ${state.played}`),
            ),
          ],
    ),
    VStack(
      { spacing: 0, maxHeight: "infinity" },
      ui.space(0),
      answerGrid(state, (current, index) => answerKey(current, index, 40, fontSize.caption)),
      ui.space(0),
    ),
  );
}

function renderTall(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    scoreRow(state),
    ui.gap(12),
    question(state, fontSize.hero),
    extraLarge ? ui.gap(12) : ui.space(12),
    answerGrid(state, answerTile),
    extraLarge ? [ui.gap(16), earlier(state, ctx.height - 40 - 300 - 60)] : null,
    ui.gap(10),
    footer(state),
  );
}

widget = {
  layout: 2,
  initialState: {
    question: BUILT_IN[0],
    queue: [],
    pick: null,
    right: 0,
    played: 0,
    past: [],
    nextWord: 0,
    builtIn: 0,
    seed: 4271,
    face: "question",
  },
  refreshMinutes: 720,

  // Loads four words at a time, when the queue runs low.
  async load(ctx) {
    const state = ctx.state;
    if (state.queue.length >= 2) return;
    const words = [0, 1, 2, 3].map(offset => WORDS[(state.nextWord + offset) % WORDS.length]);
    const lists = await Promise.all(
      words.map(async word => {
        const response = await fetch(`${API}${word}`);
        if (!response.ok) throw new Error(`Datamuse answered ${response.status}`);
        return synonymsOf(await response.json(), word);
      }),
    );
    state.nextWord = (state.nextWord + words.length) % WORDS.length;
    const fresh = buildQuestions(state, words, lists);
    if (state.question.builtIn && !picked(state) && fresh.length) state.question = fresh.shift();
    state.queue = [...state.queue, ...fresh].slice(0, QUEUE_MOST);
  },

  actions: {
    pick(ctx, args) {
      const state = ctx.state;
      const index = args?.index;
      if (picked(state) || !(index >= 0 && index < 4)) return;
      state.pick = index;
      state.played += 1;
      if (isRight(state)) state.right += 1;
      state.past = [
        { word: state.question.word, answer: state.question.answer, right: isRight(state) },
        ...state.past,
      ].slice(0, PAST_KEPT);
    },
    answers(ctx) {
      ctx.state.face = "answers";
    },
    async next(ctx) {
      const state = ctx.state;
      if (!state.queue.length) {
        // With no network, the built-in words keep the game going.
        await widget.load(ctx).catch(() => {});
      }
      if (state.queue.length) {
        state.question = state.queue.shift();
      } else {
        state.builtIn = (state.builtIn + 1) % BUILT_IN.length;
        state.question = BUILT_IN[state.builtIn];
      }
      state.pick = null;
      state.face = "question";
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderTall(ctx, ctx.state);
  },
};
