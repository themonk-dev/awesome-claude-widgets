// Stands in for the iPhone during the check: fetch, location, connector, claude and storage all
// answer from the widget's sample.json, and nothing reaches the network. Each sample state starts
// with a fresh host, so taps in one state don't leak into the next.

// A reply key is a full https URL, or a URL prefix ending in "*".
function findReply(replies, url) {
  if (Object.hasOwn(replies, url)) return replies[url];
  const key = Object.keys(replies).find(
    pattern => pattern.endsWith("*") && url.startsWith(pattern.slice(0, -1)),
  );
  if (key === undefined) throw new Error(`sample.json has no reply for ${url}`);
  return replies[key];
}

const response = body => {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return {
    status: 200,
    ok: true,
    headers: { get: () => null },
    text: async () => text,
    json: async () => JSON.parse(text),
  };
};

export function makeHost(sample, manifest) {
  const hosts = new Set(manifest.hosts);
  const tools = new Set(manifest.connector?.tools ?? []);
  const answers = sample.ask ?? [];
  let asked = 0;
  const stored = new Map(sample.data === undefined ? [] : [["data", structuredClone(sample.data)]]);

  return {
    async fetch(url) {
      const { protocol, hostname } = new URL(String(url));
      if (protocol !== "https:") throw new Error(`fetch must use https: ${url}`);
      if (!hosts.has(hostname))
        throw new Error(`fetch to ${hostname}, which widget.json doesn't list`);
      return response(findReply(sample.replies ?? {}, String(url)));
    },
    location: {
      async current() {
        if (manifest.location !== true)
          throw new Error("location used, but widget.json says false");
        if (!sample.location) throw new Error("sample.json has no location");
        return structuredClone(sample.location);
      },
    },
    connector: {
      async call(tool, input = {}) {
        if (!tools.has(tool)) throw new Error(`connector tool ${tool} isn't in widget.json`);
        const replies = sample.connector ?? {};
        const key = `${tool} ${JSON.stringify(input)}`;
        const reply = Object.hasOwn(replies, key) ? replies[key] : replies[tool];
        if (reply === undefined) throw new Error(`sample.json has no connector reply for ${tool}`);
        return structuredClone(reply);
      },
    },
    claude: {
      async ask() {
        if (answers.length === 0) throw new Error("sample.json has no ask answers");
        return answers[asked++ % answers.length];
      },
    },
    storage: {
      get: (key, fallback = null) =>
        stored.has(key) ? structuredClone(stored.get(key)) : fallback,
      set: (key, value) => void stored.set(key, structuredClone(value)),
    },
  };
}
