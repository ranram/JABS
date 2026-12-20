# JABS User Manual

For downloads and installation, see the [README](README.md). For a guided introduction, choose a tutorial from **Help** in the toolbar.

## Run a match

Load a start.gg tournament link, then open **Set Selector** beside **Clear player details** or under **Matches**. Choose an event, narrow the list by phase, pool, or station, and find a match by player, round, score, or set ID. Choose **Send to Stream** to load the match or make it the next queued match.

You can open Set Selector from any tab. It stays open while you queue matches, send them to stream, or report through **Quick Score Update**.

Changes in **Edit stream state** save automatically. Open **Scoreboard appearance** to choose the style, font, photos, and logos. Use the switches there to show or hide scores, flags, and player details on the built-in scoreboard. Hiding scores leaves the live score intact. Custom scoreboards have their own visibility settings.

For a 4:3 game, choose **[4:3] CRT Frenzy** from the style list under **Scoreboard appearance**. Keep the OBS browser source at 1920 × 1080 and center the 1440 × 1080 game capture behind it. Under **Side panels (4:3 scoreboard)**, choose character art, player photos, or transparent windows. Clear **Show borders** to hide the outlines around the panels, windows, and nameplates. Turn off **Apply theme colors to the background and artwork** to keep the original colors.

For live cameras, place both feeds below the scoreboard in OBS. Crop each to 240 × 576. Set the left feed to X 0 and the right feed to X 1680. Set both to Y 222. The frame stays in front and any window without an image stays transparent.

For a loaded start.gg match, **Phase** and **Round** are separate editable fields. Phase stays hidden for exhibitions. JABS labels identified Top 8 qualification matches **Top 8 Qualifier (W)** or **Top 8 Qualifier (L)**. Otherwise, it keeps the round name from start.gg. You can edit either field. JABS remembers your labels for that match.

**Game** sets the rules and character choices. Use **Scoreboard style** to pick a design. For games outside the built-in lineup, use **Game profile for set** to choose a rules profile.

With a start.gg match loaded, use **Format on stream** to show Best of or First to. For example, Best of 5 can display as First to 3. JABS remembers your choice while the app is open. Reporting follows the round format from start.gg when one is available.

For an in-person set, use **Edit stream state → Format on stream** to choose **Best of 3** or **First to 2** (two wins), or **Best of 5** or **First to 3** (three wins). In **Quick Score**, choose **Best of 3** or **Best of 5** under **Match format**. This changes the scoring target without changing the live match. Both controls override the start.gg length for in-person scoring. JABS saves this choice locally for later sets in the same event. Change it when the bracket switches formats.

Choose **Clear player details** in the editor header to prepare a match manually. Both slots return to **Player 1** and **Player 2**, with player details, scores, and game history cleared. Game and broadcast settings stay in place. Clearing pauses the queue and detaches the current start.gg set. Saved player profiles, queued matches, and the previous set's saved progress are preserved.

To report results to start.gg after clearing, load the match through **Matches → Set Selector**. Entering players manually will not link a match to the ongoing tournament.

Tournament seeds come from start.gg. Turn **Show seeds in scoreboards** on or off under **Scoreboard appearance**. Versus Screen has its own seed setting.

For an exhibition, choose a game and enter the players without loading a tournament. Select saved players from the library to reuse their game preferences. The Versus Screen can show their local history or look up results if both have start.gg profiles. First-to formats and Topanga Rules are available for exhibitions.

Set the **Exhibition title** under **Display name & station** and choose an **Exhibition logo** under **Scoreboard appearance**. These labels appear whenever the stream match has no linked start.gg set, including after clearing player details.

Returning to a previously selected match restores its saved progress. JABS keeps these edits for seven days after the last change, and keeps the match currently on stream until you move on. Player profiles and overlay settings do not expire.

### Connect to start.gg

Public tournaments work without a token. To report results, your start.gg account needs reporting permission for the tournament and a token:

1. Sign in to start.gg and open **Developer Settings**, linked in the official [authentication guide](https://developer.start.gg/docs/authentication/).
2. Choose **Create new token** and give it a description such as `JABS`.
3. Copy the token when it appears. You can only view it once.
4. In JABS, open **API access**, paste the token, and choose **Save token**.

JABS saves tokens in your operating system’s secure credential storage. If that storage is unavailable, choose **Use for session** to keep the token until JABS closes. Keep your token private and revoke it on start.gg if it is exposed.

### Score and report

Local score changes do not update start.gg. Choose **Report result** and confirm when the set is complete. **Quick Score Update** reports another set without replacing the match on stream.

Before submitting through Live Controls or Quick Score Update, JABS checks the latest start.gg result. If another organizer changed the set's status, entrants, or score, JABS stops the report and keeps your local progress. Reload the set from start.gg, review the latest result, and confirm again. Use **Refresh set selector** to pick up other bracket changes while working with multiple organizers.

To report an exact score, record each game in order as you update the streamed match. If you started with a score imported from start.gg, JABS can report only the winner. To include the exact score, reset the local scores and enter the games in order.

For a result without game scores, choose **W** beside the winner or **DQ** beside the player being disqualified, then report and confirm. DQ awards the win to the opponent. You can switch players or clear your selection before confirming. These options are available in Live Controls and Quick Score Update. Completed matches in the set selector show **W/DQ** or **W/L** beside the players and in the final score.

W and DQ leave your local scores and history intact. They report the outcome without sending game scores or character selections to start.gg. The queue waits for you to confirm or clear the choice, then follows its selected advance mode. Use **+** and **−** to record played games and their characters when reporting a normal score.

Under **Bracket**, **Refresh set selector** updates the bracket list and reporting status for the matches it loads, including the match on stream. Opening a set's details also refreshes its reporting status. These checks preserve local scores. **Refresh current set** reloads the on-stream set's status and scores from start.gg, replacing local scores after confirmation.

If you reset a result on start.gg, refresh the Set Selector or open the match's details to update its reporting status in JABS. Your previous local scores remain available. Update or reset them before reporting a new numeric result.

### Queue upcoming matches

For a walkthrough, choose **Help → Use the Match Queue**. Opening the queue or Set Selector refreshes the matches. Queued matches also refresh every 15 seconds while you stay connected to the event.

Choose **Add match to queue** in a set's actions to prepare upcoming matches without changing what is on stream. Open **Matches → Queue** from any tab, or use the **Queue** button beside **Clear player details**. Each queue belongs to one event. Clear it before adding matches from another event.

You can queue sets with one or both opponents marked **TBD**, as long as the set already exists in the selector. Their names fill in when you refresh the selector or the queue fetches that match. If its turn arrives before both opponents are known, the queue shows **Waiting for opponents** and checks only that set every 15 seconds. The current match stays on stream until the next one is ready. **Pause queue** stops the checks.

To prepare a Top 8, open **Matches → Queue** and choose **Queue Top 8 automatically**. You can do this while all four opening matches are **TBD vs TBD**, once start.gg has published the bracket structure. Review the proposed matches and choose **Yes, add matches**. JABS adds the missing, unreported matches in bracket order, including a Grand Finals reset if start.gg lists one. Existing queue entries keep their positions and the current match stays on stream. This adds matches without starting the queue. If JABS cannot identify the Top 8 path, add the matches manually from the Set Selector. An unused reset can remain at the end. Clear the queue when the tournament is finished.

Use **Move to top** to make a match the next one after an unfinished live match. **Move to bottom** puts it last. The screen button sends a match to stream, and the trash button removes it. In Set Selector, the **Queued** filter shows matches in queue order.

**Current** marks your position in the queue. **Up next** is the next unplayed match. **Completed** means JABS recorded a local winner. **Reported** means start.gg confirmed the result. After resetting a result on start.gg, refresh Set Selector before reviewing it.

With an empty queue, **Send to Stream** adds the selected match and starts the queue in its chosen mode. With matches already queued, your selection becomes the next match if one is still in progress. If the current match is finished, the selected match goes live. Completed matches keep their queue positions.

Choose how matches advance:

| Mode | When the match changes |
| --- | --- |
| **Manual** | When you use the queue controls to change matches. |
| **After result is reported** | When start.gg confirms the current result, including reports made outside JABS. |
| **Delay after a winner is decided** | After the current match has a winner and the chosen **1–30 minute** delay ends. Playing time does not count toward this delay, and the result is not reported for you. |

Changing the mode starts a populated queue immediately. **Start queue** keeps an unreported queued match already on stream, or loads the first unreported match in queue order. If the queue has finished, Start continues with the matches added after its last position.

Editing the delay keeps a running queue running and a paused queue paused. An existing countdown resets to the newly chosen duration. Changing the winner also restarts the countdown. Clearing the winning result cancels it.

**Previous match** and **Next match** pause automatic advancement. Choose **Resume** to continue.

Use **Pause queue** before rearranging Current or earlier matches. While running, only upcoming matches can move. Reordering keeps the same match on stream and moves its Current label with it.

Adding or removing upcoming matches leaves the live match intact. Removing **Current** loads **Up next**, preserving whether the queue was running or paused. With no next match, the queue stops and leaves the live match visible.

The queue saves locally. Restarting JABS or losing the connection stops automation. Switching events pauses it too. A finished queue remembers its position so you can add matches and start it again. Automatic advances wait while you edit, save, or report a result. Queue controls do not change OBS scenes or start.gg stream assignments.

### Shortcuts

Enable shortcuts in Settings. You can use F5, F6, and F7 while typing in the workspace. Match-changing shortcuts pause while you type, and score changes and queue navigation also wait for pending edits. `Ctrl+Shift+Q` also opens the queue. `Ctrl+Shift+E` opens Set Selector.

| Shortcut | Action |
| --- | --- |
| `1` / `2` | Add a point to Player 1 / 2 |
| `Shift+1` / `Shift+2` | Subtract a point from Player 1 / 2 |
| `Ctrl+Shift+R` | Reset scores |
| `Ctrl+Shift+S` | Swap players |
| `Ctrl+Shift+C` | Swap commentators |
| `F5` | Open Player Database |
| `F6` | Open the match queue |
| `F7` | Open Set Selector with search focused |
| `Ctrl+Shift+N` | Load the next queued match |
| `Ctrl+Shift+P` | Load the previous queued match |
| `Ctrl+Shift+Space` | Pause or resume queue automation |
| `Ctrl+Shift+D` | Clear the queue after confirmation |
| `Ctrl+Shift+X` | Clear player details after confirmation |

Next and previous pause automatic advancement, regardless of queue mode. Use **Resume** or `Ctrl+Shift+Space` to continue automation.

The two clear shortcuts open a **Yes / No** dialog. Click your choice, press **Y** to confirm, or use **N** or **Escape** to cancel. **No** is selected by default.

## OBS

Choose a source from **Copy overlay URL** in the toolbar, then paste its URL into an OBS Browser Source. Use `1920×1080` unless you enable SF6 photo extension, described under **Scoreboard photos and logos** below. Clear any custom CSS and keep JABS running while broadcasting.

The Scoreboard follows the current match. Winner & Champion can preview the player leading the score in JABS before the set ends. An unresolved tie leaves the screen blank. In Grand Finals, JABS chooses Winner or Champion automatically.

If start.gg reports a different winner from the final score in JABS, the screen follows the JABS score. Use the warning in **Edit stream state** to choose the start.gg winner if that’s the result you want on stream. If start.gg disqualifies both players, the screen waits for a final score in JABS.

Set up the other sources under **Overlays**. For Bracket View, choose a phase and pool. Active Top 8 phases refresh every 30 seconds. Other active pools refresh once a minute. Refresh completed pools by hand.

For Top 8 Matchups, load the opening matches from your event. Drag character art in the preview to adjust its position. To reuse a crop across outfits, choose **Share framing with…** under the player’s outfit, select the images that share a pose, and choose **Save group**. **Align character eyes** uses framing data from imported artwork when available. Use **Portrait zoom** to adjust how close the crop is.

To use your own font, go to **Settings → Add font…** and choose a TTF or OTF file up to 20 MB. Turn on **Include imported fonts in font lists** to see it in the font picker. Expand **Imported fonts** in Settings to remove a font. Scoreboards that used it return to their default font.

Choose **Scoreboard font** under **Edit stream state → Scoreboard appearance**. **[DEFAULT]** uses the selected style’s font. Set the font for a custom scoreboard in its editor. Use **Scoreboard text size** in Settings to resize text from bundled or imported fonts.

Use **Settings** for colors, broadcast language, and text size. **Larger** is the default text size. Choose **Smaller** for a more compact layout.

Set **Animation delay (seconds)** in **Settings** to wait before OBS overlay entrances, including built-in and custom scoreboards. The default is `0` for an immediate start. Custom scoreboard frames and text slide up and fade in together. Player photos keep their usual entrance. The delay is saved with appearance presets.

In **Settings**, choose a saved appearance preset to apply it. To create one, choose **New preset**, adjust the default settings, enter a name, and choose **Save preset**. This creates a separate preset and keeps your other saved presets.

Settings identifies the active preset and remembers it after restarting. A **modified** label means your current settings differ from that preset. Choose **Update preset** to save the changes to it. Clearing the selection or deleting the preset leaves your current appearance in place as custom settings.

To use your own OBS background, enable **Transparent background** for the overlay. In Versus Screen, turn off **Match information backdrop** to remove the center panel's background while keeping the comparison rows visible. Choose up to four comparison rows, including **Main** for the first selected character and **Pronouns** for the player’s pronouns.

For animated overlays that should start fresh when you return to their scene, enable **Shutdown source when not visible** and **Refresh browser when scene becomes active** in OBS's Browser Source properties. These settings unload the hidden page and reload it when activated. Leave them off for sources you want to keep running between scenes.

### Player Stats

Link a start.gg profile in **Players** to show recent placements. Local matches and exhibitions show up to eight placements. Tournament matches show up to five alongside **Current Run**.

### Frame Player Stats and Winner & Champion images

Open the overlay’s settings and use **Image framing**. Player Stats shows both players together, with Player 2 on the right. Winner & Champion becomes editable once a player leads the score or has a confirmed result, and shows only that player.

Click an image to select it, or use **Ctrl+click** to reach artwork behind it. Drag to move, use **+ / −** to resize, and press **F** to flip. **Adjust visual layer** selects an image by name. **Reset position** resets only the selected image. Images can scale up to 800% if needed.

Classic, Victory, and Spotlight keep artwork on the left and names, logos, and match details on the right for either winner. Character position and size carry across winners. Player Stats offers the same **Mirror character placement** option as the Versus Screen. Each screen and composition saves separate framing for photos alone, characters alone, and both together.

Choose **Highlight** under **Layout** for large player and character artwork grouped in the center, with a faint team or sponsor logo behind them. Artwork can extend behind the Winner or Champion title or your own OBS banner. The glow follows the winning side’s theme color. Use **Image framing** to adjust the same arrangement shown in OBS.

Turn off **Keep Winner / Champion title** in any winner layout to hide the title after its entrance animation. Names, logos, and artwork stay in place. In Highlight, **Show player name** controls the name separately. You can also hide photos, character art, or logos. Turn on **Show confetti** for a single burst when the result appears. Enable **Transparent background** to place Highlight over your own scene.

### Multistream

Multistream starts **Off**. Choose **2**, **3**, or **4** to show that many matches in OBS. You can switch tabs while the scoreboards are live. JABS fills the slots from the match queue, starting at the top left. Click a match to edit its broadcast names or flags. On a paired phone, tap the station number beside a match to open Quick Report. Confirming a result opens that slot for the next queued match. Choose **Off** to clear the multistream source and hide the station numbers. Open **OBS Setup** for the browser source.

### Team Battle

For an exhibition or crew battle, enter both team names and starting scores in **Team Battle**. Use **+** and **−** to track points or remaining stocks. JABS saves the scores locally. To show a team logo, put a matching file in `sponsors/`. For example, `Coolteam.png` matches **Cool Team**.

### Queue ticker

Open **Overlays → Queue ticker** and enable **Show queue ticker**. Choose how many upcoming matches to show, from one to three. Enable **Show recent results** to include up to three finished matches. If you want a logo, enable **Show logo** and choose one from the list.

Choose **Compact** or **Standard** under **Size**. Compact uses thinner rows. Choose a **Style** for the ticker, or clear it with the X to follow the live match style. Matches show their phase and round when available.

Copy the ticker URL into an OBS Browser Source at `1920×1080` and place it above the sources it should cover. The ticker sits at the bottom, with transparent space above it. Match information scrolls from left to right, while the section labels and optional logo stay fixed. Upcoming matches and recent results alternate automatically. The preview inside JABS stays still so you can check the layout.

Upcoming matches start after the current queue position. Recent results include local wins and results reported outside JABS. No reporting token is required. Unavailable or reset results stay hidden. Clearing the queue also clears the ticker.

## Player Library

Open **Players → Player Database** to find and edit saved profiles. To add someone, choose **Players → Quick Add Player**. Paste a start.gg profile link or player ID, or use **Local player** to enter a tag by hand. To import an event’s roster, choose **Import event players** beside the event selector. Save their details and character choices for each game. To use those choices in an exhibition or graphic, select the player from the suggestions as you type their name.

The **On stream** buttons open each player's saved profile. If a player is not in the library yet, JABS prepares a new draft from their current details. Use the X in the player header to close the profile. JABS asks before discarding unsaved edits.

When you select a saved player, changes to their flag, pronouns, social handle, character, or outfit in **Edit stream state** also update their library profile. Name, sponsor, and score changes apply to the current match.

In **Players**, choose **Use imported value** to show the imported start.gg value again. Clearing a field hides its value.

Use **Export library** to back up player profiles, and back up your image folders separately. The export does not include Versus Screen image positions. **Import library** adds new players and keeps existing local records.

### Check a player’s record

Open **Players → Match history** or choose **Match history** on a saved profile. Pick a game to see all saved sets, newest first. Select a player to see their set and game records and win rates. Sets without scores count only toward the set record. Choose an opponent to see just their meetings. Clear the opponent to return to the player’s full record. Clear the player to see all sets for the game. If you only know an older tally, save it as a private matchup note. It stays off the overlay and does not affect the totals.

JABS saves completed singles sets for players it can identify, even if you report elsewhere. If start.gg confirms the player leading on the scoreboard as the winner, JABS keeps the local score. Correct the score to update the result. Resetting the scores removes the current result. To keep an exhibition result before a rematch, clear the player details and select both profiles again. Deleting a profile also removes its sets. Include the database in your JABS backup to keep match history.

- Choose the pencil beside a set to correct the winner or score. Select **Save result** to update local records and win rates. This leaves the live scoreboard and start.gg unchanged. Importing the event again can replace your correction.
- Choose the trash icon beside a set and select **Confirm deletion** to remove it from local records and win rates. This leaves the live scoreboard and start.gg unchanged. Importing the event again can restore the set.
- **Add set** records a result played elsewhere. Choose a winner and date. You can leave scores blank and edit the result later.
- On the **Import from start.gg** tab, choose **Import loaded tournament** or paste one tournament URL or slug per line and select **Find events**. JABS selects the current event or the only eligible event in each tournament. Check the events, search the preview by player or round, and link players who have no start.gg ID. Choose **Save to match history** to save the selected events together. Importing the event again updates existing sets. JABS skips teams and identified disqualifications or forfeits.
- In **Overlays → Versus Screen**, choose local or start.gg results, or turn both off. Local history shows how many sets and games each player has won against the other. For their records against all opponents in this game, choose **Lifetime sets** and **Lifetime games** as comparison rows. Wins appear first. Choose **Set win rate** or **Game win rate** to show percentages. If there are more than four meetings, the list scrolls from newest to oldest.

### Scoreboard photos and logos

Sponsor logos appear automatically on built-in and custom nameplates when a file in `sponsors/` matches the player’s **Team/Sponsor**. On built-in nameplates, Player 1’s logo sits to the right of the name and Player 2’s sits to the left. Names appear in front of the logos. Player photos do not need to be enabled.

For Street Fighter 6, enable **Show character names** under **Scoreboard appearance**, or beside the custom scoreboard’s visibility switches. Each character name sits below its photo mask, beside the in-game username and icon. These positions stay fixed in custom layouts. The option is hidden for other games and JABS scoreboard styles.

To use live cameras instead of player photos, select **Use camera windows** under **Scoreboard appearance**. JABS shows the two frame outlines and hides the photos and their backdrops. Turn the option off to restore your previous photo settings. This works with built-in and custom scoreboards for games that have photo frames.

1. Under **Download mask (PNG)**, choose **Both players** for one scene with two feeds. For separate scenes, download **Player 1** for the left window and **Player 2** for the right. JABS saves each PNG in Downloads and shows its filename.
2. In OBS, create a 1920 × 1080 scene for the camera or cameras. Inside that scene, use top-left alignment and enter the size and X and Y positions shown in JABS. Move and resize each feed to frame the player while keeping the scene in place.
3. Add the camera scene above gameplay and below the scoreboard. Apply the **Image Mask/Blend** filter to the camera scene, select **Alpha Mask (Alpha Channel)** and choose the downloaded PNG. Align the camera scene with the game capture. Camera windows use the original frames even when **Extend above** is enabled for photos.

Enable **Player photos in scoreboards** under **Edit stream state → Scoreboard appearance**. In **Players**, choose a photo mode:

- **Contained** keeps the photo inside its frame.
- **Extend above** lets photos and placeholders rise above the frame. In the OBS Browser Source’s **Properties**, set **Width** to **1920** and use the height for your game.

| Game | OBS height |
| --- | --- |
| Avatar Legends | 1115 |
| Ultimate Marvel vs. Capcom 3 | 1110 |
| Guilty Gear Strive | 1080 |
| Other games that support Extend above | 1140 |

JABS keeps the extra space when you switch photo modes, so the scoreboard stays in place. If a game needs a taller source and you leave it at 1080, photos stay inside their frames. In Mortal Kombat 1 and Knock Off: The Battle for Imagination, photos always stay inside their frames.

New and replaced photos frame automatically in the preview and OBS. For transparent cutouts, JABS estimates a head-and-shoulders crop. Other photos use the whole image. Unusual poses may need a manual adjustment.

To adjust a photo:

1. Choose a game and the **Player 1** or **Player 2** preview.
2. Drag the photo to move it. Use **+ / −** to resize it and **F** to flip it.
3. Choose **Both sides** under **Apply framing to** if you want the same adjustments in both player positions.
4. Choose **Save player**.

Each game, side, and photo mode keeps its own position, size, and flip settings. **Auto frame** replaces the saved crop with automatic framing and resets those adjustments for the selected side or both sides. **Reset framing** resets position, size, and flip while keeping the current crop.

With **Extend above**, the dashed line marks the top of the original frame. The preview shows the extra space while you adjust the photo.

Built-in and custom scoreboards use the same photo areas for each game. Player photos are unavailable for Smash Ultimate.

To show a logo behind the photos, choose one option in **Edit stream state**:

- **Tournament logo behind players** (or **Exhibition logo behind players**): choose a logo under **Scoreboard appearance**.
- **Sponsor logos behind players:** add logos to `sponsors/`, with filenames matching each player's team or sponsor.

Selecting one option turns the other off. After adding logo files, choose **Reload assets**.

## Add artwork and photos

Choose a game, then open **Media → Import Game Assets**. In **Browse artwork**, pick a pack directory to preview its images and read its credits. Choose **Download pack** to add the artwork. If you already have part of the pack, **Download missing images** fills in the rest. JABS fills empty character files with the first outfit. It keeps existing artwork and adds different images as numbered outfits.

If a pack offers **Import eye positions**, use it to save framing data for the matching artwork in your library. JABS uses it to frame faces in Top 8 Matchups and other small portraits. Add a file to the game’s `portraits/` folder when you want JABS to use your own crop. Use **Import from a folder** if you already downloaded and unzipped the pack.

Open **Media → Open assets folder**, or choose a specific folder from **Media**. Add or edit your files, then return to JABS to pick up the changes. Use **Media → Reload assets** to force a refresh.

| Media | Folder | Filename |
| --- | --- | --- |
| Character art | `game-assets/<game>/characters/` | Character name |
| Player photo | `players/` | Player tag |
| Player headshot | `player_headshots/` | Player tag |
| Sponsor logo | `sponsors/` | Team/Sponsor |
| Tournament logo | `tourney-logos/` | Choose it in JABS |

Use PNG, JPEG, or WebP. Transparent player photos work best. A `1024×1536` cutout is a useful starting size, but scoreboard photos do not need a square canvas or extra padding. If a player has both a headshot and a regular photo, the scoreboard uses the headshot.

Transparent margins around character art and player photos are trimmed for most overlays. Scoreboard photos use the original image and fit its visible content. Original files stay unchanged. If older framing looks too large, use **Reset position** and adjust the image again.

Use the character and outfit selectors at the top of **Overlays** to update the current match. They stay visible while you scroll. For saved players, these choices also update their defaults for that game. Each overlay keeps its own image framing.

In **Overlays → Versus Screen**, choose **Standard** or **Compact** under **Information layout**. Compact uses a narrower panel that starts at the top and ends below its content. Each layout remembers its own display settings and image framing. Standard is the default and keeps existing framing. Turn off **Show scrolling rails** to hide the side bands.

JABS checks for new character names and aliases when it opens. If you’re offline, it uses the last saved roster or the one bundled with the app. Artwork stays on your computer.

Selecting a game may create empty character files. Import a pack or replace these files with your own artwork. Numbered filenames such as `Mario-1.png` and `Mario-2.png` add outfits. See [Game artwork](game-assets/README.md) for naming details.

In Versus Screen, Top 8 Generator, and YouTube Thumbnail Generator, drag either the photo or character art to move it. Click a visible part of the image to select it, or use `Alt+click` when images overlap. **Reset position** restores the selected image's position and size.

With an image selected, arrow keys move it, `Shift` + arrows moves it farther, `+` / `-` resizes it, and `F` flips it.

With **Mirror character placement** on, Player 2’s character art starts flipped, even with a different file. Use **F** to override the flip for that image. Position and size mirror across sides for the same artwork or a shared group. Turn mirroring off to restore manual framing and adjust each side separately. Player photos keep the same placement in both modes. Standard and Compact save separate framing.

### Share framing across artwork variants

Choose **Vertical** in the Top 8 Generator for eight equal columns. In **Mosaic** and **Neon**, the first four places keep separate framing. Fifth and seventh place share framing for matching artwork. Each layout remembers separate crops for character art, player photos, and both together.

In the Top 8 Generator, Versus, Player Stats, or Winner & Champion preview, select a character image as your reference. Choose **Share framing with…**, select variants with the same pose, then choose **Save group**.

Use **Select all artwork** if every variant has the same pose. Each image keeps its own flip. Each screen and layout keeps its own group framing. If you want to apply the group’s placement to images you already adjusted, check **Use group framing on images you already adjusted**.

To move an image, select the destination group, check the image, and save. To remove a variant, clear its checkbox and save. To ungroup all images at once, select the group and choose **Delete group**. The images stay in your artwork folder and return to individual framing.

## Custom scoreboards

Import a transparent PNG at `1920×1080`, up to 20 MiB. Position the player names, scores, and other fields over your frame, choose a font under **Appearance**, then choose **Use in OBS**. Your layout appears through the regular Scoreboard source URL.

Layout changes save automatically. Move each sponsor logo independently of the player name. The logo appears only where your frame has visible artwork. Select a name, score, logo, or other element to adjust its position, size, and alignment. Drag it to move it, use arrow keys for 1 px adjustments, or hold `Shift` for 10 px. `Alt+click` selects elements underneath. **Mirror to Player 1/2** copies its size and placement to the opposite side. Each side remains editable.

Team/Sponsor names use the theme’s primary color for Player 1 and secondary color for Player 2. Under **Appearance**, turn off **Use theme colors for Team/Sponsor** to choose one color for both. Saved custom colors stay in use until you enable theme colors.

Select a flag and adjust **Flag slant** from 0% to 200%. To square off both flags while keeping their saved angles, turn off **Slant flags** under Appearance. Slanted flags use the same proportions as the built-in scoreboards. Set the slant to 0% to use straight edges and set your own width. Turn on **Clip flag to frame** to trim the flag to the visible parts of your PNG.

At the bottom of **Appearance**, use **Broadcast extras** to enter left and right rail text and choose which rails appear. The center rail uses match details.

## Top 8 graphics and thumbnails

Top 8 Generator can import completed event standings or use players you enter yourself. YouTube Thumbnail Generator can use the match on stream or a manually entered matchup. Choose the game, fill in the players, and adjust the appearance and artwork in the preview.

To put a recurring series URL on the Top 8 graphic, enter it under **Custom start.gg link**. Clear that field to show the imported event link.

For a custom header background, use a `1920×160` image. Drag character artwork to position it and press `+` or `-` to resize it. The Top 8 Generator remembers framing for the same outfit and layout in future graphics. Use **Reset saved framing** to restore the automatic crop.

Use **Save player defaults** on an entrant to remember their character choices for that game or save a preferred tag, flag, X handle, or photo. Choose a saved player in the tag field first if you want to update their existing profile.

Download the finished PNG from the toolbar. Top 8 graphics export at `1920×1080` and thumbnails at `1280×720`. You can return to an unfinished graphic after switching tabs. Download it before closing or updating JABS, since the complete graphic draft is only kept while JABS is open.

## Back up or move a JABS setup

Open **Help → Create backup** and leave all three options checked to save your settings, SQLite data, and assets in one ZIP. Settings include the saved overlay framing. The SQLite option includes players, their defaults, and saved match data. The assets option includes the artwork those placements use and any fonts you imported. Keep a copy of the ZIP somewhere you can reach from another computer.

On the target computer, open **Help → Restore backup**, choose the ZIP, and select what to restore. When you restart, JABS saves a safety copy of your current data before applying the restore. Assets with matching paths are replaced. Other asset files stay in place. Your start.gg token and paired devices stay with their original installation.

Use the same edition to move an entire setup, including FUNDA’s custom overlays. Between editions, JABS can bring over shared player profiles and artwork. Custom scoreboards stay with their edition.

## Troubleshooting and support

- **Blank overlay:** check the Browser Source URL and active match, then use OBS's **Refresh cache of current page**. Winner & Champion needs a score leader or a confirmed result.
- **Missing image:** check its folder and filename, then reload assets. Keep only one image matching each player or sponsor name.
- **Wrong fonts or a blank overlay after an update:** copy the overlay URL from the running JABS app into the affected Browser Source, then choose **Refresh cache of current page**.
- **Rejected report:** refresh the set and check your reporting permissions before retrying. Another organizer may have changed the result.

For other problems, open **Help → Diagnostics & support** and export a report. Email **akatsatech@gmail.com** with what happened and roughly when, and attach the report after reviewing it. JABS does not send it automatically. Reports leave out tokens, player text, saved settings, and personal file paths.

If JABS cannot open, its logs are in the application-data folder:

| System | Logs folder |
| --- | --- |
| Windows | `%APPDATA%\gg.jabs.desktop\logs` |
| macOS | `~/Library/Application Support/gg.jabs.desktop/logs` |
| Linux | `$XDG_DATA_HOME/gg.jabs.desktop/logs`, usually `~/.local/share/gg.jabs.desktop/logs` |
