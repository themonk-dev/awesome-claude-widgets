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

// PR Review Queue: open pull requests that wait for your review, with repo, author and age.

const USER = "octocat"; // your GitHub login; public repos only, so no key is needed
const TEAM = ""; // or a team as "org/team-slug" to list its review requests instead
const LATE_DAYS = 2; // from this many days of waiting, a PR's age turns to the accent

const ui = designSystem("orange");

const REQUESTED = TEAM ? `team-review-requested:${TEAM}` : `review-requested:${USER}`;
const API =
  `https://api.github.com/search/issues?q=is:pr+is:open+archived:false+${REQUESTED}` +
  "&sort=created&order=asc&per_page=20";
const QUEUE = "https://github.com/pulls/review-requested";
const MINUTE = 60000;
const ORDERS = [
  ["oldest", "Oldest"],
  ["newest", "Newest"],
];

const count = (n, word) => `${n} ${n === 1 ? word : `${word}s`}`;
const minutesWaiting = (ctx, pr) => Math.max(0, Math.floor((ctx.now - pr.at) / MINUTE));
const isLate = (ctx, pr) => minutesWaiting(ctx, pr) >= LATE_DAYS * 1440;

// The age in a few letters ("3d") or in words ("3 days").
function age(ctx, pr, long) {
  const minutes = minutesWaiting(ctx, pr);
  const [value, letter, word] =
    minutes < 60
      ? [minutes, "m", "minute"]
      : minutes < 1440
        ? [Math.floor(minutes / 60), "h", "hour"]
        : minutes < 20160
          ? [Math.floor(minutes / 1440), "d", "day"]
          : [Math.floor(minutes / 10080), "w", "week"];
  return long ? count(value, word) : `${value}${letter}`;
}

const sorted = state =>
  [...(state.prs ?? [])].sort((a, b) => (state.order === "newest" ? b.at - a.at : a.at - b.at));
const oldest = state =>
  (state.prs ?? []).reduce((found, pr) => (!found || pr.at < found.at ? pr : found), null);

const ageText = (ctx, pr, long, size) =>
  ui.text(age(ctx, pr, long), size, isLate(ctx, pr) ? "bold" : "regular", {
    color: isLate(ctx, pr) ? ui.accent.text : palette.tertiaryLabel,
    ...plain,
  });

function statusLine(ctx) {
  const state = ctx.state;
  const first = oldest(state);
  if (!state.at) return ctx.loadError ? "Not loaded yet" : "One moment";
  return first ? `Oldest ${age(ctx, first, true)}` : "Nothing waiting";
}

const summary = (ctx, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("To review"),
    ui.text(ctx.state.at ? count(ctx.state.total, "PR") : "-", size, "bold", {
      contentTransition: "numericText",
      accentable: true,
    }),
    ui.secondary(statusLine(ctx)),
  );

// A row: title over repo and author, the age at the end. The whole row opens the PR.
const prRow = (ctx, pr, height) =>
  Link(
    pr.url,
    HStack(
      { spacing: 12, height, ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(pr.title, fontSize.body, "semibold", fullWidth),
        ui.secondary(
          `${pr.repo}, ${pr.author}${pr.draft ? ", draft" : ""}`,
          fontSize.caption,
          fullWidth,
        ),
      ),
      ageText(ctx, pr, false, fontSize.body),
    ),
  );

function nothing(ctx) {
  if (ctx.state.at) return ui.empty("check-circle", "Nothing to review", "New requests show here");
  return ui.empty(
    "git-pull-request",
    ctx.loadError ? "Not loaded" : "Loading",
    ctx.loadError ? "Try again soon" : "One moment",
  );
}

// The repos with the most PRs waiting.
function byRepo(ctx) {
  const all = ctx.state.prs ?? [];
  const perRepo = {};
  for (const pr of all) perRepo[pr.repo] = (perRepo[pr.repo] ?? 0) + 1;
  const top = Object.entries(perRepo)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3);
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("By repo", fontSize.title, "semibold", fullWidth),
    top.map(([repo, n]) => ui.barRow(repo, count(n, "PR"), n / all.length)),
  );
}

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function renderSmall(ctx, list) {
  if (list.length === 0)
    return VStack(
      { ...ui.root, align: "leading", spacing: 0 },
      summary(ctx, fontSize.hero),
      ui.space(),
    );
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(count(ctx.state.total, "PR"), { icon: "git-pull-request" }),
    ui.gap(6),
    List(
      { id: "prs", spacing: 0 },
      list.map(pr =>
        Link(
          pr.url,
          VStack(
            { align: "leading", spacing: 4, height: ctx.height - 64, ...fullWidth },
            ui.text(pr.title, fontSize.caption, "semibold", { lineLimit: 4, ...fullWidth }),
            ui.space(4),
            ageText(ctx, pr, true, fontSize.body),
          ),
        ),
      ),
    ),
  );
}

function renderMedium(ctx, list) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, height: 40, ...fullWidth },
      ui.header(`${count(ctx.state.total, "PR")} to review`, { icon: "git-pull-request" }),
      refreshButton(),
    ),
    list.length > 0
      ? List(
          { id: "prs", spacing: 0 },
          list.map(pr => prRow(ctx, pr, Math.floor((ctx.height - 80) / 2))),
        )
      : nothing(ctx),
  );
}

function renderLarge(ctx, list) {
  const extraLarge = ctx.family === "extraLarge" && list.length > 0;
  const room = ctx.height - 40 - 80 - 12 - (extraLarge ? 156 : 0);
  const rows = Math.max(1, ui.rowsThatFit(room, 52, 6));
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      summary(ctx, fontSize.number),
      VStack(
        { align: "trailing", spacing: 8 },
        refreshButton(),
        ui.tabs(ORDERS, ctx.state.order, "sort"),
      ),
    ),
    ui.gap(12),
    extraLarge ? [byRepo(ctx), ui.gap(16)] : null,
    list.length > 0
      ? List(
          { id: "prs", spacing: 0 },
          list.map(pr => prRow(ctx, pr, Math.floor(room / rows))),
        )
      : nothing(ctx),
  );
}

widget = {
  layout: 2,
  initialState: { prs: [], total: 0, at: 0, order: "oldest" },
  refreshMinutes: 30,

  async load(ctx) {
    const response = await fetch(API, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(`Review requests: HTTP ${response.status}`);
    const json = await response.json();
    if (!Array.isArray(json?.items)) throw new Error("No list of pull requests in the reply");
    ctx.state.prs = json.items
      .filter(item => item?.title)
      .map(item => ({
        repo:
          String(item.repository_url ?? "")
            .replace(/^https:\/\/api\.github\.com\/repos\//, "")
            .slice(0, 80) || "repo",
        title: String(item.title).slice(0, 200),
        author: String(item.user?.login ?? "someone").slice(0, 40),
        at: Date.parse(item.created_at) || ctx.now,
        draft: Boolean(item.draft),
        url: /^https:\/\/github\.com\//.test(item.html_url ?? "") ? item.html_url : QUEUE,
      }));
    ctx.state.total = Math.max(ctx.state.prs.length, Number(json.total_count) || 0);
    ctx.state.at = ctx.now;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    sort(ctx, args) {
      ctx.state.order = args?.value === "newest" ? "newest" : "oldest";
    },
  },

  render(ctx) {
    const list = sorted(ctx.state);
    if (ctx.family === "small") return renderSmall(ctx, list);
    if (ctx.family === "medium") return renderMedium(ctx, list);
    return renderLarge(ctx, list);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("git-pull-request", { font: 17, label: "Pull requests to review" }),
        Text(ctx.state.at ? String(ctx.state.total) : "-", {
          font: 20,
          weight: "semibold",
          lineLimit: 1,
        }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("git-pull-request", { font: 14 }),
          Text("Reviews", { font: 15, weight: "semibold" }),
        ),
        Text(ctx.state.at ? `${count(ctx.state.total, "PR")} waiting` : "Not loaded yet", {
          font: 15,
          lineLimit: 1,
        }),
        Text(statusLine(ctx), { font: 15, lineLimit: 1, minScale: 0.6 }),
      ),
    inline: ctx => Text(ctx.state.at ? `${count(ctx.state.total, "PR")} to review` : "PR reviews"),
  },
};
