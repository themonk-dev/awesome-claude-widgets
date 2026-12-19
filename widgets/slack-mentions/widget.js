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

// Slack Mentions: the latest Slack messages that mention you or are sent to you, with sender,
// channel and a preview. A tap on a row opens that message in Slack.

const WORKSPACE = "example.slack.com"; // your workspace address, as in a message link
// The Slack search. "to:me" finds messages sent to you; narrow it as "to:me in:#design".
const QUERY = "to:me";
const KEEP = 10;
const REFRESH_MINUTES = 15;
const MINUTE = 60000;

const ui = designSystem("pink");

const textOf = value => (typeof value === "string" ? value : "");
const payloadOf = reply =>
  reply && typeof reply === "object" && "data" in reply ? reply.data : reply;

function age(ms, now) {
  if (!ms) return "";
  const minutes = Math.max(1, Math.floor((now - ms) / MINUTE));
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

// Slack marks inside message text: <@U1|name> reads @name, <#C1|name> reads #name, <url|label> reads label.
const readable = value =>
  textOf(value)
    .replace(/<@[A-Z0-9]+\|([^>]+)>/g, "@$1")
    .replace(/<@[A-Z0-9]+>/g, "@you")
    .replace(/<#[A-Z0-9]+\|([^>]+)>/g, "#$1")
    .replace(/<!(here|channel|everyone)>/g, "@$1")
    .replace(/<([^|>]+)\|([^>]+)>/g, "$2")
    .replace(/<([^>]+)>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

// The message's own link on your workspace, or the channel through slack.com.
function linkOf(match, channel) {
  const permalink = textOf(match.permalink);
  if (permalink.startsWith(`https://${WORKSPACE}/`)) return permalink;
  return /^[A-Z0-9]+$/.test(channel) ? `https://slack.com/app_redirect?channel=${channel}` : "";
}

function messageOf(match) {
  const channel = match.channel && typeof match.channel === "object" ? match.channel : {};
  const id = textOf(channel.id);
  const direct = Boolean(channel.is_im || channel.is_mpim);
  return {
    id: textOf(match.iid) || `${id}:${textOf(match.ts)}`,
    from: (textOf(match.username) || textOf(match.user_name) || "Someone").slice(0, 60),
    where: direct ? "DM" : `#${(textOf(channel.name) || "channel").slice(0, 60)}`,
    direct,
    text: (readable(match.text) || "(no text)").slice(0, 300),
    at: Math.round(Number.parseFloat(match.ts) * 1000) || 0,
    link: linkOf(match, id),
  };
}

// Slack's search reply: messages.matches, each with channel, username, text, ts and permalink.
// Any other shape is a failed load, not "All quiet".
function readMessages(reply) {
  const body = payloadOf(reply);
  const matches = body?.messages?.matches ?? (Array.isArray(body?.messages) ? body.messages : null);
  if (!Array.isArray(matches)) throw new Error("Slack sent an unexpected reply");
  return matches
    .filter(match => match && typeof match === "object" && match.ts)
    .map(messageOf)
    .sort((a, b) => b.at - a.at)
    .slice(0, KEEP);
}

const opener = (message, child) => (message.link ? Link(message.link, child) : child);
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// Who and where on one line, then the age.
const whoLine = (ctx, message) =>
  HStack(
    { spacing: 6, ...fullWidth },
    ui.text(message.from, fontSize.caption, "semibold", { privacy: true, layoutPriority: 1 }),
    ui.secondary(message.where, fontSize.caption, { privacy: true }),
    ui.tertiary(age(message.at, ctx.now), fontSize.caption, plain),
    ui.space(),
  );

const messageRow = (ctx, message, height, lines) =>
  opener(
    message,
    VStack(
      { align: "leading", spacing: 3, height, ...fullWidth },
      whoLine(ctx, message),
      ui.secondary(message.text, fontSize.caption, {
        privacy: true,
        lineLimit: lines,
        ...fullWidth,
      }),
    ),
  );

function messageList(ctx, room, count, lines) {
  const height = Math.floor(room / count);
  return VStack(
    { spacing: 0, ...fullWidth },
    ctx.state.messages.slice(0, count).map(message => messageRow(ctx, message, height, lines)),
  );
}

function tiles(messages) {
  const direct = messages.filter(message => message.direct).length;
  return HStack(
    { spacing: 8, ...fullWidth },
    [
      ["Mentions", messages.length - direct],
      ["DMs", direct],
    ].map(([word, count]) =>
      ui.panel(
        { spacing: 2 },
        ui.secondary(word),
        ui.text(count, fontSize.number, "bold", {
          color: ui.accent.text,
          contentTransition: "numericText",
        }),
      ),
    ),
  );
}

function renderEmpty(ctx) {
  let view = ["at", "Mentions", "One moment"];
  if (ctx.loadError) view = ["cloud-slash", "Not loaded", "Slack did not answer"];
  else if (ctx.state.loadedAt) view = ["check", "All quiet", "Nothing new for you"];
  return VStack({ ...ui.root, spacing: 0 }, ui.empty(...view));
}

function renderSmall(ctx) {
  const message = ctx.state.messages[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header("For you", { icon: "at" }),
    ui.gap(6),
    opener(
      message,
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(message.from, fontSize.body, "semibold", { privacy: true, ...fullWidth }),
        ui.secondary(message.where, fontSize.body, { privacy: true, ...fullWidth }),
      ),
    ),
    ui.space(4),
    ui.tertiary(`${age(message.at, ctx.now)} ago`, fontSize.caption, fullWidth),
  );
}

function renderMedium(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header("Mentions", { icon: "at", trailing: refreshButton() }),
    ui.gap(4),
    messageList(ctx, ctx.height - 40 - 44, 1, 3),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const count = extraLarge ? 5 : 4;
  return VStack(
    { ...ui.root, spacing: 0 },
    extraLarge ? [tiles(ctx.state.messages), ui.gap(16)] : null,
    ui.header("Mentions", { icon: "at", trailing: refreshButton() }),
    ui.gap(4),
    messageList(ctx, ctx.height - 40 - 44 - (extraLarge ? 96 : 0), count, extraLarge ? 3 : 2),
  );
}

widget = {
  layout: 2,
  initialState: { messages: [], loadedAt: 0 },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    ctx.state.messages = readMessages(
      await connector.call("slack_search_public_and_private", {
        query: QUERY,
        sort: "timestamp",
        sort_dir: "desc",
        limit: KEEP,
      }),
    );
    ctx.state.loadedAt = ctx.now;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    if (ctx.state.messages.length === 0) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular(ctx) {
      const first = ctx.state.messages[0];
      return VStack(
        { spacing: 0 },
        Icon("at", { font: 17, label: "Latest mention" }),
        Text(first ? age(first.at, ctx.now) : "-", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const state = ctx.state;
      const first = state.messages[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Mentions", { font: 15, weight: "semibold", lineLimit: 1 }),
        first
          ? Text(`${first.from}, ${first.where}`, { font: 15, lineLimit: 1, privacy: true })
          : Text(state.loadedAt ? "All quiet" : "Not loaded yet", { font: 15, lineLimit: 1 }),
        first ? Text(`${age(first.at, ctx.now)} ago`, { font: 15, lineLimit: 1 }) : null,
      );
    },
    inline(ctx) {
      const first = ctx.state.messages[0];
      if (!first) return Text("Mentions");
      return Text(`${first.from}, ${age(first.at, ctx.now)}`, {
        lineLimit: 1,
        minScale: 0.6,
        privacy: true,
      });
    },
  },
};
