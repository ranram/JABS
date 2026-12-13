<p align="center">
  <img src="src/renderer/src/assets/jabs-logo.svg" alt="JABS logo" width="480">
</p>

# JABS: Just Another Bracketing System

Run a fighting game tournament and its stream from one app. Load your start.gg bracket, queue matches, and update the scoreboard in OBS. JABS also makes Top 8 graphics and thumbnails for match uploads.

Public brackets work without a token. Reporting results requires a start.gg token and confirmation. Settings, player profiles, and media stay on your computer.

## What JABS can do

- Browse start.gg brackets, send matches to stream, and report results.
- Run exhibitions, including first-to matches and Topanga Rules.
- Queue stream matches and show upcoming matches or recent results in an OBS ticker.
- Show live scoreboards, match previews, results, player stats, brackets, and commentators in OBS.
- Use CRT Frenzy for 4:3 games or download camera masks for supported scoreboards.
- Import past tournaments, track set and game win rates, and show head-to-head records on stream.
- Save player profiles, photos, and character choices for future matches.
- Preview and download character art from StreamHelperAssets, or add your own artwork, fonts, logos, and scoreboard frames.
- Create Top 8 graphics and YouTube thumbnails from tournament results or your own matchups.

The interface includes English and Latin American Spanish, with a separate language choice for OBS.

## Install

Download a package for your operating system from [Releases](https://github.com/ranram/jabs/releases). In-app updates are available for supported release packages.

## Screenshots

<table>
  <tr>
    <td width="50%"><strong>Bracket and stream controls</strong><br><img src="screenshots/StreamState.png?v=1.6.2" alt="JABS bracket and stream controls"></td>
    <td width="50%"><strong>Versus Screen</strong><br><img src="screenshots/VersusScreen.png" alt="JABS Versus Screen preview"></td>
  </tr>
  <tr>
    <td width="50%"><strong>YouTube thumbnail generator</strong><br><img src="screenshots/Thumbnails.png" alt="JABS YouTube thumbnail generator"></td>
    <td width="50%"><strong>Top 8 generator</strong><br><img src="screenshots/Top8Generation.png" alt="JABS Top 8 graphic generator"></td>
  </tr>
</table>

## Supported games

JABS includes built-in scoreboard styles and game rules for:

- Street Fighter 6
- Tekken 8
- Avatar Legends
- MARVEL Tōkon: Fighting Souls
- Guilty Gear Strive
- 2XKO
- BlazBlue Centralfiction
- Fatal Fury: City of the Wolves
- Granblue Fantasy Versus: Rising
- The King of Fighters XV
- Melty Blood: Type Lumina
- Mortal Kombat 1
- Ultimate Marvel vs. Capcom 3
- Super Smash Bros. Ultimate
- Under Night In-Birth II Sys:Celes
- E’s Laf++
- Knock Off: The Battle for Imagination

To stream another fighting game, choose it from **Game** or load its start.gg event. You can use a built-in rules profile and keep the game’s name and artwork.

## Get started

1. Load a start.gg tournament URL or slug, open **Set Selector**, and choose an event and match to send to stream. For exhibitions, choose a game and enter the players directly.
2. Choose a source from **Copy overlay URL** in the toolbar, then paste its URL into an OBS Browser Source at `1920×1080`.
3. Keep JABS running and update scores from **Edit stream state**.

Choose **Help** for in-app tutorials. The [User Manual](USER_MANUAL.md) covers artwork, overlays, and [connecting to start.gg for reporting](USER_MANUAL.md#connect-to-startgg).

## On Uninstall

JABS keeps saved data in these folders after uninstalling:

| System | App data folder |
| --- | --- |
| Windows | `%APPDATA%\gg.jabs.desktop` |
| macOS | `~/Library/Application Support/gg.jabs.desktop` |
| Linux | `$XDG_DATA_HOME/gg.jabs.desktop`, usually `~/.local/share/gg.jabs.desktop` |

Older Windows uninstallers may still offer to delete app data.

## Develop

See the [Technical Manual](TECH_MANUAL.md#development-tools) for source setup, development commands, and contributor checks. Installed copies do not require development tools.

## License and support

Original code and documentation use [Apache 2.0](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) and [asset licensing](ASSET_LICENSES.md) for other material, and [SECURITY.md](SECURITY.md) to report a vulnerability.

For help, use **Help → Diagnostics & support** in JABS or email **akatsatech@gmail.com**.

Support development through [Ko-fi](https://ko-fi.com/ranram).
