# Your Universe 🌌

Your Universe is a responsive, browser-based TV and Radio streaming application.

Discover and play channels from your own playlists or browse public IPTV directories.

## Features

- **TV** — Watch channels from your personal M3U playlist.
- **Radio** — Listen to stations from your personal M3U playlist.
- **Explore IPTV** — Browse public IPTV channels from IPTV-org.
- **Favourites** — Save TV channels and radio stations.
- **Search** — Find channels and stations.
- **Shaka Player** — TV playback using Shaka Player.
- **Responsive interface** — Designed for mobile phones, tablets and desktop browsers.
- **PWA support** — Install the application on supported devices.
- **Light and dark themes** — Switch between visual themes.

## Default playlists

Your Universe loads these playlists:

| Section | Playlist |
|---|---|
| TV | `station/tv/default.m3u` |
| Radio | `station/radio/default.m3u` |

Keep these files in their existing locations. Add or update your channel and station entries inside the corresponding M3U file.

## Explore IPTV

Explore IPTV uses public playlists from IPTV-org.

Available sources:

- Full directory: https://iptv-org.github.io/iptv/index.m3u
- Malaysia: https://iptv-org.github.io/iptv/countries/my.m3u
- Indonesia: https://iptv-org.github.io/iptv/countries/id.m3u
- Singapore: https://iptv-org.github.io/iptv/countries/sg.m3u
- Categories: https://iptv-org.github.io/iptv/index.category.m3u
- Languages: https://iptv-org.github.io/iptv/index.language.m3u

Explore IPTV is separate from your personal TV playlist. Channels found in the directory are not automatically added to `station/tv/default.m3u`.

IPTV-org project: https://github.com/iptv-org/iptv

## Technology

- HTML5
- CSS3
- JavaScript ES Modules
- Shaka Player for TV playback
- HTML Audio for radio playback
- M3U playlists
- Service Worker
- Web App Manifest

## Project structure

```text
Media-Universe/
├── index.html
├── README.md
├── manifest.json
├── sw.js
├── favicon.svg
├── assets/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── tv.js
│   │   ├── radio.js
│   │   ├── player.js
│   │   ├── playlist.js
│   │   └── favorites.js
│   └── images/
│       └── logo.svg
└── station/
    ├── tv/
    │   └── default.m3u
    └── radio/
        └── default.m3u
```

## Playback notes

TV playback depends on the stream format and the source provider.

Some streams may not work because of:

- The stream being offline.
- CORS restrictions.
- Unsupported codecs or formats.
- Geo-restrictions or provider restrictions.
- Expired stream URLs or authentication tokens.
- DRM requirements.

Shaka Player does not bypass DRM or provider access restrictions.

Radio playback uses the browser's native audio element. Some radio streams may also be blocked by browser or provider restrictions.

## Run locally

Serve the project using a local web server. Opening `index.html` directly through a `file://` URL may prevent JavaScript modules or service workers from working correctly.

## Deployment

Your Universe can be deployed as a static website on services such as Vercel or Cloudflare Pages.

No Python FastAPI server or database is required for the current frontend-only version.

## Project scope

Your Universe currently focuses on:

- Live TV
- Internet radio
- IPTV directory discovery

Movies and TV series are not part of the current project scope.
