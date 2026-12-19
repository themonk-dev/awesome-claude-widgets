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

// Capital Cities Quiz: a country and four capitals to pick from, with a running score.

const REGION = ""; // "" for the whole world, or Europe, Asia, Africa, Americas or Oceania
const KEPT = 8; // answers kept for the Earlier list
const NO_REPEAT = 10; // a country asked in the last this many questions doesn't come back

// Country and capital pairs by continent. Countries with more than one capital are left out.
const CAPITALS = {
  Europe: [
    ["Austria", "Vienna"],
    ["Belgium", "Brussels"],
    ["Croatia", "Zagreb"],
    ["Czechia", "Prague"],
    ["Denmark", "Copenhagen"],
    ["Finland", "Helsinki"],
    ["France", "Paris"],
    ["Germany", "Berlin"],
    ["Greece", "Athens"],
    ["Hungary", "Budapest"],
    ["Iceland", "Reykjavík"],
    ["Ireland", "Dublin"],
    ["Italy", "Rome"],
    ["Netherlands", "Amsterdam"],
    ["Norway", "Oslo"],
    ["Poland", "Warsaw"],
    ["Portugal", "Lisbon"],
    ["Romania", "Bucharest"],
    ["Spain", "Madrid"],
    ["Sweden", "Stockholm"],
    ["Switzerland", "Bern"],
    ["Ukraine", "Kyiv"],
  ],
  Asia: [
    ["Bangladesh", "Dhaka"],
    ["China", "Beijing"],
    ["India", "New Delhi"],
    ["Indonesia", "Jakarta"],
    ["Iran", "Tehran"],
    ["Japan", "Tokyo"],
    ["Kazakhstan", "Astana"],
    ["Malaysia", "Kuala Lumpur"],
    ["Mongolia", "Ulaanbaatar"],
    ["Nepal", "Kathmandu"],
    ["Pakistan", "Islamabad"],
    ["Philippines", "Manila"],
    ["Qatar", "Doha"],
    ["Saudi Arabia", "Riyadh"],
    ["South Korea", "Seoul"],
    ["Thailand", "Bangkok"],
    ["Turkey", "Ankara"],
    ["Vietnam", "Hanoi"],
  ],
  Africa: [
    ["Algeria", "Algiers"],
    ["Egypt", "Cairo"],
    ["Ethiopia", "Addis Ababa"],
    ["Ghana", "Accra"],
    ["Kenya", "Nairobi"],
    ["Morocco", "Rabat"],
    ["Nigeria", "Abuja"],
    ["Rwanda", "Kigali"],
    ["Senegal", "Dakar"],
    ["Tanzania", "Dodoma"],
    ["Tunisia", "Tunis"],
    ["Uganda", "Kampala"],
    ["Zimbabwe", "Harare"],
  ],
  Americas: [
    ["Argentina", "Buenos Aires"],
    ["Brazil", "Brasília"],
    ["Canada", "Ottawa"],
    ["Chile", "Santiago"],
    ["Colombia", "Bogotá"],
    ["Cuba", "Havana"],
    ["Ecuador", "Quito"],
    ["Jamaica", "Kingston"],
    ["Mexico", "Mexico City"],
    ["Paraguay", "Asunción"],
    ["Peru", "Lima"],
    ["United States", "Washington"],
    ["Uruguay", "Montevideo"],
    ["Venezuela", "Caracas"],
  ],
  Oceania: [
    ["Australia", "Canberra"],
    ["Fiji", "Suva"],
    ["New Zealand", "Wellington"],
    ["Papua New Guinea", "Port Moresby"],
    ["Samoa", "Apia"],
    ["Vanuatu", "Port Vila"],
  ],
};

const ui = designSystem("blue");
const wrong = accents.red.text;
const LETTERS = ["A", "B", "C", "D"];

const COUNTRIES = Object.entries(CAPITALS).flatMap(([region, pairs]) =>
  pairs.map(([country, capital]) => ({ country, capital, region })),
);
const everyCountry = COUNTRIES.map((_, index) => index);
const inRegion = everyCountry.filter(index => COUNTRIES[index].region === REGION);
// A REGION that isn't one of the continents above means the whole world.
const POOL = inRegion.length > 0 ? inRegion : everyCountry;

// A small seeded random number generator, so a question stays the same between redraws.
function random(seed) {
  const next = (seed * 48271) % 2147483647;
  return [next, (next - 1) / 2147483646];
}

// A country not asked of late, with its capital and three others from the same continent.
function newQuestion(seed, recent) {
  let value;
  const roll = count => {
    [seed, value] = random(seed);
    return Math.floor(value * count);
  };
  const fresh = POOL.filter(index => !recent.includes(index));
  const from = fresh.length > 0 ? fresh : POOL;
  const answer = from[roll(from.length)];
  const others = COUNTRIES.map((_, index) => index).filter(
    index => index !== answer && COUNTRIES[index].region === COUNTRIES[answer].region,
  );
  const options = [answer];
  while (options.length < 4 && others.length > 0) {
    options.push(others.splice(roll(others.length), 1)[0]);
  }
  for (let last = options.length - 1; last > 0; last--) {
    const swap = roll(last + 1);
    [options[last], options[swap]] = [options[swap], options[last]];
  }
  return { seed, question: { answer, options } };
}

const first = newQuestion(20261218, []);

const answered = state => state.pick !== null;
const isRight = state =>
  answered(state) && state.question.options[state.pick] === state.question.answer;
const scoreLine = state => `${state.right} of ${state.played} right`;
const countryOf = state => COUNTRIES[state.question.answer];

const ask = (state, size, lines) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("Capital of"),
    ui.text(countryOf(state).country, size, "bold", { lineLimit: lines, minScale: 0.6 }),
  );

const verdict = (state, size = fontSize.title) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.text(isRight(state) ? "Right" : "Not quite", size, "bold", {
      color: isRight(state) ? ui.accent.text : wrong,
    }),
    ui.secondary(`${countryOf(state).country}: ${countryOf(state).capital}`, fontSize.caption, {
      lineLimit: 2,
      minScale: 0.8,
    }),
  );

// How an answer looks: before a pick, after a pick as the right one, as a wrong pick, or passed by.
function answerLook(state, choice) {
  const index = state.question.options[choice];
  const capital = COUNTRIES[index].capital;
  if (!answered(state)) return { capital, kind: "open", label: capital };
  if (index === state.question.answer) {
    return { capital, kind: "right", label: `${capital}, the right answer` };
  }
  if (choice === state.pick) return { capital, kind: "picked", label: `${capital}, your pick` };
  return { capital, kind: "other", label: capital };
}

const answerColor = kind =>
  ({
    open: palette.label,
    right: palette.background,
    picked: wrong,
    other: palette.tertiaryLabel,
  })[kind];

// An answer key: a soft block that is a button. After a pick the right one fills in.
function answerKey(state, choice, height, size) {
  const look = answerLook(state, choice);
  return Button(
    { action: "pick", args: { choice } },
    ui.text(look.capital, size, "semibold", {
      color: answerColor(look.kind),
      background: look.kind === "right" ? palette.label : { color: palette.label, opacity: 0.06 },
      label: look.label,
      lineLimit: 2,
      minScale: 0.6,
      textAlign: "center",
      height,
      maxWidth: "infinity",
      padding: { horizontal: 6 },
      cornerRadius: 12,
    }),
  );
}

const answerGrid = (state, height, size) =>
  VStack(
    { spacing: 6, ...fullWidth },
    [0, 2].map(start =>
      HStack(
        { spacing: 6, ...fullWidth },
        answerKey(state, start, height, size),
        answerKey(state, start + 1, height, size),
      ),
    ),
  );

// A lettered tile; after a pick the letter turns into a check or a cross.
function answerTile(state, choice, height) {
  const look = answerLook(state, choice);
  const lead = {
    open: ui.letter(LETTERS[choice]),
    right: ui.badge("check", "Right answer"),
    picked: ui.badge("x", "Your pick"),
    other: ui.letter(LETTERS[choice], { done: true }),
  }[look.kind];
  return Button(
    { action: "pick", args: { choice } },
    HStack(
      {
        spacing: 12,
        height,
        padding: { horizontal: 8 },
        cornerRadius: 12,
        background: { color: palette.label, opacity: 0.06 },
        ...fullWidth,
      },
      lead,
      ui.text(look.capital, fontSize.title, "semibold", {
        color:
          look.kind === "open" || look.kind === "right" ? palette.label : palette.tertiaryLabel,
        label: look.label,
        minScale: 0.7,
        ...fullWidth,
      }),
    ),
  );
}

const scoreRing = (state, size) =>
  ui.ring(
    size,
    state.played > 0 ? state.right / state.played : 0,
    Text("", { label: scoreLine(state) }),
  );

const nextButton = state =>
  answered(state)
    ? ui.primaryButton("next", { icon: "arrow-right", title: "Next", label: "Next country" })
    : ui.quietButton("next", { icon: "arrow-right", title: "Skip", label: "Skip" });

function renderSmall(state) {
  const base = { ...ui.root, align: "leading", spacing: 0 };
  if (answered(state)) {
    return VStack(
      base,
      verdict(state),
      ui.space(6),
      HStack(
        { spacing: 6, ...fullWidth },
        ui.tertiary(scoreLine(state), fontSize.caption, { minScale: 0.8, ...fullWidth }),
        ui.iconButton("next", { icon: "arrow-right", label: "Next country" }),
      ),
    );
  }
  if (state.showAnswers) return VStack(base, answerGrid(state, 55, fontSize.caption));
  return VStack(
    base,
    ask(state, 20, 3),
    ui.space(6),
    HStack(
      { spacing: 6 },
      ui.primaryButton("answers", { icon: "list-bullets", title: "Pick", label: "Show answers" }),
      ui.iconButton("next", { icon: "arrow-right", label: "Skip" }),
    ),
  );
}

function renderMedium(ctx, state) {
  return HStack(
    { ...ui.root, spacing: 12 },
    VStack(
      { align: "leading", spacing: 0, width: 124, maxHeight: "infinity" },
      answered(state) ? verdict(state) : ask(state, 20, 2),
      ui.space(6),
      answered(state)
        ? ui.primaryButton("next", { icon: "arrow-right", title: "Next", label: "Next country" })
        : HStack(
            { spacing: 8, ...fullWidth },
            scoreRing(state, 28),
            ui.tertiary(scoreLine(state), fontSize.caption, { minScale: 0.8 }),
          ),
    ),
    answerGrid(state, (ctx.height - 46) / 2, fontSize.caption),
  );
}

const earlierRow = entry =>
  HStack(
    { spacing: 10, height: 36, ...fullWidth },
    entry.right
      ? ui.badge("check", "Right", { size: 26 })
      : ui.badge("x", "Not right", { size: 26 }),
    ui.text(COUNTRIES[entry.answer].country, fontSize.body, "semibold", fullWidth),
    ui.secondary(COUNTRIES[entry.answer].capital, fontSize.body, { fixedSize: true }),
  );

function renderLarge(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  const tile = extraLarge ? 56 : 44;
  const room = ctx.height - 40 - 44 - 10 - 44 - 10 - 4 * (tile + 6) - 16 - 20;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, height: 44, ...fullWidth },
      answered(state)
        ? verdict(state)
        : HStack(
            { spacing: 10, ...fullWidth },
            scoreRing(state, 36),
            ui.text(scoreLine(state), fontSize.body, "semibold", fullWidth),
          ),
      HStack({ width: 100 }, nextButton(state)),
    ),
    ui.gap(10),
    ask(state, extraLarge ? fontSize.hero : fontSize.number, 1),
    ui.gap(10),
    VStack(
      { spacing: 6, ...fullWidth },
      [0, 1, 2, 3].map(choice => answerTile(state, choice, tile)),
    ),
    extraLarge
      ? [
          ui.gap(16),
          ui.header("Earlier"),
          state.log.length > 0
            ? state.log.slice(0, ui.rowsThatFit(room, 36)).map(earlierRow)
            : ui.secondary("Your answers show here", fontSize.body, { height: 36, ...fullWidth }),
        ]
      : null,
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: {
    seed: first.seed,
    question: first.question,
    pick: null,
    showAnswers: false,
    right: 0,
    played: 0,
    log: [],
  },

  actions: {
    pick(ctx, args) {
      const state = ctx.state;
      const choice = args?.choice;
      if (answered(state) || !(choice >= 0 && choice < state.question.options.length)) return;
      state.pick = choice;
      state.played += 1;
      if (isRight(state)) state.right += 1;
      state.log = [{ answer: state.question.answer, right: isRight(state) }, ...state.log].slice(
        0,
        KEPT,
      );
      state.showAnswers = false;
    },
    next(ctx) {
      const state = ctx.state;
      const recent = [state.question.answer, ...state.log.map(entry => entry.answer)];
      const made = newQuestion(state.seed, recent.slice(0, NO_REPEAT));
      state.seed = made.seed;
      state.question = made.question;
      state.pick = null;
      state.showAnswers = false;
    },
    answers(ctx) {
      ctx.state.showAnswers = true;
    },
  },

  render(ctx) {
    const state = ctx.state;
    if (ctx.family === "small") return renderSmall(state);
    if (ctx.family === "medium") return renderMedium(ctx, state);
    return renderLarge(ctx, state);
  },
};
