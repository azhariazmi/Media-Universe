
let player = null;

export async function initialiseTVPlayer(videoElement) {
  if (!window.shaka) {
    throw new Error("Shaka Player library could not be loaded.");
  }

  shaka.polyfill.installAll();

  if (!shaka.Player.isBrowserSupported()) {
    throw new Error("This browser does not support Shaka Player.");
  }

  if (!player) {
    player = new shaka.Player();
    await player.attach(videoElement);
  }

  return player;
}

export async function playTV(videoElement, url) {
  const activePlayer = await initialiseTVPlayer(videoElement);

  await activePlayer.load(url);

  return true;
}

export async function stopTV() {
  if (player) {
    await player.unload();
  }
}

export function destroyTVPlayer() {
  if (player) {
    player.destroy();
    player = null;
  }
}
