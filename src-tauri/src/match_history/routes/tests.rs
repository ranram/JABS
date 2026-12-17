use super::*;
use crate::state::OverlayStore;
use std::path::Path;
#[test]
fn exhibition_scores_update_one_result_and_reset_only_the_current_meeting() {
    let db = Database::open(Path::new(":memory:")).unwrap();
    let overlay = OverlayStore::load(&db).unwrap();
    let mut s = overlay.selected_set().unwrap();
    s.player_one.player_id = Some("101".into());
    s.player_two.player_id = Some("202".into());
    s.player_one.name = "Anna".into();
    s.player_two.name = "Ben".into();
    s.player_one.score = 3;
    s.best_of = 5;
    let game = s.game_id.clone();
    let c = db.connection.lock().unwrap();
    record_live(&c, &s).unwrap();
    let a = linked_id(&c, "101").unwrap().unwrap();
    let b = linked_id(&c, "202").unwrap().unwrap();
    std::mem::swap(&mut s.player_one, &mut s.player_two);
    s.player_one.score = 2;
    record_live(&c, &s).unwrap();
    drop(c);
    let history = || {
        query(
            &db,
            Filter {
                game: game.clone(),
                player: b.clone(),
                opponent: Some(a.clone()),
            },
        )
        .unwrap()
    };
    let first = history();
    assert_eq!(first.as_array().unwrap().len(), 1);
    assert_eq!(first[0]["result"]["winner"], a);
    assert_eq!(first[0]["result"]["low"], 2);
    assert_eq!(first[0]["opponent"], "Anna");
    let mut quick = s.clone();
    quick.set_id = Some("888".into());
    quick.event_id = Some("111".into());
    remember_events(&db, &[json!({"id":111,"isOnline":false})]);
    record_quick(&db, &quick).unwrap();
    record_quick(&db, &quick).unwrap();
    assert_eq!(history().as_array().unwrap().len(), 2);
    {
        let c = db.connection.lock().unwrap();
        assert_eq!(
            record(&c, &game, &a).unwrap(),
            json!({"wins":2,"losses":0,"gameWins":6,"gameLosses":4,"scored":2})
        );
        assert_eq!(record(&c, &game, &b).unwrap()["gameWins"], 4);
        let page = |game: &str, page| {
            game_page(
                &c,
                GameHistory {
                    game: game.into(),
                    page,
                    size: 1,
                },
            )
            .unwrap()
        };
        let first = page(&game, 1);
        assert_eq!(first["total"], 2);
        assert_eq!(first["rows"][0]["winnerName"], "Anna");
        assert_eq!(first["rows"][0]["opponent"], "Ben");
        assert_eq!(first["rows"][0]["result"]["id"], "gg:888");
        assert_ne!(page(&game, 2)["rows"][0]["result"]["id"], "gg:888");
        assert_eq!(page("other", 1)["rows"], json!([]));
        assert_eq!(record(&c, "other", &b).unwrap()["gameWins"], 0);
    }
    s.player_two.score = 1;
    record_live(&db.connection.lock().unwrap(), &s).unwrap();
    assert_eq!(history().as_array().unwrap().len(), 1);
    assert_eq!(history()[0]["result"]["online"], false);
    assert_eq!(
        query(
            &db,
            Filter {
                game: "other".into(),
                player: a.clone(),
                opponent: None
            }
        )
        .unwrap(),
        json!([])
    );
    {
        let previous: ResultRow = serde_json::from_value(history()[0]["result"].clone()).unwrap();
        let mut corrected: ResultRow =
            serde_json::from_value(history()[0]["result"].clone()).unwrap();
        let c = db.connection.lock().unwrap();
        corrected.low = corrected.high;
        assert!(correct_result(&c, &game, &previous, &corrected).is_err());
        corrected.low = Some(1);
        correct_result(&c, &game, &previous, &corrected).unwrap();
        assert_eq!(record(&c, &game, &a).unwrap()["gameLosses"], 1);
        assert!(correct_result(&c, &game, &previous, &corrected).is_err());
    }
    quick.upstream_reset = Some(true);
    record_live(&db.connection.lock().unwrap(), &quick).unwrap();
    assert_eq!(history(), json!([]));
    let c = db.connection.lock().unwrap();
    ResultRow {
        id: "manual:1".into(),
        winner: b.clone(),
        loser: a.clone(),
        high: None,
        low: None,
        played: 100,
        online: None,
        event: String::new(),
        round: String::new(),
    }
    .save(&c, &game, "manual", false)
    .unwrap();
    assert_eq!(
        record(&c, &game, &a).unwrap(),
        json!({"wins":0,"losses":1,"gameWins":0,"gameLosses":0,"scored":0})
    );
}

#[test]
fn local_score_survives_confirmation_and_deletion_checks_the_original_result() {
    use crate::state::{ReportOutcome, ReportOutcomeKind};
    let db = Database::open(Path::new(":memory:")).unwrap();
    let mut set = OverlayStore::load(&db).unwrap().selected_set().unwrap();
    set.set_id = Some("123".into());
    set.best_of = 5;
    set.player_one.player_id = Some("101".into());
    set.player_two.player_id = Some("202".into());
    set.player_one.entrant_id = "11".into();
    set.player_two.entrant_id = "22".into();
    set.player_one.score = 1;
    let game = &set.game_id;
    let c = db.connection.lock().unwrap();
    let page = || game_page(&c, GameHistory { game: game.clone(), page: 1, size: 6 }).unwrap();
    record_live(&c, &set).unwrap();
    assert_eq!(page()["total"], 0);
    set.player_one.score = 3;
    set.player_two.score = 1;
    record_live(&c, &set).unwrap();
    let original: ResultRow = serde_json::from_value(page()["rows"][0]["result"].clone()).unwrap();
    assert_eq!((original.high, original.low), (Some(3), Some(1)));
    set.reported_outcome = Some(ReportOutcome { kind: ReportOutcomeKind::WinLoss, winner_id: "11".into() });
    record_live(&c, &set).unwrap();
    assert_eq!(page()["rows"][0]["result"], json!(original));
    set.player_one.score = 2;
    record_live(&c, &set).unwrap();
    assert_eq!(page()["rows"][0]["result"]["high"], 2);
    assert!(delete_result(&c, game, &original).is_err());
    set.player_two.score = 3;
    record_live(&c, &set).unwrap();
    let latest: ResultRow = serde_json::from_value(page()["rows"][0]["result"].clone()).unwrap();
    assert_eq!(latest.high, None);
    delete_result(&c, game, &latest).unwrap();
    assert_eq!(page()["total"], 0);
    let mut changed = set.clone();
    changed.updated_at = "later".into();
    assert!(!result_changed(&set, &changed));
}
