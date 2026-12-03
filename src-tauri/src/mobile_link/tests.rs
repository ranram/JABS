use super::*;
use rustls::pki_types::ServerName;
use std::path::PathBuf;
use tokio_rustls::{TlsConnector, client::TlsStream};

async fn request(stream: &mut TlsStream<TcpStream>, value: Value) -> Value {
    let bytes = serde_json::to_vec(&value).unwrap();
    timeout(IO_TIMEOUT, async {
        stream.write_u32(bytes.len() as u32).await.unwrap();
        stream.write_all(&bytes).await.unwrap();
        stream.flush().await.unwrap();
        let length = stream.read_u32().await.unwrap();
        let mut bytes = vec![0; length as usize];
        stream.read_exact(&mut bytes).await.unwrap();
        serde_json::from_slice(&bytes).unwrap()
    })
    .await
    .unwrap()
}

async fn connect(port: u16, config: Arc<rustls::ClientConfig>) -> io::Result<TlsStream<TcpStream>> {
    let socket = TcpStream::connect((Ipv4Addr::LOCALHOST, port)).await?;
    let name = ServerName::IpAddress(Ipv4Addr::LOCALHOST.into());
    TlsConnector::from(config).connect(name, socket).await
}

fn runtime_with_queue() -> Arc<RuntimeState> {
    let directory = PathBuf::from("/jabs-no-mobile-link-test-assets");
    let runtime = Arc::new(
        RuntimeState::new(
            crate::database::Database::open(std::path::Path::new(":memory:")).unwrap(),
            directory.clone(),
            directory.clone(),
            directory.clone(),
            directory.clone(),
            directory.clone(),
            directory.clone(),
        )
        .unwrap(),
    );
    let mut live = runtime.overlay.selected_set().unwrap();
    live.set_id = Some("10".into());
    live.event_id = Some("20".into());
    live.player_one.entrant_id = "21".into();
    live.player_two.entrant_id = "22".into();
    live.player_one.name = "First player".into();
    live.player_two.name = "Second player".into();
    runtime
        .overlay
        .replace_selected_set(&runtime.database, &directory, &directory, live.clone())
        .unwrap();
    let context: Context = serde_json::from_value(json!({
        "eventId": "20", "eventName": "Test bracket", "tournamentSlug": "tournament/test",
        "gameId": live.game_id,
    }))
    .unwrap();
    *runtime.mobile_link.bracket.lock().unwrap() = Some(context.clone());
    let queue = runtime.match_queue.current().unwrap();
    runtime
        .match_queue
        .add(
            &runtime.database,
            queue.revision,
            context,
            crate::match_queue::Entry::from_set(&live).unwrap(),
        )
        .unwrap();
    let queue = runtime.match_queue.current().unwrap();
    runtime
        .match_queue
        .edit(
            &runtime.database,
            queue.revision,
            "settings",
            None,
            None,
            Some(crate::match_queue::Mode::Report),
            Some(1),
        )
        .unwrap();
    runtime
}

#[test]
fn mobile_queue_exposes_station_targets_only_while_assigned_and_allowed() {
    let runtime = runtime_with_queue();
    let mut queue = runtime.match_queue.current().unwrap();
    let row = |queue: &Snapshot, reporting| {
        queue_snapshot(&runtime, queue, Permissions { controls: false, reporting }).unwrap()
            ["entries"][0].clone()
    };
    assert!(row(&queue, true)["station"].is_null());
    queue.multistream_count = 2;
    assert_eq!(row(&queue, false)["station"], 1);
    assert!(row(&queue, false).get("setId").is_none());
    assert_eq!(row(&queue, true)["setId"], "10");
    queue.entries[0].result_status = Some(crate::match_queue::ResultStatus::Reported);
    assert!(row(&queue, true)["station"].is_null());
    assert!(row(&queue, true).get("setId").is_none());
}

#[tokio::test]
async fn paired_phones_read_and_control_the_desktop_queue() {
    let runtime = runtime_with_queue();
    let mut bracket = runtime.match_queue.current().unwrap().context.unwrap();
    bracket.event_id = "30".into();
    bracket.event_name = "Desktop selection".into();
    *runtime.mobile_link.bracket.lock().unwrap() = Some(bracket);
    let (config, pin) = tls::server_config().unwrap();
    let pairing = new_code().unwrap();
    let pair = json!({ "type": "pair", "code": pairing.0.as_str() });
    let access = Arc::new(Mutex::new(Access {
        pairing: Some(pairing),
        ..Access::default()
    }));
    let socket = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).await.unwrap();
    let port = socket.local_addr().unwrap().port();
    let server = tokio::spawn(serve(
        socket,
        TlsAcceptor::from(config),
        runtime.clone(),
        access.clone(),
        Arc::new(Semaphore::new(MAX_CONNECTIONS)),
    ));
    assert!(
        connect(port, test_client::config("0".repeat(64)).unwrap())
            .await
            .is_err()
    );

    let phone = test_client::config(pin.clone()).unwrap();
    let mut stream = connect(port, phone.clone()).await.unwrap();
    let denied = request(&mut stream, json!({ "type": "queue" })).await;
    assert!(denied.get("queue").is_none());
    let original = runtime.overlay.selected_set().unwrap();
    let score = json!({
        "type": "score", "side": "one", "score": 1, "updatedAt": original.updated_at,
    });
    let mut stream = connect(port, phone.clone()).await.unwrap();
    let denied = request(&mut stream, score.clone()).await;
    assert!(denied.get("error").is_some());
    assert_eq!(runtime.overlay.selected_set().unwrap().player_one.score, 0);
    let mut stream = connect(port, phone.clone()).await.unwrap();
    let pending = request(&mut stream, pair.clone()).await;
    assert_eq!(pending["result"]["status"], "pending");
    let pending_access = access.lock().unwrap().pending().unwrap().clone();
    assert_eq!(
        pending["result"]["verificationCode"],
        pending_access.verification_code
    );
    let mut stream = connect(port, phone.clone()).await.unwrap();
    assert!(request(&mut stream, score.clone()).await["error"].is_string());
    let mut state = access.lock().unwrap();
    assert!(
        state
            .decide(
                &pending_access.device_id,
                "wrong code",
                Some(Permissions {
                    controls: true,
                    reporting: false
                })
            )
            .is_err()
    );
    state
        .decide(
            &pending_access.device_id,
            &pending_access.verification_code,
            Some(Permissions {
                controls: false,
                reporting: false,
            }),
        )
        .unwrap();
    drop(state);
    let mut stream = connect(port, phone.clone()).await.unwrap();
    assert_eq!(
        request(&mut stream, json!({"type":"pairStatus"})).await["result"]["status"],
        "approved"
    );
    assert!(
        request(&mut stream, score.clone()).await["error"]
            .as_str()
            .unwrap()
            .contains("permission")
    );
    let denied_report = request(
        &mut stream,
        json!({"type":"startgg","request":{"operation":"reportAccess","eventId":"30"}}),
    )
    .await;
    assert!(
        denied_report["error"]
            .as_str()
            .unwrap()
            .contains("permission")
    );
    access.lock().unwrap().devices.insert(
        pending_access.device_id.clone(),
        Permissions {
            controls: true,
            reporting: true,
        },
    );
    let paired = request(&mut stream, json!({"type":"queue"})).await;
    assert_eq!(paired["queue"]["eventName"], "Test bracket");
    assert_eq!(paired["queue"]["bracket"]["eventId"], "30");
    assert_eq!(paired["queue"]["bracket"]["eventName"], "Desktop selection");
    assert_eq!(paired["queue"]["entries"][0]["onStream"], true);
    assert!(paired["queue"]["entries"][0].get("setId").is_none());
    let old_event = request(
        &mut stream,
        json!({
            "type": "startgg", "request": { "operation": "phases", "eventId": "20" },
        }),
    )
    .await;
    assert!(
        old_event["error"]
            .as_str()
            .unwrap()
            .contains("selected event changed")
    );
    assert!(request(&mut stream, json!({"type": "unsupported"})).await["error"].is_string());
    crate::secrets::set_session(&runtime, "fixture-token".into()).unwrap();
    let access_request = json!({ "type": "startgg", "request": {
        "operation": "reportAccess", "eventId": "30",
    }});
    let permission = request(&mut stream, access_request.clone()).await;
    assert_eq!(permission["result"]["access"], "unverified");
    let revision = runtime.mobile_link.credential_revision();
    *runtime.mobile_link.report_denial.lock().unwrap() =
        Some(("30".into(), revision, startgg::ReportAccess::Denied));
    assert_eq!(
        request(&mut stream, access_request.clone()).await["result"]["access"],
        "denied"
    );
    crate::secrets::set_session(&runtime, "replacement-fixture-token".into()).unwrap();
    assert_eq!(
        request(&mut stream, access_request).await["result"]["access"],
        "unverified"
    );
    let revision = paired["queue"]["revision"].as_u64().unwrap();
    assert_eq!(paired["queue"]["queueMatchesEvent"], false);
    for action in ["start", "next", "previous", "resume", "pause"] {
        let blocked = request(
            &mut stream,
            json!({ "type": "action", "action": action, "revision": revision }),
        )
        .await;
        assert!(
            blocked["error"]
                .as_str()
                .unwrap()
                .contains("Select the queued event")
        );
    }
    assert_eq!(runtime.match_queue.current().unwrap().revision, revision);
    let queued_event = runtime.match_queue.current().unwrap().context;
    *runtime.mobile_link.bracket.lock().unwrap() = queued_event;
    let ready = request(&mut stream, json!({"type": "queue"})).await;
    assert_eq!(ready["queue"]["queueMatchesEvent"], true);
    assert_ne!(
        ready["queue"]["credentialRevision"],
        paired["queue"]["credentialRevision"]
    );
    runtime
        .match_queue
        .heartbeat("desktop".into(), Some("20".into()), true, Some(1))
        .unwrap();
    let start = json!({ "type": "action", "action": "start", "revision": revision });
    let blocked = request(&mut stream, start.clone()).await;
    assert!(blocked["error"].as_str().unwrap().contains("desktop edit"));
    assert_eq!(runtime.match_queue.current().unwrap().revision, revision);
    runtime
        .match_queue
        .heartbeat("desktop".into(), Some("20".into()), false, Some(2))
        .unwrap();
    let playing = request(&mut stream, start).await;
    assert_eq!(playing["queue"]["running"], true, "{playing}");
    assert_eq!(playing["queue"]["current"]["playerOne"], "First player");
    let scored = request(&mut stream, score.clone()).await;
    assert_eq!(scored["queue"]["current"]["scoreOne"], 1, "{scored}");
    assert_eq!(scored["queue"]["current"]["outcomes"]["playerOneId"], "21");
    assert_eq!(scored["queue"]["current"]["outcomes"]["playerTwoId"], "22");
    let stale_score = request(&mut stream, score).await;
    assert!(stale_score["error"].as_str().unwrap().contains("changed"));
    assert_eq!(runtime.overlay.selected_set().unwrap().player_one.score, 1);
    let skipped = request(
        &mut stream,
        json!({
            "type": "startgg", "request": {
                "operation": "reportOnStream", "report": {
                    "confirmed": false, "setId": "10", "winnerId": "21",
                    "updatedAt": scored["queue"]["current"]["updatedAt"],
                },
            },
        }),
    )
    .await;
    assert!(skipped["error"].as_str().unwrap().contains("Confirm"));
    let timestamp = &scored["queue"]["current"]["updatedAt"];
    let swapped = request(
        &mut stream,
        json!({
            "type": "editLive", "edit": "swapPlayers", "updatedAt": timestamp,
        }),
    )
    .await;
    assert_eq!(swapped["queue"]["current"]["playerOne"], "Second player");
    assert_eq!(swapped["queue"]["current"]["scoreTwo"], 1);
    assert_eq!(swapped["queue"]["current"]["outcomes"]["playerOneId"], "22");
    let stale_reset = request(
        &mut stream,
        json!({
            "type": "editLive", "edit": "resetScores", "updatedAt": timestamp,
        }),
    )
    .await;
    assert!(
        stale_reset["error"]
            .as_str()
            .unwrap()
            .contains("match changed")
    );
    assert_eq!(runtime.overlay.selected_set().unwrap().player_two.score, 1);
    let reset = request(&mut stream, json!({
        "type": "editLive", "edit": "resetScores", "updatedAt": swapped["queue"]["current"]["updatedAt"],
    })).await;
    assert_eq!(reset["queue"]["current"]["scoreOne"], 0);
    assert_eq!(reset["queue"]["current"]["scoreTwo"], 0);
    let revision = playing["queue"]["revision"].as_u64().unwrap();
    let stale = request(
        &mut stream,
        json!({ "type": "action", "action": "pause", "revision": revision - 1 }),
    )
    .await;
    assert!(stale.get("error").is_some());
    assert!(runtime.match_queue.current().unwrap().running);

    drop(stream);
    let mut stream = connect(port, phone).await.unwrap();
    let paused = request(
        &mut stream,
        json!({ "type": "action", "action": "pause", "revision": revision }),
    )
    .await;
    assert_eq!(paused["queue"]["running"], false);
    let other_phone = test_client::config(pin).unwrap();
    let mut second = connect(port, other_phone.clone()).await.unwrap();
    let replay = request(&mut second, pair).await;
    assert!(replay.get("queue").is_none());
    let pairing = new_code().unwrap();
    let pair = json!({ "type": "pair", "code": pairing.0.as_str() });
    {
        let mut access = access.lock().unwrap();
        access.pairing = Some(pairing);
        access.devices.extend((1..MAX_PAIRED_DEVICES).map(|index| {
            (
                format!("fixture-{index}"),
                Permissions {
                    controls: true,
                    reporting: false,
                },
            )
        }));
    }
    let mut second = connect(port, other_phone.clone()).await.unwrap();
    let limit = request(&mut second, pair.clone()).await;
    assert!(limit["error"].as_str().unwrap().contains("maximum number"));
    assert_eq!(
        request(&mut stream, json!({ "type": "disconnect" })).await["queue"]["disconnected"],
        true
    );
    assert!(request(&mut stream, json!({ "type": "queue" })).await["error"].is_string());
    let mut second = connect(port, other_phone.clone()).await.unwrap();
    assert_eq!(
        request(&mut second, pair).await["result"]["status"],
        "pending"
    );
    let pending = access.lock().unwrap().pending().unwrap().clone();
    access
        .lock()
        .unwrap()
        .decide(
            &pending.device_id,
            &pending.verification_code,
            Some(Permissions {
                controls: true,
                reporting: false,
            }),
        )
        .unwrap();
    let mut second = connect(port, other_phone).await.unwrap();
    let reconnected = request(&mut second, json!({"type":"queue"})).await;
    assert_eq!(reconnected["queue"]["queueMatchesEvent"], true);
    let clear = request(
        &mut second,
        json!({
            "type": "queueEdit", "revision": reconnected["queue"]["revision"],
            "edit": { "action": "clear" },
        }),
    )
    .await;
    assert_eq!(clear["queue"]["entries"], json!([]));
    assert_eq!(clear["queue"]["current"]["playerOne"], "Second player");
    access.lock().unwrap().devices.remove(&pending.device_id);
    assert!(request(&mut second, json!({"type":"queue"})).await["error"].is_string());
    server.abort();
    let _ = server.await;
    let mut byte = [0];
    assert!(matches!(
        timeout(IO_TIMEOUT, stream.read(&mut byte)).await,
        Ok(Ok(0) | Err(_))
    ));
}

#[tokio::test]
async fn mobile_edits_preserve_the_running_match_and_reject_stale_queue_positions() {
    use queue_edits::Edit;
    let runtime = runtime_with_queue();
    let live = runtime.overlay.selected_set().unwrap();
    let queue = runtime.match_queue.current().unwrap();
    let extra = ["11", "12"].map(|id| {
        let mut set = live.clone();
        set.set_id = Some(id.into());
        crate::match_queue::Entry::from_set(&set).unwrap()
    });
    let queue = runtime
        .match_queue
        .add_many(
            &runtime.database,
            queue.revision,
            queue.context.unwrap(),
            extra.to_vec(),
        )
        .unwrap();
    runtime
        .match_queue
        .heartbeat("desktop".into(), Some("20".into()), false, None)
        .unwrap();
    let queue = engine::navigate_mobile(&runtime, queue.revision, "start", None)
        .await
        .unwrap();
    let revision = queue.revision;
    let locked = queue_edits::apply(
        &runtime,
        queue.clone(),
        revision,
        Edit::Move { from: 0, to: 2 },
    )
    .await;
    assert!(locked.unwrap_err().contains("Pause the queue"));

    let moved = queue_edits::apply(&runtime, queue, revision, Edit::Move { from: 2, to: 1 })
        .await
        .unwrap();
    assert_eq!(moved.entries[1].set_id, "12");
    let desktop_order = ["10".into(), "11".into(), "12".into()];
    let desktop = runtime
        .match_queue
        .edit(
            &runtime.database,
            moved.revision,
            "reorder",
            None,
            Some(&desktop_order),
            None,
            None,
        )
        .unwrap();
    let stale = queue_edits::apply(
        &runtime,
        desktop.clone(),
        moved.revision,
        Edit::Remove { index: 1 },
    )
    .await;
    assert!(stale.unwrap_err().contains("queue changed"));
    let revision = desktop.revision;
    let removed = queue_edits::apply(&runtime, desktop, revision, Edit::Remove { index: 2 })
        .await
        .unwrap();
    assert_eq!(removed.entries[1].set_id, "11");
    assert_eq!(removed.cursor, Some(0));

    let revision = removed.revision;
    let cleared = queue_edits::apply(&runtime, removed, revision, Edit::Clear)
        .await
        .unwrap();
    assert!(cleared.entries.is_empty());
    assert!(!cleared.running);
    assert_eq!(runtime.overlay.selected_set().unwrap().set_id, live.set_id);
    let revision = cleared.revision;
    let wrong_event = queue_edits::apply(
        &runtime,
        cleared,
        revision,
        Edit::Add {
            event_id: "21".into(),
            set_id: "12".into(),
        },
    )
    .await;
    assert!(wrong_event.unwrap_err().contains("selected event changed"));
}
