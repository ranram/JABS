export const en = {
  // Common labels and actions
  common: {
    language: 'Language',
    // Language choices
    languages: {
      en: 'English',
      es419: 'Español (Latinoamérica)'
    },
    // Common actions
    actions: {
      copy: 'Copy',
      close: 'Close',
      cancel: 'Cancel',
      done: 'Done',
      previous: 'Previous',
      next: 'Next',
      resetScores: 'Reset scores',
      swapPlayers: 'Swap players',
      select: 'Select…'
    },
    // Status labels
    status: {
      live: 'Live',
      sending: 'Sending',
      loading: 'Loading…',
      reconnecting: 'Reconnecting',
      ready: 'Ready',
      working: 'Working',
      pending: 'Pending',
      completed: 'Completed',
      onStream: 'On Stream'
    },
    // Match details
    match: {
      bestOf: 'Best of {{count}}',
      firstTo: 'First to {{count}}',
      topanga: 'Topanga Rules',
      topangaDescription:
        'First to 7 wins, with a two-win lead required. The first player to reach 10 wins takes the match regardless of the lead.',
      seed: 'Seed {{seed}}',
      set: 'Set {{id}}',
      stream: 'Stream',
      versus: 'vs',
      finalScore: 'Final Score: {{one}} - {{two}}'
    },
    flags: {
      none: 'No flag selected',
      pride: 'Pride: {{name}}',
      prideNames: {
        agender: 'Agender',
        aromantic: 'Aromantic',
        asexual: 'Asexual',
        bigender: 'Bigender',
        bisexual: 'Bisexual',
        demisexual: 'Demisexual',
        gay: 'Gay',
        genderfluid: 'Gender Fluid',
        genderqueer: 'Genderqueer',
        intersex: 'Intersex',
        lesbian: 'Lesbian',
        nonbinary: 'Non-binary',
        pansexual: 'Pansexual',
        polyamory: 'Polyamory',
        polysexual: 'Polysexual',
        transgender: 'Transgender'
      }
    },
    // Media folders
    pagination: 'Page {{page}} of {{totalPages}}'
  },
  // OBS overlays
  overlay: {
    playerDetails: 'Player details',
    characterPortraits: 'Selected character portraits',
    invalidTitle: 'Invalid overlay URL',
    invalidBody:
      'Use /overlay/active/main, /overlay/active/winner, /overlay/active/versus, /overlay/active/stats?player=1, /overlay/active/top-eight-matchups, /overlay/commentators, /overlay/active/bracket, or a supported fixed game route.',
    waiting: 'Waiting for a match…',
    broadcastInformation: 'Broadcast information',
    winnerAnnouncement: 'Winner',
    championAnnouncement: 'Champion',
    stats: {
      title: 'Player Stats',
      recentPlacements: 'Recent Placements',
      currentRun: 'Current Run',
      loading: 'Loading tournament results…',
      unavailable: 'Results are temporarily unavailable. Retrying…',
      placementsUnavailable: 'Recent placements could not be loaded. Retrying…',
      runUnavailable: 'The tournament run could not be loaded. Retrying…',
      incompleteRun: 'Some matches could not be loaded. Retrying…',
      noMatches: 'No completed matches yet',
      linkProfile: 'Link a start.gg player profile to show recent placements.',
      invalidPlayer: 'Use ?player=1 or ?player=2 in the Player Stats URL.',
      runPage: 'Matches {{first}}–{{last}} of {{total}}'
    },
    // Top 8 Matchups
    topEightMatchups: {
      title: 'Top 8 Matchups',
      winners: 'Winners',
      losers: 'Losers',
      loading: 'Loading Top 8 Matchups…'
    },
    versus: {
      upcomingMatch: 'Upcoming match',
      fromLosers: 'From the losers bracket',
      location: 'Location {{country}}',
      locationUnknown: 'Location unknown',
      representing: 'Representing {{sponsor}}',
      stats: { age: 'Age', sponsor: 'Sponsor', seed: 'Seed', nickname: 'Nickname', main: 'Main', pronouns: 'Pronouns', lifetimeSets: 'Lifetime sets', lifetimeGames: 'Lifetime games', setWinRate: 'Set win rate', gameWinRate: 'Game win rate' },
      games: 'Games',
      scoredGames: 'Recorded games',
      localUnavailable: 'Local history unavailable',
      localSet: 'Local set',
      online: 'Online',
      offline: 'Offline',
      headToHead: 'Head-to-head',
      noHeadToHead: 'No head-to-head results found',
      noPlacements: 'No recent placements found',
      win: 'W',
      loss: 'L'
    },
    playerScore: '{{player}} score {{score}}'
  },
  // Operator interface
  operator: {
    mobilePairing: {
      verifyCode: 'Approve only if this code matches the one on your phone.',
      allowControls: 'Control the queue and live scores',
      allowReporting: 'Report results to start.gg',
      reject: 'Reject',
      approve: 'Approve device',
      device: 'Device {{id}}',
      readOnly: 'View bracket',
      revoke: 'Revoke',
      title: 'Pair Device',
      comingSoon: 'Coming Soon!',
      instruction: 'Connect both devices to the same network. In the JABS Quick Score mobile app, open JABS Desktop and scan this code.',
      qrCode: 'Device pairing QR code',
      pairedDevices_one: '{{count}} paired device',
      pairedDevices_other: '{{count}} paired devices',
      connected: 'Device paired.',
      failed: 'Could not start pairing.',
      newCode: 'New code',
      disconnect: 'Disconnect all',
      showCode: 'Show QR code'
    },
    ux: {
      obsSetup: 'OBS setup',
      automatic: 'Auto',
      requiredNames: 'Enter the display name and both player names before saving.',
      streamMatch: 'On stream',
      noMatch: 'No match selected',
      save: {
        saved: 'Autosave on',
        pending: 'Edits pending',
        saving: 'Saving…',
        blocked: 'Edits not sent'
      },
      result: {
        local: 'Exhibition · No start.gg reporting',
        reported: 'Result reported to start.gg',
        ready: 'Ready to report to start.gg',
        pending: 'Result not reported to start.gg'
      },
      scoreShortcuts: 'Keyboard shortcuts',
      matchDetails: 'Display name & station',
      scoreboardAppearance: 'Scoreboard appearance',
      playerDetails: 'Flag & player details',
      setup: 'Tournament & API setup',
      saveError: 'These changes have not been saved. Check the fields or try again.',
      retrySave: 'Retry saving',
      inspectMatch: 'Review {{one}} versus {{two}}',
      loadingQueue: 'Loading queue…',
      queueConnection: 'Waiting for JABS to reconnect.',
      queueEditing: 'Waiting for you to finish editing the queue.',
      streamEditing: 'Waiting for you to finish editing stream state.',
      queueWorking: 'Waiting for the current action or save to finish.',
      noPrevious: 'You are at the beginning of the queue.',
      noNext: 'There are no more queued matches.',
      queuePosition: 'Queue position'
    },
    queue: {
      topEightAutomatic: 'Queue Top 8 automatically',
      topEightNotDetected:
        'JABS could not identify a single Top 8 bracket. Check the event structure or queue the matches manually.',
      topEightConfirm: 'Send all Top 8 matches to the match queue?',
      topEightHelp:
        'Add the missing, unreported matches in the order shown. Existing queue entries and the match on stream stay in place. A Grand Finals reset is included when start.gg lists it.',
      topEightAlreadyQueued: 'All detected Top 8 matches are already queued or reported.',
      topEightYes: 'Yes, add matches',
      topEightNo: 'No, cancel',

      refreshStale: 'Queue may be out of date',
      refreshFailed: 'start.gg could not refresh the queue. Displayed matches may be out of date. JABS will retry automatically.',
      pauseReasons: {
        inactivity: 'Paused after inactivity. Review the queue before continuing.',
        'event-changed': 'Paused because the event changed.',
        disconnected: 'Paused because no operator is connected to this event.',
        'match-changed': 'Paused because the live match changed.'
      },
      pausedCountdown: 'Paused · {{time}} remaining',
      title: 'Match queue',
      open: 'Queue ({{count}})',
      matchCount_one: '{{count}} match',
      matchCount_other: '{{count}} matches',
      loadFailed: 'Could not load the match queue.',
      actionFailed: 'Could not update the queue.',
      chooseEvent: 'Choose an event',
      advance: 'Advance to next match',
      delay: 'Delay before next match (minutes)',
      upNext: 'Up next',
      current: 'Current',
      reported: 'Reported',
      reportedHelp: 'Reported to start.gg.',
      completedHelp: 'Winner established. Result not reported to start.gg.',
      previous: 'Previous match',
      next: 'Next match',
      pause: 'Pause queue',
      resume: 'Resume',
      start: 'Start queue',
      clear: 'Clear queue',
      add: 'Add match to queue',
      queued: 'Queued · #{{position}}',
      send: 'Send to stream',
      remove: 'Remove',
      moveTop: 'Move to top',
      moveBottom: 'Move to bottom',
      moveUp: 'Move up',
      moveDown: 'Move down',
      moved: 'Match moved to position {{position}}.',
      order: 'Queued matches',
      countdown: 'Next match in {{time}}',
      otherEvent:
        'This queue belongs to another event. Return to that event to continue, or clear the queue to prepare a new one.',
      emptyHelp: 'Add matches from the Set Selector. Adding a match leaves the current stream unchanged.',
      modes: {
        manual: 'Manual',
        report: 'After result is reported',
        'winner-delay': 'Delay after a winner is decided'
      },
      help: {
        manual: 'Use Previous and Next to change the match on stream.',
        report: 'Advance when start.gg confirms the current result, including reports made outside JABS.',
        'winner-delay':
          'The queue waits the chosen number of minutes after the current set has a winner, then advances to the next match. Playing time does not count.'
      },
      status: {
        empty: 'Queue is empty',
        paused: 'Paused',
        'waiting-winner': 'Waiting for winner',
        'waiting-report': 'Waiting for result report',
        countdown: 'Countdown',
        'waiting-edits': 'Waiting for current edits or reporting to finish',
        'waiting-players': 'Waiting for opponents · checking this match every 15 seconds',
        loading: 'Loading next match…',
        finished: 'Queue finished'
      }
    },
    support: {
      title: 'Diagnostics & support',
      description: 'Tell us what happened and when. Export a report and attach it to your email.',
      export: 'Export report',
      openFolder: 'Open logs folder',
      desktopOnly: 'Logs are available in the JABS desktop app.',
      privacy: 'Reports omit tokens, player details, and saved settings. Nothing is sent automatically.',
      copyEmail: 'Copy email',
      copied: 'Support email copied.',
      failed: 'JABS could not complete this action. Try again.'
    },
    backup: {
      create: 'Create backup',
      restore: 'Restore backup',
      createHint: 'Choose what to include. JABS saves it all in one ZIP. Your start.gg token and device pairing stay on this computer.',
      restoreHint: 'Choose a JABS backup ZIP and review what you want to restore.',
      choose: 'Choose ZIP',
      chooseAnother: 'Choose another ZIP',
      save: 'Save backup',
      saved: 'Backup saved.',
      prepare: 'Prepare restore',
      ready: 'Restart JABS to restore your backup',
      safetyCopy: 'On restart, JABS saves a safety copy here before it restores your data.',
      restart: 'Restart and restore',
      later: 'Restart later',
      error: 'Backup or restore failed',
      retry: 'Check the ZIP and destination folder, then try again.',
      restored: 'Backup restored. Your safety copy is in the backup-recovery folder.',
      restoreFailed: 'The restore could not finish. Your safety copy is in the backup-recovery folder.',
      restoreNotStarted: 'JABS could not prepare the restore. Your current data is still in place. Check the ZIP and available disk space before trying again.',
      editionMismatch: 'This ZIP came from another JABS edition. You can bring over player profiles and assets. Overlay settings and framing need the same edition.',
      mergeHint: 'JABS adds missing profiles and merges artwork on restart. Files with the same path are replaced. Custom scoreboards stay with their edition.',
      replaceHint: 'JABS saves a safety copy first. On restart, your selected settings and database data are replaced. Assets are merged, replacing files with the same name.',
      parts: {
        settings: { label: 'Settings and overlay layouts', hint: 'Appearance, custom scoreboards and saved overlay framing.' },
        database: { label: 'SQLite database', hint: 'Players, character defaults, per-player framing and saved match data.', shared: 'Add player profiles and game defaults. Keep existing profiles and edition-specific placements.' },
        assets: { label: 'Assets', hint: 'Character artwork, portraits, photos, logos, imported fonts and custom scoreboards.' }
      }
    },
    help: {
      title: 'Help',
      tutorials: 'Tutorials',
      supportDevelopment: 'Support JABS on Ko-fi',
      next: 'Next',
      previous: 'Back',
      done: 'Done',
      close: 'Close guide',
      progress: '{{current}} of {{total}}',
      missing: 'Complete the earlier steps to make this section available. You can go back or continue.',
      failed: 'Could not open this guide. Try again from Help.',
      tokenLink: 'Open start.gg token instructions',
      guides: {
        artworkImport: 'Download game artwork',
        multistream: 'Run a multistream',
        teamBattle: 'Score a team battle',
        backupRestore: 'Back up and restore JABS',
        quickStart: 'Quick Start',
        tournament: 'Run a tournament',
        matchQueue: 'Use the Match Queue',
        exhibition: 'Run an exhibition',
        topEight: 'Create a Top 8 graphic',
        thumbnail: 'Create a YouTube thumbnail',
        tokens: 'Connect a start.gg token',
        library: 'Use the Player Library',
        folders: 'Media assets and folders',
        media: 'Move and resize images',
        scoreboard: 'Create a custom scoreboard'
      },
      steps: {
        artworkChooseGame: { title: 'Choose a game', body: 'Pick the game you want artwork for. **Import Game Assets** becomes available in Media.' },
        artworkDownload: { title: 'Preview and download a pack', body: 'Open **Media → Import Game Assets**. Choose a pack to preview its artwork and see who made it. Download the pack, fill in missing files, or import eye positions when offered.' },
        multistreamQueue: { title: 'Assign matches to stations', body: 'Queue matches for the current event. Choose **2**, **3**, or **4** in Multistream. JABS fills the stations in queue order. Choose **Off** when you’re done.' },
        multistreamReport: { title: 'Score the active matches', body: 'Use the score controls for each station and confirm the result before reporting. As each match finishes, the next match takes its station.' },
        multistreamObs: { title: 'Add the scoreboards in OBS', body: 'Open **OBS Setup** and copy the Multistream URL. Add it as a 1920 × 1080 Browser Source above the game feeds. Each station sits over a 960 × 540 feed.' },
        teamBattleSetup: { title: 'Set up your teams', body: 'Enter both team names, choose flags, and set starting points or stocks. A matching filename in the sponsors folder supplies the team logo.' },
        teamBattleObs: { title: 'Put Team Battle on stream', body: 'Copy the Browser Source URL from **OBS Setup**. Update points or stocks in JABS as the exhibition goes on.' },
        backupCreate: { title: 'Save a backup ZIP', body: 'Open **Help → Create backup**. Leave all three options checked for a full copy, or choose what you need. Save the ZIP somewhere you can reach from a spare computer.' },
        backupApply: { title: 'Restore from a backup', body: 'Open **Help → Restore backup**, choose the ZIP, and review its contents. On restart, JABS saves a safety copy of your current data before applying the restore.' },
        queueAdd: {
          title: 'Add upcoming matches',
          body: 'Load a tournament and choose an event. In Set Selector, **Add match to queue** prepares matches without changing the stream. **Send to stream** starts an empty queue with the selected match. Queued **TBD** opponents fill in as the bracket updates.'
        },
        queueOpen: {
          title: 'Open the match queue',
          body: 'Open **Matches → Queue**, or choose **Queue** beside **Clear player details**. Each queue belongs to **one event** and holds up to **100 matches**; for Top 8, choose **Queue Top 8 automatically**, review the list, and confirm with **Yes, add matches**. Adding these matches leaves the current stream and playback state unchanged.'
        },
        queueOrder: {
          title: 'Read the queue',
          body: '**Current** marks your place in the queue. **Up next** is the next unplayed match. **Completed** means JABS recorded a local winner. **Reported** means start.gg confirmed the result. Sending the next match to stream keeps completed matches in their existing positions.'
        },
        queueModes: {
          title: 'Choose how to advance',
          body: '**Manual** waits for you to change matches. **After result is reported** waits for start.gg to confirm the result, including reports made outside JABS. **Delay after a winner is decided** starts the timer when the match has a winner. Changing modes starts the queue if matches remain.'
        },
        queuePlayback: {
          title: 'Start, pause, and resume',
          body: '**Start queue** keeps an unreported queued match already on stream or loads the next unfinished match. **Pause queue** and **Resume** control automatic advancement. **Previous match** and **Next match** pause it. **Clear queue** removes the list and leaves the match on stream. For **TBD opponents**, JABS checks every **15 seconds** and keeps the current match visible.'
        },
        queueEdit: {
          title: 'Reorder or remove matches',
          body: 'Use the arrows to move upcoming matches. **Pause first** to move Current or earlier entries. **Removing Current** loads Up next and preserves the running or paused state. With **no next match**, the queue stops and leaves the broadcast visible. Removing other entries keeps Current in place.'
        },
        queueTiming: {
          title: 'Set the delay',
          body: 'For a delay, choose **1–30 minutes**. Editing minutes preserves the running or paused state and **resets an existing countdown** to that duration. Automatic advancement waits while you edit, save, or report.'
        },
        queueSaved: {
          title: 'Return to your queue',
          body: 'Queue order and local scores are saved. Restarting JABS or losing the connection **stops automation**. Check Current before continuing. After a queue finishes, add more matches and use **Start** to continue with them. Clear the existing queue before preparing one for a **different event**.'
        },
        assetFolders: {
          title: 'Find your media folders',
          body: 'Open **Media → Open assets folder**, or choose a specific folder from Media. Character folders follow the **selected game**. Images can be **PNG, JPEG, or WebP**.'
        },
        assetCharacters: {
          title: 'Add character artwork',
          body: 'Open **Character art** for the selected game. Replace empty files with your artwork, **keeping their names**. Numbered filenames add outfits.'
        },
        assetPhotos: {
          title: 'Add player photos',
          body: 'Name photos after the **player’s tag**. Use Player photos for transparent cutouts and Player headshots for square scoreboard photos. **Headshots take priority** on scoreboards. Check each player’s photo in Players.'
        },
        assetLogos: {
          title: 'Add sponsor and tournament logos',
          body: 'Name sponsor logos after the **player’s team or sponsor**. Tournament logos can have any name. **Choose the logo** you want in the overlay settings.'
        },
        assetReload: {
          title: 'Refresh your images',
          body: 'Choose **Reload assets** after adding or replacing files. Then select your artwork in JABS and adjust its framing in the preview.'
        },
        quickWelcome: {
          title: 'Welcome to JABS!',
          body: 'Set up a tournament or exhibition, then add your overlays to OBS. These menus work across tabs. Use **Players** for profiles and **Matches** for the Set Selector and queue. You can reopen this tour from **Help → Quick Start**.'
        },
        quickTournament: {
          title: 'Organize a tournament stream',
          body: 'Paste your start.gg tournament link and choose **Load events**. Select an event, narrow the list by phase or pool, then open a match and choose **Send to Stream**.'
        },
        quickExhibition: {
          title: 'Or run an exhibition',
          body: 'Without a tournament loaded, use **Edit stream state** to choose a game and players. If you already loaded a tournament, choose **Bracket → Unload tournament** first.'
        },
        quickStream: {
          title: 'Prepare the match and keep score',
          body: 'Choose players, characters, and styling in **Edit stream state**. Changes **save automatically**. Use the live controls to keep score.'
        },
        quickAssets: {
          title: 'Add your media assets',
          body: 'Use **Media** to open the folders for character art, player photos, and logos. Add your images, then choose **Reload assets** to use them in overlays and graphics.'
        },
        quickReporting: {
          title: 'Send results to start.gg',
          body: 'You must have **reporting permission** for the currently loaded tournament. **Report result** updates the final score on start.gg, ends the set, and advances the bracket.'
        },
        quickLibrary: {
          title: 'Reuse player details',
          body: 'Open **Players → Player Database** to save profiles, photos, and character choices for each game. Choose saved players when setting up matches to fill in their details. You can add these later.'
        },
        quickFinish: {
          title: 'Ready when you are',
          body: 'Start with a tournament link or set up an exhibition in **Edit stream state**. Open **Help** for guides on player artwork, custom scoreboards, and other tools.'
        },
        tournament: {
          title: 'Load your tournament',
          body: 'Paste the start.gg tournament link, then choose **Load events**. Public tournaments work **without a token**.'
        },
        event: {
          title: 'Choose an event',
          body: 'Select the event you are running. **Phase, pool, and station filters** help narrow the match list.'
        },
        sets: {
          title: 'Send a match to stream',
          body: 'Search for the players or round and open a match. Choose **Send to Stream** to load it into the overlays.'
        },
        stream: {
          title: 'Prepare the match',
          body: 'Check the names, characters, flags, and **match format**. JABS checks and **saves your edits** before updating OBS.'
        },
        obs: {
          title: 'Connect OBS',
          body: 'Copy a URL from this menu into an OBS Browser Source at **1920×1080**. **Keep JABS running** while broadcasting. For overlays that should replay their animation when you return to a scene, enable “Shutdown source when not visible” and “Refresh browser when scene becomes active”.'
        },
        exhibition: {
          title: 'Start without a tournament',
          body: 'If a tournament is loaded, choose **Bracket → Unload tournament** first. This **clears the live match** so you can prepare an exhibition.'
        },
        game: {
          title: 'Choose the game',
          body: 'Choose the game in **Edit stream state** to set the match rules and available artwork. You can choose a different scoreboard style.'
        },
        players: {
          title: 'Choose the players',
          body: 'Enter tags or choose players from the suggestions, then pick their characters and outfits. Choosing **saved players** fills in their details and lets you check their head-to-head history.'
        },
        scores: {
          title: 'Keep score locally',
          body: 'Use the score controls as games finish. Exhibition formats include first-to matches and Topanga Rules. **Local score changes are separate from reporting to start.gg**.'
        },
        topEight: {
          title: 'Prepare a Top 8 graphic',
          body: 'Choose a game, tournament name, and headline. Load **final start.gg standings** or fill in the placements yourself.'
        },
        assets: {
          title: 'Add your artwork',
          body: 'Open a folder from **Media**. Name your files after the player, sponsor, or character, then choose **Reload assets**.'
        },
        placements: {
          title: 'Fill in the placements',
          body: 'Check the **players**, sponsors, characters, outfits, and flags. You can pick **saved players** from the name suggestions.'
        },
        topEightExport: {
          title: 'Adjust and export',
          body: 'Drag artwork in the preview to frame each player, then download the **1920×1080 PNG**. The export uses your **original artwork**.'
        },
        thumbnail: {
          title: 'Prepare a thumbnail',
          body: 'Choose a game, tournament name, and headline. Use the **match on stream** or enter **your own players**.'
        },
        thumbnailPlayers: {
          title: 'Set up both players',
          body: 'Choose each player’s name, sponsor, character, outfit, and flag. Pick a **saved player** to fill in the details you’ve already set up.'
        },
        thumbnailExport: {
          title: 'Frame your thumbnail',
          body: 'Position the artwork in the live preview, then download the **1280×720 PNG**. Character art and player photos can be **moved independently**.'
        },
        tokenPurpose: {
          title: 'When you need a token',
          body: 'Public tournament browsing and local OBS controls work **without a token**. Add a token to **report results** or use authenticated browsing.'
        },
        tokenCreate: {
          title: 'Create a start.gg token',
          body: 'Follow the official instructions below to create a token in start.gg **Developer Settings**. Copy it when it is shown, then paste it into **API access**.'
        },
        tokenStorage: {
          title: 'Save or use for this session',
          body: '**Save token** uses your operating system’s secure credential storage. If that storage is unavailable, **Use for session** keeps it in memory **until JABS closes**.'
        },
        reporting: {
          title: 'Reporting needs permission',
          body: 'Your start.gg account must have **reporting permission** for the tournament. JABS asks for **confirmation** and checks the current set before sending a result.'
        },
        library: {
          title: 'Open Players',
          body: 'Open **Players → Player Database** to save player details and their usual characters for future matches. Choose **Next** to open the library.'
        },
        libraryFind: {
          title: 'Add a player',
          body: 'Look up a start.gg profile, add a local player, or use a player already on stream. **Import event players** beside the event selector to add a tournament’s players.'
        },
        librarySelect: {
          title: 'Find a saved player',
          body: 'Search the list and select a player to edit. Their **start.gg profiles** help tell apart players who use the same tag.'
        },
        libraryDefaults: {
          title: 'Remember a player’s setup',
          body: 'Set characters, outfits, and photo framing for each game, then choose **Save player**. In Edit stream state, changes to saved players’ flags, pronouns, social handles, and characters **save automatically**.'
        },
        libraryBackup: {
          title: 'Back up your library',
          body: '**Export library** saves your players and their settings as a JSON file. **Pictures stay in their folders**. **Import library** adds players without replacing records you already have.'
        },
        media: {
          title: 'Work in the live preview',
          body: 'Once artwork is loaded, **click an image** to select it. **Character + photo** mode starts with the character behind the player photo.'
        },
        mediaSelect: {
          title: 'Select either image',
          body: 'Click visible artwork to select it. Transparent areas let you reach the other image. **Alt+click** selects an overlapping image behind.'
        },
        mediaMove: {
          title: 'Move, resize, and flip',
          body: 'Drag to move the selected image. **Arrow keys** move it, **Shift + arrows** moves farther, **+ / −** resizes, and **F** flips it.'
        },
        mediaReset: {
          title: 'Reset one image',
          body: 'Choose **Reset position** to restore the selected image’s position, size, and flip. **The other image keeps its placement**.'
        },
        scoreboard: {
          title: 'Import a scoreboard frame',
          body: 'Choose a **transparent PNG** near **1920×1080**, enter a name, and import it. The frame can be up to **20 MB**.'
        },
        scoreboardLayout: {
          title: 'Place the live fields',
          body: 'Select a field and move it with the arrow keys. Hold Shift to move it **10 pixels** at a time. Use **Alt+click** to select overlapping fields. Under **Appearance**, turn off **Slant flags** for straight edges on both flags.'
        },
        scoreboardRails: {
          title: 'Add broadcast extras',
          body: 'Enable the **left, center, and right rails** in the editor. Left and right rails use your broadcast text. The center rail shows match context.'
        },
        scoreboardSave: {
          title: 'Layouts save automatically',
          body: 'Edits **save automatically**. The status beside the title shows whether they are saved. Choose **Use in OBS** to put this layout on air.'
        }
      }
    },
    artworkImport: {
      title: 'Import Game Assets',
      menuTitle: 'Import Game Assets ({{game}})',
      instructions: 'Unzip the {{game}} pack in Downloads, or browse to where you saved it. JABS copies the artwork you choose into your library.',
      thanks: 'Thanks to joaorb64 and the StreamHelperAssets contributors for collecting these packs.',
      wrongGame: 'Choose artwork for the selected game.',
      browse: 'Browse for downloaded artwork',
      chooseFolder: 'Find game assets',
      upstreamRelease: 'Open StreamHelperAssets release',
      gallery: 'Browse artwork',
      fromFolder: 'Import from a folder',
      loadingGallery: 'Loading artwork from StreamHelperAssets…',
      tryAgain: 'Try again',
      packDirectory: 'Pack directory',
      downloadPack: 'Download pack',
      downloadRemaining: 'Download missing images',
      packInLibrary: 'Pack in your library',
      importEyePositions: 'Import eye positions',
      eyePositionsSaved_zero: 'No new eye positions to save for this pack.',
      eyePositionsSaved_one: 'Saved the eye position for {{count}} image.',
      eyePositionsSaved_other: 'Saved eye positions for {{count}} images.',
      findCharacter: 'Find a character',
      noMatchingArtwork: 'No characters match your search.',
      willSetDefault: 'Will be set as default',
      willSetOutfit: 'Will be set as outfit {{number}}',
      willSetSeveralOutfits: 'Each image shows the outfit it will use.',
      numberedOutfit: 'Outfit {{number}}',
      inLibrary: 'In your library',
      downloading: 'Downloading artwork…',
      saving: 'Adding artwork to your library…',
      cancelling: 'Cancelling download…',
      cancelDownload: 'Cancel download',
      downloadResult: '{{installed}} added to your library · {{preserved}} local files kept',
      downloadRetry: 'Some artwork could not be saved. You can retry the download.',
      previewUnavailable: 'Preview unavailable',
      baseConfig: 'Game config',
      credits: 'Source credits',
      creditsMissing: 'For source credits, see the StreamHelperAssets release.',
      filenameBased: 'JABS will keep the artwork filenames in {{game}}. You can rename them in the game’s artwork folder.',
      summary: '{{ready}} ready · {{present}} already present · {{conflict}} local files kept · {{skipped}} skipped',
      artworkTable: 'Artwork by character and outfit',
      character: 'Character',
      outfitLabel: 'Outfit',
      defaultOutfit: 'Default',
      render: 'Render',
      portrait: 'Portrait',
      status: {
        ready: 'Ready',
        present: 'Already present',
        conflict: 'Local file kept',
        missing: 'Unavailable'
      },
      select: {
        render_one: 'Import {{count}} render',
        render_other: 'Import {{count}} renders',
        portrait_one: 'Import {{count}} portrait',
        portrait_other: 'Import {{count}} portraits'
      },
      confirm_one: 'Import {{count}} image',
      confirm_other: 'Import {{count}} images',
      result: '{{installed}} imported · {{preserved}} local files kept since preview',
      retry_one: 'One image could not be saved. Choose the source folder again to retry.',
      retry_other: '{{count}} images could not be saved. Choose the source folder again to retry.',
      retry_zero: 'JABS could not finish saving the import record. Choose the source folder again to retry.',
      openFolder: 'Open game artwork folder',
      skippedDetails: 'View skipped files and folders',
      showMore: 'Show more',
      skip: {
        invalidFile: 'Use an intact PNG, JPEG, or WebP file within the artwork size limits.',
        unknownName: 'The filename does not match a unique character in the JABS roster.',
        unknownOutfit: 'This outfit number is outside the reviewed pack layout.',
        duplicateSlot: 'More than one file matches this character, outfit, and artwork type.',
        unsupportedPack: 'Check that this folder contains a supported render or portrait pack and its config.json.'
      },
      errors: {
        onlineUnavailable: 'JABS could not reach StreamHelperAssets. Try again in a moment.',
        noOnlinePack: 'There is no online pack for this game. You can still import artwork from a folder.',
        invalidDownload: 'The downloaded file did not match the source listing or was not a valid image. Try again.',
        cancelled: 'Download cancelled.',
        invalidFolder: 'JABS could not identify one extracted game folder in Downloads. You can browse to the downloaded artwork.',
        invalidConfig: 'Check that the game folder contains a readable base_files/config.json.',
        unsupportedGame: 'The game config does not match a JABS catalog. Check that you selected the correct base config.',
        noPacks: 'JABS found no artwork folders. Extract the full or portrait pack into the game folder, then try again.',
        limits: 'This import exceeds the file or size limit. Try importing one artwork pack at a time.',
        busy: 'Wait for the current artwork operation to finish, then try again.',
        stalePreview: 'This preview has expired. Choose the source folder again.',
        nothingSelected: 'Select some artwork to import.',
        sourceChanged: 'The artwork or config changed after preview. Choose the source folder again to review the changes.',
        storage: 'JABS could not save the artwork. Check available space and permissions on the game artwork folder.'
      }
    },
    quickTools: {
      assets: 'Open assets folder',
      folders: 'Media folders',
      playerPhotos: 'Player photos',
      characterPortraits: 'Character portraits',
      headshots: 'Player headshots',
      sponsors: 'Sponsors',
      logos: 'Tournament logos',
      characters: 'Character art',
      folderFailed: 'Could not open this folder.',
      tools: 'Tools',
      bracketOptions: 'Options',
      presentation: 'Appearance',
      moreDetails: 'More details',
      playerDetails: 'Player details',
      preview: 'Preview',
      download: 'Download PNG',
      loadingPreview: 'Updating preview…',
      enterPlayers: 'Enter both player names.',
      broadcastExtras: 'Broadcast extras',
      leftRail: 'Left rail',
      centerRail: 'Center rail',
      rightRail: 'Right rail',
      importNew: 'Import a new scoreboard',
      railsHelp: 'The side rails show your broadcast text. The center rail shows match details.',
      clipSettings: 'Winner settings'
    },
    shortcutConfirm: {
      resetScoresTitle: 'Reset scores',
      resetScores: 'Reset both players’ scores?',
      clearQueue: 'Clear every match from the queue?',
      clearPlayers: 'Clear both players’ details and scores?',
      yes: 'Yes (Y)',
      no: 'No (N)'
    },
    shortcutGuide: { navigation: 'Navigation & queue', scoring: 'Scoring', matchActions: 'Match actions' },
    queueTicker: {
      settingsFailed: 'Could not load or save ticker settings.',
      retryingLoad: 'Could not load ticker settings. Retrying…',
      preview: 'Ticker preview',
      on: 'On',
      off: 'Off',
      upcomingStatus: '{{count}}/{{limit}} upcoming',
      resultsStatus_one: '{{count}} result',
      resultsStatus_other: '{{count}} results',
      composition: 'Size',
      standard: 'Standard',
      compact: 'Compact',
      showLogo: 'Show logo',
      logo: 'Ticker logo',
      title: 'Queue ticker',
      upcoming: 'Up next',
      results: 'Recent results',
      enabled: 'Show queue ticker',
      count: 'Upcoming matches',
      showResults: 'Show recent results',
      resultsHelp: 'Shows up to three completed matches from this queue. Reset or unavailable results stay hidden.',
      loading: 'Loading queue ticker…',
      saveFailed: 'Could not save the ticker settings. Try again.',
      empty: 'Add matches to the queue to show them here.'
    },
    scoreboardPhotos: {
      cameraWindows: 'Use camera windows',
      cameraSetup: 'Camera setup in OBS',
      camera: 'Camera',
      cameraSize: 'Size (px)',
      cameraHelp: 'In OBS, add a 1920 × 1080 camera scene below the scoreboard. Move and resize each feed inside that scene to fit the window shown below.',
      maskHelp: 'Apply the PNG to the camera scene with the Image Mask/Blend filter. Select Alpha Mask (Alpha Channel).',
      maskSaved: 'Saved {{filename}} in Downloads.',
      maskStarted: 'Downloading {{filename}}',
      maskFailed: 'Couldn’t save the camera mask. Check that you can save files in Downloads and try again.',
      downloadMask: 'Download mask (PNG)',
      maskSides: { both: 'Both players', left: 'Player 1', right: 'Player 2' },
      framing: 'Photo framing',
      contained: 'Contained',
      extendAbove: 'Extend above (Experimental)',
      framingHelp: 'Each mode saves its own framing. Choose a game in the photo editor to see its OBS settings.',
      obsSetup: 'OBS browser source',
      obsSize: 'For Extend above, set Width to 1920 and Height to {{height}} in the browser source properties.',
      obsContained: 'Photos stay inside their frames for this game. Use a 1920 × 1080 browser source.',
      obsUnavailable: 'Scoreboard photos are unavailable for this game.',

      saveScope: 'Apply framing to',
      savePlayerOne: 'Player 1 side',
      savePlayerTwo: 'Player 2 side',
      saveBoth: 'Both sides',
      saveScopeHelp:
        'Apply this framing and flip to both sides, or adjust each side separately. Choose Save player to keep your changes.',
      side: 'Photo side',
      unsupported: 'This game has no scoreboard photo layout.',
      recommendedSize: 'Use a head-and-shoulders photo. You do not need to resize it or add transparent margins.',
      enabled: 'Player photos in scoreboards',
      showCharacterNames: 'Show character names',
      logoBackdrop: 'Tournament logo behind players',
      sponsorBackdrop: 'Sponsor logos behind players',
      chooseLogo: 'Choose a tournament logo under <extras>Logo</extras>.',
      help: 'Prepare scoreboard photos in <players>Players</players>.',
      preparation: 'Scoreboard photo',
      reload: 'Reload images',
      imageFailed: 'Unable to load this image. Check the file and reload.',
      changed: 'This image changed. Check its framing before confirming.',
      confirmImage: 'Use current image',
      autoFrame: 'Auto frame',
      reset: 'Reset framing',
      saveFailed: 'Unable to save scoreboard photo settings. Reload and try again.',
      loadFailed: 'Unable to load scoreboard photo settings.',
      noImage: 'No matching player image.'
    },
    // Player library
    matches: {
      result: 'Result',
      rival: 'Opponent',
      eventColumn: 'Event and round',
      actions: 'Actions',
      compareWith: 'Head-to-head with {{opponent}}',
      deleteWarning: 'Deleting this player also removes their sets and matchup notes from both players’ records.',
      note: 'Private matchup note',
      noteHelp: 'You can save an older tally here. Notes stay off stream and don’t change the record.',
      saveNote: 'Save note',
      title: 'Match history',
      player: 'Player (optional)',
      opponent: 'Opponent (optional)',
      winner: 'Winner',
      date: 'Date',
      high: 'Winner’s score (optional)',
      low: 'Opponent’s score (optional)',
      event: 'Event name (optional)',
      mode: 'Play mode',
      unknown: 'Unknown',
      online: 'Online',
      offline: 'Offline',
      delete: 'Delete set',
      cancel: 'Cancel',
      save: 'Save result',
      setRecord: 'Sets (W/L)  {{wins}}–{{losses}}',
      gameRecord: 'Games (W/L)  {{score}}',
      coverage: 'Game totals include {{scored}} of {{total}} sets. The rest have no score.',
      import: 'Import from start.gg',
      add: 'Add set',
      savedSets: 'Saved sets ({{total}})',
      loading: 'Loading records…',
      empty: 'No sets saved for this selection.',
      win: 'Win',
      loss: 'Loss',
      manual: 'Manual',
      compare: 'H2H',
      deleteHint: 'Remove this set from local records and win rates? The live scoreboard and start.gg will stay unchanged.',
      editScore: 'Edit score',
      localCorrection: 'Changes apply only to your local history. The live score stays the same.',
      importCorrection: 'Changes stay on this computer. Importing this event again restores the score from start.gg.',
      edit: 'Edit',
      failed: 'Couldn’t access match history. Please try again.',
      imported: 'Sets saved or updated on this computer ({{count}}).',
      tournament: 'Tournament URLs or slugs, one per line',
      loaded: 'Import loaded tournament',
      importGames: 'Games to import',
      importHint: 'Choose games to preview all matching events. For Smash Ultimate, JABS skips doubles and Squad Strike.',
      events: 'Events to import',
      find: 'Find events',
      chooseEvent: 'Event',
      noEvents: 'No events match the import criteria.',
      wait: 'start.gg is busy. JABS will try again in a minute.',
      page: 'Reading page {{page}} of {{pages}}…',
      records: 'Records',
      sets: 'Sets to save · {{count}}',
      profiles: 'New profiles · {{count}}',
      skipped: 'Skipped · {{count}}',
      unlinked: 'Profiles left to match · {{count}}',
      round: 'Round',
      score: 'Score',
      loser: 'Loser',
      search: 'Search by player or round',
      policy: 'Only completed singles sets count. Importing again updates scores and removes results that were reset or marked as disqualifications.',
      link: 'Choose a saved profile for {{name}}',
      confirm: 'Save to match history',
    },
    players: {
      // Library navigation
      title: 'Players',
      database: 'Player Database',
      quickAdd: 'Quick Add Player',
      alreadyInDatabase: '{{name}} is already in your Player Database.',
      playerAdded: 'Added {{name}} to the Player Database.',
      saveDefaults: 'Save player defaults',
      saveDefaultsHelp: 'Choose which details to remember for this player.',
      saveNewDefaultsHelp: 'This will create a local player. To update an existing profile, select it in the player tag field first.',
      saveGameDefaults: 'Characters and lead outfit for {{game}}',
      saveNameDefault: 'Preferred player tag',
      saveFlagDefault: 'Flag',
      saveHandleDefault: 'X handle',
      savePhotoDefault: 'Player photo',
      add: 'New player',
      closePlayer: 'Close player',
      search: 'Search tags and aliases',
      searchPlaceholder: 'Tag or alias…',
      count_one: '{{count}} saved player',
      count_other: '{{count}} saved players',
      localPlayer: 'Local player',
      gameCount: 'Games: {{count}}',
      noMatches: 'No players match this search.',
      emptyLibrary: 'Your saved players will appear here.',
      onStream: 'On stream',
      fromStream: 'Open player: {{name}}',
      newPlayer: 'New player',
      choosePlayer: 'Choose a player',
      choosePlayerHelp: 'Choose a saved player to edit, or add someone new.',

      // Player details and saved choices
      detailsHeading: 'Player details',
      identityHeading: 'Linked profile and IDs',
      localId: 'Local ID',
      startggId: 'start.gg player ID',
      profile: 'Open start.gg profile',
      useImported: 'Use imported value',
      aliases: 'Other tags',
      gamesHeading: 'Game preferences',
      game: 'Game',
      chooseGameHelp: 'Choose a game to save this player’s characters and artwork.',
      characters: 'Characters, in team order',
      artwork: 'Character artwork',
      portrait: 'Character portrait',
      clearGame: 'Clear saved choices for this game',
      save: 'Save player',
      saved: 'Player saved. These defaults will apply the next time you load them.',
      defaultsSaved: 'Defaults saved for {{name}}.',
      defaultsModerated: 'Defaults saved for {{name}}. Some text was blocked.',
      defaultsSaveFailed: 'Could not save defaults for {{name}}.',
      defaultsUnlinked: 'This player is not in the library.',
      defaultsIdentityChanged: 'The linked start.gg player changed. Reload the player and try again.',
      savedWithModeration: 'Blocked changes to {{fields}} were not saved.',
      blockedTag: 'The player tag contains blocked language; enter another tag to save.',
      reload: 'Reload player',
      delete: 'Delete player',
      deleted: 'Player removed from your library.',
      confirmDelete: 'Confirm deletion',
      cancelDelete: 'Cancel deletion',
      unsaved: 'Unsaved changes',
      unsavedTitle: 'Unsaved player changes',
      unsavedHelp: 'Save your changes or discard them before leaving this player.',
      saveContinue: 'Save and continue',
      discardContinue: 'Discard changes',
      keepEditing: 'Keep editing',
      actionFailed: 'Could not complete this player library action.',
      searchFailed: 'Could not search your player library.',
      loadFailed: 'Could not load this player. Select them again or enter a name manually.',
      assetsFailed: 'Could not load character artwork. Saved choices are still available.',
      photoHelp:
        'Recommended: 1024 × 1536 px (2:3), head to waist. Enter a filename with its extension to use a specific photo.',
      nicknameHelp: 'On-air nickname, separate from search aliases.',
      overrideHelp: 'Your edits are kept when start.gg details refresh. Clear a field to hide its imported value.',
      fields: {
        name: 'Player tag',
        prefix: 'Team/Sponsor',
        xHandle: 'X handle',
        pronouns: 'Pronouns',
        country: 'Country code',
        state: 'State / region',
        age: 'Age',
        nickname: 'Nickname',
        displayFlag: 'Flag override',
        playerPhotoAssetId: 'Player photo filename'
      },

      // Event imports and library files
      lookupLabel: 'start.gg profile',
      lookupPlaceholder: 'Profile URL or numeric player ID',
      lookupHelp: 'You can also paste the profile code after /user/.',
      lookup: 'Find player',
      lookupSaved: 'Opened {{name}} from your player library.',
      lookupImported: 'Added {{name}} from start.gg.',
      export: 'Export library',
      importFile: 'Import library',
      fileTooLarge: 'Choose a library file smaller than 50 MB.',
      fileImported: '{{added}} players added; {{skipped}} existing players kept unchanged.',
      importEvent: 'Import event players',
      stopImport: 'Stop import',
      importStopped: 'Import stopped. Players already saved remain in the library.',
      importProgress: 'Importing page {{page}} of {{total}}…',
      importDone: 'Import complete. {{count}} new players added; existing profiles refreshed.',
      importFailed: 'Import stopped. Players already imported are saved. You can try again.'
    },

    // Global broadcast appearance and portable presets
    appearance: {
      settings: 'Settings',
      showImportedFonts: 'Include imported fonts in font lists',
      addFont: 'Add font…',
      importedFont: 'Imported font',
      scoreboardTextScale: 'Scoreboard text size',
      importedFonts: 'Imported fonts',
      noImportedFonts: 'No imported fonts yet.',
      deleteFontLabel: 'Remove {{name}}',
      deleteFontConfirm: 'Remove “{{name}}” from JABS? Scoreboards using it will use their default font.',
      fontDeleted: 'Removed {{name}} from JABS.',
      fontDeleteFailed: 'JABS could not remove the font.',
      fontImported: 'Added {{name}} to the font list.',
      fontFileInvalid: 'Choose a valid TTF or OTF font file up to 20 MB.',
      fontImportFailed: 'JABS could not save the font.',
      loading: 'Loading settings…',
      bracketNames: 'Bracket names',
      bracketNamesHelp:
        'Use your own names for bracket headings. Empty fields use the normal labels; round names stay as provided by start.gg.',
      colorOverride: 'Override style colors',
      primaryColor: 'Primary color',
      secondaryColor: 'Secondary color',
      colorHelp: 'Turning this off restores the selected style’s colors. Uploaded artwork keeps its original colors.',
      textSize: 'Broadcast text size',
      smallText: 'Smaller',
      largeText: 'Larger (default)',
      broadcastLanguage: 'OBS language',
      followLanguage: 'Same as JABS',
      animations: 'Play overlay animations',
      animationDelay: 'Animation delay (seconds)',
      animationDelayHelp: 'Wait before OBS overlay entrances.',
      presets: 'Appearance presets',
      savedPreset: 'Saved preset',
      currentPreset: 'Current preset: {{name}}',
      presetModified: 'modified',
      usingDefaults: 'Current appearance: Default settings',
      customAppearance: 'Current appearance: Custom settings',
      choosePreset: 'Choose a preset',
      presetName: 'Preset name',
      newPreset: 'New preset',
      savePreset: 'Save preset',
      updatePreset: 'Update preset',
      deletePreset: 'Delete preset',
      importPreset: 'Import preset',
      exportPreset: 'Export current appearance',
      presetHelp:
        'Choose New preset to start from defaults, adjust the settings, then name and save it. Presets include colors, bracket names, text size, language, and animations. Imports apply immediately. You can save up to 20.',
      restoreDefaults: 'Restore defaults',
      restoreHelp: 'Restores the appearance defaults and keeps your saved presets.',
      defaultPresetName: 'My stream',
      importFailed: 'Could not import preset',
      importHelp: 'Choose a JABS appearance JSON file exported from Settings.',
      exportFailed: 'Could not export preset',
      tryAgain: 'Try again after the settings finish saving.',
      startingRound: '{{bracket}} starting round'
    },
    // Bracket OBS screen
    bracketScreen: {
      selectionEmpty: 'No phase/pool selected',
      headingLabel: 'Header title',
      eventLabel: 'Event label',
      title: 'Bracket',
      winners: 'Winners',
      losers: 'Losers',
      loading: 'Loading bracket settings…',
      winnersRounds: 'Winners starting round',
      losersRounds: 'Losers starting round',
      autoRounds: 'Automatic',
      loadingPools: 'Loading pools…',
      refresh: 'Refresh bracket',
      refreshHelp:
        'Active Top 8 phases refresh every 30 seconds. Other active pools refresh once a minute. Completed pools refresh manually.',
      chooseScope: 'Choose a phase and pool to show the bracket.',
      waiting: 'Loading the selected pool…',
      noMatches: 'This pool has no published matches yet.',
      failed: 'Could not update the bracket',
      winnerOf: 'Winner: {{round}}',
      loserOf: 'Loser: {{round}}',
      tbd: 'TBD',
      bye: 'Bye'
    },

    // Header and connection status
    topbar: {
      onStream: 'On stream',
      loadingState: 'Loading state…',
      apiVerified: 'API verified',
      sessionToken: 'Session token',
      tokenStored: 'Token stored',
      sessionMode: 'Session mode',
      needsToken: 'Needs token'
    },

    // App updates
    updates: {
      check: 'Check for updates',
      updateNow: 'Update now',
      restart: 'Restart now',
      title: 'Update JABS',
      current: 'JABS is up to date.',
      available: 'Version {{version}} is available.',
      confirm: 'Update JABS from {{current}} to {{next}}?',
      description: 'Update JABS to get the latest features, improvements, and fixes for your streams.',
      installRestart: 'Install and restart',
      restartNotice:
        'JABS will restart. OBS sources will briefly disconnect. Export any unfinished graphics before updating.',
      finishEditing: 'Finish editing and wait for saves or reports to complete before updating.',
      downloading: 'Downloading update…',
      installing: 'Installing update…',
      restarting: 'Restarting JABS…',
      installed: 'The update is installed. Restart JABS to finish.',
      development: 'Updates are available in installed release builds.',
      unavailable: 'Updates are not available in this build.',
      packageManager:
        'Update this Linux package through your package manager. In-app updates are available with the AppImage.',
      supportFailed: 'Unable to load update settings. Restart JABS and try again.',
      checkFailed: 'Unable to check for updates. Check your internet connection and try again.',
      installFailed: 'The update could not be installed. Try again.',
      restartFailed: 'The update is installed, but JABS could not restart. Try again or close and reopen JABS.'
    },

    // Workspace navigation and overlay settings
    teamBattle: {
      font: 'Scoreboard font',
      team: 'Team {{number}}',
      name: 'Team name',
      flag: 'Flag',
      sponsorsFailed: 'Could not load the logos from sponsors/.',
      score: 'Score / stocks',
      apply: 'Apply changes',
      loadError: 'Unable to load Team Battle.',
    },
    multistream: {
      off: 'Off',
      round: 'Round',
      broadcastName: '{{player}} · Broadcast name',
      playerFlag: '{{player}} · Flag',
      automaticFlag: 'Use player flag',
      temporaryNames: 'Broadcast names clear when you restart JABS. Leave a name blank to use the player’s tag.',
      save: 'Save scoreboard',

      style: 'Multistream scoreboard',
      automatic: 'Game default',
      count: 'Simultaneous matches',
      order: 'The first matches in the queue appear from left to right, starting in the top row. Reorder the queue to move a match.',
      obs: 'In OBS, add a 1920 × 1080 browser source above your game feeds. Each scoreboard covers a 960 × 540 feed.',
      queue: 'Open match queue',
      empty: 'Waiting for a queued match',
    },
    workspaces: {
      aria: 'JABS workspaces',
      bracket: 'Bracket Management',
      customScoreboard: 'Custom Scoreboard',
      otherOverlays: 'Overlays',
      topEight: 'Top 8 Generator',
      thumbnail: 'YouTube Thumbnail Generator',
      overlayCharactersTitle: 'Live characters',
      otherOverlaysTitle: 'OBS Overlays',
      obsSource: 'OBS Browser Source',
      resolvingObs: 'Loading the OBS URL…',
      styling: 'Style',
      liveStyle: 'Use live match style',
      transparentBackground: 'Transparent background',
      playerStats: {
        loading: 'Loading Player Stats settings…',
        sharedSettings: 'Shared settings for Player 1 and Player 2',
        showTournamentLogo: 'Show tournament logo',
        showPlacementLogos: 'Show placement tournament logos',
        showSponsorLogo: 'Show team/sponsor logo',
        showPlayerPhoto: 'Show player photo',
        showCharacter: 'Show character',
        failedTitle: 'Unable to update Player Stats',
        failed: 'Player Stats settings could not be saved.'
      },
      // Versus Screen settings
      versusScreen: {
        failedTitle: 'Unable to update Versus Screen',
        failed: 'Versus Screen settings could not be saved.',
        showScrollingRails: 'Show scrolling rails',
        informationLayout: 'Information layout',
        informationLayouts: { standard: 'Standard', compact: 'Compact' },
        mirrorCharacterPlacement: 'Mirror character placement',
        showMatchBackdrop: 'Match information backdrop',
        matchBackdropHelp: 'Comparison and history rows keep their backgrounds.',
        statsHeading: 'Match comparison',
        statsHelp:
          'Choose up to four rows. Selecting a stat twice swaps its position. Nicknames appear when both players have one. Records and win rates use local results for this game. Game totals include only sets with scores.',
        statRow: 'Row {{number}}',
        hiddenRow: 'Hidden',
        showHeadToHead: 'Show head-to-head results from start.gg',
        showLocalHeadToHead: 'Show local head-to-head results',
        startgg: 'start.gg head-to-head history',
        noSet: 'No match prepared',
        livePreview: 'Live preview',
        refreshHistory: 'Refresh history for these players',
        historyUpdated: 'History refreshed',
        historyUpdatedHelp: 'Head-to-head results were loaded from start.gg.',
        historyLoading: 'Loading head-to-head history…',
        historyFailed: 'History could not be refreshed. You can keep running the match and try again.',
        historyEntries: 'results loaded',
        startggProfileError: 'Choose a game and link both players to their start.gg profiles.',
        obsCurrent: 'OBS is up to date',
        obsPending: 'Updating OBS…',
        loadingScreenSettings: 'Loading Versus Screen settings…'
      },
      // Commentator settings
      commentator: {
        swap: 'Swap commentators',
        loading: 'Loading commentator presentation…',
        tournament: 'Tournament name',
        person: 'Commentator {{count}}',
        name: 'On-air name',
        handle: 'Social handle',
        presentTimed: 'Present for 10 seconds',
        showPersistent: 'Leave on screen',
        hide: 'Hide overlay',
        timed: 'Commentators will animate in and out over 10 seconds.',
        persistent: 'Commentators will remain visible.',
        hidden: 'Commentator presentation hidden.',
        failedTitle: 'Unable to update commentator overlay',
        failed: 'The commentator overlay could not be updated.'
      },
      // Winner and Champion settings
      resultScreen: {
        composition: 'Layout',
        classic: 'Classic',
        victory: 'Victory',
        spotlight: 'Spotlight',
        highlight: 'Highlight',
        showArtworkOutline: 'Show artwork outline',
        moveIdentity: 'Drag the names in the preview, or focus them and use the arrow keys.',
        resetIdentityPosition: 'Reset name position',
        showIdentity: 'Show player name',
        showWinnerTitle: 'Keep Winner / Champion title',
        showConfetti: 'Show confetti',
        loading: 'Loading settings…',
        currentWinner: 'Current winner',
        winner: 'Set winner',
        champion: 'Champion',
        noWinner: 'Waiting for a score lead',
        showTournamentLogo: 'Show tournament logo',
        showPlayerPhoto: 'Show player photo',
        showSponsorLogo: 'Show team/sponsor logo',
        showCharacter: 'Show character',
        doubleDq: 'start.gg marked both players as disqualified',
        doubleDqNoWinner: 'The winner screen will wait for a final score in JABS.',
        winnerMismatch: 'Winner mismatch',
        winnerConflict: 'JABS and start.gg show different winners',
        localResult: '{{winner}} won {{winnerScore}}–{{loserScore}} in JABS.',
        reportedWinner: 'start.gg lists {{winner}} as the winner.',
        reportedDqWinner: 'start.gg lists {{winner}} as the winner by disqualification.',
        broadcastWinner: 'The winner graphic will show {{winner}}.',
        useReportedWinner: 'Show {{winner}} (start.gg)',
        useLocalWinner: 'Show {{winner}} (JABS score)',
        winnerChoiceFailed: 'Couldn’t change the broadcast winner',
        unavailableForWinner: 'No image found.',
        failedTitle: 'Unable to update Winner/Champion screen',
        failed: 'The Winner/Champion presentation could not be updated.'
      },
      // Overlay descriptions
      tools: {
        queueTicker: {
          title: 'Queue ticker',
          description: 'Display upcoming queue matches and recent results along the bottom.'
        },
        playerStats: {
          title: 'Player Stats',
          description: 'Show recent placements for either player. During a tournament, also show their current run.'
        },
        versus: {
          title: 'Versus Screen',
          description:
            'Present an exhibition matchup or a tournament match with recent placements and head-to-head history.',
          next: 'Choose an exhibition game in Edit stream state, or send a tournament set to stream.'
        },
        winner: {
          title: 'Winner & Champion Screen',
          description:
            'Celebrate a set winner or tournament champion with optional character art, player photo, and sponsor logo.'
        },
        commentators: {
          title: 'Commentator View',
          description: 'Present two on-air commentators and their social handles.'
        },
        topEightMatchups: {
          title: 'Top 8 Matchups',
          description:
            'Present the two opening Winners matches and two opening Losers matches with one character portrait per player.'
        },
        bracket: {
          title: 'Bracket View',
          description: 'Show a selected pool with Winners and Losers rounds, scores, and player flags.'
        }
      },
      // Graphic generator descriptions
      generators: {
        topEight: {
          title: 'Top 8 Generator',
          description: 'Create a top 8 graphic with character artwork or player photos.',
          emptyState: 'Choose a game and fill in the placements to create a Top 8 graphic.'
        },
        thumbnail: {
          title: 'YouTube Thumbnail Generator',
          description: 'Create a YouTube thumbnail with your own images and background.',
          emptyState: 'Choose a game and enter both players to create a thumbnail.'
        }
      }
    },

    // Utility groups
    utilityGroups: { moderation: 'Moderation', media: 'Media', bracket: 'Bracket', obs: 'OBS', matches: 'Matches' },

    // start.gg connection and bracket browser
    startgg: {
      publicAccess: 'Public browsing',
      publicHelp:
        'Browse public tournaments and control your overlays without a token. Add one to report results to start.gg.',
      reportToken: 'Add a start.gg token to report results. You can still edit your overlay locally.',
      title: 'Start.gg bracket',
      description: 'Connect, load an event, and choose the next stream set.',
      verified: 'Verified',
      session: 'Session',
      stored: 'Stored',
      offline: 'Offline',
      apiAccess: 'API access',
      tokenLocal: 'JABS sends your token only to the start.gg developer API.',
      sessionStorage:
        'Secure credential storage is unavailable. You can use a token until JABS closes without saving it to disk.',
      tokenPlaceholder: 'Paste start.gg token',
      saveToken: 'Save token',
      useForSession: 'Use for session',
      removeToken: 'Remove token',
      tournament: 'Tournament',
      tournamentPlaceholder: 'Tournament slug or start.gg URL',
      loadEvents: 'Load events',
      unloadTournament: 'Unload tournament',
      unloadTournamentHint: 'Clear the loaded tournament, filters, set selector, and active stream state.',
      recent: 'Recent',
      recentAria: 'Recent tournaments',
      clearCache: 'Clear bracket history',
      clearCacheHint: 'Clear the bracket browser and recent tournament history.',
      activeStateStays: 'Active stream state stays on-air.',
      detectedProfile: 'Detected game profile',
      eventAria: 'Tournament event',
      selectEvent: 'Select event'
    },

    // Bracket browsing
    browser: {
      selectEvent: 'Select an event to reload bracket data.',
      updatedAt: 'Bracket Updated {{time}}',
      gameProfile: 'Game profile for set',
      reloadAssets: 'Reload assets',
      reloadAssetsHint: 'Rescan local artwork, photos, and logos.',
      assetsReloaded:
        'Assets reloaded · Character art: {{characterArt}} · Tournament logos: {{tournamentLogos}} · Sponsor logos: {{sponsorLogos}} · Player photos: {{playerPhotos}}',
      logosReloaded: '{{count}} tournament logo(s) found.',
      assetsReloadFailed: 'Unable to reload the local media catalogs.',
      chooseProfile: 'Choose game profile',
      unknownGame:
        'This game uses an existing overlay profile. You can change it here. The game name and artwork stay the same.',
      phase: 'Phase',
      allPhases: 'All phases',
      pool: 'Pool / phase group',
      allPools: 'All pools in phase',
      stationNumber: 'Station number',
      stationPlaceholder: 'e.g. 3',
      browse: 'Browse',
      poolPages: 'Pool pages',
      allEventSets: 'All event sets',
      refresh: 'Refresh set selector',
      refreshHint: 'Fetch the latest sets for the current filters.'
    },

    // Set selection and filters
    selector: {
      queued: 'Queued',
      open: 'Set Selector',
      pillFilters: 'Filter By:',
      pillFiltersHelp: 'Filters apply to loaded sets. Scroll to load more, or search to load every page.',
      statusFilter: 'Status',
      stationFilter: 'Station',
      streamFilter: 'Assigned stream',
      clearFilters: 'Clear filters',
      noFilterMatch: 'No loaded sets match these filters.',
      streamRefreshFailed: 'Stream assignments could not refresh. Previously loaded assignments are still shown.',
      title: 'Select set',
      view: '{{scope}} view',
      total: '{{count}} total',
      bracketOrder: 'start.gg bracket order',
      dirtyWarning: 'Waiting for changes to finish saving.',
      pendingOutcome: 'Confirm or clear the pending W/DQ result.',
      search: 'Search sets',
      searchPlaceholder: 'Player, round, station, or set ID',
      loadingAll: 'Loading every bracket page for search…',
      searchProgress: 'Searching the full bracket · page {{loaded}} of {{total}}. Results appear as they are found.',
      scanningFor: 'Searching remaining bracket pages for “{{query}}”…',
      searchAll: 'Search covers all {{count}} sets in this view.',
      focusSearch: 'Type a search to load matches from every bracket page.',
      searchView: 'Search covers this entire view.',
      regionAria: 'Loaded tournament sets',
      loadingSets: 'Loading sets…',
      none: 'No sets found in this view.',
      noMatch: 'No sets in this view match “{{query}}”.',
      tbd: 'TBD',
      winner: 'Winner',
      loser: 'Loser',
      disqualified: 'Disqualified',
      setPages: 'Set pages',
      loadingMore: 'Loading more sets',
      scrollMore: 'Scroll to load more',
      allLoaded: 'All sets loaded',
      streamAssignment: '{{platform}} · {{name}}',
      streamPlatforms: { youtube: 'YouTube', twitch: 'Twitch', stream: 'Stream' },
      scope: { event: 'Event', phase: 'Phase', pool: 'Pool', station: 'Station {{number}}' }
    },

    // Stream match editor
    editor: {
      enableShortcuts: 'Enable keyboard shortcuts',
      selectMatch: 'Select a start.gg match before reloading it.',
      waitSave: 'Wait for your changes to save before using these controls.',
      waitAction: 'Wait for the current action to finish.',
      title: 'Edit stream state',
      clearPlayers: 'Clear player details',
      clearPlayersHelp:
        'Use Clear player details to start a local match. To report results to start.gg, load the match through Matches → Set Selector. Entering players manually will not link a match to the ongoing tournament.',
      exhibitionTitle: 'Exhibition title',
      exhibitionLogo: 'Exhibition logo',
      showExhibitionLogo: 'Show exhibition logo',
      exhibitionLogoBackdrop: 'Exhibition logo behind players',
      chooseExhibitionLogo: 'Choose an exhibition logo under <extras>Exhibition logo</extras>.',
      description: 'Changes save automatically after JABS checks them, then update OBS.',
      unsaved: 'Unsaved',
      savePending: 'Saving shortly',
      saving: 'Updating OBS…',
      notSent: 'Not sent to OBS',
      gameProfile: 'Game profile',
      detectedGame: 'Detected game',
      styling: 'Scoreboard style',
      sideMedia: 'Side panels (4:3 scoreboard)',
      openSides: 'Transparent windows',
      sideCharacters: 'Character art',
      sidePhotos: 'Player photos',
      tintSides: 'Apply theme colors to the background and artwork',
      sideHelp: 'Center the 1440 × 1080 game capture in a 1920 × 1080 scene. For cameras, place each feed behind a 240 × 576 window at X 0 or 1680 and Y 222.',
      sideError: 'Could not save the 4:3 scoreboard settings.',
      scoreboardFont: 'Scoreboard font',
      fontSettingsLoading: 'Loading font settings…',
      fontSettingsRetrying: 'Reconnecting to font settings…',
      fontSaveFailed: 'Could not save the scoreboard font. Try again.',
      stylingDescription:
        'Choose the scoreboard design. The game determines character choices and where player details appear.',
      detectedOverride: 'Detected from event: {{profile}}. You can override it after loading the set.',
      matchLength: 'Match format',
      formatOnStream: 'Format on stream',
      previewFormat: 'Preview match format',
      selectFormatEvent: 'Select an event',
      loadingRoundFormats: 'Loading round formats…',
      noRoundFormats: 'No round formats available',
      roundFormatsFailed: 'Couldn’t load all round formats',
      offlineFormat: 'In-person event default',
      startggFormatUnavailable: 'Unavailable on start.gg',
      displayName: 'Display name',
      round: 'Round',
      exhibitionName: 'Exhibition Name',
      roundPlaceholder: 'e.g. Winners Final',
      station: 'Station',
      stationPlaceholder: 'e.g. Stream A',
      playerOne: 'Player 1',
      playerTwo: 'Player 2',
      save: 'Save stream state',
      discard: 'Discard draft',
      reload: 'Refresh current set',
      reloadHint:
        'Refresh this set’s players, scores, status, bracket details, and head-to-head history. Use this if an unplayed set still appears complete after a reset on start.gg.',
      playerTag: 'Player tag',
      prefix: 'Team/Sponsor',
      character: 'Character',
      characters: 'Characters',
      notShown: 'Not shown',
      unavailableCharacter: 'Unavailable: {{character}}',
      colorOutfit: 'Color / outfit',
      defaultOutfit: 'Default',
      selectCharacterFirst: 'Select a character first',
      noExtraOutfits: 'No extra outfits available',
      xHandle: 'X handle',
      state: 'State / province',
      chooseCountryFirst: 'Choose a country first',
      pronouns: 'Pronouns',
      seed: 'Seed',
      country: 'Country',
      displayFlag: 'Display flag',
      countrySearch: 'Search country, ISO code, or Pride flag'
    },

    // Broadcast details
    broadcast: {
      showSeeds: 'Show seeds in scoreboards',
      sharedLogoHelp: 'Uses the logo selected here, or the logo in Scoreboard appearance if none is selected.',
      sponsorLogoHelp: 'Show each player’s team or sponsor logo when available.',
      enabled: '{{count}} enabled',
      optional: 'Optional rails and logo',
      showRails: 'Show lower information rails',
      leftRail: 'Left rail',
      leftPlaceholder: 'e.g. !bracket · matcherino',
      rightRail: 'Right rail',
      rightPlaceholder: 'e.g. twitch.tv/yourchannel',
      showLogo: 'Show tournament / sponsor logo',
      logo: 'Logo',
      useRailsLogo: 'Use rails logo',
      unavailableLogo: 'Unavailable: {{logo}}',
      chooseLogo: 'Choose logo',
      logoHint: 'Add PNG, JPEG, or WebP files to Tournament logos, then choose Reload assets.',
      reloadLogos: 'Reload logos'
    },

    // Live match controls
    live: {
      startggFormat: 'start.gg · {{format}}',
      title: 'Live Controls',
      dirtyWarning: 'Waiting for stream changes to finish autosaving.',
      report: 'Report result',
      obsTitle: 'OBS URLs',
      obsHelp:
        'Keep JABS running while using its OBS sources. If a source stays blank, open its OBS properties and choose Refresh cache of current page.',
      resolvingObs: 'Loading the OBS URL…',
      copied: 'Copied',
      copyObs: 'Copy overlay URL',
      copiedOverlay: 'Copied: {{overlay}}',
      overlayNames: {
        'team-battle': 'Team Battle',
        multistream: 'Multistream',
        'queue-ticker': 'Queue ticker',
        score: 'Scoreboard',
        versus: 'Versus Screen',
        'stats-player-1': 'Stats: Player 1',
        'stats-player-2': 'Stats: Player 2',
        winner: 'Winner & Champion',
        champion: 'Champion',
        'top-eight-matchups': 'Top 8 matchups',
        commentators: 'Commentators',
        bracket: 'Bracket'
      },
      playerOnePoint: '+1 Player 1',
      subtractPlayerOnePoint: '−1 Player 1',
      playerTwoPoint: '+1 Player 2',
      subtractPlayerTwoPoint: '−1 Player 2'
    },

    // Set actions
    setActions: {
      closeAria: 'Close set actions',
      send: 'Send to Stream',
      queueHelp: 'Prepare this match while the current set stays on stream.',
      queuedHelp: 'Open the match queue.',
      sendHelp: 'Show this match’s players and bracket details in OBS.',
      quick: 'Quick Score Update',
      loading: 'Loading set…',
      quickHelp: 'Score and report this bracket match without touching the on-stream set.',
      alreadyComplete: 'This set is already marked complete on start.gg.',
      accepted: 'Accepted by start.gg',
      streamUnchanged: 'The active stream match was not changed.',
      bracketSet: 'Bracket set',
      historyWarning:
        'This set was loaded with a score but no game history. To report the exact score, reset it and record each game in order. Otherwise, JABS can report only the winner.',
      charactersFor: 'Characters · {{player}}',
      characterHelp: 'Choose characters before adding the game win. Clear this field to report no character.',
      mobileCharacterPrompt: 'Optional: Choose a character before adding a game win.',
      resultCheck: 'Result check',
      winner: '{{winner}} wins {{winnerScore}}–{{loserScore}}',
      reporting: 'Reporting…',
      confirm: 'Confirm & update bracket',
      safety:
        'JABS checks that start.gg has not changed this set before submitting. This never replaces the match currently shown in OBS.'
    },

    // Result reporting checks
    outcomes: {
      chooseWinner: 'Choose one of the players as the winner.',
      winAction: 'Mark {{player}} as winner',
      dqAction: 'Disqualify {{player}}',
      winLoss: '{{winner}} wins · W/L',
      dq: '{{winner}} wins by disqualification of {{loser}}',
      confirmWinLoss:
        'Report {{winner}} as winner over {{loser}} (W/L) for set {{setId}} on start.gg? Game scores and character selections will not be sent.',
      confirmDQ:
        'Disqualify {{loser}} and report {{winner}} as winner of set {{setId}} on start.gg? Game scores and character selections will not be sent.',
      accepted: 'start.gg accepted the result.'
    },
    readiness: {
      upstreamReset: 'Reset or update the local score before reporting this result.',
      alreadyComplete: 'This set is already marked complete on start.gg.',
      setMissing: 'Load a start.gg set before reporting a result.',
      exhibitionLocalOnly: 'Exhibition scores stay in JABS and cannot be reported to start.gg.',
      entrantsMissing: 'Both start.gg entrant IDs are required to report a result.',
      scoreIncomplete: 'Complete the local score first. This best-of-{{bestOf}} ends at {{target}} wins.',
      offlineFormatRequired: 'Choose Best of 3 or Best of 5 in the stream editor before reporting.',
      formatUnavailable: 'Check the set’s Best of format on start.gg and reload the set to report a score.',
      historyMismatch:
        'Recorded game history does not match the live score. Correct or reset the score before reporting.'
    },

    // Accessibility labels
    aria: {
      decreaseScore: 'Decrease {{player}} score',
      increaseScore: 'Increase {{player}} score'
    },

    // Custom scoreboard editor
    customScoreboard: {
      font: 'Font',
      sponsorColor: 'Team/Sponsor text color',
      sponsorThemeColors: 'Use theme colors for Team/Sponsor',
      flagSize: 'Flag size',
      flagSlant: 'Flag slant',
      clipFlagToFrame: 'Clip flag to frame',
      clipFlagHelp: 'Show the flag only where the PNG has visible artwork.',
      title: 'Custom Scoreboard',
      description:
        'Use your own transparent scoreboard artwork while JABS keeps names, scores, flags, and broadcast details current.',
      name: 'Scoreboard name',
      image: 'Transparent scoreboard PNG',
      imageHelp: '1920×1080, up to 20 MB. Images up to 16 pixels off in either dimension are resized to fit.',
      import: 'Import scoreboard',
      savedScoreboards: 'Saved scoreboards',
      none: 'Choose a scoreboard',
      loadFailed: 'JABS could not load custom scoreboards.',
      imageLoadFailed: 'JABS could not load that scoreboard image. Try importing it again.',
      loadSetFirst: 'Send a set to stream before choosing a custom scoreboard.',
      chooseFileAndName: 'Choose a PNG and enter a scoreboard name.',
      imported: 'Custom scoreboard imported and selected for OBS.',
      importFailed: 'JABS could not import that scoreboard.',
      saved: 'Custom scoreboard layout saved.',
      saveFailed: 'JABS could not save the custom scoreboard layout.',
      deleteConfirm: 'Delete “{{name}}”? This cannot be undone.',
      deleted: 'Custom scoreboard deleted.',
      deleteFailed: 'JABS could not delete the custom scoreboard.',
      savedName: 'Layout name',
      adjustRegion: 'Selected element',
      mirrorToPlayer: 'Mirror to Player {{number}}',
      dragHelp:
        'Drag an element to move it. Alt+click selects elements underneath. Arrow keys move 1px; Shift+arrow moves 10px.',
      keyboardCanvas: 'Custom scoreboard positioning canvas',
      alignment: 'Alignment',
      textColor: 'Text color',
      overrideScoreColor: 'Use a custom color for Player {{number}}’s score',
      scoreColor: 'Player {{number}} score color',
      autosaveHelp: 'Changes save automatically.',
      autosave: {
        saved: 'All changes saved',
        saving: 'Saving layout…',
        incomplete: 'Check layout details',
        error: 'Changes not saved'
      },
      retry: 'Retry save',
      active: 'In use',
      useInObs: 'Use in OBS',
      useAutomatic: 'Use JABS styles',
      delete: 'Delete scoreboard',
      regions: {
        playerOneSponsorLogo: 'Player 1 · Team/Sponsor logo',
        playerOneFlag: 'Player 1 · Flag',
        playerOneXHandle: 'Player 1 · X handle',
        playerOneName: 'Player 1 · Name and Team/Sponsor',
        playerOnePronouns: 'Player 1 · Pronouns',
        playerOneSeed: 'Player 1 · Seed',
        playerOneScore: 'Player 1 · Score',
        playerTwoSponsorLogo: 'Player 2 · Team/Sponsor logo',
        playerTwoFlag: 'Player 2 · Flag',
        playerTwoXHandle: 'Player 2 · X handle',
        playerTwoName: 'Player 2 · Name and Team/Sponsor',
        playerTwoPronouns: 'Player 2 · Pronouns',
        playerTwoSeed: 'Player 2 · Seed',
        playerTwoScore: 'Player 2 · Score',
        matchLabel: 'Match details',
        logo: 'Tournament logo',
        infoLeft: 'Lower-left rail',
        infoCenter: 'Lower-center rail',
        infoRight: 'Lower-right rail'
      },
      align: { left: 'Left', center: 'Center', right: 'Right' },
      visibility: {
        scores: 'Show scores',
        slantFlags: 'Slant flags',
        flags: 'Show flags',
        sponsors: 'Show teams and sponsors',
        xHandles: 'Show X handles',
        pronouns: 'Show pronouns',
        seeds: 'Show seeds',
        round: 'Show round',
        tournamentLogo: 'Show tournament logo',
        bottomRails: 'Show lower rail details'
      },
      outlineLabel: 'Text outline',
      outline: { none: 'None', soft: 'Soft', strong: 'Strong' },
      typography: {
        nameSize: 'Player name',
        metaSize: 'Player details',
        scoreSize: 'Score',
        contextSize: 'Round and rails'
      }
    },

    // Top 8 Matchups
    topEightMatchups: {
      showPlayerPhotos: 'Show player photos',
      dragCharacterArt: 'Drag character art to adjust its position. Group outfits with the same pose to move them together.',
      photoPosition: 'Photo position',
      photoPositions: { left: 'Bottom left', center: 'Bottom center', right: 'Bottom right' },
      title: 'Top 8 Matchups',
      description:
        'Present the two opening Winners matches and two opening Losers matches with one character portrait per player.',
      eventName: 'Event name',
      detect: 'Find matchups from the loaded event',
      loading: 'Loading Top 8 Matchups settings…',
      retry: 'Try again',
      winners: 'Winners',
      losers: 'Losers',
      player: 'Player {{number}}',
      portrait: 'Character portrait',
      firstPage: 'Loading the first bracket page…',
      explicitPhase: 'Loading the “{{phase}}” phase…',
      topologyFallback: 'No Top 8 phase found. Checking the event bracket instead…',
      pages: 'Loading bracket pages {{start}}–{{end}} of {{total}}…',
      analyzePhase: 'Finding the four opening matches in “{{phase}}”…',
      analyzeEvent: 'Checking {{count}} event sets…',
      notDetected:
        'JABS could not identify a single Top 8 bracket. Check the event structure or enter the players manually.',
      tooLarge: 'This event is too large to check at once. Select its final phase or pool first.',
      detected: 'Loaded the four opening Top 8 matches.',
      unavailable: 'Top 8 Matchups settings are unavailable.',
      serializeFailed: 'JABS could not prepare the Top 8 Matchups settings.',
      invalidStyling: 'Choose a supported styling profile.',
      invalidCatalog: 'Choose a valid game artwork catalog.',
      invalidTournamentName: 'Enter a tournament name between 1 and 120 characters.',
      invalidMatchupCount: 'Top 8 Matchups requires exactly four matches.',
      invalidBracketOrder: 'Top 8 Matchups requires two Winners matches followed by two Losers matches.',
      invalidPlayerName: 'Enter a name between 1 and 100 characters for every player.',
      blockedCharacter: 'That character name contains blocked text. Choose another character.',
      blockedTournamentName: 'The tournament name contains blocked text.',
      blockedEventName: 'The event name contains blocked text.',
      blockedPlayerName: 'A player name contains blocked text.',
      blockedSponsor: 'A sponsor contains blocked text.',
      preview: 'Top 8 Matchups preview',
      alignCharacterEyes: 'Align character eyes',
      portraitZoom: 'Portrait zoom',
      invalidPortraitZoom: 'Choose a portrait zoom between 60% and 125%.',
      flipPlayerTwo: 'Flip all Player 2 portraits'
    },

    // Shared game selection and character folders
    generators: {
      ready: 'Ready to export',
      needsDetails: 'Needs details',
      previewFailed: 'Could not update the preview.',
      game: 'Game',
      characterFileGuides: 'Replace the empty character files with your artwork, keeping the same names.',
      preparingCharacters: 'Setting up character folders…',
      noCharacterRoster: 'No character list is available for this game. You can add your own artwork.',
      selectGame: 'Select a game',
      selectEvent: 'Select an event first',
      loadingGames: 'Loading games…',
      noGames: 'No games found',
      gamesFailed: 'Could not load the game list from start.gg. Reopen the list to try again.',
      cachedGames: 'Using the saved game list.',
      unnamedGame: 'Game {{id}}'
    },

    // Graphic backgrounds
    graphicBackground: {
      title: 'Custom background',
      choose: 'Choose image',
      remove: 'Remove background',
      none: 'No custom background',
      hint: 'PNG, JPEG, or WebP. Up to 15 MB, 8192×8192, and 40 megapixels.',
      failed: 'JABS could not use this background image.'
    },

    // Artwork positioning
    artworkFraming: {
      mirroringHelp: 'Turn mirroring off to adjust each side separately.',
      share: 'Share framing with…',
      selectAll: 'Select all artwork',
      shareHelp: 'Choose variants with the same pose as {{image}} to share position and size.',
      useSharedForAdjusted: 'Use group framing on images you already adjusted',
      groups: 'Artwork groups',
      groupNumber: 'Group #{{number}}',
      searchGroups: 'Search groups',
      noGroupsFound: 'No matching groups',
      newGroup: 'New group',
      inGroup: 'In Group #{{number}}',
      moveFromGroup: 'Move from Group #{{number}}',
      groupLimit: 'A group can include up to {{count}} other images.',
      shareFailed: 'Could not update the group. Reopen this window and try again.',
      saveGroup: 'Save group',
      deleteGroup: 'Delete group',
      deleteConfirm: 'Delete Group #{{number}}? Its images will use their own framing again.',
      title: 'Image framing'
    },
    mediaControls: {
      click: 'Click',
      combinedEditingHelp: 'Select image behind',
      pointer: 'Drag an image, or use:',
      move: 'move',
      moveFarther: 'move farther',
      resize: 'resize',
      flip: 'flip'
    },

    // Top 8 graphic generator
    topEight: {
      description: 'Create a Top 8 graphic from event results or fill in the placements yourself.',
      ready: 'Preview ready',
      draft: 'Needs details',
      game: 'Game',
      style: 'Composition style',
      styles: { mosaic: 'Mosaic', neon: 'Neon', vertical: 'Vertical' },
      mediaMode: 'Top 8 artwork',
      mediaModes: { character: 'Character art', photo: 'Player photos', combined: 'Character + photo' },
      adjustLayer: 'Adjust entrant artwork',
      resetPlacement: 'Reset position',
      resetSavedFraming: 'Reset saved framing',
      tournament: 'Tournament name (optional)',
      headline: 'Headline (optional)',
      headlineColor: 'Headline color',
      showBorders: 'Show borders',
      bannerBackground: 'Header background',
      bannerBackgroundHint: 'For a full-width banner, use a 1920 × 160 px image.',
      tournamentLogo: 'Tournament logo',
      noLogo: 'No tournament logo',
      nowDownloading: 'Now downloading…',
      eventUrl: 'Completed start.gg event URL',
      loadEventUrl: 'Load event Top 8',
      loadFromStartgg: 'Load from start.gg',
      customEventUrl: 'Custom start.gg link',
      customEventUrlHint: 'Use a series link in the graphic. Leave blank to show the imported event link.',
      framingLoadFailed: 'Saved character framing could not be loaded.',
      framingSaveFailed: 'This character’s framing could not be saved for future graphics.',
      participantCount: 'Number of participants',
      participants_one: '{{count}} participant',
      participants_other: '{{count}} participants',
      standingsLoaded: 'Loaded the final results for {{event}}. You can still edit each player.',
      standingsNotFinal:
        'start.gg hasn’t published the full final standings for this event yet.',
      standingsNotConventional:
        'These placements don’t fit the Top 8 layout. You can enter the results manually.',
      standingsFailed: 'JABS could not load this event’s finalized standings.',
      downloadPng: 'Download 1920×1080 PNG',
      downloadFailed: 'JABS could not generate the Top 8 PNG.',
      assetsMatched: 'Character images found: {{count}}',
      assetFolder: 'Character artwork:',
      preview: 'Live preview',
      previewQuality: 'PNG exports use your original artwork at 1920×1080.',
      placements: 'Top 8 placements',
      placement: 'Placement {{count}}',
      playerTag: 'Player tag',
      character: 'Character',
      characters: 'Characters',
      sponsor: 'Team/Sponsor',
      xHandle: 'X handle',
      country: 'Country',
      displayFlag: 'Display flag',
      validation: {
        entrantCount: 'Enter one to eight players.',
        placements:
          'Placements must use conventional double-elimination order: 1st, 2nd, 3rd, 4th, tied 5th, and tied 7th.',
        playerTag: 'Enter a name for every player.',
        customEventUrl: 'Enter a start.gg link or clear this field.'
      }
    },

    // YouTube thumbnail generator
    thumbnail: {
      description: 'Create a YouTube thumbnail using the stream match or your own player details.',
      game: 'Game',
      style: 'Composition style',
      styles: { versus: 'Versus', spotlight: 'Spotlight' },
      mediaMode: 'Player artwork',
      mediaModes: { character: 'Character art', photo: 'Player photos', combined: 'Character + photo' },
      assetFolder: 'Character artwork:',
      tournament: 'Tournament name (optional)',
      headline: 'Phase · Round (optional)',
      headlineColor: 'Phase · Round color',
      logo: 'Tournament logo',
      noLogo: 'No tournament logo',
      useStreamMatch: 'Use match on stream',
      autoStreamMatch:
        'Sending a tournament match to stream fills in its players and match details. Use the button to copy an exhibition or refresh the current match.',
      preview: 'Live preview',
      downloadPng: 'Download 1280×720 PNG',
      downloadFailed: 'JABS could not generate the thumbnail PNG.',
      player: 'Player {{count}}',
      adjustLayer: 'Adjust media asset',
      adjustCharacter: '{{player}} · Character',
      adjustPhoto: '{{player}} · Player photo',
      mediaScale: 'Media size',
      framingLoadFailed: 'Couldn’t load the saved framing for this thumbnail.',
      framingSaveFailed: 'Couldn’t save this adjustment for future thumbnails.',
      showTournamentLogo: 'Show tournament logo',
      showVersusMark: 'Show VS graphic',
      showSponsorLogo: 'Show sponsor logo'
    },

    // Moderation controls
    moderation: {
      title: 'Moderation exceptions',
      description: 'Allow complete names or field values that were blocked by mistake.',
      path: 'File:',
      open: 'Edit allowlist',
      openHint: 'Edit moderation exceptions in JABS.',
      reload: 'Reload allowlist',
      reloadHint: 'Re-read changes made outside JABS.',
      editorTitle: 'Edit moderation allowlist',
      editorDescription:
        'Add one complete name or field value per line. Protected terms cannot be allowed. Lines starting with # are comments.',
      editorLabel: 'Moderation allowlist entries',
      cancel: 'Cancel',
      save: 'Save',
      saved_one: 'Moderation allowlist saved with {{count}} exception.',
      saved_other: 'Moderation allowlist saved with {{count}} exceptions.',
      reloaded_one: 'Moderation allowlist reloaded with {{count}} exception.',
      reloaded_other: 'Moderation allowlist reloaded with {{count}} exceptions.',
      openFailed: 'JABS could not open the moderation allowlist.',
      saveFailed: 'JABS could not save the moderation allowlist.',
      reloadFailed: 'JABS could not reload the moderation allowlist.',
      fileTooLarge: 'The moderation allowlist must be 256 KiB or smaller.',
      tooManyEntries: 'The moderation allowlist supports at most 4,096 entries.',
      lineTooLong: 'Moderation allowlist line {{line}} exceeds 256 characters.',
      protectedEntry: 'Line {{line}} contains a protected term and cannot be allowed.'
    },

    // Notification labels
    notices: {
      connection: 'Connection',
      dismiss: 'Dismiss notification',
      actionFailed: 'Action failed',
      checkThis: 'Check this',
      done: 'Done',
      notice: 'Notice'
    },

    // Action confirmations and results
    messages: {
      exportCompleted: 'Export complete: {{filename}}',
      openLinkFailed: 'Could not open this link in your browser.',
      // Bracket search
      loadSearch: 'Unable to load every bracket page for search.',

      // Token storage
      enterToken: 'Enter a start.gg token first.',
      sessionTokenSaved: 'The token will be kept until JABS closes. Load a tournament to verify it with start.gg.',
      tokenSaved: 'Token saved in OS credential storage. Load a tournament to verify it with start.gg.',
      saveTokenFailed: 'Unable to save token.',
      tokenRemoved: 'start.gg token removed from this device.',
      removeTokenFailed: 'Unable to remove token.',

      // Tournament loading and cache
      tournamentUnloaded: 'Tournament unloaded. The stream match has been cleared.',
      exhibitionGameFailed: 'Could not change the exhibition game. Try selecting it again.',
      clearPlayersFailed: 'Could not clear the player details. Try again.',
      tournamentUnloadFailed: 'Unable to unload the tournament and clear the active stream state.',
      clearCacheConfirm:
        'Clear recent tournament history and reset the bracket browser? Your on-air match and saved match edits will be kept.',
      cacheCleared:
        'Bracket browser and recent tournament history cleared. Your on-air match and saved match edits were kept.',
      clearCacheFailed: 'Unable to clear bracket history.',
      tournamentRequired: 'Enter a tournament slug or start.gg URL first.',
      recentHistoryNotSaved: 'The tournament loaded, but JABS could not save it to Recent tournaments.',
      noEvents:
        'No events were found. Check the tournament slug or URL and confirm the tournament is visible on start.gg.',
      loadEventsFailed: 'Unable to load events.',

      // Bracket browsing
      loadedPhases: 'Loaded {{count}} phases.',
      phasesFailed: 'Phases: {{message}}',
      loadPhasesFailed: 'Unable to load phases.',
      showingEventSets: 'Showing {{shown}} of {{total}} event sets.',
      showingPhaseSets: 'Showing {{shown}} of {{total}} phase sets.',
      setsFailed: 'Sets: {{message}}',
      loadSetsFailed: 'Unable to load sets.',
      selectEvent: 'Select an event first.',
      loadedPools: 'Loaded {{shown}} of {{total}} pools.',
      poolsFailed: 'Pools: {{message}}',
      loadPoolsFailed: 'Unable to load phase groups.',
      selectPhase: 'Select a phase first.',
      positiveStation: 'Enter a positive station number.',
      showingScopeSets: 'Showing {{shown}} of {{total}} {{scope}} sets.',

      // Quick score reporting
      quickLoadFailed: 'Unable to load this set for quick scoring.',
      quickSetRequired: 'Load a set for quick scoring first.',
      quickConfirm:
        'Quick report {{winner}} as the winner on start.gg?\n\n{{playerOne}} {{scoreOne}}–{{scoreTwo}} {{playerTwo}}\nSet ID: {{setId}}\n\nThis updates the live bracket without changing the on-stream match.',
      quickReceipt: '{{winner}} won {{winnerScore}}–{{loserScore}}. start.gg accepted set {{setId}}{{completion}}.',
      markedComplete: ' and marked it complete',
      quickReportFailed: 'Unable to quick-report this set to start.gg.',

      // Stream edits and result reporting
      setLoaded: 'Set loaded into the stream state.',
      setQueuedNext: 'Match queued next. The current match is still on stream.',
      selectSetFailed: 'Unable to select set.',
      streamSaved: 'Stream changes saved and sent to OBS.',
      saveStreamFailed: 'Unable to save stream state.',
      reportSetRequired: 'Load a start.gg set before reporting a result.',
      reportConfirm:
        'Report {{winner}} as the winner on start.gg?\n\n{{playerOne}} {{scoreOne}}–{{scoreTwo}} {{playerTwo}}\n{{history}}Set ID: {{setId}}\n\nThis changes the live bracket and may advance entrants.',
      reportHistoryExact: 'The recorded {{count}}-game history will also report the set score.\n',
      reportHistoryWinnerOnly:
        'Only the winner can be reported because this set was loaded with a score but no record of the games played.\n',
      reportExactSuccess: '{{winner}} and the {{winnerScore}}–{{loserScore}} score were reported on start.gg.',
      characterSelectionsReported: 'Character selections included: {{count}}.',
      reportWinnerSuccess:
        '{{winner}} was reported as the winner on start.gg. The score was not sent because the order of games was unknown.',
      selectorRefreshFailed: 'The set list could not update. Choose Refresh set selector to try again.',
      reportFailed: 'Unable to report the set to start.gg.',

      // Refresh the streamed set
      reloadConfirm:
        'Refresh this set’s players, scores, round, station, and Versus history from start.gg? The current game profile, styling, and broadcast extras stay selected.',
      reloadSuccess: 'Current set and Versus history refreshed from start.gg.',
      reloadSetSuccess: 'Current set refreshed.',
      reloadSetOnly: 'Current set refreshed. Head-to-head history requires linked start.gg player profiles.',
      reloadHistoryFailed: 'The current set refreshed, but its Versus history did not.',
      reloadFailed: 'Unable to refresh this set from start.gg.',

      // Live controls
      scoreFailed: 'Unable to update score.',
      scoresReset: 'Scores reset.',
      playersSwapped: 'Player sides swapped.',
      commentatorsSwapped: 'Commentator sides swapped.',
      stateFailed: 'Unable to update stream state.',

      // OBS URLs
      obsCopied: 'OBS overlay URL copied.',
      copyFailed: 'Unable to copy the local URL.'
    }
  },
  // Application and start.gg errors
  errors: {
    nativeFailure: 'Could not complete this action. Check the details and try again.',
    invalidLocalResponse: 'The local service returned an invalid response for {{source}}.',
    localReadTimeout: 'JABS took too long to respond. Try again.',
    localWriteTimeout: 'JABS took too long to confirm the change. It may have been saved. Check the current state before trying again.',
    realtimeInitialConnection: 'Unable to load live data. Reconnecting…',
    realtimeConnection: 'Live connection interrupted. Showing the last received data while reconnecting…',

    generic: 'Something went wrong.',
    localSettings: 'Unable to load local app settings.',
    updateScore: 'Unable to update score.',
    updateState: 'Unable to update stream state.',
    copyUrl: 'Unable to copy the local URL.',
    invalidPort: 'JABS received an invalid local API port.',
    desktopTokenOnly: 'Token management is available only inside the JABS desktop app.',
    localService:
      "JABS's local service stopped responding at {{url}}. Restart the desktop app and try again. You can find the diagnostic log, jabs-main.log, in the app's data folder.",
    localServiceAfterRetry:
      "JABS's local service stopped responding at {{url}} after a retry. Restart the desktop app and try again. You can find the diagnostic log, jabs-main.log, in the app's data folder.",
    http: 'Request failed with HTTP {{status}}',
    // start.gg error messages
    startgg: {
      playerReference: 'Enter a start.gg profile URL, profile code, or numeric player ID.',
      playerNotFound: 'No player profile was found. Check the link or player ID.',
      publicUnavailable:
        'Public start.gg access could not load this data. Try again, or add a token in API access. Your local overlay controls still work.',
      tokenMissing: 'Add a start.gg token to report results. Local overlay controls do not need one.',
      authentication: 'start.gg rejected the token. Check that it is current, then save it again.',
      permission: 'This start.gg token does not have permission for the requested tournament action.',
      rateLimit: 'The start.gg rate limit was reached. Wait about a minute before trying again.',
      queryComplexity: 'start.gg rejected this request as too complex. Narrow the bracket view and try again.',
      timeout: 'start.gg took too long to respond. Try again.',
      network: 'JABS could not reach start.gg. Check the internet connection and try again.',
      upstream:
        'The start.gg API returned a temporary server error. The website may still be online; try loading again shortly.',
      invalidResponse: 'JABS could not read the data returned by start.gg.',
      graphql: 'start.gg rejected the bracket request. Check the selected tournament data and permissions.',
      conflict: 'This set changed after you opened it. Reopen it and review the latest result.',
      reportInProgress: 'A result is already being sent to start.gg. Wait for it to finish before trying again.',
      reportLiveSetChanged:
        'The live match changed after you opened this report. Check the players and score, then confirm again.',
      reportBaselineMissing:
        'Reload this set from start.gg so JABS can check whether the result changed.',
      reportFormatChanged: 'The match format changed on start.gg. Reload the set, check the score, then confirm again.',
      reportStale: 'Reload this set from start.gg and check whether a result has already been reported.',
      reportUseLiveControls: 'This set is on air. Use the live score controls to report it.',
      reportOutcomeUncertain:
        'start.gg may have accepted the result. Reload the set and check the result before reporting again.',
      reportSaveConflict:
        'start.gg accepted the result. Reload the set to bring the reported result into JABS.'
    }
  }
} as const;

type DeepStringShape<Value> = {
  [Key in keyof Value]: Value[Key] extends string ? string : DeepStringShape<Value[Key]>;
};

export type LocaleCatalog = DeepStringShape<typeof en>;
