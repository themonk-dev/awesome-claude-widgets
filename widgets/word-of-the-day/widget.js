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

// Word of the Day: a word Claude picks for your level. Reveal shows its meaning and an example.

const LEVEL = "advanced English"; // such as "beginner Spanish" or "medical English"
const NEXT_MAX = 10; // Next word taps a day that ask Claude; after that the built-in words take over
const KEPT = 30;
const SYSTEM = [
  `You pick one word for a learner of ${LEVEL}. Keep it friendly for all ages.`,
  "Reply with JSON only, no other text:",
  '{"word": "the word", "type": "noun, verb, adjective or adverb", "meaning": "at most 12 words",',
  '"example": "one sentence of at most 14 words", "similar": ["3 words with a close meaning"]}',
].join(" ");
// Built-in words, for when Claude is out of answers for the day or the reply isn't JSON.
const SPARE = [
  {
    word: "fleeting",
    type: "adjective",
    meaning: "Gone almost as soon as it arrives.",
    example: "We caught a fleeting look at the fox before it ran.",
    similar: ["brief", "passing", "short-lived"],
  },
  {
    word: "meticulous",
    type: "adjective",
    meaning: "Taking great care over every small detail.",
    example: "The meticulous baker weighed every gram of flour.",
    similar: ["careful", "precise", "thorough"],
  },
  {
    word: "terse",
    type: "adjective",
    meaning: "Short and to the point, sometimes rudely so.",
    example: "Her terse note said only that the meeting was off.",
    similar: ["curt", "brief", "blunt"],
  },
  {
    word: "serendipity",
    type: "noun",
    meaning: "A happy find that you weren't looking for.",
    example: "By pure serendipity, the café was run by an old friend.",
    similar: ["luck", "chance", "fortune"],
  },
  {
    word: "pragmatic",
    type: "adjective",
    meaning: "Dealing with things in a sensible, practical way.",
    example: "A pragmatic fix got the train moving again.",
    similar: ["practical", "realistic", "sensible"],
  },
  {
    word: "resilient",
    type: "adjective",
    meaning: "Able to recover quickly after a setback.",
    example: "The resilient team won the next three games.",
    similar: ["tough", "hardy", "adaptable"],
  },
];

const ui = designSystem("blue");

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

const clean = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

// Reads Claude's JSON reply; null if it isn't a usable word.
function readWord(reply) {
  const text = String(reply);
  try {
    const word = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    if (!clean(word.word, 30) || !clean(word.meaning, 120)) return null;
    return {
      word: clean(word.word, 30),
      type: clean(word.type, 20),
      meaning: clean(word.meaning, 120),
      example: clean(word.example, 140),
      similar: (Array.isArray(word.similar) ? word.similar : [])
        .map(item => clean(item, 20))
        .filter(Boolean)
        .slice(0, 3),
    };
  } catch {
    return null;
  }
}

// A new word: from Claude when allowed, else (or on any failure) the next built-in word.
async function newWord(ctx, askClaude) {
  const { state } = ctx;
  const seen = state.words.map(item => item.word.toLowerCase());
  let word = null;
  if (askClaude) {
    const avoid = seen.length ? ` Not one of: ${seen.slice(0, 20).join(", ")}.` : "";
    try {
      word = readWord(
        await claude.ask(`Pick a new word.${avoid}`, { system: SYSTEM, maxTokens: 200 }),
      );
    } catch {
      word = null;
    }
  }
  word ??=
    SPARE.find(item => !seen.includes(item.word)) ?? SPARE[state.words.length % SPARE.length];
  state.words = [word, ...state.words].slice(0, KEPT);
  state.revealed = false;
}

const current = ctx => ctx.state.words[0] ?? SPARE[0];

const revealButton = ctx =>
  ui.primaryButton("reveal", {
    icon: ctx.state.revealed ? "eye-slash" : "eye",
    title: ctx.state.revealed ? "Hide" : "Reveal",
    label: ctx.state.revealed ? "Hide the meaning" : "Reveal the meaning",
  });

const nextButton = () => ui.iconButton("next", { icon: "arrow-right", label: "Next word" });

const wordText = (word, size) =>
  ui.text(word.word, size, "bold", { minScale: 0.6, accentable: true, color: ui.accent.text });

const heading = word =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("Word of the day"),
    HStack(
      { spacing: 8, align: "firstTextBaseline", ...fullWidth },
      wordText(word, fontSize.hero),
      word.type ? ui.secondary(word.type, fontSize.body, plain) : null,
      ui.space(),
    ),
  );

// The flash card: a hint sentence first, then the meaning, example and close words.
function flashCard(ctx, word, height) {
  if (!ctx.state.revealed) {
    return ui.panel(
      { height, spacing: 8, padding: 14 },
      ui.secondary("In a sentence"),
      ui.text(word.example || word.word, fontSize.title, "regular", { lineLimit: 3 }),
      ui.space(),
      HStack(
        { spacing: 8, ...fullWidth },
        Icon("eye-slash", { font: fontSize.title, color: palette.tertiaryLabel }),
        ui.tertiary("Guess the meaning, then Reveal", fontSize.caption, fullWidth),
      ),
    );
  }
  return ui.panel(
    { height, spacing: 8, padding: 14 },
    ui.secondary("Meaning"),
    ui.text(word.meaning, fontSize.title, "semibold", { lineLimit: 3 }),
    ui.space(),
    word.example ? ui.secondary(word.example, fontSize.body, { lineLimit: 2 }) : null,
    word.similar.length
      ? HStack(
          { spacing: 8, ...fullWidth },
          ui.icon("approximate-equals", fontSize.title, "Close in meaning"),
          ui.text(word.similar.join(", "), fontSize.body, "regular", {
            color: ui.accent.text,
            minScale: 0.8,
            ...fullWidth,
          }),
        )
      : null,
  );
}

// Under the card: earlier words, or on the first day the words close in meaning.
function more(ctx, word, room) {
  const earlier = ctx.state.words.slice(1);
  const count = Math.max(1, ui.rowsThatFit(room - 24, 48));
  if (earlier.length > 0) {
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("Earlier words"),
      earlier.slice(0, count).map(item => ui.row(item.word, { detail: item.meaning, height: 48 })),
    );
  }
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Close in meaning"),
    word.similar
      .slice(0, count)
      .map(item =>
        ui.row(item, { lead: ui.badge("approximate-equals", `Close to ${word.word}`), height: 48 }),
      ),
  );
}

function renderSmall(ctx, word) {
  const { revealed } = ctx.state;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    revealed
      ? ui.text(word.word, fontSize.body, "semibold", { color: ui.accent.text, minScale: 0.8 })
      : ui.secondary("Today's word"),
    ui.gap(2),
    revealed
      ? ui.text(word.meaning, fontSize.body, "regular", { lineLimit: 3, minScale: 0.8 })
      : [wordText(word, 20), word.type ? ui.secondary(word.type) : null],
    ui.space(6),
    HStack({ spacing: 8, ...fullWidth }, nextButton(), revealButton(ctx)),
  );
}

function renderMedium(ctx, word) {
  const { revealed } = ctx.state;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 12, ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        revealed ? wordText(word, fontSize.number) : ui.secondary("Word of the day"),
        revealed
          ? ui.text(word.meaning, fontSize.body, "semibold", { lineLimit: 2, minScale: 0.8 })
          : wordText(word, fontSize.hero),
      ),
      ui.icon(
        revealed ? "book-open-text" : "book-open",
        fontSize.hero,
        revealed ? "Meaning shown" : "Meaning hidden",
      ),
    ),
    ui.space(8),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(word.type, fontSize.body, fullWidth),
      nextButton(),
      HStack({ width: 120 }, revealButton(ctx)),
    ),
  );
}

function renderLarge(ctx, word) {
  const extraLarge = ctx.family === "extraLarge";
  const cardHeight = extraLarge ? 185 : ctx.height - 40 - 61 - 72;
  return VStack(
    { ...ui.root, spacing: 0 },
    heading(word),
    ui.gap(16),
    flashCard(ctx, word, cardHeight),
    ui.gap(16),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.quietButton("next", { icon: "arrow-right", title: "Next word" }),
      revealButton(ctx),
    ),
    extraLarge ? [ui.gap(16), more(ctx, word, ctx.height - 40 - 61 - 185 - 104), ui.space()] : null,
  );
}

widget = {
  layout: 2,
  initialState: { words: [], revealed: false, day: "", nextDay: "", nextCount: 0 },
  refreshMinutes: 60,

  // One ask a day for the new word.
  async load(ctx) {
    const day = dayKey(ctx);
    if (ctx.state.day === day && ctx.state.words.length > 0) return;
    ctx.state.day = day;
    await newWord(ctx, true);
  },

  actions: {
    reveal(ctx) {
      ctx.state.revealed = !ctx.state.revealed;
    },
    async next(ctx) {
      const { state } = ctx;
      const day = dayKey(ctx);
      if (state.nextDay !== day) {
        state.nextDay = day;
        state.nextCount = 0;
      }
      state.nextCount += 1;
      await newWord(ctx, state.nextCount <= NEXT_MAX);
    },
  },

  render(ctx) {
    const word = current(ctx);
    if (ctx.family === "small") return renderSmall(ctx, word);
    if (ctx.family === "medium") return renderMedium(ctx, word);
    return renderLarge(ctx, word);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("book-open-text", { font: 17, label: "Word of the day" }),
        Text(current(ctx).word, { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.5 }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(current(ctx).word, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(current(ctx).meaning, { font: 15, lineLimit: 2, minScale: 0.8 }),
      ),
    inline(ctx) {
      const word = current(ctx);
      const withType = `${word.word}, ${word.type}`;
      return Text(word.type && withType.length <= 24 ? withType : word.word, { lineLimit: 1 });
    },
  },
};
