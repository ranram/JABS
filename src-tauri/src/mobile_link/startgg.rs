use std::sync::Arc;

use axum::{body::to_bytes, response::Response};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::{
    local_server::{SelectedSetBody, inspect_set_for_event},
    reporting_routes::{
        QuickReportBody, ReportSetBody, submit_active_report, submit_quick_report_for_event,
    },
    runtime::RuntimeState,
    startgg::{self, SetsRequest},
};

#[derive(Clone, Copy, Serialize, Debug, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub(super) enum ReportAccess {
    Unverified,
    MissingToken,
    UnavailableToken,
    InvalidToken,
    Denied,
}

fn report_access(runtime: &RuntimeState, event_id: &str) -> ReportAccess {
    match crate::secrets::token(runtime) {
        Ok(Some(_)) => {
            let link = &runtime.mobile_link;
            let revision = link.credential_revision();
            link.report_denial
                .lock()
                .ok()
                .and_then(|denial| {
                    denial
                        .as_ref()
                        .filter(|(event, token, _)| event == event_id && *token == revision)
                        .map(|(_, _, access)| *access)
                })
                .unwrap_or(ReportAccess::Unverified)
        }
        Ok(None) => ReportAccess::MissingToken,
        Err(_) => ReportAccess::UnavailableToken,
    }
}

#[derive(Deserialize)]
#[serde(
    tag = "operation",
    rename_all = "camelCase",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub(super) enum Request {
    Events {
        tournament_slug: String,
    },
    StreamQueue {
        tournament_slug: String,
    },
    Phases {
        event_id: String,
    },
    PhaseGroups {
        phase_id: String,
        page: u32,
        per_page: u32,
    },
    Sets {
        scope: String,
        event_id: String,
        phase_id: Option<String>,
        phase_group_id: Option<String>,
        station_number: Option<u32>,
        page: u32,
        per_page: u32,
    },
    Inspect {
        set: SelectedSetBody,
    },
    ReportOnStream {
        report: ReportSetBody,
    },
    QuickReport {
        event_id: Option<String>,
        report: QuickReportBody,
    },
    ReportAccess {
        event_id: String,
    },
}

impl Request {
    pub(super) fn requires_reporting(&self) -> bool {
        matches!(
            self,
            Self::ReportOnStream { .. } | Self::QuickReport { .. } | Self::ReportAccess { .. }
        )
    }
}

pub(super) async fn execute(
    runtime: &Arc<RuntimeState>,
    request: Request,
) -> Result<Value, String> {
    let result = match request {
        Request::Events { tournament_slug } => {
            let bracket = checked_tournament(runtime, &tournament_slug)?;
            startgg::events(runtime, &tournament_slug)
                .await
                .map(|mut response| {
                    if let Some(events) = response["events"].as_array_mut() {
                        events.retain(|event| {
                            event["id"].as_str() == Some(bracket.event_id.as_str())
                        });
                    }
                    response
                })
        }
        Request::StreamQueue { tournament_slug } => {
            checked_tournament(runtime, &tournament_slug)?;
            startgg::stream_queue(runtime, &tournament_slug).await
        }
        Request::Phases { event_id } => {
            runtime.mobile_link.bracket_for_event(&event_id)?;
            startgg::phases(runtime, &event_id).await
        }
        Request::PhaseGroups {
            phase_id,
            page,
            per_page,
        } => {
            let event = runtime
                .mobile_link
                .bracket()?
                .ok_or("Select an event on JABS Desktop first.")?;
            let result = startgg::phase_groups_for_event(
                runtime,
                &phase_id,
                page,
                per_page,
                Some(&event.event_id),
            )
            .await;
            runtime.mobile_link.bracket_for_event(&event.event_id)?;
            result
        }
        Request::Sets {
            scope,
            event_id,
            phase_id,
            phase_group_id,
            station_number,
            page,
            per_page,
        } => {
            runtime.mobile_link.bracket_for_event(&event_id)?;
            let result = startgg::scoped_sets(
                runtime,
                SetsRequest {
                    scope: &scope,
                    event_id: &event_id,
                    phase_id: phase_id.as_deref(),
                    phase_group_id: phase_group_id.as_deref(),
                    station_number,
                    page,
                    per_page,
                },
            )
            .await;
            runtime.mobile_link.bracket_for_event(&event_id)?;
            if let Ok(response) = &result {
                if let Some(sets) = response["sets"].as_array() {
                    runtime.observe_startgg_sets(&event_id, sets)?;
                }
            }
            result
        }
        Request::Inspect { mut set } => {
            let event_id = set
                .event_id
                .take()
                .ok_or("Select an event on JABS Desktop first.")?;
            let bracket = runtime.mobile_link.bracket_for_event(&event_id)?;
            set.game_id = bracket.game_id;
            set.asset_catalog_slug = bracket.asset_catalog_slug;
            set.tournament_slug = Some(bracket.tournament_slug);
            return response_json(inspect_set_for_event(runtime, set, Some(&event_id)).await).await;
        }
        Request::ReportOnStream { report } => {
            let mut receipt =
                response_json(submit_active_report(runtime.clone(), report).await).await?;
            if let Some(values) = receipt.as_object_mut() {
                values.remove("state");
            }
            return Ok(receipt);
        }
        Request::QuickReport { event_id, report } => {
            let event_id = event_id.ok_or("Select an event on JABS Desktop first.")?;
            runtime.mobile_link.bracket_for_event(&event_id)?;
            let link = &runtime.mobile_link;
            let revision = link.credential_revision();
            let response =
                submit_quick_report_for_event(runtime.clone(), report, Some(event_id.clone()))
                    .await;
            let (success, value) = read_response(response).await?;
            let denial = match value["code"].as_str() {
                Some("permission") => Some(ReportAccess::Denied),
                Some("authentication") => Some(ReportAccess::InvalidToken),
                _ => None,
            };
            if (success || denial.is_some())
                && let Ok(mut cached) = link.report_denial.lock()
            {
                if link.credential_revision() == revision {
                    *cached = denial.map(|access| (event_id, revision, access));
                }
            }
            return response_value(success, value);
        }
        Request::ReportAccess { event_id } => {
            runtime.mobile_link.bracket_for_event(&event_id)?;
            return Ok(serde_json::json!({ "access": report_access(runtime, &event_id) }));
        }
    };
    result.map_err(|error| error.error)
}

fn checked_tournament(
    runtime: &RuntimeState,
    slug: &str,
) -> Result<crate::match_queue::Context, String> {
    runtime
        .mobile_link
        .bracket()?
        .filter(|bracket| bracket.tournament_slug == slug)
        .ok_or_else(|| "Use the tournament selected on JABS Desktop.".into())
}

async fn response_json(response: Response) -> Result<Value, String> {
    let (success, value) = read_response(response).await?;
    response_value(success, value)
}

async fn read_response(response: Response) -> Result<(bool, Value), String> {
    let success = response.status().is_success();
    let invalid = "JABS Desktop returned an unreadable response.";
    let bytes = to_bytes(response.into_body(), super::MAX_RESPONSE)
        .await
        .map_err(|_| invalid)?;
    let value: Value = serde_json::from_slice(&bytes).map_err(|_| invalid)?;
    Ok((success, value))
}

fn response_value(success: bool, value: Value) -> Result<Value, String> {
    if success {
        Ok(value)
    } else {
        Err(value["error"]
            .as_str()
            .unwrap_or("JABS Desktop returned an unreadable response.")
            .to_owned())
    }
}
