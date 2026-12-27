
import { loadPlaylist } from "./playlist.js";
import { playTV, stopTV } from "./player.js";
import { isFavorite, toggleFavorite } from "./favorites.js";

const DEFAULT_TV = "station/tv/default.m3u";

let channels = [];

const grid = document.getElementById("tvGrid");
const video = document.getElementById("tvVideo");
const placeholder = document.getElementById("tvPlaceholder");
const status = document.getElementById("tvStatus");
const nowPlaying = document.getElementById("tvNowPlaying");

function createCard(channel) {
  const card = document.createElement("article");
  card.className = "channel-card";

  const main = document.createElement("div");
  main.className = "card-main";

  const logo = document.createElement("div");
  logo.className = "channel-logo";

  if (channel.logo) {
    const img = document.createElement("img");
    img.src = channel.logo;
    img.alt = "";
    img.loading = "lazy";
    img.onerror = () => {
      logo.textContent = "📺";
    };
    logo.appendChild(img);
  } else {
    logo.textContent = "📺";
  }

  const title = document.createElement("div");
  title.className = "card-title";

  const name = document.createElement("strong");
  name.textContent = channel.name;

  const group = document.createElement("span");
  group.textContent = channel.group || channel.country || "TV channel";

  title.append(name, group);
  main.append(logo, title);

  main.addEventListener("click", () => playChannel(channel));

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const playButton = document.createElement("button");
  playButton.className = "card-play";
  playButton.textContent = "▶ Watch";
  playButton.addEventListener("click", () => playChannel(channel));

  const favButton = document.createElement("button");
  favButton.className = "favorite-btn";
  favButton.textContent = isFavorite({ ...channel, type: "tv" }) ? "♥" : "♡";
  favButton.classList.toggle("saved", favButton.textContent === "♥");
  favButton.setAttribute("aria-label", "Toggle favourite");

  favButton.addEventListener("click", () => {
    const saved = toggleFavorite({ ...channel, type: "tv" });
    favButton.textContent = saved ? "♥" : "♡";
    favButton.classList.toggle("saved", saved);
    window.dispatchEvent(new Event("favorites-changed"));
  });

  actions.append(playButton, favButton);
  card.append(main, actions);

  return card;
}

async function playChannel(channel) {
  nowPlaying.textContent = channel.name;
  status.textContent = "Connecting to channel...";
  placeholder.classList.add("hidden");

  try {
    await playTV(video, channel.url);
    status.textContent = "Stream loaded. Press play if playback does not start automatically.";
  } catch (error) {
    status.textContent = `Playback failed: ${error.message}`;
    placeholder.classList.remove("hidden");
  }
}

function renderChannels(list) {
  grid.replaceChildren();

  list.forEach(channel => {
    grid.appendChild(createCard(channel));
  });

  document.getElementById("tvCount").textContent =
    `${list.length} channel${list.length === 1 ? "" : "s"}`;

  document.getElementById("tvEmpty").hidden = list.length > 0;
}

function updateFilters() {
  const countrySelect = document.getElementById("tvCountry");
  const countries = [...new Set(channels.map(c => c.country).filter(Boolean))].sort();

  countrySelect.replaceChildren(new Option("All countries", ""));

  countries.forEach(country => {
    countrySelect.add(new Option(country, country));
  });
}

function filterChannels() {
  const query = document.getElementById("tvSearch").value.toLowerCase();
  const country = document.getElementById("tvCountry").value;

  const filtered = channels.filter(channel => {
    const matchesText =
      channel.name.toLowerCase().includes(query) ||
      (channel.group || "").toLowerCase().includes(query);

    const matchesCountry = !country || channel.country === country;

    return matchesText && matchesCountry;
  });

  renderChannels(filtered);
}

export async function initTV() {
  status.textContent = "Loading default TV playlist...";

  try {
    channels = await loadPlaylist(DEFAULT_TV);
    updateFilters();
    renderChannels(channels);
    status.textContent = `${channels.length} channels loaded.`;
  } catch (error) {
    status.textContent = `Unable to load TV playlist: ${error.message}`;
  }

  document.getElementById("tvSearch").addEventListener("input", filterChannels);
  document.getElementById("tvCountry").addEventListener("change", filterChannels);
}

export function getTVChannels() {
  return channels;
}

export async function playFavoriteTV(channel) {
  await playChannel(channel);
}

export function searchTV(query) {
  document.getElementById("tvSearch").value = query;
  filterChannels();
}
