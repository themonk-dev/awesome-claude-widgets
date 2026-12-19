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

// Album of the Day: Claude picks one album to try each day, with a line on why.

const GENRES = ["soul", "jazz", "electronic", "folk"]; // one a day, in turn
const ASK_MAX = 8; // Another taps a day that ask Claude; after that the picks below take over

// Used when Claude has no answer.
const BACKUP_PICKS = [
  {
    album: "What's Going On",
    artist: "Marvin Gaye",
    year: 1971,
    genre: "soul",
    why: "A whole album that flows like one long, warm song.",
  },
  {
    album: "Kind of Blue",
    artist: "Miles Davis",
    year: 1959,
    genre: "jazz",
    why: "Calm, open and easy: the classic first jazz record.",
  },
  {
    album: "Discovery",
    artist: "Daft Punk",
    year: 2001,
    genre: "electronic",
    why: "Bright, playful dance music with hooks on every track.",
  },
  {
    album: "Blue",
    artist: "Joni Mitchell",
    year: 1971,
    genre: "folk",
    why: "Ten honest songs, mostly voice, guitar and piano.",
  },
  {
    album: "Songs in the Key of Life",
    artist: "Stevie Wonder",
    year: 1976,
    genre: "soul",
    why: "Joyful and huge, with a new idea in every song.",
  },
];

const ui = designSystem("purple");

const INSTRUCTIONS =
  "You suggest one real, well known album for someone to try today. Get the title, artist and " +
  "year right. Answer with JSON only: " +
  '{"album": "title", "artist": "name", "year": 1971, "why": "one friendly sentence, at most 60 characters"}';

const todayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
const dayIndex = ctx => Math.floor(Date.parse(`${todayKey(ctx)}T00:00:00Z`) / 86400000);
const capital = word => word.charAt(0).toUpperCase() + word.slice(1);
const clip = (value, length) => (typeof value === "string" ? value.trim().slice(0, length) : "");
const nameOf = pick => `${pick.album} by ${pick.artist}`;
const searchUrl = pick =>
  `https://music.apple.com/search?term=${encodeURIComponent(`${pick.artist} ${pick.album}`)}`;

async function askClaude(genre, seen) {
  const avoid = seen.length > 0 ? ` Not one of: ${seen.slice(0, 20).join("; ")}.` : "";
  try {
    const reply = String(
      await claude.ask(`Pick one ${genre} album to try today.${avoid}`, {
        system: INSTRUCTIONS,
        maxTokens: 200,
      }),
    );
    const json = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    const album = clip(json.album, 60);
    const artist = clip(json.artist, 50);
    if (!album || !artist) return null;
    const year = Math.round(Number(json.year));
    return {
      album,
      artist,
      year: year > 1900 && year < 2100 ? year : null,
      genre,
      why: clip(json.why, 110),
    };
  } catch {
    return null;
  }
}

function backupPick(state, genre) {
  const fresh = BACKUP_PICKS.filter(pick => !state.seen.includes(nameOf(pick)));
  return (
    fresh.find(pick => pick.genre === genre) ??
    fresh[0] ??
    BACKUP_PICKS[state.seen.length % BACKUP_PICKS.length]
  );
}

function keep(state, pick) {
  state.pick = pick;
  state.seen = [nameOf(pick), ...state.seen.filter(name => name !== nameOf(pick))].slice(0, 30);
}

const byLine = pick => (pick.year ? `${pick.artist}, ${pick.year}` : pick.artist);

// A record: the accent ring with its label in the middle. A tap searches Apple Music.
const record = (pick, size) =>
  Link(
    searchUrl(pick),
    ZStack(
      { label: "Search in Music" },
      ui.ring(
        size,
        1,
        ZStack(
          { width: size * 0.34, height: size * 0.34 },
          Circle({ fill: ui.accent.fill }),
          size >= 80 ? Icon("play", { font: 17, style: "fill", color: palette.background }) : null,
        ),
      ),
    ),
  );

const another = () => ui.iconButton("another", { icon: "shuffle", label: "Another album" });

const title = (pick, size, lines) =>
  ui.text(pick.album, size, "bold", { lineLimit: lines, minScale: 0.8, ...fullWidth });

const reason = (pick, size, lines) =>
  ui.text(pick.why || "A new pick each day", size, "regular", {
    lineLimit: lines,
    minScale: 0.9,
    ...fullWidth,
  });

const header = (pick, size) =>
  HStack(
    { spacing: 16, ...fullWidth },
    VStack(
      { align: "leading", spacing: 6, ...fullWidth },
      ui.secondary("Album of the day"),
      title(pick, 20, 3),
      ui.secondary(byLine(pick)),
    ),
    record(pick, size),
  );

const why = pick =>
  ui.panel(
    {},
    ui.text("Why try it", fontSize.body, "semibold", { color: ui.accent.text }),
    reason(pick, fontSize.title, 3),
  );

const buttons = pick =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.linkButton(searchUrl(pick), "Search in Music", { icon: "magnifying-glass" }),
    ui.space(),
    another(),
  );

const genreRows = room =>
  VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Try a genre", { icon: "music-notes" }),
    GENRES.slice(0, ui.rowsThatFit(room - 24, 44)).map(genre =>
      HStack(
        { spacing: 10, ...fullWidth },
        ui.row(capital(genre), { lead: ui.badge("music-notes", capital(genre)) }),
        ui.quietButton("another", { title: "Pick", label: capital(genre), args: { genre } }),
      ),
    ),
  );

function renderSmall(pick) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack({ spacing: 8, ...fullWidth }, record(pick, 52), ui.space(), another()),
    ui.space(8),
    title(pick, fontSize.title, 2),
    ui.secondary(pick.artist, fontSize.body, fullWidth),
  );
}

function renderMedium(pick) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 12, ...fullWidth },
      VStack(
        { align: "leading", spacing: 6, ...fullWidth },
        title(pick, 20, 2),
        ui.secondary(byLine(pick)),
      ),
      record(pick, 56),
    ),
    ui.space(8),
    HStack({ spacing: 8, ...fullWidth }, reason(pick, fontSize.caption, 2), another()),
  );
}

function renderLarge(ctx, pick) {
  const note = ctx.state.note || `${capital(pick.genre)} today, ${GENRES.length} genres in turn`;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    header(pick, 104),
    ui.gap(16),
    why(pick),
    ui.space(12),
    extraLarge
      ? [genreRows(150), ui.gap(12)]
      : [ui.tertiary(note, fontSize.caption, fullWidth), ui.gap(12)],
    buttons(pick),
  );
}

widget = {
  layout: 2,
  initialState: { pick: null, day: "", asksDay: "", asks: 0, note: "", seen: [] },
  refreshMinutes: 180,

  // One ask a day, the genres in turn.
  async load(ctx) {
    const state = ctx.state;
    const today = todayKey(ctx);
    if (state.pick && state.day === today) return;
    const genre = GENRES[dayIndex(ctx) % GENRES.length];
    state.day = today;
    state.note = "";
    keep(state, (await askClaude(genre, state.seen)) ?? backupPick(state, genre));
  },

  actions: {
    async another(ctx, args) {
      const state = ctx.state;
      const today = todayKey(ctx);
      if (state.asksDay !== today) {
        state.asksDay = today;
        state.asks = 0;
      }
      state.asks += 1;
      const next = GENRES[(GENRES.indexOf(state.pick?.genre) + 1) % GENRES.length];
      const genre = GENRES.includes(args?.genre) ? args.genre : next;
      if (state.asks > ASK_MAX) {
        state.note = "From the built-in picks until tomorrow";
        keep(state, backupPick(state, genre));
        return;
      }
      state.note = "";
      keep(state, (await askClaude(genre, state.seen)) ?? backupPick(state, genre));
    },
  },

  render(ctx) {
    const pick = ctx.state.pick;
    if (!pick) {
      return VStack(
        ui.root,
        ui.empty(
          "vinyl-record",
          ctx.loadError ? "No album yet" : "Finding an album",
          "Album of the day",
        ),
      );
    }
    if (ctx.family === "small") return renderSmall(pick);
    if (ctx.family === "medium") return renderMedium(pick);
    return renderLarge(ctx, pick);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("vinyl-record", { font: 20, label: "Album" }),
        Text(ctx.state.pick?.year ? String(ctx.state.pick.year) : "Album", {
          font: 13,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Album of the day", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(ctx.state.pick?.album ?? "A new pick each day", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(ctx.state.pick?.artist ?? "", { font: 15, lineLimit: 1, minScale: 0.6 }),
      ),
    inline: ctx => Text(ctx.state.pick ? `Try ${ctx.state.pick.album}` : "Album of the day"),
  },
};
