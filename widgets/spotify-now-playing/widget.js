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

// Spotify Now Playing: the song or episode on your Spotify now, who it is by and how far in.
// A tap on the title opens it in Spotify. No cover art: the widget draws its own music note.

const REFRESH_MINUTES = 30;
const MINUTE = 60000;
const CONFIRM_MS = 20000; // how long a "Tap again" from the connector stays open

const ui = designSystem("purple");

const SPOTIFY_LINK = /^https:\/\/open\.spotify\.com\/[^\s\\]*$/;

const asText = value => {
  if (typeof value === "string") return value.trim();
  return typeof value === "number" ? String(value) : "";
};

const minutesSeconds = ms => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

// The tool's reply may come as { data }, as JSON text, or as the object itself.
function payloadOf(reply) {
  if (reply && typeof reply === "object" && "data" in reply && reply.data !== undefined)
    return reply.data;
  const text = asText(reply?.text);
  if (text.startsWith("{")) return JSON.parse(text);
  if (reply && typeof reply === "object" && "text" in reply) return text ? undefined : null;
  return reply ?? null;
}

// Spotify's currently-playing shape: is_playing, progress_ms and item. No item: nothing plays.
function readSong(reply) {
  const body = payloadOf(reply);
  if (body === null || body === "") return null;
  if (typeof body !== "object" || Array.isArray(body))
    throw new Error("Spotify gave an unexpected reply");
  const item = body.item;
  if (!item || typeof item !== "object") return null;
  const kind = item.type === "episode" ? "episode" : "track";
  const id = asText(item.id);
  const link = asText(item.external_urls?.spotify);
  let url = "";
  if (SPOTIFY_LINK.test(link)) url = link;
  else if (/^[A-Za-z0-9]+$/.test(id)) url = `https://open.spotify.com/${kind}/${id}`;
  const artists = Array.isArray(item.artists)
    ? item.artists.map(artist => asText(artist?.name)).filter(Boolean)
    : [];
  return {
    kind,
    title: asText(item.name).slice(0, 200) || "Unknown title",
    by: (kind === "episode" ? asText(item.show?.name) : artists.join(", ")).slice(0, 120),
    album: (kind === "episode" ? "" : asText(item.album?.name)).slice(0, 120),
    url,
    length: Math.max(0, Number(item.duration_ms) || 0),
    position: Math.max(0, Number(body.progress_ms) || 0),
    playing: body.is_playing === true,
  };
}

// Spotify may only be read after a tap; then the widget waits for Load.
const onlyAfterTap = error => /after a tap/i.test(String(error?.message ?? ""));

// Where the song stands now: live while it plays, still when paused or over.
function nowPlaying(ctx) {
  const { song, at } = ctx.state;
  if (!song) return null;
  const start = at - song.position;
  const end = start + song.length;
  const live = song.playing && song.length > 0 && ctx.now < end;
  const over = song.playing && song.length > 0 && ctx.now >= end;
  let word = "Paused";
  if (live) word = song.kind === "episode" ? "Now on" : "Now playing";
  else if (over) word = "Last played";
  return {
    song,
    start,
    end,
    live,
    over,
    word,
    share: over ? 1 : song.length ? song.position / song.length : 0,
  };
}

// The first artist and how many more, for one short line.
function shortBy(song) {
  const names = song.by.split(", ").filter(Boolean);
  return names.length > 1 ? `${names[0]} +${names.length - 1}` : song.by;
}

const opens = (song, node) => (song.url ? Link(song.url, node) : node);

function cornerButton(ctx) {
  if (ctx.state.confirmUntil > ctx.now)
    return ui.quietButton("refresh", { title: "Tap again", label: "Tap again to read Spotify" });
  if (ctx.state.byTap && !ctx.state.at)
    return ui.quietButton("refresh", { title: "Load", label: "Load from Spotify" });
  return ui.iconButton("refresh", { icon: "arrows-clockwise", label: "Refresh" });
}

// The progress bar: the iPhone moves it while the song plays; still when paused or over.
const progressBar = view =>
  view.live
    ? Progress({
        timerInterval: [view.start, view.end],
        tint: ui.accent.fill,
        label: "Song progress",
      })
    : ui.bar(view.share, { height: 6 });

const elapsed = view =>
  view.live
    ? Text(
        { timerInterval: [view.start, view.end], countsDown: false },
        { font: fontSize.caption, color: palette.tertiaryLabel, ...plain },
      )
    : ui.tertiary(minutesSeconds(view.share * view.song.length), fontSize.caption, plain);

const timesBar = view =>
  VStack(
    { spacing: 6, ...fullWidth },
    progressBar(view),
    HStack(
      { spacing: 8, ...fullWidth },
      elapsed(view),
      ui.space(),
      ui.tertiary(
        view.song.length ? minutesSeconds(view.song.length) : "",
        fontSize.caption,
        plain,
      ),
    ),
  );

const noteTile = () =>
  Icon("music-notes", {
    font: 30,
    style: "fill",
    color: ui.accent.text,
    width: 56,
    height: 56,
    background: { color: ui.accent.fill, opacity: 0.18 },
    cornerRadius: 14,
    label: "Music",
  });

const facts = song =>
  ui.panel(
    { spacing: 10, padding: 12 },
    [
      ["Album", song.album || "None"],
      ["Length", song.length ? minutesSeconds(song.length) : "Unknown"],
      ["Type", song.kind === "episode" ? "Episode" : "Song"],
    ].map(([name, value]) =>
      HStack(
        { spacing: 8, ...fullWidth },
        ui.secondary(name, fontSize.body, { fixedSize: true }),
        ui.space(8),
        ui.text(value, fontSize.body, "semibold"),
      ),
    ),
  );

function emptyView(ctx) {
  const state = ctx.state;
  let title = "Nothing playing";
  let note = "Spotify is quiet";
  let icon = "speaker-simple-slash";
  if (state.byTap && !state.at)
    [title, note, icon] = ["Now playing", "Tap Load to see it", "music-notes"];
  else if (!state.at)
    [title, note, icon] = [
      ctx.loadError ? "Not loaded" : "Now playing",
      ctx.loadError ? "Tries again soon" : "One moment",
      "music-notes",
    ];
  else if (ctx.loadError) [title, note, icon] = ["Not loaded", "Tries again soon", "cloud-slash"];
  return ZStack(
    { ...ui.root, align: "topTrailing" },
    ui.empty(icon, title, note),
    cornerButton(ctx),
  );
}

function renderSmall(ctx, view) {
  let word = "Paused";
  if (view.live) word = "Playing";
  else if (view.over) word = "Played";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.icon("music-note", fontSize.title, "Music"),
      ui.secondary(word, fontSize.caption, fullWidth),
      ctx.state.byTap || ctx.state.confirmUntil > ctx.now ? cornerButton(ctx) : null,
    ),
    ui.gap(6),
    opens(
      view.song,
      ui.text(view.song.title, fontSize.body, "semibold", { lineLimit: 3, ...fullWidth }),
    ),
    ui.space(6),
    progressBar(view),
  );
}

function renderMedium(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      opens(view.song, ui.text(view.song.title, 20, "bold", { lineLimit: 2, ...fullWidth })),
      cornerButton(ctx),
    ),
    opens(
      view.song,
      HStack(
        { spacing: 6, ...fullWidth },
        ui.icon("music-note", fontSize.body, "Music"),
        ui.secondary(shortBy(view.song) || view.word, fontSize.body, {
          minScale: 0.8,
          ...fullWidth,
        }),
      ),
    ),
    ui.space(6),
    timesBar(view),
  );
}

function renderLarge(ctx, view) {
  const song = view.song;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 12, ...fullWidth },
      noteTile(),
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.secondary(view.word),
        ui.tertiary(song.kind === "episode" ? "Podcast" : "Song"),
      ),
      cornerButton(ctx),
    ),
    ui.gap(16),
    opens(
      song,
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(song.title, song.title.length > 34 ? 20 : fontSize.number, "bold", {
          lineLimit: 3,
          ...fullWidth,
        }),
        song.by ? ui.secondary(song.by, fontSize.title, fullWidth) : null,
        !extraLarge && song.album ? ui.tertiary(song.album, fontSize.body, fullWidth) : null,
      ),
    ),
    ui.space(12),
    extraLarge ? [facts(song), ui.space(16)] : null,
    timesBar(view),
    song.url
      ? [ui.gap(16), ui.linkButton(song.url, "Open in Spotify", { icon: "arrow-square-out" })]
      : null,
  );
}

async function readSpotify(ctx) {
  const song = readSong(await connector.call("get_currently_playing", {}));
  Object.assign(ctx.state, { song, at: ctx.now, byTap: false, confirmUntil: 0 });
}

widget = {
  layout: 2,
  initialState: { song: null, at: 0, byTap: false, confirmUntil: 0 },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    if (ctx.state.byTap) return;
    try {
      await readSpotify(ctx);
    } catch (error) {
      if (!onlyAfterTap(error)) throw error;
      ctx.state.byTap = true;
    }
  },

  // Draw again when the song should end and when "Tap again" runs out.
  timeline(ctx) {
    const view = nowPlaying(ctx);
    const times = [];
    if (view?.live) times.push(view.end + 1000);
    if (ctx.state.confirmUntil > ctx.now) times.push(ctx.state.confirmUntil);
    if (ctx.state.at) times.push(ctx.state.at + REFRESH_MINUTES * MINUTE + 1000);
    return [...new Set(times)]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      try {
        await readSpotify(ctx);
      } catch (error) {
        // The connector may ask for a second tap before it reads.
        if (!error?.confirm) throw error;
        ctx.state.confirmUntil = ctx.now + CONFIRM_MS;
      }
    },
  },

  render(ctx) {
    const view = nowPlaying(ctx);
    if (!view) return emptyView(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular: ctx => {
      const view = nowPlaying(ctx);
      let word = "Off";
      if (view) word = view.live ? "On" : "Paused";
      return VStack(
        { spacing: 0 },
        Icon("music-note", { font: 20, label: "Music" }),
        Text(word, { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      );
    },
    rectangular: ctx => {
      const view = nowPlaying(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(view ? view.word : "Spotify", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(view ? view.song.title : ctx.state.at ? "Nothing playing" : "Not loaded yet", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        view?.song.by ? Text(view.song.by, { font: 15, lineLimit: 1 }) : null,
      );
    },
    inline: ctx => Text(ctx.state.song ? ctx.state.song.title : "Spotify, nothing playing"),
  },
};
