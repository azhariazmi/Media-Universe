
import { loadPlaylist } from "./playlist.js";

import {
  initTV,
  playFavoriteTV,
  searchTV
} from "./tv.js";

import {
  initRadio,
  playFavoriteRadio,
  searchRadio
} from "./radio.js";

import {
  getFavorites,
  isFavorite,
  toggleFavorite
} from "./favorites.js";

const IPTV_PAGE_SIZE = 10;

let tvLoaded = false;
let radioLoaded = false;
let iptvLoaded = false;
let iptvLoading = false;
let iptvChannels = [];
let iptvPage = 1;

const pages = ["tv", "radio", "explore", "favorites"];

const getElement = id => document.getElementById(id);

function showPage(page) {
  if (!pages.includes(page)) return;

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle(
      "active",
      section.id === `page-${page}`
    );
  });

  if (page === "tv") {
    ensureTV();
  }

  if (page === "radio") {
    ensureRadio();
  }

  if (page === "explore" && !iptvLoaded) {
    loadIPTV();
  }

  if (page === "favorites") {
    renderFavorites();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

/* ---------------------------------
   TV AND RADIO INITIALIZATION
--------------------------------- */

async function ensureTV() {
  if (tvLoaded) return;

  tvLoaded = true;

  try {
    await initTV();
  } catch (error) {
    tvLoaded = false;
    console.error("TV initialization failed:", error);
  }
}

async function ensureRadio() {
  if (radioLoaded) return;

  radioLoaded = true;

  try {
    await initRadio();
  } catch (error) {
    radioLoaded = false;
    console.error("Radio initialization failed:", error);
  }
}

/* ---------------------------------
   FAVOURITES
--------------------------------- */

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
  name.textContent = item.name || "Unknown channel";

  const type = document.createElement("span");
  type.textContent =
    item.type === "radio" ? "Radio station" : "TV channel";

  title.append(name, type);
  main.append(logo, title);

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const play = document.createElement("button");
  play.className = "card-play";
  play.textContent =
    item.type === "radio" ? "▶ Listen" : "▶ Watch";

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
  const grid = getElement("favoritesGrid");
  const empty = getElement("favoritesEmpty");

  if (!grid || !empty) return;

  const items = getFavorites();

  grid.replaceChildren();

  items.forEach(item => {
    grid.appendChild(makeFavoriteCard(item));
  });

  empty.hidden = items.length > 0;
}

/* ---------------------------------
   EXPLORE IPTV PAGINATION
--------------------------------- */

function getIPTVPaginationElement() {
  let pagination = getElement("iptvPagination");

  if (!pagination) {
    pagination = document.createElement("div");
    pagination.id = "iptvPagination";
    pagination.className = "pagination";
    pagination.setAttribute("aria-label", "IPTV channel pages");

    getElement("iptvGrid").insertAdjacentElement(
      "afterend",
      pagination
    );
  }

  return pagination;
}

async function loadIPTV() {
  const source = getElement("iptvSource");
  const status = getElement("iptvStatus");
  const grid = getElement("iptvGrid");
  const empty = getElement("iptvEmpty");

  if (!source || !status || !grid || !empty) {
    console.error(
      "Explore IPTV elements are missing from index.html."
    );
    return;
  }

  if (iptvLoading) return;

  iptvLoading = true;
  iptvLoaded = false;
  iptvPage = 1;

  grid.replaceChildren();
  getIPTVPaginationElement().replaceChildren();

  empty.hidden = true;
  status.textContent = "Loading IPTV directory...";

  try {
    const channels = await loadPlaylist(source.value);

    iptvChannels = Array.isArray(channels) ? channels : [];

    renderIPTV(iptvChannels);

    status.textContent =
      `${iptvChannels.length} entries loaded.`;

    iptvLoaded = true;
  } catch (error) {
    iptvChannels = [];

    status.textContent =
      "Unable to load IPTV playlist. The source may be offline or may block browser requests (CORS).";

    empty.hidden = false;

    console.error("IPTV loading failed:", error);
  } finally {
    iptvLoading = false;
  }
}

function renderIPTV(list) {
  const grid = getElement("iptvGrid");
  const empty = getElement("iptvEmpty");
  const search = getElement("iptvSearch");

  if (!grid || !empty) return;

  const query = (search?.value || "").trim().toLowerCase();

  const filtered = list.filter(channel => {
    const name = (channel.name || "").toLowerCase();
    const group = (channel.group || "").toLowerCase();
    const country = (channel.country || "").toLowerCase();

    return (
      name.includes(query) ||
      group.includes(query) ||
      country.includes(query)
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / IPTV_PAGE_SIZE)
  );

  iptvPage = Math.min(iptvPage, totalPages);

  const start = (iptvPage - 1) * IPTV_PAGE_SIZE;
  const visibleChannels = filtered.slice(
    start,
    start + IPTV_PAGE_SIZE
  );

  grid.replaceChildren();

  visibleChannels.forEach(channel => {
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
        img.remove();
        logo.textContent = "🌐";
      };

      logo.replaceChildren(img);
    }

    const title = document.createElement("div");
    title.className = "card-title";

    const name = document.createElement("strong");
    name.textContent = channel.name || "Unknown channel";

    const group = document.createElement("span");
    group.textContent =
      channel.group || channel.country || "IPTV channel";

    title.append(name, group);
    main.append(logo, title);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const play = document.createElement("button");
    play.className = "card-play";
    play.textContent = "▶ Watch";

    play.addEventListener("click", async () => {
      showPage("tv");
      await ensureTV();
      playFavoriteTV(channel);
    });

    const favoriteItem = {
      ...channel,
      type: "tv"
    };

    const favorite = document.createElement("button");
    favorite.className = "favorite-btn";
    favorite.textContent =
      isFavorite(favoriteItem) ? "♥" : "♡";

    favorite.classList.toggle(
      "saved",
      isFavorite(favoriteItem)
    );

    favorite.setAttribute("aria-label", "Toggle favourite");

    favorite.addEventListener("click", () => {
      const saved = toggleFavorite(favoriteItem);

      favorite.textContent = saved ? "♥" : "♡";
      favorite.classList.toggle("saved", saved);

      window.dispatchEvent(new Event("favorites-changed"));
    });

    actions.append(play, favorite);
    card.append(main, actions);

    grid.appendChild(card);
  });

  empty.hidden = filtered.length > 0;

  renderIPTVPagination(
    totalPages,
    start,
    visibleChannels.length,
    filtered.length
  );
}

function renderIPTVPagination(
  totalPages,
  start,
  visibleCount,
  totalCount
) {
  const pagination = getIPTVPaginationElement();

  pagination.replaceChildren();

  if (totalCount === 0) return;

  const summary = document.createElement("span");
  summary.className = "pagination-summary";
  summary.textContent =
    `Showing ${start + 1}–${start + visibleCount} of ${totalCount}`;

  const controls = document.createElement("div");
  controls.className = "pagination-controls";

  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "page-btn";
  previous.textContent = "← Previous";
  previous.disabled = iptvPage === 1;

  previous.addEventListener("click", () => {
    if (iptvPage > 1) {
      iptvPage--;
      renderIPTV(iptvChannels);

      getElement("iptvGrid").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });

  const pageLabel = document.createElement("span");
  pageLabel.className = "page-number";
  pageLabel.textContent = `Page ${iptvPage} of ${totalPages}`;

  const next = document.createElement("button");
  next.type = "button";
  next.className = "page-btn";
  next.textContent = "Next →";
  next.disabled = iptvPage >= totalPages;

  next.addEventListener("click", () => {
    if (iptvPage < totalPages) {
      iptvPage++;
      renderIPTV(iptvChannels);

      getElement("iptvGrid").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });

  controls.append(previous, pageLabel, next);
  pagination.append(summary, controls);
}

/* IPTV source selector */

getElement("iptvSource")?.addEventListener("change", () => {
  iptvPage = 1;
  loadIPTV();
});

/* IPTV search */

getElement("iptvSearch")?.addEventListener("input", () => {
  iptvPage = 1;
  renderIPTV(iptvChannels);
});

/* ---------------------------------
   GLOBAL SEARCH
--------------------------------- */

getElement("searchToggle")?.addEventListener("click", () => {
  const panel = getElement("searchPanel");

  if (!panel) return;

  panel.hidden = !panel.hidden;

  if (!panel.hidden) {
    getElement("globalSearch")?.focus();
  }
});

getElement("globalSearch")?.addEventListener(
  "input",
  async event => {
    const query = event.target.value;

    const tvPage = getElement("page-tv");
    const radioPage = getElement("page-radio");
    const explorePage = getElement("page-explore");

    if (tvPage?.classList.contains("active")) {
      await ensureTV();
      searchTV(query);
      return;
    }

    if (radioPage?.classList.contains("active")) {
      await ensureRadio();
      searchRadio(query);
      return;
    }

    if (explorePage?.classList.contains("active")) {
      const exploreSearch = getElement("iptvSearch");

      if (exploreSearch) {
        exploreSearch.value = query;
        iptvPage = 1;
        renderIPTV(iptvChannels);
      }

      return;
    }

    showPage("tv");
    await ensureTV();
    searchTV(query);
  }
);

/* ---------------------------------
   THEME
--------------------------------- */

getElement("themeToggle")?.addEventListener("click", () => {
  document.body.classList.toggle("light-mode");

  const isLight =
    document.body.classList.contains("light-mode");

  try {
    localStorage.setItem(
      "your-universe-theme",
      isLight ? "light" : "dark"
    );
  } catch (error) {
    console.warn(
      "Unable to save theme preference:",
      error
    );
  }
});

/* Restore saved theme */

try {
  const savedTheme =
    localStorage.getItem("your-universe-theme");

  if (savedTheme === "light") {
    document.body.classList.add("light-mode");
  }
} catch (error) {
  console.warn(
    "Unable to restore theme preference:",
    error
  );
}

/* ---------------------------------
   FAVOURITES EVENTS
--------------------------------- */

window.addEventListener("favorites-changed", () => {
  if (
    getElement("page-favorites")?.classList.contains("active")
  ) {
    renderFavorites();
  }
});

/* ---------------------------------
   APPLICATION START
--------------------------------- */

// Open TV automatically when the application starts.
showPage("tv");

/* ---------------------------------
   SERVICE WORKER
--------------------------------- */

if (
  "serviceWorker" in navigator &&
  location.protocol.startsWith("http")
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => {
        console.warn(
          "Service worker registration failed:",
          error
        );
      });
  });
}
