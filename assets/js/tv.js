
import { loadPlaylist } from "./playlist.js";
import {
  playTV,
  stopTV,
  getActivePlayerEngine
} from "./player.js";
import {
  isFavorite,
  toggleFavorite
} from "./favorites.js";

const DEFAULT_TV = "station/tv/default.m3u";
const PAGE_SIZE = 10;

let channels = [];
let filteredChannels = [];
let currentPage = 1;
let playerEventsBound = false;

const grid = document.getElementById("tvGrid");
const video = document.getElementById("tvVideo");
const placeholder = document.getElementById("tvPlaceholder");
const status = document.getElementById("tvStatus");
const nowPlaying = document.getElementById("tvNowPlaying");

function getPaginationElement() {
  let pagination = document.getElementById("tvPagination");

  if (!pagination) {
    pagination = document.createElement("div");
    pagination.id = "tvPagination";
    pagination.className = "pagination";
    pagination.setAttribute("aria-label", "TV channel pages");

    grid.insertAdjacentElement("afterend", pagination);
  }

  return pagination;
}

function bindPlayerEvents() {
  if (playerEventsBound || !video) return;

  playerEventsBound = true;

  video.addEventListener("playing", () => {
    status.textContent =
      `Playing with ${getActivePlayerEngine() || "browser player"}.`;

    placeholder.classList.add("hidden");
  });

  video.addEventListener("waiting", () => {
    status.textContent = "Buffering stream...";
  });

  video.addEventListener("stalled", () => {
    status.textContent = "Stream stalled. Waiting for data...";
  });

  video.addEventListener("error", () => {
    const code = video.error?.code;

    const reasons = {
      1: "Playback was aborted.",
      2: "A network error interrupted the stream.",
      3: "The stream format or codec could not be decoded.",
      4: "The stream format or source is not supported."
    };

    status.textContent =
      `Playback error: ${reasons[code] || "The browser could not play this stream."}`;

    placeholder.classList.remove("hidden");
  });

  video.addEventListener("stream-player-error", event => {
    status.textContent =
      `Playback failed: ${event.detail?.message || "Unknown player error."}`;

    placeholder.classList.remove("hidden");
  });
}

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

  playButton.addEventListener("click", () => {
    playChannel(channel);
  });

  const favButton = document.createElement("button");
  favButton.className = "favorite-btn";

  favButton.textContent =
    isFavorite({ ...channel, type: "tv" }) ? "♥" : "♡";

  favButton.classList.toggle(
    "saved",
    favButton.textContent === "♥"
  );

  favButton.setAttribute("aria-label", "Toggle favourite");

  favButton.addEventListener("click", () => {
    const saved = toggleFavorite({
      ...channel,
      type: "tv"
    });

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
    const started = await playTV(video, channel.url);

    if (started) {
      status.textContent =
        "Stream ready. Press play to start.";
    }
  } catch (error) {
    status.textContent =
      `Playback failed: ${error?.message || "Unknown error."}`;

    placeholder.classList.remove("hidden");

    console.error("TV playback error:", error);
  }
}

function renderChannels(list) {
  filteredChannels = list;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredChannels.length / PAGE_SIZE)
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * PAGE_SIZE;

  const visibleChannels = filteredChannels.slice(
    start,
    start + PAGE_SIZE
  );

  grid.replaceChildren();

  visibleChannels.forEach(channel => {
    grid.appendChild(createCard(channel));
  });

  document.getElementById("tvCount").textContent =
    `${filteredChannels.length} channel${filteredChannels.length === 1 ? "" : "s"}`;

  document.getElementById("tvEmpty").hidden =
    filteredChannels.length > 0;

  renderPagination(
    totalPages,
    start,
    visibleChannels.length
  );
}

function renderPagination(totalPages, start, visibleCount) {
  const pagination = getPaginationElement();

  pagination.replaceChildren();

  if (filteredChannels.length === 0) {
    return;
  }

  const summary = document.createElement("span");
  summary.className = "pagination-summary";

  summary.textContent =
    `Showing ${start + 1}–${start + visibleCount} of ${filteredChannels.length}`;

  const controls = document.createElement("div");
  controls.className = "pagination-controls";

  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "page-btn";
  previous.textContent = "← Previous";
  previous.disabled = currentPage === 1;

  previous.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderChannels(filteredChannels);

      grid.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });

  const pageLabel = document.createElement("span");
  pageLabel.className = "page-number";
  pageLabel.textContent =
    `Page ${currentPage} of ${totalPages}`;

  const next = document.createElement("button");
  next.type = "button";
  next.className = "page-btn";
  next.textContent = "Next →";
  next.disabled = currentPage >= totalPages;

  next.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderChannels(filteredChannels);

      grid.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });

  controls.append(previous, pageLabel, next);
  pagination.append(summary, controls);
}

function updateFilters() {
  const countrySelect = document.getElementById("tvCountry");

  const countries = [
    ...new Set(
      channels
        .map(channel => channel.country)
        .filter(Boolean)
    )
  ].sort();

  countrySelect.replaceChildren(
    new Option("All countries", "")
  );

  countries.forEach(country => {
    countrySelect.add(new Option(country, country));
  });
}

function filterChannels() {
  const query = document
    .getElementById("tvSearch")
    .value
    .trim()
    .toLowerCase();

  const country =
    document.getElementById("tvCountry").value;

  const filtered = channels.filter(channel => {
    const matchesText =
      (channel.name || "").toLowerCase().includes(query) ||
      (channel.group || "").toLowerCase().includes(query);

    const matchesCountry =
      !country || channel.country === country;

    return matchesText && matchesCountry;
  });

  currentPage = 1;

  renderChannels(filtered);
}

export async function initTV() {
  bindPlayerEvents();

  status.textContent = "Loading default TV playlist...";

  try {
    channels = await loadPlaylist(DEFAULT_TV);

    updateFilters();

    currentPage = 1;

    renderChannels(channels);

    status.textContent =
      `${channels.length} channels loaded.`;

  } catch (error) {
    status.textContent =
      `Unable to load TV playlist: ${error.message}`;
  }

  document.getElementById("tvSearch").addEventListener(
    "input",
    filterChannels
  );

  document.getElementById("tvCountry").addEventListener(
    "change",
    filterChannels
  );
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
