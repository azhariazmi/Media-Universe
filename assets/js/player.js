
let activeEngine = null;
let activeHls = null;
let activeDash = null;

const LIBRARIES = {
  dash: "https://cdn.jsdelivr.net/npm/dashjs@4.7.4/dist/dash.all.min.js",
  hls: "https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js"
};

const loadedLibraries = {};

function loadLibrary(name) {
  if (loadedLibraries[name]) {
    return loadedLibraries[name];
  }

  loadedLibraries[name] = new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src = LIBRARIES[name];
    script.async = true;

    script.onload = () => resolve();
    script.onerror = () => {
      delete loadedLibraries[name];
      reject(new Error(`${name} library could not be loaded.`));
    };

    document.head.appendChild(script);
  });

  return loadedLibraries[name];
}

function clearPreviousPlayer(video) {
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
  if (!url) {
    throw new Error("Stream URL is missing.");
  }

  await initialiseTVPlayer(video);
  clearPreviousPlayer(video);

  const streamURL = url.trim();

  // MPEG-DASH
  if (/\.mpd(?:$|\?)/i.test(streamURL)) {
    await loadLibrary("dash");

    if (!window.dashjs) {
      throw new Error("DASH.js library is unavailable.");
    }

    activeDash = window.dashjs.MediaPlayer().create();

    activeDash.initialize(video, streamURL, false);

    activeEngine = "dash";

    return true;
  }

  // HLS
  if (/\.m3u8(?:$|\?)/i.test(streamURL)) {

    // Native HLS support, commonly available in Safari.
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamURL;
      activeEngine = "native-hls";
      video.load();

      return true;
    }

    await loadLibrary("hls");

    if (!window.Hls || !window.Hls.isSupported()) {
      throw new Error(
        "This browser cannot play HLS streams."
      );
    }

    activeHls = new window.Hls({
      enableWorker: true,
      lowLatencyMode: true
    });

    activeHls.attachMedia(video);

    activeHls.on(window.Hls.Events.MEDIA_ATTACHED, () => {
      activeHls.loadSource(streamURL);
    });

    activeHls.on(window.Hls.Events.ERROR, (event, data) => {
      if (data.fatal) {
        console.error("HLS fatal error:", data);

        const message =
          data.type === window.Hls.ErrorTypes.NETWORK_ERROR
            ? "HLS network error. The stream server may be blocking access."
            : data.type === window.Hls.ErrorTypes.MEDIA_ERROR
              ? "HLS media or codec error."
              : "HLS playback failed.";

        video.dispatchEvent(
          new CustomEvent("stream-player-error", {
            detail: { message, data }
          })
        );
      }
    });

    activeEngine = "hls";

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
