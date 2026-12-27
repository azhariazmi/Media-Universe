export function parseM3U(text) {
  const lines = text.split(/\r?\n/);
  const channels = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) continue;

    if (line.startsWith("#EXTINF:")) {
      const comma = line.lastIndexOf(",");
      const metadata = comma >= 0 ? line.slice(0, comma) : line;
      const name = comma >= 0 ? line.slice(comma + 1).trim() : "Unknown channel";

      const getAttribute = (key) => {
        const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const match = metadata.match(new RegExp(`${escaped}="([^"]*)"`));
        return match ? match[1] : "";
      };

      current = {
        name: name || "Unknown channel",
        logo: getAttribute("tvg-logo"),
        id: getAttribute("tvg-id"),
        country: getAttribute("tvg-country"),
        language: getAttribute("tvg-language"),
        group: getAttribute("group-title"),
        url: ""
      };
    } else if (!line.startsWith("#") && current) {
      current.url = line;
      channels.push(current);
      current = null;
    }
  }

  return channels;
}

export async function loadPlaylist(url) {
  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`Playlist request failed: HTTP ${response.status}`);
  }

  const text = await response.text();

  if (!text.includes("#EXTM3U")) {
    throw new Error("This does not appear to be a valid M3U playlist.");
  }

  return parseM3U(text);
}
