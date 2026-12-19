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

// Repo Pulse: stars, open issues and the last commit of two GitHub repos.

const REPOS = ["nodejs/node", "denoland/deno"]; // two public repos, as owner/name

const ui = designSystem("blue");

const API = "https://api.github.com/repos/";
const GITHUB_PAGE = /^https:\/\/github\.com\//;

const shortName = repo => repo.split("/")[1];
const compact = (ctx, n) =>
  (n ?? 0).toLocaleString(ctx.locale, { notation: "compact", maximumFractionDigits: 1 });
const whole = (ctx, n) => (n ?? 0).toLocaleString(ctx.locale);

function ago(ctx, iso) {
  const minutes = Math.max(0, Math.round((ctx.now - Date.parse(iso)) / 60000));
  if (Number.isNaN(minutes)) return "-";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / 1440);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

async function getJson(url, what) {
  const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error(`${what}: HTTP ${response.status}`);
  return response.json();
}

async function loadRepo(repo) {
  const [info, commits] = await Promise.all([
    getJson(API + repo, repo),
    getJson(`${API + repo}/commits?per_page=1`, `${repo} commits`),
  ]);
  if (typeof info?.stargazers_count !== "number")
    throw new Error(`No repo in the reply for ${repo}`);
  const last = Array.isArray(commits) ? commits[0] : null;
  const home = GITHUB_PAGE.test(info.html_url ?? "") ? info.html_url : `https://github.com/${repo}`;
  return {
    stars: info.stargazers_count,
    issues: info.open_issues_count ?? 0,
    forks: info.forks_count ?? 0,
    about: String(info.description ?? "").slice(0, 200),
    url: home,
    commit: last
      ? {
          message: String(last.commit?.message ?? "")
            .split("\n")[0]
            .slice(0, 120),
          at: last.commit?.committer?.date ?? last.commit?.author?.date ?? null,
          by: String(last.author?.login ?? last.commit?.author?.name ?? "someone").slice(0, 40),
          url: GITHUB_PAGE.test(last.html_url ?? "") ? last.html_url : `${home}/commits`,
        }
      : null,
  };
}

const shown = ctx => {
  const repo = REPOS[ctx.state.show] ?? REPOS[0];
  return { repo, data: ctx.state.data[repo] };
};

const repoTabs = ctx =>
  ui.tabs(
    REPOS.map((repo, index) => [index, shortName(repo)]),
    ctx.state.show,
    "show",
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
const star = size => ui.icon("star", size, "Stars");

const topBar = ctx =>
  HStack({ spacing: 8, ...fullWidth }, repoTabs(ctx), ui.space(), refreshButton());

const waiting = (ctx, repo) =>
  VStack(
    { align: "leading", spacing: 4, ...stretch, frameAlign: "bottomLeading" },
    ui.text(shortName(repo), fontSize.title, "semibold"),
    ui.secondary(ctx.loadError ? "Not loaded yet" : "Loading the repo"),
  );

const tile = (name, value, url) =>
  Link(
    url,
    ui.panel({}, ui.secondary(name), ui.text(value, fontSize.number, "bold", { minScale: 0.7 })),
  );

const commitBlock = commit =>
  commit
    ? Link(
        commit.url,
        VStack(
          { align: "leading", spacing: 4, ...fullWidth },
          ui.text(commit.message, fontSize.body, "semibold", { lineLimit: 2, ...fullWidth }),
          ui.secondary(`by ${commit.by}`, fontSize.caption),
        ),
      )
    : ui.secondary("No commits yet", fontSize.body, fullWidth);

const bothRepos = ctx => {
  const max = Math.max(1, ...REPOS.map(repo => ctx.state.data[repo]?.stars ?? 0));
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Stars of both", fontSize.title, "semibold", fullWidth),
    REPOS.map(repo => {
      const stars = ctx.state.data[repo]?.stars ?? 0;
      return ui.barRow(shortName(repo), compact(ctx, stars), stars / max);
    }),
  );
};

function renderSmall(ctx, repo, data) {
  const other = 1 - ctx.state.show;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(shortName(repo), fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
      Button(
        { action: "show", args: { value: other } },
        Icon("arrows-left-right", {
          font: fontSize.body,
          weight: "semibold",
          label: `Show ${shortName(REPOS[other])}`,
          width: 32,
          height: 32,
          border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
          clip: "circle",
        }),
      ),
    ),
    data
      ? Link(
          data.url,
          VStack(
            { align: "leading", spacing: 4, ...stretch, frameAlign: "bottomLeading" },
            HStack(
              { spacing: 6 },
              star(fontSize.title),
              ui.text(compact(ctx, data.stars), fontSize.number, "bold", { accentable: true }),
            ),
            ui.secondary(`${compact(ctx, data.issues)} issues`, fontSize.caption),
            ui.secondary(
              data.commit?.at ? `Commit ${ago(ctx, data.commit.at)}` : "No commits",
              fontSize.caption,
            ),
          ),
        )
      : waiting(ctx, repo),
  );
}

function renderMedium(ctx, data) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    topBar(ctx),
    ui.space(4),
    Link(
      data.url,
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        HStack(
          { spacing: 8, ...fullWidth },
          star(fontSize.number),
          ui.text(compact(ctx, data.stars), fontSize.hero, "bold", { accentable: true }),
          ui.secondary("stars"),
        ),
        HStack(
          { spacing: 16, ...fullWidth },
          ui.secondary(`${compact(ctx, data.issues)} open issues`),
          ui.secondary(data.commit?.at ? `Commit ${ago(ctx, data.commit.at)}` : "No commits"),
        ),
      ),
    ),
  );
}

function renderLarge(ctx, data) {
  const extraLarge = ctx.family === "extraLarge";
  const commit = data.commit;
  return VStack(
    { ...ui.root, spacing: 0 },
    topBar(ctx),
    ui.gap(12),
    Link(
      data.url,
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary("Stars"),
        HStack(
          { spacing: 8, ...fullWidth },
          star(fontSize.number),
          ui.text(whole(ctx, data.stars), 48, "bold", { minScale: 0.6, accentable: true }),
        ),
      ),
    ),
    ui.gap(16),
    HStack(
      { spacing: 8, ...fullWidth },
      tile("Open issues", compact(ctx, data.issues), `${data.url}/issues`),
      tile("Last commit", commit?.at ? ago(ctx, commit.at) : "-", commit?.url ?? data.url),
    ),
    ui.gap(16),
    commitBlock(commit),
    extraLarge
      ? [
          ui.gap(16),
          data.about
            ? [ui.secondary(data.about, fontSize.body, { lineLimit: 2, ...fullWidth }), ui.gap(16)]
            : null,
          bothRepos(ctx),
        ]
      : null,
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { show: 0, data: {} },
  refreshMinutes: 30,

  async load(ctx) {
    const loaded = await Promise.all(REPOS.map(async repo => [repo, await loadRepo(repo)]));
    ctx.state.data = Object.fromEntries(loaded);
  },

  actions: {
    show(ctx, args) {
      if (args?.value === 0 || args?.value === 1) ctx.state.show = args.value;
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const { repo, data } = shown(ctx);
    if (ctx.family === "small") return renderSmall(ctx, repo, data);
    if (!data)
      return VStack({ ...ui.root, align: "leading", spacing: 0 }, topBar(ctx), waiting(ctx, repo));
    if (ctx.family === "medium") return renderMedium(ctx, data);
    return renderLarge(ctx, data);
  },

  lockScreen: {
    circular: ctx => {
      const { data } = shown(ctx);
      return VStack(
        { spacing: 0 },
        Icon("star", { font: 17, style: "fill", label: "Stars" }),
        Text(data ? compact(ctx, data.stars) : "-", { font: 13, weight: "semibold", lineLimit: 1 }),
      );
    },
    rectangular: ctx => {
      const { repo, data } = shown(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("star", { font: 14, style: "fill" }),
          Text(shortName(repo), { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(data ? `${compact(ctx, data.stars)} stars` : "Not loaded yet", {
          font: 15,
          lineLimit: 1,
        }),
        Text(data ? `${compact(ctx, data.issues)} open issues` : "GitHub repo", {
          font: 15,
          lineLimit: 1,
        }),
      );
    },
    inline: ctx => {
      const { repo, data } = shown(ctx);
      return Text(
        data ? `${shortName(repo)} ${compact(ctx, data.stars)} stars` : `${shortName(repo)} stars`,
      );
    },
  },
};
