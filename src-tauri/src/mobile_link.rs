mod queue_edits;
mod startgg;
mod tls;

use crate::{
    match_queue::{Context, Snapshot, engine},
    runtime::RuntimeState,
};
use ring::rand::{SecureRandom, SystemRandom};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::{
    collections::{BTreeMap, HashSet},
    io,
    net::{Ipv4Addr, SocketAddrV4},
    sync::{
        Arc, Mutex,
        atomic::{AtomicU64, Ordering},
    },
    time::{Duration, Instant},
};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::{TcpListener, TcpStream},
    sync::Semaphore,
    task::{JoinHandle, JoinSet},
    time::timeout,
};
use tokio_rustls::TlsAcceptor;
use zeroize::Zeroizing;

const PAIRING_LIFETIME: Duration = Duration::from_secs(300);
const IO_TIMEOUT: Duration = Duration::from_secs(10);
const CONNECTION_IDLE: Duration = Duration::from_secs(30);
const MAX_CONNECTIONS: usize = 8;
const ADMISSION_TIMEOUT: Duration = Duration::from_secs(3);
const MAX_PAIRED_DEVICES: usize = 4;
const MAX_ADDRESSES: usize = 8;
const MOBILE_PAIRING_AVAILABLE: bool = false;
const MAX_REQUEST: u32 = 64 * 1024;
const MAX_RESPONSE: usize = 512 * 1024;

#[derive(Default)]
pub struct MobileLink {
    listener: Mutex<Option<Listener>>,
    bracket: Mutex<Option<Context>>,
    token_revision: AtomicU64,
    report_denial: Mutex<Option<(String, u64, startgg::ReportAccess)>>,
}

impl MobileLink {
    pub(crate) fn credential_changed(&self) {
        self.token_revision.fetch_add(1, Ordering::AcqRel);
    }

    fn credential_revision(&self) -> u64 {
        self.token_revision.load(Ordering::Acquire)
    }

    fn bracket(&self) -> Result<Option<Context>, String> {
        self.bracket
            .lock()
            .map(|bracket| bracket.clone())
            .map_err(|_| "The desktop bracket is unavailable.".into())
    }

    pub(crate) fn set_bracket(&self, bracket: Option<Context>) -> Result<(), String> {
        *self
            .bracket
            .lock()
            .map_err(|_| "The desktop bracket is unavailable.")? = bracket;
        Ok(())
    }

    pub(crate) fn bracket_for_event(&self, event_id: &str) -> Result<Context, String> {
        self.bracket()?
            .filter(|bracket| bracket.event_id == event_id)
            .ok_or_else(|| {
                "The selected event changed on JABS Desktop. Review its sets and try again.".into()
            })
    }

    pub(crate) fn require_queue_event(&self, context: Option<&Context>) -> Result<(), String> {
        if queue_matches_event(context, self.bracket()?.as_ref()) {
            Ok(())
        } else {
            Err("Select the queued event on JABS Desktop to control this queue.".into())
        }
    }
}

fn queue_matches_event(queue: Option<&Context>, bracket: Option<&Context>) -> bool {
    queue
        .zip(bracket)
        .is_some_and(|(queue, bracket)| queue.event_id == bracket.event_id)
}

#[tauri::command]
pub fn mobile_link_set_bracket(
    runtime: tauri::State<'_, Arc<RuntimeState>>,
    bracket: Option<Context>,
) -> Result<(), String> {
    if MOBILE_PAIRING_AVAILABLE {
        runtime.mobile_link.set_bracket(bracket)?;
    }
    Ok(())
}

struct Listener {
    addresses: Vec<SocketAddrV4>,
    pin: String,
    access: Arc<Mutex<Access>>,
    task: JoinHandle<()>,
}

#[derive(Default)]
struct Access {
    pairing: Option<(Zeroizing<String>, Instant)>,
    pairing_qr: Option<String>,
    devices: BTreeMap<String, Permissions>,
    pending: Option<PendingPairing>,
    admitting: HashSet<Ipv4Addr>,
}

#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Permissions {
    controls: bool,
    reporting: bool,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PendingPairing {
    device_id: String,
    verification_code: String,
    #[serde(skip)]
    expires: Instant,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PairedDevice {
    id: String,
    permissions: Permissions,
}

impl Access {
    fn pending(&self) -> Option<&PendingPairing> {
        self.pending
            .as_ref()
            .filter(|request| Instant::now() < request.expires)
    }

    fn decide(
        &mut self,
        device_id: &str,
        code: &str,
        permissions: Option<Permissions>,
    ) -> Result<(), String> {
        if !self.pending().is_some_and(|request| {
            request.device_id == device_id && request.verification_code == code
        }) {
            return Err("This pairing request has expired or changed.".into());
        }
        if let Some(permissions) = permissions {
            if self.devices.len() >= MAX_PAIRED_DEVICES && !self.devices.contains_key(device_id) {
                return Err("The desktop already has the maximum number of paired devices.".into());
            }
            self.devices.insert(device_id.to_owned(), permissions);
        }
        self.pending = None;
        Ok(())
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    available: bool,
    address: Option<String>,
    pairing_qr: Option<String>,
    paired_devices: usize,
    pending: Option<PendingPairing>,
    devices: Vec<PairedDevice>,
}

impl Listener {
    fn status(&self) -> Result<Status, String> {
        let mut access = self
            .access
            .lock()
            .map_err(|_| "Mobile connection is unavailable.")?;
        let pairing_code = access
            .pairing
            .as_ref()
            .filter(|(_, expires)| Instant::now() < *expires)
            .map(|(secret, _)| self.code(secret));
        let pairing_qr = if let Some(code) = pairing_code.as_deref() {
            if access.pairing_qr.is_none() {
                let qr =
                    qrcode::QrCode::new(code).map_err(|_| "Could not draw the pairing QR code.")?;
                access.pairing_qr = Some(
                    qr.render::<qrcode::render::svg::Color>()
                        .min_dimensions(256, 256)
                        .build(),
                );
            }
            access.pairing_qr.clone()
        } else {
            None
        };
        Ok(Status {
            available: MOBILE_PAIRING_AVAILABLE,
            address: self.addresses.first().map(ToString::to_string),
            pairing_qr,
            paired_devices: access.devices.len(),
            pending: access.pending().cloned(),
            devices: access
                .devices
                .iter()
                .map(|(id, &permissions)| PairedDevice {
                    id: id.clone(),
                    permissions,
                })
                .collect(),
        })
    }

    fn code(&self, secret: &str) -> String {
        if self.addresses.len() == 1 {
            return format!("jabs1:{}:{}:{secret}", self.addresses[0], self.pin);
        }
        let addresses = self
            .addresses
            .iter()
            .map(|address| address.ip().to_string())
            .collect::<Vec<_>>()
            .join(",");
        format!("jabs2:{addresses}:4280:{}:{secret}", self.pin)
    }
}

#[tauri::command]
pub fn mobile_link_status(runtime: tauri::State<'_, Arc<RuntimeState>>) -> Result<Status, String> {
    match runtime
        .mobile_link
        .listener
        .lock()
        .map_err(|_| "Mobile connection is unavailable.")?
        .as_ref()
    {
        Some(listener) if !listener.task.is_finished() => listener.status(),
        _ => Ok(Status {
            available: MOBILE_PAIRING_AVAILABLE,
            address: None,
            pairing_qr: None,
            paired_devices: 0,
            pending: None,
            devices: Vec::new(),
        }),
    }
}

#[tauri::command]
pub async fn mobile_link_start(
    runtime: tauri::State<'_, Arc<RuntimeState>>,
) -> Result<Status, String> {
    if !MOBILE_PAIRING_AVAILABLE {
        return Err("Mobile pairing is coming soon.".into());
    }
    let mut addresses: Vec<_> = if_addrs::get_if_addrs()
        .map_err(|_| "Could not find this computer’s local network addresses.")?
        .into_iter()
        .filter_map(|interface| match interface.ip() {
            std::net::IpAddr::V4(ip) if ip.is_private() => Some(ip),
            _ => None,
        })
        .collect();
    addresses.sort_unstable();
    addresses.dedup();
    addresses.truncate(MAX_ADDRESSES);
    start_listeners(runtime.inner(), addresses).await
}

async fn start_listeners(
    runtime: &Arc<RuntimeState>,
    ips: Vec<Ipv4Addr>,
) -> Result<Status, String> {
    if ips.is_empty() {
        return Err("Connect this computer to a local network before pairing.".into());
    }
    let mut listeners = Vec::new();
    for ip in ips {
        let address = SocketAddrV4::new(ip, 4280);
        if let Ok(socket) = TcpListener::bind(address).await {
            listeners.push((address, socket));
        }
    }
    if listeners.is_empty() {
        return Err("Could not start pairing. Check whether TCP port 4280 is available.".into());
    }
    let (config, pin) = tls::server_config()?;
    let mut current = runtime
        .mobile_link
        .listener
        .lock()
        .map_err(|_| "Mobile connection is unavailable.")?;
    if current
        .as_ref()
        .is_some_and(|listener| !listener.task.is_finished())
    {
        return Err("Stop the current mobile connection first.".into());
    }
    let access = Arc::new(Mutex::new(Access {
        pairing: Some(new_code()?),
        ..Access::default()
    }));
    let addresses = listeners.iter().map(|(address, _)| *address).collect();
    let runtime = runtime.clone();
    let shared_access = access.clone();
    let task = tokio::spawn(async move {
        let mut services = JoinSet::new();
        let tls = TlsAcceptor::from(config);
        let capacity = Arc::new(Semaphore::new(MAX_CONNECTIONS));
        for (_, socket) in listeners {
            services.spawn(serve(
                socket,
                tls.clone(),
                runtime.clone(),
                shared_access.clone(),
                capacity.clone(),
            ));
        }
        while services.join_next().await.is_some() {}
    });
    let listener = Listener {
        addresses,
        pin,
        task,
        access,
    };
    let status = listener.status()?;
    *current = Some(listener);
    Ok(status)
}

#[tauri::command]
pub fn mobile_link_new_code(
    runtime: tauri::State<'_, Arc<RuntimeState>>,
) -> Result<Status, String> {
    let active = runtime
        .mobile_link
        .listener
        .lock()
        .map_err(|_| "Mobile connection is unavailable.")?;
    let listener = active
        .as_ref()
        .filter(|listener| !listener.task.is_finished())
        .ok_or("Start the mobile connection first.")?;
    let mut access = listener
        .access
        .lock()
        .map_err(|_| "Mobile connection is unavailable.")?;
    access.pairing = Some(new_code()?);
    access.pending = None;
    access.pairing_qr = None;
    drop(access);
    listener.status()
}

fn change_access(
    runtime: &RuntimeState,
    change: impl FnOnce(&mut Access) -> Result<(), String>,
) -> Result<Status, String> {
    let active = runtime
        .mobile_link
        .listener
        .lock()
        .map_err(|_| "Mobile connection is unavailable.")?;
    let listener = active
        .as_ref()
        .filter(|listener| !listener.task.is_finished())
        .ok_or("Start the mobile connection first.")?;
    {
        let mut access = listener
            .access
            .lock()
            .map_err(|_| "Mobile connection is unavailable.")?;
        change(&mut access)?;
    }
    listener.status()
}

#[tauri::command]
pub fn mobile_link_decide(
    runtime: tauri::State<'_, Arc<RuntimeState>>,
    device_id: String,
    code: String,
    permissions: Option<Permissions>,
) -> Result<Status, String> {
    change_access(&runtime, |access| {
        access.decide(&device_id, &code, permissions)
    })
}

#[tauri::command]
pub fn mobile_link_revoke(
    runtime: tauri::State<'_, Arc<RuntimeState>>,
    device_id: String,
) -> Result<Status, String> {
    change_access(&runtime, |access| {
        access.devices.remove(&device_id);
        Ok(())
    })?;
    runtime
        .match_queue
        .forget_client(&format!("mobile-{device_id}"))?;
    mobile_link_status(runtime)
}

#[tauri::command]
pub fn mobile_link_stop(runtime: tauri::State<'_, Arc<RuntimeState>>) -> Result<(), String> {
    stop_listener(runtime.inner())
}

fn stop_listener(runtime: &RuntimeState) -> Result<(), String> {
    if let Some(listener) = runtime
        .mobile_link
        .listener
        .lock()
        .map_err(|_| "Mobile connection is unavailable.")?
        .take()
    {
        listener.task.abort();
    }
    Ok(())
}

fn new_code() -> Result<(Zeroizing<String>, Instant), String> {
    let mut bytes = Zeroizing::new([0; 16]);
    SystemRandom::new()
        .fill(bytes.as_mut())
        .map_err(|_| "Could not generate a pairing code.")?;
    Ok((
        Zeroizing::new(tls::hex(bytes.as_ref())),
        Instant::now() + PAIRING_LIFETIME,
    ))
}

#[derive(Deserialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
enum Command {
    Pair {
        code: String,
    },
    PairStatus,
    Queue,
    Disconnect,
    Action {
        revision: u64,
        action: Action,
    },
    QueueEdit {
        revision: u64,
        edit: queue_edits::Edit,
    },
    Score {
        updated_at: String,
        side: Side,
        score: u32,
    },
    EditLive {
        updated_at: String,
        edit: LiveEdit,
    },
    Startgg {
        request: startgg::Request,
    },
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Side {
    One,
    Two,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
enum LiveEdit {
    ResetScores,
    SwapPlayers,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Action {
    Start,
    Pause,
    Resume,
    Next,
    Previous,
}

struct Admission {
    ip: Ipv4Addr,
    access: Arc<Mutex<Access>>,
}

impl Admission {
    fn try_begin(ip: Ipv4Addr, access: &Arc<Mutex<Access>>) -> Option<Self> {
        access.lock().ok()?.admitting.insert(ip).then(|| Self {
            ip,
            access: access.clone(),
        })
    }
}

impl Drop for Admission {
    fn drop(&mut self) {
        if let Ok(mut access) = self.access.lock() {
            access.admitting.remove(&self.ip);
        }
    }
}

async fn serve(
    listener: TcpListener,
    tls: TlsAcceptor,
    runtime: Arc<RuntimeState>,
    access: Arc<Mutex<Access>>,
    capacity: Arc<Semaphore>,
) {
    let mut connections = JoinSet::new();
    loop {
        tokio::select! {
            Some(_) = connections.join_next(), if !connections.is_empty() => {}
            incoming = listener.accept() => {
                let Ok((socket, peer)) = incoming else { break };
                let std::net::IpAddr::V4(ip) = peer.ip() else { continue; };
                if !ip.is_private() && !ip.is_loopback() { continue; }
                if let Ok(permit) = capacity.clone().try_acquire_owned()
                    && let Some(admission) = Admission::try_begin(ip, &access)
                {
                    let tls = tls.clone();
                    let runtime = runtime.clone();
                    let access = access.clone();
                    connections.spawn(async move {
                        let _permit = permit;
                        connection(socket, tls, runtime, access, admission).await
                    });
                }
            }
        }
    }
}

async fn connection(
    socket: TcpStream,
    tls: TlsAcceptor,
    runtime: Arc<RuntimeState>,
    access: Arc<Mutex<Access>>,
    admission: Admission,
) -> io::Result<()> {
    let mut stream = timeout(ADMISSION_TIMEOUT, tls.accept(socket)).await??;
    let device = stream
        .get_ref()
        .1
        .peer_certificates()
        .and_then(|keys| keys.first())
        .map(|key| tls::fingerprint(key.as_ref()))
        .ok_or_else(|| io::Error::other("Missing companion key"))?;
    let mut admission = Some(admission);
    loop {
        let approved = access
            .lock()
            .map_err(|_| io::Error::other("Mobile connection is unavailable"))?
            .devices
            .contains_key(&device);
        if approved {
            admission.take();
        }
        let idle = if approved {
            CONNECTION_IDLE
        } else {
            ADMISSION_TIMEOUT
        };
        let length = timeout(idle, stream.read_u32()).await??;
        if length == 0 || length > MAX_REQUEST {
            return Err(io::Error::other("Invalid frame length"));
        }
        let mut bytes = Zeroizing::new(vec![0; length as usize]);
        timeout(idle.min(IO_TIMEOUT), stream.read_exact(&mut bytes)).await??;
        let reply = match serde_json::from_slice::<Command>(&bytes) {
            Ok(command) => {
                let result_response = matches!(
                    &command,
                    Command::Startgg { .. } | Command::Pair { .. } | Command::PairStatus
                );
                match dispatch(&runtime, &access, &device, command).await {
                    Ok(result) if result_response => json!({ "result": result }),
                    Ok(queue) => json!({ "queue": queue }),
                    Err(error) => json!({ "error": error }),
                }
            }
            Err(_) => {
                json!({ "error": "This action is unavailable. Check that JABS Desktop and Quick Score are up to date." })
            }
        };
        let reply = serde_json::to_vec(&reply).map_err(io::Error::other)?;
        if reply.len() > MAX_RESPONSE {
            return Err(io::Error::other("Queue response too large"));
        }
        timeout(IO_TIMEOUT, async {
            stream.write_u32(reply.len() as u32).await?;
            stream.write_all(&reply).await?;
            stream.flush().await
        })
        .await??;
        if !approved {
            return Ok(());
        }
    }
}

async fn dispatch(
    runtime: &Arc<RuntimeState>,
    access: &Mutex<Access>,
    device: &str,
    command: Command,
) -> Result<Value, String> {
    let disconnect = matches!(command, Command::Disconnect);
    let permissions = {
        let mut access = access
            .lock()
            .map_err(|_| "Mobile connection is unavailable.")?;
        if let Command::Pair { code } = command {
            let code = Zeroizing::new(code);
            let Some((expected, expires)) = &access.pairing else {
                return Err("Pairing code is invalid or expired.".into());
            };
            if Instant::now() >= *expires
                || !tls::secret_matches(expected.as_bytes(), code.as_bytes())
            {
                return Err("Pairing code is invalid or expired.".into());
            }
            if !access.devices.contains_key(device) && access.devices.len() >= MAX_PAIRED_DEVICES {
                return Err("The desktop already has the maximum number of paired devices.".into());
            }
            let mut random = [0; 4];
            SystemRandom::new()
                .fill(&mut random)
                .map_err(|_| "Could not generate a verification code.")?;
            let verification_code = format!("{:06}", u32::from_le_bytes(random) % 1_000_000);
            access.pending = Some(PendingPairing {
                device_id: device.to_owned(),
                verification_code: verification_code.clone(),
                expires: *expires,
            });
            access.pairing = None;
            access.pairing_qr = None;
            return Ok(json!({ "status": "pending", "verificationCode": verification_code }));
        }
        if matches!(command, Command::PairStatus) {
            if let Some(permissions) = access.devices.get(device) {
                return Ok(json!({ "status": "approved", "permissions": permissions }));
            }
            if let Some(pending) = access
                .pending()
                .filter(|pending| pending.device_id == device)
            {
                return Ok(
                    json!({ "status": "pending", "verificationCode": pending.verification_code }),
                );
            }
            return Ok(json!({ "status": "unavailable" }));
        }
        let permissions = *access
            .devices
            .get(device)
            .ok_or("Pair this phone with JABS Desktop first.")?;
        match &command {
            Command::Startgg { request }
                if request.requires_reporting() && !permissions.reporting =>
            {
                return Err("This device does not have permission to report results.".into());
            }
            Command::Score { .. }
            | Command::EditLive { .. }
            | Command::Action { .. }
            | Command::QueueEdit { .. }
                if !permissions.controls =>
            {
                return Err(
                    "This device does not have permission to control the queue or live scores."
                        .into(),
                );
            }
            _ => {}
        }
        if disconnect {
            access.devices.remove(device);
        }
        permissions
    };

    let client_id = format!("mobile-{device}");
    if disconnect {
        runtime.match_queue.forget_client(&client_id)?;
        return Ok(json!({ "disconnected": true }));
    }
    if let Command::Startgg { request } = command {
        return startgg::execute(runtime, request).await;
    }
    let queue = runtime.match_queue.current()?;
    let bracket = runtime.mobile_link.bracket()?;
    if permissions.controls && queue_matches_event(queue.context.as_ref(), bracket.as_ref()) {
        runtime.match_queue.heartbeat(
            client_id,
            bracket.map(|event| event.event_id),
            false,
            None,
        )?;
    } else {
        runtime.match_queue.forget_client(&client_id)?;
    }
    let queue = match command {
        Command::Score {
            updated_at,
            side,
            score,
        } => {
            let reporting = runtime.reporting_set_id.lock().await;
            if reporting.is_some() {
                return Err("Wait for the current result report before changing the score.".into());
            }
            let side = match side {
                Side::One => "one",
                Side::Two => "two",
            };
            crate::local_server::apply_score(runtime, side, score, Some(&updated_at))?;
            runtime.match_queue.current()?
        }
        Command::EditLive { updated_at, edit } => {
            let reporting = runtime.reporting_set_id.lock().await;
            if reporting.is_some() {
                return Err(
                    "Wait for the current result report before editing the on-stream match.".into(),
                );
            }
            match edit {
                LiveEdit::ResetScores => {
                    crate::local_server::apply_reset_scores(runtime, Some(&updated_at))
                }
                LiveEdit::SwapPlayers => {
                    crate::local_server::apply_swap_players(runtime, Some(&updated_at))
                }
            }?;
            runtime.match_queue.current()?
        }
        Command::Action { revision, action } => {
            apply_queue_action(runtime, revision, action).await?
        }
        Command::QueueEdit { revision, edit } => {
            queue_edits::apply(runtime, queue, revision, edit).await?
        }
        _ => runtime.match_queue.current()?,
    };
    queue_snapshot(runtime, &queue, permissions)
}

async fn apply_queue_action(
    runtime: &Arc<RuntimeState>,
    revision: u64,
    action: Action,
) -> Result<Snapshot, String> {
    let queue = runtime.match_queue.current()?;
    runtime
        .mobile_link
        .require_queue_event(queue.context.as_ref())?;
    match action {
        Action::Pause => {
            runtime
                .match_queue
                .edit(&runtime.database, revision, "pause", None, None, None, None)
        }
        Action::Resume => runtime.match_queue.resume(
            &runtime.database,
            revision,
            &runtime.overlay.selected_set()?,
        ),
        Action::Start | Action::Next | Action::Previous => {
            let action = match action {
                Action::Start => "start",
                Action::Next => "next",
                _ => "previous",
            };
            engine::navigate_mobile(runtime, revision, action, None).await
        }
    }
}

fn queue_snapshot(
    runtime: &RuntimeState,
    queue: &Snapshot,
    permissions: Permissions,
) -> Result<Value, String> {
    let live = runtime.overlay.selected_set()?;
    let bracket = runtime.mobile_link.bracket()?;
    let event_name = queue.context.as_ref().map(|context| &context.event_name);
    let same_event = queue_matches_event(queue.context.as_ref(), bracket.as_ref());
    let stations = queue.station_entries();
    let entries: Vec<_> = queue
        .entries
        .iter()
        .enumerate()
        .map(|(index, entry)| {
            let station = stations.iter().position(|slot| *slot == index)
                .filter(|_| entry.result_status != Some(crate::match_queue::ResultStatus::Reported))
                .map(|slot| slot + 1);
            let mut row = json!({
                "station": station,
                "playerOne": entry.player_one, "playerTwo": entry.player_two,
                "round": entry.round, "phase": entry.phase, "resultStatus": entry.result_status,
                "onStream": live.set_id.as_deref() == Some(entry.set_id.as_str()),
            });
            if station.is_some() && same_event && permissions.reporting {
                row["setId"] = json!(entry.set_id);
                row["entrantOneId"] = json!(entry.entrant_one_id);
                row["entrantTwoId"] = json!(entry.entrant_two_id);
            }
            row
        })
        .collect();
    let has_live_match = live.set_id.is_some()
        || live.round.is_some()
        || live.player_one.name != "Player 1"
        || live.player_two.name != "Player 2"
        || matches!(live.match_format.as_deref(), Some("first-to" | "topanga"));
    let current = has_live_match.then(|| {
        let report = crate::state::report_readiness(&live, None)
            .ok()
            .map(|ready| {
                json!({
                    "setId": live.set_id, "winnerId": ready.winner_id,
                })
            });
        let outcomes = crate::state::report_readiness(
            &live,
            Some(&crate::state::ReportOutcome {
                kind: crate::state::ReportOutcomeKind::WinLoss,
                winner_id: live.player_one.entrant_id.clone(),
            }),
        )
        .ok()
        .map(|_| {
            json!({
                "setId": live.set_id,
                "playerOneId": live.player_one.entrant_id,
                "playerTwoId": live.player_two.entrant_id,
            })
        });
        json!({
            "playerOne": live.player_one.name, "playerTwo": live.player_two.name,
            "scoreOne": live.player_one.score, "scoreTwo": live.player_two.score,
            "updatedAt": live.updated_at, "report": report, "outcomes": outcomes,
        })
    });
    Ok(json!({
        "revision": queue.revision, "running": queue.running, "status": queue.status,
        "cursor": queue.cursor, "mode": queue.mode, "eventName": event_name,
        "remainingMs": queue.remaining_ms, "pauseReason": queue.pause_reason,
        "current": current, "entries": entries, "bracket": bracket,
        "queueMatchesEvent": same_event,
        "canEditQueue": permissions.controls,
        "canCheckReportAccess": permissions.reporting, "credentialRevision": runtime.mobile_link.credential_revision(),
    }))
}

#[cfg(test)]
mod test_client;
#[cfg(test)]
mod tests;
