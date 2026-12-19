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

// Newsletter Inbox: how many newsletters wait unread in Gmail, and the newest subjects. A tap on a
// subject opens it in Gmail; Mark all read takes the unread mark off the loaded ones.

// The Gmail search for your newsletters. A label works best; senders work too, as
// "from:(a@example.com OR b@example.com) is:unread".
const QUERY = "label:newsletters is:unread";
const MAX = 8; // threads one load reads
const REFRESH_MINUTES = 15;
const CONFIRM_FOR = 20000; // how long "Tap again" waits when Gmail asks to confirm
const MINUTE = 60000;
const DAY = 1440 * MINUTE;
const MAIL_LINK = /^https:\/\/mail\.google\.com\//;

const ui = designSystem("purple");

const textOf = value => (typeof value === "string" ? value.trim() : "");
const payloadOf = reply =>
  reply && typeof reply === "object" && "data" in reply ? reply.data : reply;
const initial = name => ([...name][0] ?? "?").toUpperCase();

function age(ms, now) {
  if (!ms) return "";
  const minutes = Math.max(1, Math.floor((now - ms) / MINUTE));
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

// One thread to an issue: the newest message's sender name, subject, time and Gmail link.
function issueOf(thread) {
  const messages = (Array.isArray(thread.messages) ? thread.messages : []).filter(Boolean);
  const newest = messages.reduce(
    (best, message) =>
      (Date.parse(message.date) || 0) >= (Date.parse(best.date) || 0) ? message : best,
    messages[0] ?? {},
  );
  const sender = textOf(newest.sender);
  const address = (sender.match(/<([^>]+)>/)?.[1] ?? sender).toLowerCase();
  const named = (newest.addressDisplayNames ?? []).find(
    entry => textOf(entry?.emailAddress).toLowerCase() === address,
  );
  const from =
    textOf(named?.displayName) ||
    sender
      .replace(/\s*<.*$/, "")
      .replace(/"/g, "")
      .trim() ||
    address.split("@")[0] ||
    "Unknown sender";
  return {
    id: String(thread.id),
    from: from.slice(0, 80),
    subject: (textOf(newest.subject) || "(no subject)").slice(0, 200),
    at: Date.parse(newest.date) || 0,
    link: [thread.viewUrl, newest.viewUrl].find(url => MAIL_LINK.test(url ?? "")) ?? "",
  };
}

// Gmail answers {} when nothing matches. Any other shape is a failed load, not "All read".
function readIssues(reply) {
  const body = payloadOf(reply);
  if (body && typeof body === "object" && body.threads === undefined && !body.nextPageToken) {
    return { issues: [], total: 0, more: false };
  }
  if (!Array.isArray(body?.threads)) throw new Error("search_threads gave an unexpected reply");
  const all = body.threads
    .filter(thread => thread?.id)
    .map(issueOf)
    .sort((a, b) => b.at - a.at);
  const issues = all.slice(0, MAX);
  const estimate = Math.round(Number(body.resultCountEstimate)) || 0;
  return {
    issues,
    total: Math.max(issues.length, estimate),
    more: Boolean(body.nextPageToken) || all.length > MAX || estimate > issues.length,
  };
}

const countText = state =>
  state.more && state.total <= state.issues.length ? `${state.total}+` : String(state.total);
const isArmed = ctx => Boolean(ctx.state.armed) && ctx.state.armed.until > ctx.now;
const opener = (issue, child) => (issue.link ? Link(issue.link, child) : child);
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const markAllButton = ctx =>
  ui.quietButton("markAll", {
    icon: isArmed(ctx) ? "arrow-clockwise" : "envelope-open",
    title: isArmed(ctx) ? "Tap again" : `Mark all ${ctx.state.issues.length} read`,
  });

// The sender's initial, the subject on up to two lines, and its age.
const issueRow = (ctx, issue, height) =>
  opener(
    issue,
    HStack(
      { spacing: 10, height, ...fullWidth },
      ui.letter(initial(issue.from), { label: issue.from }),
      ui.text(issue.subject, fontSize.caption, "semibold", {
        lineLimit: 2,
        privacy: true,
        ...fullWidth,
      }),
      ui.tertiary(age(issue.at, ctx.now), fontSize.caption, plain),
    ),
  );

function issueList(ctx, room, count) {
  const height = Math.floor(room / count);
  return VStack(
    { spacing: 0, ...fullWidth },
    ctx.state.issues.slice(0, count).map(issue => issueRow(ctx, issue, height)),
  );
}

// Unread by day: today, yesterday and earlier.
function byDay(ctx) {
  const key = ms => new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(ms);
  const today = key(ctx.now);
  const yesterday = key(ctx.now - DAY);
  const issues = ctx.state.issues;
  const groups = [
    ["Today", issue => key(issue.at) === today],
    ["Yesterday", issue => key(issue.at) === yesterday],
    ["Earlier", issue => ![today, yesterday].includes(key(issue.at))],
  ];
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text("Unread by day", fontSize.title, "semibold", fullWidth),
    groups.map(([name, test]) => {
      const count = issues.filter(test).length;
      return ui.barRow(name, `${count} ${count === 1 ? "issue" : "issues"}`, count / issues.length);
    }),
  );
}

const unreadHero = state =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("Newsletters"),
    ui.text(`${countText(state)} unread`, fontSize.number, "bold", {
      contentTransition: "numericText",
      color: ui.accent.text,
      accentable: true,
      minScale: 0.8,
    }),
  );

function renderEmpty(ctx) {
  const state = ctx.state;
  let view = ["newspaper", "Newsletters", "One moment"];
  if (ctx.loadError) view = ["cloud-slash", "No mail now", "Gmail did not answer"];
  else if (state.loadedAt)
    view = state.more
      ? ["tray", "Marked read", "More wait"]
      : ["check", "All read", "No unread issues"];
  return VStack({ ...ui.root, spacing: 0 }, ui.empty(...view));
}

function renderSmall(ctx) {
  const issue = ctx.state.issues[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(`${countText(ctx.state)} unread`, { icon: "newspaper" }),
    ui.gap(6),
    opener(
      issue,
      ui.text(issue.subject, fontSize.body, "semibold", {
        lineLimit: 3,
        privacy: true,
        ...fullWidth,
      }),
    ),
    ui.space(4),
    HStack(
      { spacing: 6, ...fullWidth },
      ui.secondary(issue.from, fontSize.caption, { privacy: true }),
      ui.tertiary(age(issue.at, ctx.now), fontSize.caption, plain),
      ui.space(),
    ),
  );
}

function renderMedium(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(`${countText(ctx.state)} unread`, {
      icon: "newspaper",
      trailing: markAllButton(ctx),
    }),
    ui.gap(4),
    issueList(ctx, ctx.height - 40 - 36, 2),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const shown = extraLarge ? 5 : 4;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 8, align: "top", ...fullWidth }, unreadHero(ctx.state), refreshButton()),
    ui.gap(8),
    HStack({ ...fullWidth }, markAllButton(ctx), ui.space()),
    ui.gap(12),
    extraLarge ? [byDay(ctx), ui.gap(12)] : null,
    ui.header("Newest first"),
    issueList(ctx, extraLarge ? shown * 52 : ctx.height - 40 - 76 - 52 - 20, shown),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { issues: [], total: 0, more: false, loadedAt: 0, armed: null },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    const { issues, total, more } = readIssues(
      await connector.call("search_threads", {
        query: QUERY,
        view: "THREAD_VIEW_SUMMARY",
        pageSize: MAX,
      }),
    );
    Object.assign(ctx.state, { issues, total, more, loadedAt: ctx.now });
  },

  // Put the button back once a "Tap again" runs out.
  timeline(ctx) {
    const armed = ctx.state.armed;
    return armed && armed.until > ctx.now ? [{ at: armed.until, state: { armed: null } }] : [];
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    // Mark read takes the UNREAD label off each issue shown. If Gmail wants a second tap, a call
    // throws with confirm set and the button reads "Tap again".
    async markAll(ctx) {
      const state = ctx.state;
      let marked = 0;
      for (const issue of state.issues.slice()) {
        try {
          await connector.call("unlabel_thread", { threadId: issue.id, labelIds: ["UNREAD"] });
        } catch (error) {
          if (error?.confirm) {
            state.armed = { until: ctx.now + CONFIRM_FOR };
            return;
          }
          if (marked === 0) throw error;
          break;
        }
        state.issues = state.issues.filter(other => other.id !== issue.id);
        state.total = Math.max(0, state.total - 1);
        marked += 1;
      }
      state.armed = null;
    },
  },

  render(ctx) {
    if (ctx.state.issues.length === 0) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("newspaper", { font: 17, label: "Unread newsletters" }),
        Text(ctx.state.loadedAt ? countText(ctx.state) : "-", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular(ctx) {
      const state = ctx.state;
      const first = state.issues[0];
      let line = "Not loaded yet";
      if (state.loadedAt) line = state.total ? `${countText(state)} unread` : "All read";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Newsletters", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(line, { font: 15, lineLimit: 1, minScale: 0.6 }),
        first ? Text(first.subject, { font: 15, lineLimit: 1, privacy: true }) : null,
      );
    },
    inline(ctx) {
      const state = ctx.state;
      if (!state.loadedAt) return Text("Newsletters");
      return Text(state.total ? `${countText(state)} unread newsletters` : "Newsletters all read", {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
