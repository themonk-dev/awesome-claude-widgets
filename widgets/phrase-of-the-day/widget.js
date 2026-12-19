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

// Phrase of the Day: one useful phrase in the language you learn, picked by Claude.

const LANGUAGE = "Spanish";
const TOPIC = "everyday travel and small talk"; // try "travel phrases for a trip to Mexico"
const NEXT_MAX = 10; // Next phrase taps a day that ask Claude; after that the phrases below take over

// Phrases to fall back on: phrase, meaning, how to say it, when, and two related phrases.
const BACKUP_PHRASES = [
  [
    "¿Me trae la cuenta?",
    "Could you bring me the bill?",
    "meh TRAH-eh lah KWEN-tah",
    "At a restaurant",
    [
      ["Una mesa para dos", "A table for two"],
      ["¿Qué me recomienda?", "What do you recommend?"],
    ],
  ],
  [
    "¿Dónde está la estación?",
    "Where is the station?",
    "DON-deh ess-TAH lah ess-tah-SYON",
    "Finding your way",
    [
      ["¿Está lejos?", "Is it far?"],
      ["A la derecha", "To the right"],
    ],
  ],
  [
    "Mucho gusto",
    "Nice to meet you",
    "MOO-cho GOOS-toh",
    "Meeting someone",
    [
      ["¿Cómo te llamas?", "What is your name?"],
      ["Me llamo Sam", "My name is Sam"],
    ],
  ],
  [
    "¿Cuánto cuesta?",
    "How much is it?",
    "KWAN-toh KWES-tah",
    "Shopping",
    [
      ["Solo estoy mirando", "I'm just looking"],
      ["¿Aceptan tarjeta?", "Do you take cards?"],
    ],
  ],
  [
    "¿Habla inglés?",
    "Do you speak English?",
    "AH-blah een-GLESS",
    "Asking for help",
    [
      ["Más despacio, por favor", "Slower, please"],
      ["No entiendo", "I don't understand"],
    ],
  ],
].map(([phrase, meaning, say, when, more]) => ({ phrase, meaning, say, when, more }));

const ui = designSystem("pink");

const INSTRUCTIONS =
  `You teach ${LANGUAGE} to an English speaker, one useful phrase at a time, for ${TOPIC}. ` +
  "Keep it friendly for all ages. Answer with JSON only: " +
  `{"phrase": "the phrase in ${LANGUAGE}, at most 6 words", "meaning": "its meaning in English, ` +
  'at most 8 words", "say": "how to say it in simple English sounds, the stressed part in ' +
  'capitals, at most 34 characters", "when": "when to use it, at most 3 words", ' +
  '"more": [["a related phrase, at most 5 words", "its meaning"], ["another", "its meaning"]]}';

const todayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
const clip = (value, length) => (typeof value === "string" ? value.trim().slice(0, length) : "");

async function askClaude(seen) {
  const avoid = seen.length > 0 ? ` Not one of: ${seen.slice(0, 20).join(" | ")}.` : "";
  try {
    const reply = String(
      await claude.ask(`Give a new phrase.${avoid}`, { system: INSTRUCTIONS, maxTokens: 250 }),
    );
    const json = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    const phrase = clip(json.phrase, 60);
    const meaning = clip(json.meaning, 80);
    if (!phrase || !meaning) return null;
    const more = (Array.isArray(json.more) ? json.more : [])
      .filter(pair => Array.isArray(pair) && clip(pair[0], 40) && clip(pair[1], 60))
      .map(pair => [clip(pair[0], 40), clip(pair[1], 60)])
      .slice(0, 3);
    return { phrase, meaning, say: clip(json.say, 48), when: clip(json.when, 24), more };
  } catch {
    return null;
  }
}

// A new phrase: from Claude when asked, else (or on any failure) the next backup phrase.
async function newPhrase(ctx, ask) {
  const state = ctx.state;
  const seen = state.cards.map(card => card.phrase.toLowerCase());
  const answer = ask ? await askClaude(seen) : null;
  const card =
    answer ??
    BACKUP_PHRASES.find(item => !seen.includes(item.phrase.toLowerCase())) ??
    BACKUP_PHRASES[state.cards.length % BACKUP_PHRASES.length];
  state.cards = [{ ...card, mark: "" }, ...state.cards].slice(0, 30);
  state.open = false;
}

const current = ctx => ctx.state.cards[0] ?? { ...BACKUP_PHRASES[0], mark: "" };
// hidden: meaning hidden; open: meaning shown; done: learned.
const stage = ctx => (current(ctx).mark === "got" ? "done" : ctx.state.open ? "open" : "hidden");
const learned = ctx => ctx.state.cards.filter(card => card.mark === "got").length;

const STEPS = {
  hidden: ["reveal", "eye", "Reveal"],
  open: ["got", "check", "Got it"],
  done: ["next", "arrow-right", "Next phrase"],
};

function controls(ctx, withTitle) {
  const [action, icon, title] = STEPS[stage(ctx)];
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("again", {
      icon: "arrow-counter-clockwise",
      label: "Again",
      enabled: stage(ctx) !== "hidden",
    }),
    ui.primaryButton(action, { icon, title: withTitle ? title : undefined, label: title }),
  );
}

const lower = words => words.charAt(0).toLowerCase() + words.slice(1);

// The line over the phrase: the language and when to use it, or Learned.
function overline(ctx, card) {
  if (stage(ctx) === "done") {
    return HStack(
      { spacing: 6, ...fullWidth },
      ui.icon("check-circle", fontSize.body, "Learned"),
      ui.text(card.when ? `Learned, ${lower(card.when)}` : "Learned", fontSize.body, "semibold", {
        color: ui.accent.text,
      }),
    );
  }
  const note = card.mark === "again" ? "practise" : lower(card.when ?? "");
  return ui.secondary(note ? `${LANGUAGE}, ${note}` : LANGUAGE, fontSize.body, fullWidth);
}

// The phrase on a tinted speech bubble.
const bubble = (padding, ...children) =>
  ui.panel({ background: { color: ui.accent.fill, opacity: 0.14 }, padding, spacing: 2 }, children);

const phraseText = (card, size) =>
  ui.text(card.phrase, size, "bold", {
    lineLimit: 2,
    minScale: 0.7,
    accentable: true,
    ...fullWidth,
  });

// Meaning and how to say it, each hidden until Reveal.
function details(ctx, card) {
  const shown = stage(ctx) !== "hidden";
  const hidden = size => ui.tertiary("Hidden", size, fullWidth);
  return VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.secondary("Meaning"),
    shown
      ? ui.text(card.meaning, 20, "semibold", { lineLimit: 2, minScale: 0.8, ...fullWidth })
      : hidden(20),
    ui.gap(8),
    ui.secondary("How to say it"),
    shown
      ? ui.text(card.say, fontSize.title, "regular", {
          color: ui.accent.text,
          minScale: 0.7,
          ...fullWidth,
        })
      : hidden(fontSize.title),
  );
}

function related(card) {
  if (!card.more?.length) return ui.empty("chat-circle-text", "More with the next phrase");
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header(card.when ? `Also useful, ${card.when.toLowerCase()}` : "Also useful"),
    card.more.map(([phrase, meaning]) =>
      ui.row(phrase, {
        lead: ui.badge("chat-circle-text", "Related phrase"),
        detail: meaning,
        height: 48,
      }),
    ),
  );
}

const learnedRing = (ctx, diameter) => {
  const seen = Math.max(1, ctx.state.cards.length);
  return ui.ring(
    diameter,
    learned(ctx) / seen,
    VStack(
      { spacing: 0 },
      ui.text(learned(ctx), fontSize.number, "bold"),
      ui.secondary("learned", fontSize.caption),
    ),
  );
};

function renderSmall(ctx, card) {
  const open = stage(ctx) === "open";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    open
      ? [
          ui.text(card.meaning, fontSize.body, "semibold", {
            lineLimit: 2,
            minScale: 0.8,
            ...fullWidth,
          }),
          ui.gap(4),
          ui.text(card.say, fontSize.caption, "regular", {
            color: ui.accent.text,
            lineLimit: 2,
            ...fullWidth,
          }),
        ]
      : [ui.secondary(LANGUAGE, fontSize.caption, fullWidth), phraseText(card, fontSize.title)],
    ui.space(),
    controls(ctx, false),
  );
}

function renderMedium(ctx, card) {
  const hidden = stage(ctx) === "hidden";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    bubble(
      8,
      hidden
        ? [overline(ctx, card), phraseText(card, 20)]
        : [
            ui.text(card.phrase, fontSize.body, "semibold", { minScale: 0.7, ...fullWidth }),
            ui.text(card.meaning, fontSize.body, "regular", { minScale: 0.8, ...fullWidth }),
            ui.text(card.say, fontSize.caption, "semibold", {
              color: ui.accent.text,
              ...fullWidth,
            }),
          ],
    ),
    ui.space(6),
    controls(ctx, true),
  );
}

function renderLarge(ctx, card) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    bubble(12, overline(ctx, card), phraseText(card, fontSize.number)),
    ui.gap(16),
    extraLarge
      ? HStack(
          { spacing: 16, align: "top", ...fullWidth },
          details(ctx, card),
          learnedRing(ctx, 100),
        )
      : details(ctx, card),
    extraLarge ? [ui.gap(16), related(card)] : null,
    ui.space(12),
    controls(ctx, true),
  );
}

widget = {
  layout: 2,
  initialState: { cards: [], open: false, day: "", nextDay: "", nexts: 0 },
  refreshMinutes: 60,

  // One ask a day.
  async load(ctx) {
    const state = ctx.state;
    const today = todayKey(ctx);
    if (state.day === today && state.cards.length > 0) return;
    state.day = today;
    await newPhrase(ctx, true);
  },

  actions: {
    reveal(ctx) {
      ctx.state.open = true;
    },
    got(ctx) {
      if (ctx.state.cards[0]) ctx.state.cards[0].mark = "got";
      ctx.state.open = true;
    },
    again(ctx) {
      if (ctx.state.cards[0]) ctx.state.cards[0].mark = "again";
      ctx.state.open = false;
    },
    async next(ctx) {
      const state = ctx.state;
      const today = todayKey(ctx);
      if (state.nextDay !== today) {
        state.nextDay = today;
        state.nexts = 0;
      }
      state.nexts += 1;
      await newPhrase(ctx, state.nexts <= NEXT_MAX);
    },
  },

  render(ctx) {
    const card = current(ctx);
    if (ctx.family === "small") return renderSmall(ctx, card);
    if (ctx.family === "medium") return renderMedium(ctx, card);
    return renderLarge(ctx, card);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("translate", { font: 17, label: "Phrases learned" }),
        Text(String(learned(ctx)), { font: 15, weight: "semibold", lineLimit: 1 }),
      ),
    rectangular: ctx => {
      const card = current(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(card.phrase, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(stage(ctx) === "hidden" ? "Meaning hidden" : card.meaning, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(LANGUAGE, { font: 15, lineLimit: 1 }),
      );
    },
    inline: ctx => Text(current(ctx).phrase),
  },
};
