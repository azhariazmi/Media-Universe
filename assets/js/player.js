
let activeEngine = null;
let activeHls = null;
let activeDash = null;
let playerRequestId = 0;

const LIBRARIES = {
  dash: "https://cdn.jsdelivr.net/npm/dashjs@4.7.4/dist/dash.all.min.js",
  hls: "https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js"
};

const loadedLibraries = {};

function emitPlayerError(video, message, details = null) {
  video.dispatchEvent(
    new CustomEvent("stream-player-error", {
      detail: { message, details }
    })
  );
}

function loadLibrary(name) {
  if (loadedLibraries[name]) {
    return loadedLibraries[name];
  }

  loadedLibraries[name] = new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src = LIBRARIES[name];
    script.async = true;

    script.onload = resolve;

    script.onerror = () => {
      delete loadedLibraries[name];
      reject(new Error(`${name} library could not be loaded.`));
    };

    document.head.appendChild(script);
  });

  return loadedLibraries[name];
}

function clearPreviousPlayer(video) {
  playerRequestId++;

  if (activeHls) {
    activeHls.destroy();
    activeHls = null;
  }

  if (activeDash) {
    activeDash.reset();
    activeDash = null;
  }

  video.pause();
  video.removeAttribute("src");
  video.load();

  activeEngine = null;
}

export async function initialiseTVPlayer(video) {
  if (!video) {
    throw new Error("TV video element was not found.");
  }

  return video;
}

export async function playTV(video, url) {
  if (!url || !url.trim()) {
    throw new Error("Stream URL is missing.");
  }

  await initialiseTVPlayer(video);

  clearPreviousPlayer(video);

  const requestId = playerRequestId;
  const streamURL = url.trim();

  let pathname;

  try {
    pathname = new URL(streamURL, window.location.href)
      .pathname.toLowerCase();
  } catch {
    pathname = streamURL.split("?")[0].toLowerCase();
  }

  // MPEG-DASH
  if (pathname.endsWith(".mpd")) {
    await loadLibrary("dash");

    if (requestId !== playerRequestId) return false;

    if (!window.dashjs) {
      throw new Error("DASH.js library is unavailable.");
    }

    const dash = window.dashjs.MediaPlayer().create();

    activeDash = dash;
    activeEngine = "DASH.js";

  
dash.on(
  window.dashjs.MediaPlayer.events.ERROR,
  event => {
    if (activeDash !== dash) return;

    console.error("FULL DASH ERROR:", event);

    const detail = event?.event || {};
    const request = detail?.request || {};

    const errorType =
      typeof event?.error === "string"
        ? event.error
        : event?.error?.message || "Unknown error";

    const errorId =
      detail?.id ||
      event?.error?.code ||
      "Unknown";

    const httpStatus =
      request?.status ||
      detail?.status ||
      "Unavailable";

    const failedURL =
      detail?.url ||
      request?.url ||
      streamURL;

    const message =
      `Type: ${errorType} | ` +
      `ID: ${errorId} | ` +
      `HTTP: ${httpStatus} | ` +
      `URL: ${failedURL}`;

    emitPlayerError(video, message, event);
  }
);
,

    dash.initialize(video, streamURL, false);

    return true;
  }

  // HLS
  if (pathname.endsWith(".m3u8")) {

    // Native HLS support
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      activeEngine = "Native HLS";

      video.src = streamURL;
      video.load();

      return true;
    }

    await loadLibrary("hls");

    if (requestId !== playerRequestId) return false;

    if (!window.Hls || !window.Hls.isSupported()) {
      throw new Error(
        "This browser does not support HLS playback."
      );
    }

    const hls = new window.Hls({
      enableWorker: true,
      lowLatencyMode: true
    });

    activeHls = hls;
    activeEngine = "HLS.js";

    hls.on(
      window.Hls.Events.MEDIA_ATTACHED,
      () => {
        if (activeHls === hls) {
          hls.loadSource(streamURL);
        }
      }
    );

    hls.on(
      window.Hls.Events.ERROR,
      (event, data) => {
        if (!data.fatal || activeHls !== hls) {
          return;
        }

        console.error("HLS.js fatal error:", data);

        let message = "HLS playback failed.";

        if (
          data.type === window.Hls.ErrorTypes.NETWORK_ERROR
        ) {
          message =
            "HLS network error. The stream server may be blocking access.";
        } else if (
          data.type === window.Hls.ErrorTypes.MEDIA_ERROR
        ) {
          message =
            "HLS media or codec error.";
        }

        emitPlayerError(video, message, data);
      }
    );

    hls.attachMedia(video);

    return true;
  }

  throw new Error(
    "Unsupported stream format. Expected an MPD or M3U8 URL."
  );
}

export async function stopTV() {
  const video = document.getElementById("tvVideo");

  if (video) {
    clearPreviousPlayer(video);
  }
}

export function destroyTVPlayer() {
  const video = document.getElementById("tvVideo");

  if (video) {
    clearPreviousPlayer(video);
  }
}

export function getActivePlayerEngine() {
  return activeEngine;
}
