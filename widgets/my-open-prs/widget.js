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

// My Open PRs: your open pull requests on GitHub, each with its check status and review state.

// Which pull requests. author:@me is yours; add org:your-org or repo:owner/name to narrow it.
const QUERY = "is:pr is:open archived:false author:@me";
const KEEP = 20; // pull requests one load reads

const ui = designSystem("red");

const CHECKS = {
  fail: ["x", "Checks failing"],
  run: ["circle-dashed", "Checks running"],
  pass: ["check", "Checks pass"],
  none: ["minus", "No checks"],
};
const REVIEWS = {
  approved: "Approved",
  changes: "Changes asked",
  waiting: "Review needed",
  draft: "Draft",
};
const PR_URL = /^https:\/\/github\.com\/([^/\s]+\/[^/\s]+)\/pull\/(\d+)$/;

const count = (n, word) => `${n} ${String(n) === "1" ? word : `${word}s`}`;

// A connector answers { text, data }. Some wrap their JSON as { result: "..." }.
function resultData(reply) {
  const parse = value => {
    try {
      return typeof value === "string" ? JSON.parse(value) : value;
    } catch {
      return null;
    }
  };
  let data = reply?.data ?? parse(reply?.text);
  if (data && Object.keys(data).length === 1 && typeof data.result === "string") {
    data = parse(data.result);
  }
  return data ?? null;
}

// One search, GitHub's { total_count, items }. Any other shape fails the load.
async function search(extra, fields) {
  const reply = await connector.call("search_pull_requests", {
    query: QUERY + extra,
    sort: "updated",
    order: "desc",
    perPage: KEEP,
    fields,
  });
  const data = resultData(reply);
  if (data === null && !reply?.text) return [];
  const items = Array.isArray(data) ? data : data?.items;
  if (!Array.isArray(items)) throw new Error("search_pull_requests gave another shape");
  return items.filter(item => item && typeof item === "object");
}

const urlOf = item => (PR_URL.test(item.html_url ?? "") ? item.html_url : "");
const urls = items => new Set(items.map(urlOf).filter(Boolean));

const failing = prs => prs.filter(pr => pr.check === "fail").length;

// The check badge: in the accent when failing, grey otherwise. A failing one opens the checks.
function checkMark(pr) {
  const [icon, label] = CHECKS[pr.check];
  const badge = ui.badge(icon, label, { done: pr.check !== "fail" });
  return pr.check === "fail" ? Link(`${pr.url}/checks`, badge) : badge;
}

const stateLine = pr =>
  [`#${pr.number}`, pr.check === "fail" ? "Failing" : null, REVIEWS[pr.review]]
    .filter(Boolean)
    .join(", ");

const prRow = (pr, height) =>
  HStack(
    { spacing: 10, height, ...fullWidth },
    checkMark(pr),
    Link(
      pr.url,
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(pr.title, fontSize.body, "semibold", { lineLimit: 2, ...fullWidth }),
        ui.secondary(`${pr.repo}, ${stateLine(pr)}`, fontSize.caption, fullWidth),
      ),
    ),
  );

const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function emptyState(ctx, small) {
  const [icon, title, note] = ctx.loadError
    ? ["cloud-slash", "Not loaded", "Try again soon"]
    : !ctx.state.at
      ? ["git-pull-request", "Open PRs", "One moment"]
      : ["check-circle", "No open PRs", "All merged or closed"];
  return ZStack(
    { align: "topTrailing", ...stretch },
    ui.empty(icon, title, note),
    small ? null : refreshButton(),
  );
}

function renderSmall(ctx, prs, total) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(count(total, "open PR"), { icon: "git-pull-request" }),
    ui.gap(6),
    List(
      { id: "prs", spacing: 0 },
      prs.map(pr =>
        Link(
          pr.url,
          VStack(
            { align: "leading", spacing: 4, height: ctx.height - 64, ...fullWidth },
            ui.text(pr.title, fontSize.caption, "semibold", { lineLimit: 3, ...fullWidth }),
            ui.space(4),
            ui.text(
              CHECKS[pr.check][1],
              fontSize.caption,
              pr.check === "fail" ? "semibold" : "regular",
              {
                color: pr.check === "fail" ? ui.accent.text : palette.secondaryLabel,
              },
            ),
            ui.secondary(REVIEWS[pr.review], fontSize.caption),
          ),
        ),
      ),
    ),
  );
}

function renderList(ctx, prs, total) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 80 - (extraLarge ? 92 : 0);
  const rows = Math.max(1, ui.rowsThatFit(room, ctx.family === "medium" ? 40 : 56, 6));
  const totals = HStack(
    { spacing: 8, ...fullWidth },
    [
      ["Failing", "fail"],
      ["Running", "run"],
      ["Passing", "pass"],
    ].map(([name, check]) => {
      const value = prs.filter(pr => pr.check === check).length;
      return ui.panel(
        {},
        ui.secondary(name),
        ui.text(value, fontSize.number, "bold", {
          color: check === "fail" && value > 0 ? ui.accent.text : palette.label,
        }),
      );
    }),
  );
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, height: 40, ...fullWidth },
      ui.header(count(total, "open PR"), {
        icon: "git-pull-request",
        trailing: failing(prs) > 0 ? ui.chip(`${failing(prs)} failing`) : null,
      }),
      refreshButton(),
    ),
    extraLarge ? [totals, ui.gap(16)] : null,
    List(
      { id: "prs", spacing: 0 },
      prs.map(pr => prRow(pr, Math.floor(room / rows))),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { prs: [], more: false, at: 0 },
  refreshMinutes: 30,

  // Six searches at once: the open PRs, then which of them have failing, running or passing
  // checks, and which are approved or have changes asked.
  async load(ctx) {
    const [all, fail, run, pass, approved, changes] = await Promise.all([
      search("", ["number", "title", "html_url", "draft", "updated_at"]),
      search(" status:failure", ["html_url"]),
      search(" status:pending", ["html_url"]),
      search(" status:success", ["html_url"]),
      search(" review:approved", ["html_url"]),
      search(" review:changes_requested", ["html_url"]),
    ]);
    const [failed, running, passed, ok, asked] = [fail, run, pass, approved, changes].map(urls);
    ctx.state.prs = all
      .map(item => {
        const url = urlOf(item);
        const [, repo = "", number = ""] = url.match(PR_URL) ?? [];
        return {
          url,
          repo: repo.slice(0, 60),
          number,
          title: (String(item.title ?? "").trim() || "Untitled").slice(0, 200),
          updated: Date.parse(item.updated_at) || 0,
          check: failed.has(url)
            ? "fail"
            : running.has(url)
              ? "run"
              : passed.has(url)
                ? "pass"
                : "none",
          review: item.draft
            ? "draft"
            : asked.has(url)
              ? "changes"
              : ok.has(url)
                ? "approved"
                : "waiting",
        };
      })
      .filter(pr => pr.url)
      .sort(
        (a, b) =>
          (a.check === "fail" ? 0 : 1) - (b.check === "fail" ? 0 : 1) || b.updated - a.updated,
      )
      .slice(0, KEEP);
    ctx.state.more = all.length >= KEEP;
    ctx.state.at = ctx.now;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const prs = ctx.state.prs ?? [];
    const total = `${prs.length}${ctx.state.more ? "+" : ""}`;
    const small = ctx.family === "small";
    if (prs.length === 0) return VStack({ ...ui.root, spacing: 0 }, emptyState(ctx, small));
    if (small) return renderSmall(ctx, prs, total);
    return renderList(ctx, prs, total);
  },

  lockScreen: {
    circular: ctx => {
      const prs = ctx.state.prs ?? [];
      const bad = failing(prs);
      return VStack(
        { spacing: 0 },
        Icon(bad ? "x-circle" : "git-pull-request", {
          font: 17,
          label: bad ? "Failing PRs" : "Open PRs",
        }),
        Text(ctx.state.at ? String(bad || prs.length) : "-", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
        }),
      );
    },
    rectangular: ctx => {
      const prs = ctx.state.prs ?? [];
      const bad = failing(prs);
      const loaded = Boolean(ctx.state.at);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Open PRs", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(loaded ? count(prs.length, "open PR") : "Not loaded yet", { font: 15, lineLimit: 1 }),
        Text(loaded ? (bad ? count(bad, "failing check") : "No failing checks") : " ", {
          font: 15,
          lineLimit: 1,
        }),
      );
    },
    inline: ctx => {
      const prs = ctx.state.prs ?? [];
      const bad = failing(prs);
      if (!ctx.state.at) return Text("Open PRs");
      return Text(`${count(prs.length, "PR")}, ${bad ? `${bad} failing` : "all green"}`);
    },
  },
};
