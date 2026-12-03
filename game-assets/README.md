# Game artwork

Select a game in JABS to create its artwork folder:

```text
game-assets/<game-slug>/
  characters/Ryu.png
```

Put character artwork in `characters/`. Replace empty `.png` files with your own images. You can also use JPEG or WebP with the same character name.

## Filenames

Matching ignores capitalization, spaces, punctuation, and accents: `AKI.png` matches A.K.I. Built-in rosters also recognize game-specific aliases, such as `Dictator.png` for M. Bison in Street Fighter 6. Keep one image per character and outfit in the folder.

Add numbered suffixes for colors or outfits: `Mario-1.png`, `Mario-2.png`. An unnumbered `Mario.png` is the default.

For games without a built-in roster, JABS can load character names from start.gg or use the names of your image files.

Choose **Media → Import Game Assets** to preview and download StreamHelperAssets packs, including base artwork for games that have it.

For a portrait you’ve framed yourself, open **Media → Character portraits** and put it in the optional `portraits/` folder. Use the same character and outfit names. Top 8 Matchups and small team portraits use these files when available and use `characters/` otherwise.

## Files and reloads

Use PNG, JPEG, or WebP up to 20 MiB. Put images directly in `characters/` or `portraits/`. Nested image folders, SVG, and animated images are unsupported.

After adding or replacing files, return to JABS to load the changes. Choose **Media → Reload assets** to force a refresh.

Installed copies use this structure inside JABS's app-data directory; **Open folder** in JABS locates it. Only add artwork you have permission to use or share.
