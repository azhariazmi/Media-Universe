
import { loadPlaylist } from "./playlist.js";
import { playTV, stopTV } from "./player.js";
import { isFavorite, toggleFavorite } from "./favorites.js";

const DEFAULT_TV = "station/tv/default.m3u";
const PAGE_SIZE = 10;

let channels = [];
let filteredChannels = [];
let currentPage = 1;

const grid = document.getElementById("tvGrid");
const video = document.getElementById("tvVideo");
const placeholder = document.getElementById("tvPlaceholder");
const status = document.getElementById("tvStatus");
const nowPlaying = document.getElementById("tvNowPlaying");

// Create pagination controls automatically.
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

function getShakaErrorMessage(error) {
  const code = Number(error?.code);
  const data = Array.isArray(error?.data) ? error.data : [];

  if (code === 1001) {
    const failedUrl =
      data.find(value =>
        typeof value === "string" &&
        /^https?:\/\//i.test(value)
      ) || "";

    const httpStatus = data.find(value =>
      typeof value === "number" && value >= 100 && value <= 599
    );

    const statusText = data.find(value =>
      typeof value === "string" &&
      value.length > 0 &&
      value !== failedUrl &&
      !/^https?:\/\//i.test(value)
    );

    let message = "Shaka Error 1001 — BAD_HTTP_STATUS.";

    if (httpStatus) {
      message += ` HTTP ${httpStatus}.`;
    }

    if (statusText) {
      message += ` ${statusText}.`;
    }

    if (failedUrl) {
      message += ` URL: ${failedUrl}`;
    } else {
      message += " The stream server returned an unsuccessful HTTP response.";
    }

    return message;
  }

  return `Playback failed: ${error?.message || "Unknown playback error"}`;
}

async function playChannel(channel) {
  nowPlaying.textContent = channel.name;
  status.textContent = "Connecting to channel...";
  placeholder.classList.add("hidden");

  try {
    await playTV(video, channel.url);
    status.textContent =
      "Stream loaded. Press play if playback does not start automatically.";
  } catch (error) {
    status.textContent = getShakaErrorMessage(error);
    placeholder.classList.remove("hidden");

    console.error("Shaka playback error:", {
      code: error?.code,
      message: error?.message,
      data: error?.data,
      error
    });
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

  renderPagination(totalPages, start, visibleChannels.length);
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
      grid.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  const pageLabel = document.createElement("span");
  pageLabel.className = "page-number";
  pageLabel.textContent = `Page ${currentPage} of ${totalPages}`;

  const next = document.createElement("button");
  next.type = "button";
  next.className = "page-btn";
  next.textContent = "Next →";
  next.disabled = currentPage >= totalPages;

  next.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderChannels(filteredChannels);
      grid.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  controls.append(previous, pageLabel, next);
  pagination.append(summary, controls);
}

function updateFilters() {
  const countrySelect = document.getElementById("tvCountry");
  const countries = [
    ...new Set(channels.map(channel => channel.country).filter(Boolean))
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

  const country = document.getElementById("tvCountry").value;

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
  status.textContent = "Loading default TV playlist...";

  try {
    channels = await loadPlaylist(DEFAULT_TV);
    updateFilters();

    currentPage = 1;
    renderChannels(channels);

    status.textContent = `${channels.length} channels loaded.`;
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
