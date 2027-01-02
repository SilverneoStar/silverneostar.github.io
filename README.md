# SilverStarNeo Galactic Café

The front door to SilverStarNeo's unofficial, fan-made team builders, hosted by the café's robot siblings, Cortado and Matcha.

**Visit:** https://silverneostar.github.io/

| Game | Team builder | Repository |
| --- | --- | --- |
| Neverness to Everness | [NTE Team Builder](https://silverneostar.github.io/nte-team-builder/) | [nte-team-builder](https://github.com/SilverneoStar/nte-team-builder) |
| Zenless Zone Zero | [ZZZ Team Builder](https://silverneostar.github.io/zzz-team-builder/) | [zzz-team-builder](https://github.com/SilverneoStar/zzz-team-builder) |
| Silver Palace | [Silver Palace Team Builder](https://silverneostar.github.io/sp-team-builder/) | [sp-team-builder](https://github.com/SilverneoStar/sp-team-builder) |

> Not affiliated with, endorsed by, or sponsored by Hotta Studio, Perfect World Games, HoYoverse, Elementa or Silver Studio.

## How it works

One static page, `index.html`, with its pictures in `assets/`. There is no build step: GitHub Pages serves the `main` branch as it is.

`calendar/` is Events & Codes. Every date and code is in `calendar/data.js`, with the format explained at the top; the pages work out what's on, coming up or ended, and the hub lists what ends next. Change `checked` in that file whenever you check the dates.

`music/` is the Music Room. It plays the official songs in the ZZZ and NTE team builders' own lists (`music/playlist.txt` on each site), so a song added there shows up here too; albums marked `fan upload` are left out, and so are the songs in `NOT_OFFICIAL` in `music/room.js`.

The beat styles and the song finder come from the builders' Tea Rooms: `tools/build-beat.sh` rebuilds `assets/beat.js`, `assets/beat.css` and `assets/song-people.js` from the ZZZ builder. Characters are read from each builder's `music/people.json`. Favourite and hidden songs (`cafe-music-songs`) are shared with both Tea Rooms.

The site remembers the last builder a visitor opened (`cafe-hub-last`) and their Music Room settings (`cafe-music-room`) and favourite and hidden songs (`cafe-music-songs`), and the calendar's games, server and ticks (`cafe-calendar`), in their own browser. The team builders share the same browser storage because they share the same address, so these pages must never clear or change any other key.

## Legal

The source code is released under the [MIT License](LICENSE). Cortado and Matcha are original artwork and are not covered by it: see [LICENSE-ARTWORK.md](LICENSE-ARTWORK.md). Non-commercial fan art is welcome, with credit. Attribution is in [NOTICE.md](NOTICE.md), and every outside source is listed in [SOURCES.md](SOURCES.md).

Rights holders may request changes or removal of any content by [opening an issue](https://github.com/SilverneoStar/silverneostar.github.io/issues).
