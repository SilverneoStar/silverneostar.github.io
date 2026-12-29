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
