
import { loadPlaylist } from "./playlist.js";
import { isFavorite, toggleFavorite } from "./favorites.js";

const DEFAULT_RADIO = "station/radio/default.m3u";

let stations = [];

const grid = document.getElementById("radioGrid");
const audio = document.getElementById("radioAudio");
const nowPlaying = document.getElementById("radioNowPlaying");
const status = document.getElementById("radioStatus");

function playStation(station) {
  nowPlaying.textContent = station.name;
  status.textContent = "Connecting...";

  audio.src = station.url;
  audio.play().then(() => {
    status.textContent = "Playing";
  }).catch(error => {
    status.textContent = `Unable to play: ${error.message}`;
  });
}

function createCard(station) {
  const card = document.createElement("article");
  card.className = "channel-card";

  const main = document.createElement("div");
  main.className = "card-main";

  const logo = document.createElement("div");
  logo.className = "channel-logo";
  logo.textContent = "♫";

  const title = document.createElement("div");
  title.className = "card-title";

  const name = document.createElement("strong");
  name.textContent = station.name;

  const group = document.createElement("span");
  group.textContent = "Radio station";

  title.append(name, group);
  main.append(logo, title);
  main.addEventListener("click", () => playStation(station));

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const playButton = document.createElement("button");
  playButton.className = "card-play";
  playButton.textContent = "▶ Listen";
  playButton.addEventListener("click", () => playStation(station));

  const favButton = document.createElement("button");
  favButton.className = "favorite-btn";

  const saved = isFavorite({ ...station, type: "radio" });
  favButton.textContent = saved ? "♥" : "♡";
  favButton.classList.toggle("saved", saved);

  favButton.setAttribute("aria-label", "Toggle favourite");

  favButton.addEventListener("click", () => {
    const added = toggleFavorite({ ...station, type: "radio" });
    favButton.textContent = added ? "♥" : "♡";
    favButton.classList.toggle("saved", added);
    window.dispatchEvent(new Event("favorites-changed"));
  });

  actions.append(playButton, favButton);
  card.append(main, actions);

  return card;
}

function renderStations(list) {
  grid.replaceChildren();

  list.forEach(station => {
    grid.appendChild(createCard(station));
  });

  document.getElementById("radioCount").textContent =
    `${list.length} station${list.length === 1 ? "" : "s"}`;

  document.getElementById("radioEmpty").hidden = list.length > 0;
}

function filterStations() {
  const query = document.getElementById("radioSearch").value.toLowerCase();

  const filtered = stations.filter(station =>
    station.name.toLowerCase().includes(query)
  );

  renderStations(filtered);
}

export async function initRadio() {
  status.textContent = "Loading radio playlist...";

  try {
    stations = await loadPlaylist(DEFAULT_RADIO);
    renderStations(stations);
    status.textContent = `${stations.length} stations loaded.`;
  } catch (error) {
    status.textContent = `Unable to load radio playlist: ${error.message}`;
  }

  document.getElementById("radioSearch").addEventListener("input", filterStations);
}

export function getRadioStations() {
  return stations;
}

export function playFavoriteRadio(station) {
  playStation(station);
}

export function searchRadio(query) {
  document.getElementById("radioSearch").value = query;
  filterStations();
}
