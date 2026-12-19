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

// Waiting On Replies: mail you sent that nobody has answered, oldest first, with Snooze.

// The Gmail search for mail you sent. Add -to:@yourcompany.com to keep outside mail only.
const QUERY = "in:sent older_than:3d newer_than:30d";
const WAIT_DAYS = 3; // days with no answer before a mail shows
const SNOOZE_DAYS = 3; // how long Snooze hides a mail
const KEEP = 20; // threads read in each load
const REFRESH_MINUTES = 15;
const MAIL = "https://mail.google.com/";
const DAY = 86400000;

const ui = designSystem("orange");

const clean = value => (typeof value === "string" ? value.trim() : "");
const address = value => clean(value).replace(/^.*</, "").replace(/>.*$/, "").toLowerCase();
const mailLink = value =>
  typeof value === "string" && value.startsWith(MAIL) && !/[\s\\]/.test(value) ? value : "";
const days = count => `${count} ${count === 1 ? "day" : "days"}`;
const initial = name => ([...clean(name)][0] ?? "?").toUpperCase();

// A thread waits when its newest message is one you sent, over WAIT_DAYS ago.
function readThread(thread, now) {
  const messages = (Array.isArray(thread?.messages) ? thread.messages : []).filter(
    message => message && typeof message === "object",
  );
  const newest = messages.reduce(
    (last, message) =>
      (Date.parse(message.date) || 0) >= (Date.parse(last?.date) || 0) ? message : last,
    messages[0],
  );
  const at = Date.parse(newest?.date) || 0;
  const labels = Array.isArray(newest?.labelIds) ? newest.labelIds : [];
  if (!labels.includes("SENT") || !at || now - at < WAIT_DAYS * DAY) return null;
  // Who you wrote to: the first To address, named from the display names when there is one.
  const to = address((Array.isArray(newest.toRecipients) ? newest.toRecipients : [])[0]);
  const names = Array.isArray(newest.addressDisplayNames) ? newest.addressDisplayNames : [];
  const match = names.find(name => address(name?.emailAddress) === to);
  const who = clean(match?.displayName) || to.replace(/@.*/, "") || "Someone";
  return {
    id: String(thread.id),
    who: who.slice(0, 60),
    subject: (clean(newest.subject) || "(no subject)").slice(0, 160),
    at,
    url: mailLink(thread.viewUrl) || mailLink(newest.viewUrl),
  };
}

// Gmail answers {} when nothing matches. Any other shape throws, so a failed load never reads
// as "All answered".
function readThreads(reply, now) {
  const body = reply && typeof reply === "object" && "data" in reply ? reply.data : reply;
  if (body && typeof body === "object" && body.threads === undefined && !body.nextPageToken) {
    return [];
  }
  if (!Array.isArray(body?.threads)) throw new Error("Gmail sent an unexpected reply");
  return body.threads
    .filter(thread => thread?.id)
    .map(thread => readThread(thread, now))
    .filter(Boolean)
    .sort((a, b) => a.at - b.at)
    .slice(0, KEEP);
}

// Mails still waiting, snoozed ones left out, oldest first.
const waiting = ctx => ctx.state.items.filter(item => !(ctx.state.snoozed[item.id] > ctx.now));
const waited = (ctx, item) => Math.floor((ctx.now - item.at) / DAY);
const mails = count => `${count} ${count === 1 ? "mail" : "mails"}`;

const openThread = (item, child) => (item.url ? Link(item.url, child) : child);

// A 32 pt round target, so the small glyph is easy to tap.
const refreshButton = Button(
  { action: "refresh" },
  ZStack(
    { width: 32, height: 32 },
    Circle({ fill: palette.label, opacity: 0.06 }),
    Icon("arrow-clockwise", {
      font: fontSize.caption,
      weight: "semibold",
      color: palette.secondaryLabel,
      label: "Refresh",
    }),
  ),
);

const snoozeButton = item =>
  ui.quietButton("snooze", {
    icon: "moon",
    title: "Snooze",
    label: `Snooze ${days(SNOOZE_DAYS)}`,
    args: { id: item.id },
  });

// Large and up use a check toggle on each row, since a button on every row uses more memory
// than a widget gets.
const snoozeToggle = item =>
  Toggle(
    { isOn: false, style: "check", action: "snooze", args: { id: item.id } },
    ui.text("Snooze", fontSize.caption, "semibold"),
  );

const whoAndSubject = item =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.text(item.who, fontSize.caption, "semibold", { privacy: true }),
    ui.secondary(item.subject, fontSize.caption, { privacy: true }),
  );

function emptyState(ctx) {
  if (ctx.loadError && !ctx.state.loadedAt)
    return ui.empty("cloud-slash", "No mail now", "Gmail didn't answer");
  if (!ctx.state.loadedAt) return ui.empty("hourglass-medium", "Waiting on replies", "One moment");
  return ui.empty("check-circle", "All answered", `Nothing waits over ${days(WAIT_DAYS)}`);
}

// How long the mails have waited, in three bands.
function ages(ctx, list) {
  const bands = [
    ["3 to 7 days", item => waited(ctx, item) < 7],
    ["1 to 2 weeks", item => waited(ctx, item) >= 7 && waited(ctx, item) < 14],
    ["Over 2 weeks", item => waited(ctx, item) >= 14],
  ];
  return VStack(
    { spacing: 8, ...fullWidth },
    bands.map(([name, test]) => {
      const count = list.filter(test).length;
      return ui.barRow(name, mails(count), count / list.length);
    }),
  );
}

function renderSmall(ctx, list) {
  const item = list[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(`${list.length} waiting`, { icon: "hourglass-medium" }),
    ui.gap(8),
    openThread(
      item,
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(item.who, fontSize.body, "semibold", { privacy: true }),
        ui.text(days(waited(ctx, item)), 20, "bold", {
          color: ui.accent.text,
          accentable: true,
          ...plain,
        }),
      ),
    ),
    ui.space(8),
    snoozeButton(item),
  );
}

function renderMedium(ctx, list) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(`${list.length} waiting on replies`, {
      icon: "hourglass-medium",
      trailing: refreshButton,
    }),
    ui.gap(4),
    list
      .slice(0, 2)
      .map(item =>
        HStack(
          { spacing: 10, height: 42, ...fullWidth },
          openThread(
            item,
            HStack(
              { spacing: 10, ...fullWidth },
              ui.chip(`${waited(ctx, item)}d`, { width: 48 }),
              whoAndSubject(item),
            ),
          ),
          snoozeButton(item),
        ),
      ),
    ui.space(0),
  );
}

function renderLarge(ctx, list) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 70 - 12 - 28 - (extraLarge ? 120 + 12 : 0);
  let count = ui.rowsThatFit(room, 52, list.length);
  if (count < list.length) count = ui.rowsThatFit(room - 18, 52, list.length);
  const shown = list.slice(0, count);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      ui.hero("Waiting on replies", mails(list.length), `Oldest ${days(waited(ctx, list[0]))}`),
      refreshButton,
    ),
    ui.gap(12),
    extraLarge ? [ages(ctx, list), ui.gap(12)] : null,
    ui.header("Oldest first"),
    ui.gap(4),
    shown.map(item =>
      HStack(
        { spacing: 10, height: 52, ...fullWidth },
        openThread(
          item,
          HStack(
            { spacing: 10, ...fullWidth },
            ui.letter(initial(item.who), { label: item.who }),
            whoAndSubject(item),
          ),
        ),
        VStack(
          { align: "trailing", spacing: 4 },
          ui.text(days(waited(ctx, item)), fontSize.caption, "semibold", {
            color: ui.accent.text,
            ...plain,
          }),
          snoozeToggle(item),
        ),
      ),
    ),
    ui.space(0),
    list.length > shown.length
      ? ui.tertiary(`${list.length - shown.length} more`, fontSize.caption, fullWidth)
      : null,
  );
}

widget = {
  layout: 2,
  initialState: { items: [], snoozed: {}, loadedAt: 0 },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const reply = await connector.call("search_threads", {
      query: QUERY,
      view: "THREAD_VIEW_SUMMARY",
      pageSize: KEEP,
    });
    ctx.state.items = readThreads(reply, ctx.now);
    ctx.state.loadedAt = ctx.now;
    ctx.state.snoozed = Object.fromEntries(
      Object.entries(ctx.state.snoozed).filter(([, until]) => until > ctx.now),
    );
  },

  // Redraw as each snooze runs out.
  timeline(ctx) {
    return Object.values(ctx.state.snoozed)
      .filter(until => until > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 6)
      .map(until => ({ at: until + 1000, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    snooze(ctx, args) {
      const id = args?.id;
      if (!ctx.state.items.some(item => item.id === id)) return;
      ctx.state.snoozed[id] = ctx.now + SNOOZE_DAYS * DAY;
    },
  },

  render(ctx) {
    const list = waiting(ctx);
    if (list.length === 0) return VStack({ ...ui.root, spacing: 0 }, emptyState(ctx));
    if (ctx.family === "small") return renderSmall(ctx, list);
    if (ctx.family === "medium") return renderMedium(ctx, list);
    return renderLarge(ctx, list);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("hourglass-medium", { font: 15, label: "Waiting on replies" }),
        Text(ctx.state.loadedAt ? String(waiting(ctx).length) : "-", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular: ctx => {
      const list = waiting(ctx);
      let line = "Not loaded yet";
      if (ctx.state.loadedAt) line = list.length ? mails(list.length) : "All answered";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Waiting on replies", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1 }),
        list[0]
          ? Text(`${list[0].who}, ${days(waited(ctx, list[0]))}`, {
              font: 15,
              lineLimit: 1,
              privacy: true,
            })
          : null,
      );
    },
    inline: ctx => {
      const count = waiting(ctx).length;
      if (!ctx.state.loadedAt) return Text("Waiting on replies");
      return Text(count ? `${mails(count)} waiting on replies` : "All mail answered");
    },
  },
};
