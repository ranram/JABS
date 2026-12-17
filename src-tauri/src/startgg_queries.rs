pub const EVENTS: &str = r#"
query EventsByTournament($slug: String!) {
  tournament(slug: $slug) {
    events {
      isOnline
      teamRosterSize { minPlayers maxPlayers }
      id
      name
      videogame { id name }
    }
  }
}
"#;

pub const STREAM_QUEUE: &str = r#"
query TournamentStreamQueue($slug: String!) {
  tournament(slug: $slug) {
    streamQueue {
      stream { streamSource streamName }
      sets { id }
    }
  }
}
"#;

pub const PHASES: &str = r#"
query EventPhases($eventId: ID!) {
  event(id: $eventId) {
    phases { id name phaseOrder phaseGroups(query: { page: 1, perPage: 1 }) { pageInfo { total } } }
  }
}
"#;

pub const EVENT_ROUND_FORMATS: &str = r#"
query EventRoundFormats($eventId: ID!, $page: Int!) {
  event(id: $eventId) {
    sets(page: $page, perPage: 100, sortType: STANDARD) {
      pageInfo { totalPages }
      nodes { setGamesType bestOf }
    }
  }
}
"#;

pub const EVENT_STANDINGS: &str = r#"
query EventStandings($eventId: ID!) {
  event(id: $eventId) {
    id
    name
    slug
    numEntrants
    state
    videogame { id name }
    standings(query: { page: 1, perPage: 8 }) {
      pageInfo { total }
      nodes {
        placement
        isFinal
        entrant {
          id
          name
          participants {
            id
            gamerTag
            prefix
            connectedAccounts
            user { slug genderPronoun location { country state } authorizations(types: [TWITTER]) { externalUsername } }
            player { id }
          }
        }
      }
    }
  }
}
"#;

pub const EVENT_STANDINGS_BY_SLUG: &str = r#"
query EventStandingsBySlug($eventSlug: String!) {
  event(slug: $eventSlug) {
    id
    name
    slug
    numEntrants
    state
    videogame { id name }
    standings(query: { page: 1, perPage: 8 }) {
      pageInfo { total }
      nodes {
        placement
        isFinal
        entrant {
          id
          name
          participants {
            id
            gamerTag
            prefix
            connectedAccounts
            user { slug genderPronoun location { country state } authorizations(types: [TWITTER]) { externalUsername } }
            player { id }
          }
        }
      }
    }
  }
}
"#;

pub const PHASE_GROUPS: &str = r#"
query PhaseGroupsByPhase($phaseId: ID!, $page: Int!, $perPage: Int!) {
  phase(id: $phaseId) {
    event { id }
    phaseGroups(query: { page: $page, perPage: $perPage }) {
      pageInfo { total totalPages }
      nodes { id displayIdentifier }
    }
  }
}
"#;

pub const SET_BY_ID: &str = r#"
query SetById($setId: ID!) {
  set(id: $setId) {
    id
    round
    bestOf
    setGamesType
    displayScore
    fullRoundText
    completedAt
    event { id isOnline videogame { id name } tournament { id name } }
    phaseGroup {
      id
      displayIdentifier
      phase { id name phaseOrder }
    }
    state
    station { id number }
    slots {
      id
      slotIndex
      prereqId
      prereqPlacement
      prereqType
      entrant {
        id
        name
        initialSeedNum
        participants {
          id
          gamerTag
          prefix
          connectedAccounts
          player { id }
          user {
            slug
            genderPronoun
            location { country state }
            authorizations(types: [TWITTER]) { externalUsername }
          }
        }
      }
      standing { stats { score { value } } }
    }
    games {
      selections {
        entrant { id }
        selectionType
        selectionValue
        character { id name }
      }
    }
  }
}
"#;

pub const VERSUS_HISTORY: &str = r#"
query VersusHistory($eventId: ID!) {
  currentEvent: event(id: $eventId) { videogame { id } tournament { name } }
}
"#;

pub const EVENT_HEAD_TO_HEAD: &str = r#"
query EventHeadToHead($eventId: ID!, $entrantIds: [ID]!, $page: Int!, $perPage: Int!) {
  event(id: $eventId) {
    sets(
      page: $page
      perPage: $perPage
      sortType: STANDARD
      filters: { entrantIds: $entrantIds }
    ) {
      pageInfo { total totalPages }
      nodes {
        id
        state
        completedAt
        fullRoundText
        phaseGroup { phase { name } }
        event { id name videogame { id } tournament { name } }
        slots {
          entrant { participants { player { id } } }
          standing { stats { score { value } } }
        }
      }
    }
  }
}
"#;

pub const PLAYER_SET_HISTORY: &str = r#"
query PlayerSetHistory($playerId: ID!, $page: Int!, $perPage: Int!) {
  player(id: $playerId) {
    sets(page: $page, perPage: $perPage) {
      pageInfo { total totalPages }
      nodes {
        id
        state
        completedAt
        fullRoundText
        phaseGroup { phase { name } }
        event { id name videogame { id } tournament { name } }
        slots {
          entrant { participants { player { id } } }
          standing { stats { score { value } } }
        }
      }
    }
  }
}
"#;

pub const SET_PREREQUISITE_ROUNDS: &str = r#"
query SetPrerequisiteRounds($firstSetId: ID!, $secondSetId: ID!) {
  first: set(id: $firstSetId) { id fullRoundText }
  second: set(id: $secondSetId) { id fullRoundText }
}
"#;

pub const REPORT_SET_WINNER_ONLY: &str = r#"
mutation ReportBracketSet($setId: ID!, $winnerId: ID!, $isDQ: Boolean) {
  reportBracketSet(setId: $setId, winnerId: $winnerId, isDQ: $isDQ) { id state }
}
"#;

pub const SET_CHARACTER_CATALOG: &str = r#"
query SetCharacterCatalog($setId: ID!) {
  set(id: $setId) {
    event {
      videogame {
        characters { id name }
      }
    }
  }
}
"#;

pub const REPORT_SET_WITH_GAMES: &str = r#"
mutation ReportBracketSet(
  $setId: ID!
  $winnerId: ID!
  $gameData: [BracketSetGameDataInput]
) {
  reportBracketSet(setId: $setId, winnerId: $winnerId, gameData: $gameData) { id state }
}
"#;

const SET_FIELDS: &str = r#"
  pageInfo { total totalPages }
  nodes {
    id
    winnerId
    round
    displayScore
    fullRoundText
    phaseGroup {
      id
      displayIdentifier
      phase { id name phaseOrder }
    }
    state
    station { id number }
    stream { streamSource streamName }
    slots {
      id
      prereqId
      prereqPlacement
      prereqType
      entrant {
        id
        name
        participants { id gamerTag prefix player { id } }
      }
      standing { stats { score { value } } }
    }
  }
"#;

pub fn sets(scope: &str) -> Option<String> {
    let query = match scope {
        "event" => format!(r#"
query EventSets($eventId: ID!, $page: Int!, $perPage: Int!) {{
  event(id: $eventId) {{
    sets(page: $page, perPage: $perPage, sortType: STANDARD) {{
      {SET_FIELDS}
    }}
  }}
}}
"#),
        "phase" => format!(r#"
query PhaseSets($phaseId: ID!, $page: Int!, $perPage: Int!) {{
  phase(id: $phaseId) {{
    event {{ id }}
    sets(page: $page, perPage: $perPage, sortType: STANDARD) {{
      {SET_FIELDS}
    }}
  }}
}}
"#),
        "phaseGroup" => format!(r#"
query PhaseGroupSets($phaseGroupId: ID!, $page: Int!, $perPage: Int!) {{
  phaseGroup(id: $phaseGroupId) {{
    phase {{ event {{ id }} }}
    sets(page: $page, perPage: $perPage, sortType: STANDARD) {{
      {SET_FIELDS}
    }}
  }}
}}
"#),
        "station" => format!(r#"
query StationSets($eventId: ID!, $stationNumbers: [Int], $page: Int!, $perPage: Int!) {{
  event(id: $eventId) {{
    sets(
      page: $page
      perPage: $perPage
      sortType: STANDARD
      filters: {{ stationNumbers: $stationNumbers }}
    ) {{
      {SET_FIELDS}
    }}
  }}
}}
"#),
        _ => return None,
    };
    Some(query)
}
