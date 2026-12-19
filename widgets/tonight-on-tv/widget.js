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

// Tonight on TV: tonight's prime-time schedule for one country, from TVmaze. The next start time
// is big, then the shows still to come. A tap on a show opens its TVmaze page.

const COUNTRY = "GB"; // the country's two-letter code
const ZONE = "Europe/London"; // that country's time zone, which sets tonight and prime time
const FROM = 19; // prime time: shows that start from 7 PM
const TO = 23; // and before 11 PM
const KEEP = 60;
const CREDIT = "Data by TVmaze"; // TVmaze data is CC BY-SA and asks for credit

const ui = designSystem("purple");
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const SHOW_PAGE = /^https:\/\/www\.tvmaze\.com\/shows\/\d+(\/[\w-]+)?$/;

// Date and hour in the country's own time, as a TV guide shows them.
const dateKey = ms => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(ms);
function hourOf(ms) {
  const [hour, minute] = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONE,
    timeStyle: "short",
    hourCycle: "h23",
  })
    .format(ms)
    .split(":")
    .map(Number);
  return hour + minute / 60;
}
const clock = (ctx, ms) =>
  new Intl.DateTimeFormat(ctx.locale, {
    timeZone: ZONE,
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
  }).format(ms);
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// 7 PM tonight in the country's zone, to the minute.
const primeStart = ctx => {
  const at = ctx.now - (hourOf(ctx.now) - FROM) * HOUR;
  return at - (at % MINUTE);
};

// One episode as a show of tonight, or null when it starts outside prime time.
function showOf(episode) {
  const at = Date.parse(episode?.airstamp);
  const show = episode?.show ?? {};
  const channel = show.network?.name || show.webChannel?.name;
  if (!at || !show.name || !channel) return null;
  const hour = hourOf(at);
  if (hour < FROM || hour >= TO) return null;
  const name = String(show.name).slice(0, 60);
  return {
    at,
    end: at + (Number(episode.runtime ?? show.runtime) || 30) * MINUTE,
    name,
    channel: String(channel).slice(0, 30),
    link: SHOW_PAGE.test(show.url ?? "")
      ? show.url
      : `https://www.tvmaze.com/search?q=${encodeURIComponent(name)}`,
  };
}

// What is left of tonight: shows not over yet, those on now, and the next start with its shows.
function tonight(ctx) {
  const fresh = ctx.state.day === dateKey(ctx.now);
  const left = fresh ? ctx.state.shows.filter(show => show.end > ctx.now) : [];
  const onNow = left.filter(show => show.at <= ctx.now);
  const next = left.find(show => show.at > ctx.now) ?? null;
  const slot = next ? left.filter(show => show.at === next.at) : onNow;
  return { fresh, left, onNow, next, slot, lead: next ?? onNow[0] ?? null };
}

function heroLabel(ctx, view) {
  if (!view.next) return "On now";
  const minutes = Math.round((view.next.at - ctx.now) / MINUTE);
  return minutes < 60 ? `In ${minutes} min` : "Next up";
}

function slotLine(view) {
  if (view.slot.length === 1) return `${view.slot[0].name} on ${view.slot[0].channel}`;
  return `${plural(view.slot.length, "show")} ${view.next ? "start" : "on air"}`;
}

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const bigTime = (ctx, view) =>
  ui.text(clock(ctx, view.lead.at), fontSize.hero, "bold", {
    color: ui.accent.text,
    accentable: true,
    minScale: 0.7,
  });

const hero = (ctx, view) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(heroLabel(ctx, view)),
    bigTime(ctx, view),
    ui.secondary(slotLine(view), fontSize.body, { minScale: 0.85 }),
  );

function showRow(ctx, show, height, brief) {
  const on = show.at <= ctx.now;
  let detail = show.channel + (on ? ", on now" : "");
  if (brief) detail = `${on ? "On now" : clock(ctx, show.at)}, ${show.channel}`;
  return Link(
    show.link,
    HStack(
      { spacing: 8, height, ...fullWidth },
      brief
        ? null
        : ui.text(clock(ctx, show.at), fontSize.caption, "semibold", {
            width: 64,
            frameAlign: "leading",
            minScale: 0.8,
            ...(on ? { color: ui.accent.text, accentable: true } : {}),
          }),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(show.name, fontSize.caption, "semibold", { minScale: 0.85 }),
        ui.secondary(detail, fontSize.caption, { minScale: 0.85 }),
      ),
    ),
  );
}

function showList(
  ctx,
  view,
  room,
  rowHeight,
  { brief = false, title = "Tonight", header = true } = {},
) {
  const head = header ? ui.header(title, { icon: "television", trailing: refreshButton() }) : null;
  const space = room - (header ? 44 : 0);
  const count = ui.rowsThatFit(space, rowHeight, view.left.length);
  return VStack(
    { spacing: 0, ...stretch },
    head,
    header ? ui.gap(4) : null,
    view.left.slice(0, count).map(show => showRow(ctx, show, rowHeight, brief)),
    ui.space(),
  );
}

// Prime time as a bar, filled to now.
function primeTime(ctx) {
  const start = primeStart(ctx);
  const share = (ctx.now - start) / ((TO - FROM) * HOUR);
  let note = `${Math.round(share * 100)}% through`;
  if (share <= 0) note = "Not started";
  else if (share >= 1) note = "Over";
  return VStack(
    { spacing: 6, ...fullWidth },
    ui.barRow("Prime time", note, share),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.tertiary(clock(ctx, start), fontSize.caption, fullWidth),
      ui.tertiary(clock(ctx, start + (TO - FROM) * HOUR)),
    ),
  );
}

function renderEmpty(ctx, view) {
  let message = ["No schedule yet", "Refresh to load it"];
  if (ctx.loadError) message = ["No schedule yet", "TVmaze did not answer"];
  else if (view.fresh && ctx.state.shows.length === 0)
    message = ["Nothing listed", "No prime time shows tonight"];
  else if (view.fresh)
    message = ["That's all tonight", `Back at ${clock(ctx, primeStart(ctx))} tomorrow`];
  return VStack({ ...ui.root, spacing: 0 }, ui.empty("television", ...message));
}

function renderSmall(ctx, view) {
  const show = view.lead;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(heroLabel(ctx, view)),
    bigTime(ctx, view),
    ui.gap(4),
    Link(show.link, ui.text(show.name, fontSize.body, "semibold", { lineLimit: 2, ...fullWidth })),
    ui.space(4),
    ui.secondary(
      show.channel + (view.slot.length > 1 ? ` and ${view.slot.length - 1} more` : ""),
      fontSize.caption,
      {
        minScale: 0.8,
        ...fullWidth,
      },
    ),
  );
}

function renderMedium(ctx, view) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    showList(ctx, view, ctx.height - 40, 40, { brief: true, header: false }),
    VStack(
      { align: "leading", spacing: 2, width: 128, maxHeight: "infinity" },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.secondary(heroLabel(ctx, view), fontSize.body, fullWidth),
        refreshButton(),
      ),
      bigTime(ctx, view),
      ui.secondary(slotLine(view), fontSize.body, { lineLimit: 2 }),
      ui.space(),
    ),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  // 18 pt at the foot for the credit line.
  const room = ctx.height - 40 - 80 - 12 - 18 - (extraLarge ? 64 + 16 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    hero(ctx, view),
    ui.gap(12),
    extraLarge ? [primeTime(ctx), ui.gap(16)] : null,
    showList(ctx, view, room, 44),
    ui.gap(2),
    ui.tertiary(CREDIT, fontSize.caption, fullWidth),
  );
}

widget = {
  layout: 2,
  initialState: { day: null, shows: [], loadedAt: 0 },
  refreshMinutes: 60,

  async load(ctx) {
    const day = dateKey(ctx.now);
    const reply = await fetch(`https://api.tvmaze.com/schedule?country=${COUNTRY}&date=${day}`);
    if (!reply.ok) throw new Error(`TVmaze answered ${reply.status}`);
    const list = await reply.json();
    if (!Array.isArray(list)) throw new Error("TVmaze sent no schedule");
    ctx.state.shows = list
      .map(showOf)
      .filter(Boolean)
      .sort((a, b) => a.at - b.at)
      .slice(0, KEEP);
    ctx.state.day = day;
    ctx.state.loadedAt = ctx.now;
  },

  // Draw again as each show starts and ends.
  timeline(ctx) {
    const times = tonight(ctx).left.flatMap(show => [show.at, show.end]);
    return [...new Set(times)]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 12)
      .map(at => ({ at: at + 5000, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const view = tonight(ctx);
    if (!view.lead) return renderEmpty(ctx, view);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular(ctx) {
      const lead = tonight(ctx).lead;
      return VStack(
        { spacing: 0 },
        Icon("television", { font: 17, label: "Next on TV" }),
        Text(lead ? clock(ctx, lead.at).replace(/\s?[AP]M$/i, "") : "-", {
          font: 17,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const view = tonight(ctx);
      const lead = view.lead;
      if (!lead)
        return Text("No more prime time tonight", {
          font: 15,
          lineLimit: 2,
          minScale: 0.6,
          ...fullWidth,
        });
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${view.next ? "Next" : "On now,"} ${clock(ctx, lead.at)}`, {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(lead.name, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(
          view.slot.length > 1 ? `${lead.channel} and ${view.slot.length - 1} more` : lead.channel,
          {
            font: 15,
            lineLimit: 1,
            minScale: 0.6,
          },
        ),
      );
    },
    inline(ctx) {
      const lead = tonight(ctx).lead;
      return Text(lead ? `${clock(ctx, lead.at)} ${lead.name}` : "TV: prime time is over", {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
