const STORAGE_KEY = "your-universe-favorites";

function readFavorites() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function getFavorites() {
  return readFavorites();
}

export function isFavorite(channel) {
  return readFavorites().some(item =>
    item.url === channel.url && item.type === channel.type
  );
}

export function toggleFavorite(channel) {
  const items = readFavorites();

  const index = items.findIndex(item =>
    item.url === channel.url && item.type === channel.type
  );

  if (index >= 0) {
    items.splice(index, 1);
  } else {
    items.push({
      name: channel.name,
      url: channel.url,
      logo: channel.logo || "",
      group: channel.group || "",
      country: channel.country || "",
      type: channel.type
    });
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));

  return index < 0;
}
