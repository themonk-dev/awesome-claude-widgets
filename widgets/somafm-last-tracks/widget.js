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

// SomaFM Last Tracks: the last songs on one of two SomaFM stations, newest first. A tap on a
// song searches for it in Apple Music; Listen opens the station's player.

// Two stations: SomaFM's id (as in somafm.com/groovesalad), its name, and a short name for small.
const STATIONS = [
  { id: "groovesalad", name: "Groove Salad", short: "Groove" },
  { id: "dronezone", name: "Drone Zone", short: "Drones" },
];
const MOST_SONGS = 20;

const ui = designSystem("purple");

const stationOf = state => STATIONS.find(station => station.id === state.station) ?? STATIONS[0];
const playerLink = station => `https://somafm.com/player24/station/${station.id}`;
const musicSearch = song =>
  `https://music.apple.com/search?term=${encodeURIComponent(`${song.artist} ${song.title}`)}`;

// Songs only count for the station they were loaded for.
const songsOf = state => (state.songs?.station === stationOf(state).id ? state.songs.list : []);

const clockText = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: ctx.timeZone,
  }).format(ms);

// Parts

const stationTabs = state =>
  ui.tabs(
    STATIONS.map(station => [station.id, station.name]),
    stationOf(state).id,
    "station",
  );

const listenButton = station =>
  Link(
    playerLink(station),
    Icon("play", {
      label: `Listen to ${station.name}`,
      font: fontSize.title,
      weight: "semibold",
      color: palette.label,
      width: 40,
      height: 40,
      border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
      clip: "circle",
    }),
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// A song over its artist and the time it played; the newest time is in the accent.
const songRow = (ctx, song, { height, newest, size = fontSize.body, time = true }) =>
  Link(
    musicSearch(song),
    VStack(
      { align: "leading", spacing: 4, height, ...fullWidth },
      ui.text(song.title, size, "semibold", fullWidth),
      HStack(
        { spacing: 8, ...fullWidth },
        ui.secondary(song.artist, size, fullWidth),
        time
          ? ui.text(clockText(ctx, song.at), size, newest ? "semibold" : "regular", {
              color: newest ? ui.accent.text : palette.tertiaryLabel,
              ...plain,
            })
          : null,
      ),
    ),
  );

const songList = (ctx, title, songs, height) =>
  List(
    { id: "songs", spacing: 0 },
    Header({ height: 40 }, ui.header(title, { trailing: refreshButton() })),
    songs.map(song => songRow(ctx, song, { height, newest: song === songsOf(ctx.state)[0] })),
  );

const latest = (ctx, song) =>
  Link(
    musicSearch(song),
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.secondary(`Last played at ${clockText(ctx, song.at)}`),
      ui.text(song.title, fontSize.number, "bold", {
        minScale: 0.7,
        accentable: true,
        ...fullWidth,
      }),
      ui.text(song.artist, fontSize.body, "semibold", { color: ui.accent.text, ...fullWidth }),
      song.album ? ui.secondary(song.album, fontSize.body, fullWidth) : null,
    ),
  );

function waiting(ctx) {
  return ctx.loadError
    ? ui.empty("wifi-slash", "No songs now", "They load again soon")
    : ui.empty("radio", stationOf(ctx.state).name, "Finding the last songs");
}

// Small: one song a page under the station's short name.
function renderSmall(ctx, songs) {
  if (songs.length === 0) return VStack(ui.root, waiting(ctx));
  return VStack(
    { ...ui.root, spacing: 0 },
    List(
      { id: "songs", spacing: 0 },
      Header({ height: 28 }, ui.header(stationOf(ctx.state).short, { icon: "radio" })),
      songs.map((song, index) =>
        Link(
          musicSearch(song),
          VStack(
            { align: "leading", spacing: 2, height: ctx.height - 68, ...fullWidth },
            ui.text(clockText(ctx, song.at), fontSize.body, "semibold", {
              color: index === 0 ? ui.accent.text : palette.tertiaryLabel,
              ...plain,
            }),
            ui.text(song.title, fontSize.title, "bold", { lineLimit: 2, ...fullWidth }),
            ui.space(4),
            ui.secondary(song.artist, fontSize.caption, { lineLimit: 2, ...fullWidth }),
          ),
        ),
      ),
    ),
  );
}

// Medium: the stations and Listen at the left, two songs a page at the right.
function renderMedium(ctx, songs) {
  const station = stationOf(ctx.state);
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { spacing: 8, width: 84, maxHeight: "infinity" },
      STATIONS.map(each => ui.tabs([[each.id, each.short]], station.id, "station")),
      ui.space(),
      listenButton(station),
    ),
    songs.length
      ? List(
          { id: "songs", spacing: 0 },
          Header({ height: 28 }, ui.header("Played")),
          songs.map(song =>
            songRow(ctx, song, {
              height: (ctx.height - 68) / 2,
              newest: song === songs[0],
              size: fontSize.caption,
              time: false,
            }),
          ),
        )
      : waiting(ctx),
  );
}

function renderLarge(ctx, songs) {
  const station = stationOf(ctx.state);
  const extraLarge = ctx.family === "extraLarge";
  const top = HStack({ spacing: 8, ...fullWidth }, stationTabs(ctx.state), listenButton(station));
  if (songs.length === 0) return VStack({ ...ui.root, spacing: 0 }, top, waiting(ctx));
  return VStack(
    { ...ui.root, spacing: 0 },
    top,
    ui.gap(12),
    extraLarge
      ? [latest(ctx, songs[0]), ui.gap(16), songList(ctx, "Earlier", songs.slice(1), 56)]
      : songList(ctx, "Recently played", songs, 52),
  );
}

widget = {
  layout: 2,
  initialState: { station: STATIONS[0].id, songs: null },
  refreshMinutes: 15,

  async load(ctx) {
    const station = stationOf(ctx.state);
    const response = await fetch(`https://somafm.com/songs/${station.id}.json`);
    if (!response.ok) throw new Error(`SomaFM answered ${response.status}`);
    const reply = await response.json();
    if (!Array.isArray(reply?.songs)) throw new Error("No songs in the SomaFM reply");
    const list = reply.songs
      .filter(song => song?.title && song.artist)
      .slice(0, MOST_SONGS)
      .map(song => ({
        title: String(song.title).slice(0, 120),
        artist: String(song.artist).slice(0, 120),
        album: song.album ? String(song.album).slice(0, 120) : "",
        at: Number(song.date) > 0 ? Number(song.date) * 1000 : ctx.now,
      }));
    return { songs: { station: station.id, list } };
  },

  actions: {
    async station(ctx, { value } = {}) {
      if (STATIONS.some(station => station.id === value)) ctx.state.station = value;
      Object.assign(ctx.state, await widget.load(ctx));
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const songs = songsOf(ctx.state);
    if (ctx.family === "small") return renderSmall(ctx, songs);
    if (ctx.family === "medium") return renderMedium(ctx, songs);
    return renderLarge(ctx, songs);
  },

  lockScreen: {
    circular(ctx) {
      const song = songsOf(ctx.state)[0];
      return VStack(
        { spacing: 0 },
        Icon("radio", { font: 17, label: "Radio" }),
        Text(song ? clockText(ctx, song.at) : stationOf(ctx.state).short, {
          font: 13,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const song = songsOf(ctx.state)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(stationOf(ctx.state).name, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(song ? song.title : "Last songs", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(song ? song.artist : "Waiting for SomaFM", {
          font: 15,
          color: palette.secondaryLabel,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline(ctx) {
      const station = stationOf(ctx.state);
      const song = songsOf(ctx.state)[0];
      return Text(song ? `${station.short}: ${song.title}` : station.name, {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
