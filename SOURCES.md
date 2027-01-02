# Sources

Every outside source this page draws on, and exactly which files use it, so anything taken from one source can be found and changed or removed if that source asks.

**Rule for changes:** whenever something from a new source is added, list the source here in the same commit, with the files it went into.

| Source | What it gave | Files |
| --- | --- | --- |
| Zenless Zone Zero in-game screens (the project owner's own screenshots, Dec 2026; none are published here) | Colours and mood of the ZZZ card: brick red and navy shelves, orange, yellow-green, an old TV with a blue and white sunburst | `index.html` (ZZZ card), drawn from scratch |
| [NTE](https://github.com/SilverneoStar/nte-team-builder), [ZZZ](https://github.com/SilverneoStar/zzz-team-builder) and [Silver Palace](https://github.com/SilverneoStar/sp-team-builder) team builders (same owner) | One-line descriptions, social links, mascot art | `index.html`, `assets/cortado*.svg`, `assets/matcha*.webp`, `favicon.ico` |
| [Google Fonts](https://fonts.google.com) | Fredoka, Lexend, Big Shoulders Display, Anton, Cinzel | Loaded by `index.html` |
| Official soundtracks on YouTube: [Sān-Z](https://www.youtube.com/channel/UCtRlMZIFYt3BOq31t0xvq8g) and HoYoFair (Lofi Girl collab) for ZZZ, [NTE10AM](https://www.youtube.com/channel/UCSCFh5RDT1SI2Ko7t6o9Nrg) and [NTE Global](https://www.youtube.com/@NTE_Official) for NTE | Music Room songs and covers, played and shown from YouTube; nothing copied | `music/room.js` (the lists themselves are `public/music/playlist.txt` in the ZZZ and NTE repos) |
| NTE and ZZZ team builders (same owner) | Arc player art, record player design, Matcha and leaf stickers | `assets/arc-player/`, `assets/players.css`, `assets/matcha-mini.webp`, `assets/leaf.webp`, `music/index.html` |
| NTE and ZZZ team builders' Tea Rooms (same owner) | Beat styles, song finder and character names, Matcha's note; the Sunchaser record finish, whose stickers are official Zenless Zone Zero art shown from the ZZZ builder | `assets/beat.js`, `assets/beat.css`, `assets/song-people.js`, `tools/`, `assets/players.css`, `music/room.js`, `music/index.html` |
| NTE, ZZZ and Silver Palace team builders (same owner; their own SOURCES.md lists where each date and code came from) | Banner history, NTE and Silver Palace events, Beyond the Rails, Deadly Assault and Shiyu Defense dates, redeem codes and rewards | `calendar/data.js` |
| [TheClick.gg 3.4 events](https://www.theclick.gg/zenless-zone-zero-3-4-events-and-rewards/) and [GachaFans 3.4](https://gachafans.com/zzz/versions/3.4) (2 Jan 2027), cross-checked with [timesaver.gg](https://timesaver.gg/blog/zzz-events-september-2026) | ZZZ 3.4 event start and end times, endgame rotations | `calendar/data.js` |
| [allthings.how ZZZ 3.5](https://allthings.how/zenless-zone-zero-3-5-release-date/), [Vinish.Dev](https://vinish.dev/zenless-zone-zero-3-5-release-date-january-13), [GachaFans 3.5](https://gachafans.com/zzz/news/version-3-5-in-our-times-overview) (2 Jan 2027) | ZZZ 3.5 release and banner dates | `calendar/data.js` |
| [allthings.how Silver Palace events](https://allthings.how/silver-palace-events-list-end-dates-and-rewards/), [tooltip.gg roadmap](https://tooltip.gg/silver-palace/roadmap/), [Animon Life](https://www.animonlifeofficial.com/animon-hub/silver-palace-launch-events-guide) (2 Jan 2027) | Silver Palace banner and event end dates | `calendar/data.js` |
| [zzz-build.com codes](https://www.zzz-build.com/codes), [silverpalacebuild.com codes](https://www.silverpalacebuild.com/codes) (2 Jan 2027) | Code check, and end dates of old codes | `calendar/data.js` |
| [neverness.gg](https://neverness.gg/?p=822), [spcompanion.com](https://spcompanion.com/guides/daily-reset-times/) (2 Jan 2027) | Server clocks (UTC+8, +1, −5) for NTE and Silver Palace | `calendar/core.js` |
