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

// Fork Tale: a short story in parts. Each part ends with two paths, and Claude writes the
// next part from the one you pick.

const GENRE = "a gentle fantasy adventure"; // try "a cozy mystery" or "a light sci-fi tale"
const PARTS = 4; // parts in a story; the last one ends it
const ASKS_A_DAY = 20; // asks to Claude a day, under the app's limit

const ui = designSystem("purple");
const SYSTEM =
  "You write short interactive stories for all ages: kind, vivid, never graphic, in plain words. " +
  "Use no real person's name, no brand and no private fact. Answer with JSON only.";
const TEXT_RULE = ' "text" is 1 or 2 sentences, 110 characters at most, in the second person.';
const PATH_RULE =
  ' "a" and "b" are the two paths the reader can take next, each 12 characters at most, starting with a verb.';

// Used when Claude has no answer, so the story still goes on.
const SPARE_START = {
  title: "The Lantern Road",
  text: "At dusk a lantern glows on an empty road. One path runs into the woods, one down to the river.",
  a: "Enter woods",
  b: "Follow river",
};
const SPARE_NEXT = {
  text: "The way bends, and a small light blinks ahead as if it wants you to follow.",
  a: "Follow it",
  b: "Wait",
};
const SPARE_END = {
  text: "The light leads you home, warm and safe, with a story to tell tomorrow.",
};

const clip = (value, most) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, most) : "";
const dayOf = ctx =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ctx.now);

async function askJson(prompt, maxTokens) {
  try {
    const reply = String(await claude.ask(prompt, { system: SYSTEM, maxTokens }));
    return JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
  } catch {
    return null;
  }
}

// Counts an ask against today's limit; false once the day's asks are spent.
function mayAsk(ctx) {
  const today = dayOf(ctx);
  if (ctx.state.day !== today) Object.assign(ctx.state, { day: today, asks: 0 });
  if (ctx.state.asks >= ASKS_A_DAY) {
    ctx.state.note = "That's enough stories for today";
    return false;
  }
  ctx.state.asks += 1;
  return true;
}

async function firstPart() {
  const json = await askJson(
    `Start a new story, ${GENRE}. Answer as {"title": "2 or 3 words", "text": "...", "a": "...", "b": "..."}.${TEXT_RULE}${PATH_RULE}`,
    220,
  );
  const part = {
    title: clip(json?.title, 28),
    text: clip(json?.text, 140),
    a: clip(json?.a, 20),
    b: clip(json?.b, 20),
  };
  return part.title && part.text && part.a && part.b ? part : null;
}

async function nextPart(story, pick, isLast) {
  const sofar = story.parts
    .map(part => (part.pick ? `${part.text} The reader chose: ${part.pick}.` : part.text))
    .join(" ");
  const ask = isLast
    ? `Write the ending, warm and complete. Answer as {"text": "..."}.${TEXT_RULE}`
    : `Write the next part, with a small surprise. Answer as {"text": "...", "a": "...", "b": "..."}.${TEXT_RULE}${PATH_RULE}`;
  const json = await askJson(
    `The story "${story.title}" so far: ${sofar} The reader now chose: ${pick}. ${ask}`,
    200,
  );
  const part = {
    text: clip(json?.text, 140),
    a: isLast ? "" : clip(json?.a, 20),
    b: isLast ? "" : clip(json?.b, 20),
  };
  return part.text && (isLast || (part.a && part.b)) ? part : null;
}

async function startStory(ctx) {
  const asked = mayAsk(ctx) ? await firstPart() : null;
  const part = asked ?? SPARE_START;
  ctx.state.story = {
    title: part.title,
    parts: [{ text: part.text, pick: "" }],
    a: part.a,
    b: part.b,
  };
  if (asked) ctx.state.note = "";
}

const isOver = story => story.parts.length >= PARTS;
const current = story => story.parts.at(-1);
const partLine = story => (isOver(story) ? "The end" : `Part ${story.parts.length} of ${PARTS}`);
const pathName = (story, index) => (index ? story.b : story.a);

// A ring that fills part by part, with the part number in it.
const partRing = (story, diameter) =>
  ui.ring(
    diameter,
    story.parts.length / PARTS,
    ui.text(story.parts.length, diameter >= 80 ? fontSize.number : 20, "bold", {
      color: ui.accent.text,
      label: partLine(story),
    }),
  );

const passage = (story, size, lines) =>
  ui.text(current(story).text, size, "regular", { lineLimit: lines, minScale: 0.85, ...fullWidth });

const startOver = ui.iconButton("restart", {
  icon: "arrow-counter-clockwise",
  label: "Start over",
});

// The two paths as equal buttons, or Start over once the story ends.
function pathButtons(story) {
  if (isOver(story)) {
    return ui.primaryButton("restart", {
      icon: "arrow-counter-clockwise",
      title: "Start over",
      label: "Start over",
    });
  }
  return HStack(
    { spacing: 8, ...fullWidth },
    [0, 1].map(index =>
      Button(
        { action: "choose", args: { index } },
        ui.text(pathName(story, index), fontSize.caption, "semibold", {
          height: 40,
          maxWidth: "infinity",
          textAlign: "center",
          padding: { horizontal: 8 },
          border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
          clip: "capsule",
          minScale: 0.8,
        }),
      ),
    ),
  );
}

const head = story =>
  HStack(
    { spacing: 16, ...fullWidth },
    partRing(story, 80),
    VStack(
      { align: "leading", spacing: 6, ...fullWidth },
      ui.text(story.title, 20, "bold", { color: ui.accent.text, lineLimit: 2, minScale: 0.85 }),
      ui.secondary(partLine(story)),
    ),
    startOver,
  );

function pathSoFar(story) {
  const picks = story.parts.map(part => part.pick).filter(Boolean);
  return ui.secondary(
    picks.length ? `Your path: ${picks.join(", then ")}` : "Pick a path to go on",
    fontSize.caption,
    {
      lineLimit: 2,
      ...fullWidth,
    },
  );
}

// Each part as a numbered row with the choice that led to it; parts to come are dimmed.
function partRows(story, room) {
  const height = Math.max(36, Math.min(52, Math.floor((room - 24) / PARTS)));
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Your path", { icon: "signpost" }),
    Array.from({ length: PARTS }, (_, index) => {
      const read = index < story.parts.length;
      const isNow = index === story.parts.length - 1;
      let name = "Still to choose";
      if (index === 0) name = "The start";
      else if (read) name = story.parts[index - 1].pick;
      else if (index === PARTS - 1) name = "The ending";
      return HStack(
        { spacing: 12, height, ...fullWidth },
        ui.letter(index + 1, { done: !isNow }),
        ui.text(name, fontSize.body, isNow ? "semibold" : "regular", {
          color: read ? palette.label : palette.tertiaryLabel,
          ...fullWidth,
        }),
        ui.tertiary(isNow ? "Now" : read ? "Read" : "", fontSize.body, plain),
      );
    }),
  );
}

function renderSmall(story) {
  // Each path as a row: a round arrow with its words beside it.
  const pathRow = index =>
    Button(
      { action: "choose", args: { index } },
      HStack(
        { spacing: 8, ...fullWidth },
        Icon(index ? "arrow-bend-up-right" : "arrow-bend-up-left", {
          font: fontSize.body,
          weight: "semibold",
          color: palette.label,
          width: 32,
          height: 32,
          border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
          clip: "circle",
        }),
        ui.text(pathName(story, index), fontSize.caption, "regular", {
          lineLimit: 2,
          ...fullWidth,
        }),
      ),
    );
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.text(story.title, fontSize.body, "semibold", {
      color: ui.accent.text,
      minScale: 0.8,
      ...fullWidth,
    }),
    ui.secondary(partLine(story), fontSize.caption),
    ui.space(6),
    isOver(story)
      ? ui.primaryButton("restart", {
          icon: "arrow-counter-clockwise",
          title: "Again",
          label: "Start over",
        })
      : VStack({ spacing: 4, ...fullWidth }, pathRow(0), pathRow(1)),
  );
}

function renderMedium(story) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      partRing(story, 56),
      passage(story, fontSize.caption, 4),
    ),
    ui.space(8),
    pathButtons(story),
  );
}

function renderLarge(ctx, story, note) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    head(story),
    ui.gap(16),
    passage(story, fontSize.title, 5),
    ui.space(12),
    extraLarge ? [partRows(story, 220), ui.gap(12)] : [pathSoFar(story), ui.gap(12)],
    note,
    pathButtons(story),
  );
}

widget = {
  layout: 2,
  initialState: { story: null, day: "", asks: 0, note: "" },
  refreshMinutes: 720,

  async load(ctx) {
    if (!ctx.state.story) await startStory(ctx);
  },

  actions: {
    async choose(ctx, args) {
      const story = ctx.state.story;
      const index = args?.index;
      if (!story || isOver(story) || !(index === 0 || index === 1)) return;
      const pick = pathName(story, index);
      const isLast = story.parts.length + 1 >= PARTS;
      const asked = mayAsk(ctx) ? await nextPart(story, pick, isLast) : null;
      const part = asked ?? (isLast ? SPARE_END : SPARE_NEXT);
      current(story).pick = pick;
      story.parts.push({ text: part.text, pick: "" });
      story.a = part.a ?? "";
      story.b = part.b ?? "";
      if (asked) ctx.state.note = "";
    },
    async restart(ctx) {
      await startStory(ctx);
    },
  },

  render(ctx) {
    const story = ctx.state.story;
    if (!story) {
      return VStack({ ...ui.root }, ui.empty("book-open", "Writing your story", "One moment"));
    }
    if (ctx.family === "small") return renderSmall(story);
    if (ctx.family === "medium") return renderMedium(story);
    const note = ctx.state.note
      ? [ui.tertiary(ctx.state.note, fontSize.caption, fullWidth), ui.gap(6)]
      : null;
    return renderLarge(ctx, story, note);
  },
};
