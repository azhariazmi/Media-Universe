
import { loadPlaylist } from "./playlist.js";
import { initTV, getTVChannels, playFavoriteTV, searchTV } from "./tv.js";
import { initRadio, getRadioStations, playFavoriteRadio, searchRadio } from "./radio.js";
import { getFavorites, isFavorite, toggleFavorite } from "./favorites.js";

let tvLoaded = false;
let radioLoaded = false;
let iptvChannels = [];

const pages = ["tv", "radio", "explore", "favorites"];

function showPage(page) {
  if (!pages.includes(page)) return;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active", section.id === `page-${page}`);
  });

  if (page === "tv" && !tvLoaded) {
    tvLoaded = true;
    initTV();
  }

  if (page === "radio" && !radioLoaded) {
    radioLoaded = true;
    initRadio();
  }

  if (page === "favorites") {
    renderFavorites();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

function makeFavoriteCard(item) {
  const card = document.createElement("article");
  card.className = "channel-card";

  const main = document.createElement("div");
  main.className = "card-main";

  const logo = document.createElement("div");
  logo.className = "channel-logo";
  logo.textContent = item.type === "radio" ? "♫" : "📺";

  const title = document.createElement("div");
  title.className = "card-title";

  const name = document.createElement("strong");
  name.textContent = item.name;

  const type = document.createElement("span");
  type.textContent = item.type === "radio" ? "Radio station" : "TV channel";

  title.append(name, type);
  main.append(logo, title);

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const play = document.createElement("button");
  play.className = "card-play";
  play.textContent = item.type === "radio" ? "▶ Listen" : "▶ Watch";

  play.addEventListener("click", async () => {
    if (item.type === "radio") {
      showPage("radio");
      await ensureRadio();
      playFavoriteRadio(item);
    } else {
      showPage("tv");
      await ensureTV();
      playFavoriteTV(item);
    }
  });

  const remove = document.createElement("button");
  remove.className = "favorite-btn saved";
  remove.textContent = "♥";
  remove.setAttribute("aria-label", "Remove favourite");

  remove.addEventListener("click", () => {
    toggleFavorite(item);
    renderFavorites();
  });

  actions.append(play, remove);
  card.append(main, actions);

  return card;
}

function renderFavorites() {
  const grid = document.getElementById("favoritesGrid");
  const empty = document.getElementById("favoritesEmpty");
  const items = getFavorites();

  grid.replaceChildren();
  items.forEach(item => grid.appendChild(makeFavoriteCard(item)));

  empty.hidden = items.length > 0;
}

async function ensureTV() {
  if (!tvLoaded) {
    tvLoaded = true;
    await initTV();
  }
}

async function ensureRadio() {
  if (!radioLoaded) {
    radioLoaded = true;
    await initRadio();
  }
}

async function loadIPTV() {
  const source = document.getElementById("iptvSource").value;
  const status = document.getElementById("iptvStatus");
  const grid = document.getElementById("iptvGrid");

  grid.replaceChildren();
  document.getElementById("iptvEmpty").hidden = true;
  status.textContent = "Loading IPTV directory...";

  try {
    iptvChannels = await loadPlaylist(source);
    renderIPTV(iptvChannels);
    status.textContent = `${iptvChannels.length} entries loaded.`;
  } catch (error) {
    iptvChannels = [];
    status.textContent =
      `Unable to load IPTV playlist. The source may block browser requests (CORS). ${error.message}`;
    document.getElementById("iptvEmpty").hidden = false;
  }
}

function renderIPTV(list) {
  const grid = document.getElementById("iptvGrid");
  const query = document.getElementById("iptvSearch").value.toLowerCase();

  const filtered = list.filter(channel =>
    channel.name.toLowerCase().includes(query) ||
    (channel.group || "").toLowerCase().includes(query) ||
    (channel.country || "").toLowerCase().includes(query)
  );

  grid.replaceChildren();

  filtered.forEach(channel => {
    const card = document.createElement("article");
    card.className = "channel-card";

    const main = document.createElement("div");
    main.className = "card-main";

    const logo = document.createElement("div");
    logo.className = "channel-logo";
    logo.textContent = "🌐";

    if (channel.logo) {
      const img = document.createElement("img");
      img.src = channel.logo;
      img.alt = "";
      img.loading = "lazy";
      img.onerror = () => {
        logo.textContent = "🌐";
      };
      logo.replaceChildren(img);
    }

    const title = document.createElement("div");
    title.className = "card-title";

    const name = document.createElement("strong");
    name.textContent = channel.name;

    const group = document.createElement("span");
    group.textContent = channel.group || channel.country || "IPTV channel";

    title.append(name, group);
    main.append(logo, title);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const play = document.createElement("button");
    play.className = "card-play";
    play.textContent = "▶ Watch";

    play.addEventListener("click", () => {
      showPage("tv");
      ensureTV().then(() => playFavoriteTV(channel));
    });

    const favorite = document.createElement("button");
    favorite.className = "favorite-btn";
    favorite.textContent = isFavorite({ ...channel, type: "tv" }) ? "♥" : "♡";

    favorite.addEventListener("click", () => {
      const saved = toggleFavorite({ ...channel, type: "tv" });
      favorite.textContent = saved ? "♥" : "♡";
      favorite.classList.toggle("saved", saved);
      window.dispatchEvent(new Event("favorites-changed"));
    });

    actions.append(play, favorite);
    card.append(main, actions);
    grid.appendChild(card);
  });

  document.getElementById("iptvEmpty").hidden = filtered.length > 0;
}

document.getElementById("iptvSource").addEventListener("change", loadIPTV);

document.getElementById("iptvSearch").addEventListener("input", () => {
  renderIPTV(iptvChannels);
});

document.getElementById("searchToggle").addEventListener("click", () => {
  const panel = document.getElementById("searchPanel");
  panel.hidden = !panel.hidden;

  if (!panel.hidden) {
    document.getElementById("globalSearch").focus();
  }
});

document.getElementById("globalSearch").addEventListener("input", event => {
  const query = event.target.value;

  if (document.getElementById("page-tv").classList.contains("active")) {
    searchTV(query);
  } else if (document.getElementById("page-radio").classList.contains("active")) {
    searchRadio(query);
  } else {
    showPage("tv");
    ensureTV().then(() => searchTV(query));
  }
});

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light-mode");
});

window.addEventListener("favorites-changed", () => {
  if (document.getElementById("page-favorites").classList.contains("active")) {
    renderFavorites();
  }
});

// Load TV automatically when the application opens.
showPage("tv");

// Register service worker for basic PWA support.
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.warn("Service worker registration failed:", error);
    });
  });
}
