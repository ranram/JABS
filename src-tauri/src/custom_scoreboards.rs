use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

const CANVAS_WIDTH: u32 = 1920;
const CANVAS_HEIGHT: u32 = 1080;
const FRAME_SIZE_TOLERANCE: u32 = 16;
pub const MAX_FRAME_BYTES: usize = 20 * 1024 * 1024;

#[derive(Clone, Deserialize, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomScoreboard {
    pub version: u8,
    pub id: String,
    pub name: String,
    pub frame_revision: String,
    pub regions: ScoreboardRegions,
    #[serde(default)]
    pub player_elements: PlayerElementRegions,
    pub visibility: ScoreboardVisibility,
    pub typography: ScoreboardTypography,
}

#[derive(Clone, Deserialize, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoreboardRegions {
    pub player_one: ScoreboardRegion,
    pub player_two: ScoreboardRegion,
    pub match_label: ScoreboardRegion,
    pub logo: ScoreboardRegion,
    pub info_left: ScoreboardRegion,
    pub info_center: ScoreboardRegion,
    pub info_right: ScoreboardRegion,
}

#[derive(Clone, Deserialize, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoreboardRegion {
    pub x: u32,
    pub y: u32,
    pub width: u32,
    pub height: u32,
    pub align: String,
}

#[derive(Clone, Deserialize, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerElementRegions {
    pub player_one: SideElementRegions,
    pub player_two: SideElementRegions,
}

#[derive(Clone, Deserialize, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SideElementRegions {
    pub flag: ScoreboardFlagRegion,
    pub sponsor: ScoreboardRegion,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sponsor_logo: Option<ScoreboardRegion>,
    #[serde(default = "default_x_handle")]
    pub x_handle: ScoreboardRegion,
    pub name: ScoreboardRegion,
    pub pronouns: ScoreboardRegion,
    pub seed: ScoreboardRegion,
    pub score: ScoreboardRegion,
}

#[derive(Clone, Deserialize, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoreboardFlagRegion {
    #[serde(flatten)]
    pub region: ScoreboardRegion,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub flag_slant: Option<u8>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub clip_flag_to_frame: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub freeform_flag_size: Option<bool>,
}

fn default_x_handle() -> ScoreboardRegion {
    region(0, 0, 100, 20, "left")
}

impl Default for PlayerElementRegions {
    fn default() -> Self {
        Self {
            player_one: SideElementRegions {
                flag: flag_region(32),
                sponsor: region(116, 18, 500, 26, "left"),
                sponsor_logo: None,
                x_handle: region(116, 46, 520, 20, "left"),
                name: region(116, 68, 520, 46, "left"),
                pronouns: region(116, 118, 240, 24, "left"),
                seed: region(368, 118, 180, 24, "left"),
                score: region(680, 26, 92, 72, "center"),
            },
            player_two: SideElementRegions {
                flag: flag_region(1820),
                sponsor: region(1304, 18, 500, 26, "right"),
                sponsor_logo: None,
                x_handle: region(1284, 46, 520, 20, "right"),
                name: region(1284, 68, 520, 46, "right"),
                pronouns: region(1564, 118, 240, 24, "right"),
                seed: region(1372, 118, 180, 24, "right"),
                score: region(1148, 26, 92, 72, "center"),
            },
        }
    }
}

#[derive(Clone, Deserialize, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoreboardVisibility {
    pub flags: bool,
    #[serde(default = "default_true")]
    pub slant_flags: bool,
    pub sponsors: bool,
    #[serde(default)]
    pub x_handles: bool,
    #[serde(default)]
    pub character_names: bool,
    #[serde(default = "default_true")]
    pub pronouns: bool,
    #[serde(default = "default_true")]
    pub seeds: bool,
    #[serde(default = "default_true")]
    pub scores: bool,
    pub round: bool,
    pub tournament_logo: bool,
    pub bottom_rails: bool,
    #[serde(default = "default_true")]
    pub info_left: bool,
    #[serde(default = "default_true")]
    pub info_center: bool,
    #[serde(default = "default_true")]
    pub info_right: bool,
}

fn default_true() -> bool {
    true
}

#[derive(Clone, Deserialize, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoreboardTypography {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub font: Option<String>,
    pub text_color: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sponsor_color: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub score_one_color: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub score_two_color: Option<String>,
    pub outline: String,
    pub name_size: u32,
    pub meta_size: u32,
    pub score_size: u32,
    pub context_size: u32,
}

pub fn list(root: &Path) -> Result<Vec<CustomScoreboard>, String> {
    std::fs::create_dir_all(root)
        .map_err(|_| "Unable to prepare the custom scoreboard folder.".to_owned())?;
    let entries =
        std::fs::read_dir(root).map_err(|_| "Unable to read custom scoreboards.".to_owned())?;
    let mut scoreboards = entries
        .filter_map(Result::ok)
        .filter_map(|entry| {
            if !entry.file_type().ok()?.is_dir() {
                return None;
            }
            load(root, entry.file_name().to_str()?).ok()
        })
        .collect::<Vec<_>>();
    scoreboards.sort_by(|left, right| left.name.to_lowercase().cmp(&right.name.to_lowercase()));
    Ok(scoreboards)
}

pub fn load(root: &Path, id: &str) -> Result<CustomScoreboard, String> {
    if !valid_id(id) {
        return Err("Choose a valid custom scoreboard.".to_owned());
    }
    let payload = std::fs::read_to_string(root.join(id).join("manifest.json"))
        .map_err(|_| "Unable to read the custom scoreboard layout.".to_owned())?;
    let mut scoreboard = serde_json::from_str::<CustomScoreboard>(&payload)
        .map_err(|_| "The custom scoreboard layout is invalid.".to_owned())?;
    normalize_restricted_regions(&mut scoreboard);
    validate(&scoreboard)?;
    if scoreboard.id != id || !root.join(id).join("frame.png").is_file() {
        return Err("The custom scoreboard files do not match their catalog entry.".to_owned());
    }
    Ok(scoreboard)
}

pub fn import(root: &Path, name: &str, bytes: &[u8]) -> Result<CustomScoreboard, String> {
    validate_name(name)?;
    validate_png(bytes)?;
    std::fs::create_dir_all(root)
        .map_err(|_| "Unable to prepare the custom scoreboard folder.".to_owned())?;
    let revision = crate::database::now_rfc3339()?;
    let suffix = time::OffsetDateTime::now_utc()
        .unix_timestamp_nanos()
        .unsigned_abs();
    let id = format!("scoreboard-{suffix:x}");
    let directory = root.join(&id);
    std::fs::create_dir(&directory)
        .map_err(|_| "Unable to create the custom scoreboard.".to_owned())?;
    if std::fs::write(directory.join("frame.png"), bytes).is_err() {
        let _ = std::fs::remove_dir(&directory);
        return Err("Unable to save the custom scoreboard image.".to_owned());
    }
    let scoreboard = default_scoreboard(id, name.trim().to_owned(), revision);
    if let Err(error) = save(root, scoreboard.clone()) {
        let _ = std::fs::remove_dir_all(&directory);
        return Err(error);
    }
    Ok(scoreboard)
}

pub fn save(root: &Path, scoreboard: CustomScoreboard) -> Result<(), String> {
    validate(&scoreboard)?;
    let directory = root.join(&scoreboard.id);
    if !directory.join("frame.png").is_file() {
        return Err("The custom scoreboard image is missing.".to_owned());
    }
    let payload = serde_json::to_vec_pretty(&scoreboard)
        .map_err(|_| "Unable to prepare the custom scoreboard layout.".to_owned())?;
    std::fs::write(directory.join("manifest.json"), payload)
        .map_err(|_| "Unable to save the custom scoreboard layout.".to_owned())
}

pub fn delete(root: &Path, id: &str) -> Result<(), String> {
    load(root, id)?;
    std::fs::remove_dir_all(root.join(id))
        .map_err(|_| "Unable to delete the custom scoreboard.".to_owned())
}

pub fn frame_path(root: &Path, id: &str) -> Option<PathBuf> {
    load(root, id).ok()?;
    Some(root.join(id).join("frame.png"))
}

pub fn valid_id(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 64
        && !value.starts_with('-')
        && value
            .chars()
            .all(|ch| ch.is_ascii_lowercase() || ch.is_ascii_digit() || ch == '-')
}

fn validate(scoreboard: &CustomScoreboard) -> Result<(), String> {
    if scoreboard.version != 1 || !valid_id(&scoreboard.id) {
        return Err("The custom scoreboard version or ID is invalid.".to_owned());
    }
    validate_name(&scoreboard.name)?;
    if scoreboard.frame_revision.len() > 64 || scoreboard.frame_revision.trim().is_empty() {
        return Err("The custom scoreboard revision is invalid.".to_owned());
    }
    for region in [
        &scoreboard.regions.player_one,
        &scoreboard.regions.player_two,
        &scoreboard.regions.match_label,
        &scoreboard.regions.logo,
        &scoreboard.regions.info_left,
        &scoreboard.regions.info_center,
        &scoreboard.regions.info_right,
    ] {
        validate_region(region)?;
    }
    for (side, x) in [
        (&scoreboard.player_elements.player_one, 0),
        (&scoreboard.player_elements.player_two, 960),
    ] {
        for region in player_regions(side) {
            validate_region_in_bounds(region, x, 0, 960, 250)?;
        }
        if side.flag.flag_slant.is_some_and(|slant| slant > 200) {
            return Err("Choose a flag slant from 0 to 200.".to_owned())
        }
    }
    for region in [
        &scoreboard.regions.logo,
        &scoreboard.regions.info_left,
        &scoreboard.regions.info_center,
        &scoreboard.regions.info_right,
    ] {
        validate_region_in_bounds(region, 0, 780, 1920, 300)?;
    }
    let type_settings = &scoreboard.typography;
    if type_settings
        .font
        .as_deref()
        .is_some_and(|font| !crate::fonts::valid_scoreboard_font(font))
        || !valid_color(&type_settings.text_color)
        || [
            type_settings.sponsor_color.as_deref(),
            type_settings.score_one_color.as_deref(),
            type_settings.score_two_color.as_deref(),
        ]
        .into_iter()
        .flatten()
        .any(|color| !valid_color(color))
        || !matches!(type_settings.outline.as_str(), "none" | "soft" | "strong")
        || !(12..=96).contains(&type_settings.name_size)
        || !(10..=64).contains(&type_settings.meta_size)
        || !(16..=120).contains(&type_settings.score_size)
        || !(10..=64).contains(&type_settings.context_size)
    {
        return Err("Choose valid custom scoreboard typography settings.".to_owned());
    }
    Ok(())
}

fn validate_region(region: &ScoreboardRegion) -> Result<(), String> {
    let horizontal_end = region.x.checked_add(region.width);
    let vertical_end = region.y.checked_add(region.height);
    if region.width < 20
        || region.height < 20
        || horizontal_end.is_none_or(|end| end > CANVAS_WIDTH)
        || vertical_end.is_none_or(|end| end > CANVAS_HEIGHT)
        || !matches!(region.align.as_str(), "left" | "center" | "right")
    {
        return Err("Keep every custom scoreboard region inside the 1920×1080 canvas.".to_owned());
    }
    Ok(())
}

fn validate_region_in_bounds(
    region: &ScoreboardRegion,
    x: u32,
    y: u32,
    width: u32,
    height: u32,
) -> Result<(), String> {
    validate_region(region)?;
    if region.x < x
        || region.y < y
        || region.x + region.width > x + width
        || region.y + region.height > y + height
    {
        return Err("Keep this scoreboard element inside its allowed area.".to_owned());
    }
    Ok(())
}

fn normalize_restricted_regions(scoreboard: &mut CustomScoreboard) {
    for region in [
        &mut scoreboard.regions.logo,
        &mut scoreboard.regions.info_left,
        &mut scoreboard.regions.info_center,
        &mut scoreboard.regions.info_right,
    ] {
        clamp_region(region, 0, 780, 1920, 300);
    }
}

fn clamp_region(region: &mut ScoreboardRegion, x: u32, y: u32, width: u32, height: u32) {
    region.width = region.width.min(width);
    region.height = region.height.min(height);
    region.x = region.x.clamp(x, x + width - region.width);
    region.y = region.y.clamp(y, y + height - region.height);
}

fn player_regions(side: &SideElementRegions) -> impl Iterator<Item = &ScoreboardRegion> {
    [
        &side.flag.region,
        &side.sponsor,
        &side.x_handle,
        &side.name,
        &side.pronouns,
        &side.seed,
        &side.score,
    ]
    .into_iter()
    .chain(side.sponsor_logo.iter())
}

fn validate_name(name: &str) -> Result<(), String> {
    let name = name.trim();
    if name.is_empty() || name.chars().count() > 60 || name.chars().any(char::is_control) {
        return Err("Enter a custom scoreboard name between 1 and 60 characters.".to_owned());
    }
    Ok(())
}

fn valid_color(value: &str) -> bool {
    value.len() == 7
        && value.starts_with('#')
        && value[1..].chars().all(|ch| ch.is_ascii_hexdigit())
}

fn validate_png(bytes: &[u8]) -> Result<(), String> {
    if bytes.len() > MAX_FRAME_BYTES
        || bytes.len() < 33
        || bytes.get(..8) != Some(b"\x89PNG\r\n\x1a\n")
        || bytes.get(12..16) != Some(b"IHDR")
    {
        return Err("Choose a valid PNG no larger than 20 MB.".to_owned());
    }
    let width = u32::from_be_bytes(bytes[16..20].try_into().unwrap_or_default());
    let height = u32::from_be_bytes(bytes[20..24].try_into().unwrap_or_default());
    let color_type = bytes[25];
    let palette_transparency = bytes.windows(4).any(|window| window == b"tRNS");
    // The renderer fits the original PNG to the canvas, including small export-size errors.
    if width.abs_diff(CANVAS_WIDTH) > FRAME_SIZE_TOLERANCE
        || height.abs_diff(CANVAS_HEIGHT) > FRAME_SIZE_TOLERANCE
    {
        return Err("Use a PNG within 16 pixels of 1920×1080 in each dimension.".to_owned());
    }
    if !matches!(color_type, 4 | 6) && !(color_type == 3 && palette_transparency) {
        return Err("Choose a PNG with transparency.".to_owned());
    }
    Ok(())
}

fn default_scoreboard(id: String, name: String, frame_revision: String) -> CustomScoreboard {
    CustomScoreboard {
        version: 1,
        id,
        name,
        frame_revision,
        regions: ScoreboardRegions {
            player_one: region(40, 18, 760, 88, "left"),
            player_two: region(1120, 18, 760, 88, "right"),
            match_label: region(810, 18, 300, 48, "center"),
            logo: region(850, 900, 220, 130, "center"),
            info_left: region(40, 1030, 640, 32, "left"),
            info_center: region(700, 1030, 520, 32, "center"),
            info_right: region(1240, 1030, 640, 32, "right"),
        },
        player_elements: PlayerElementRegions::default(),
        visibility: ScoreboardVisibility {
            flags: true,
            slant_flags: true,
            sponsors: true,
            x_handles: false,
            character_names: false,
            pronouns: true,
            seeds: true,
            scores: true,
            round: true,
            tournament_logo: true,
            bottom_rails: true,
            info_left: true,
            info_center: true,
            info_right: true,
        },
        typography: ScoreboardTypography {
            font: None,
            text_color: "#ffffff".to_owned(),
            sponsor_color: None,
            score_one_color: None,
            score_two_color: None,
            outline: "strong".to_owned(),
            name_size: 30,
            meta_size: 17,
            score_size: 38,
            context_size: 18,
        },
    }
}

fn region(x: u32, y: u32, width: u32, height: u32, align: &str) -> ScoreboardRegion {
    ScoreboardRegion {
        x,
        y,
        width,
        height,
        align: align.to_owned(),
    }
}

fn flag_region(x: u32) -> ScoreboardFlagRegion {
    ScoreboardFlagRegion {
        region: region(x, 28, 68, 46, "center"),
        flag_slant: None,
        clip_flag_to_frame: None,
        freeform_flag_size: None,
    }
}

#[cfg(test)]
mod tests {
    use super::{default_scoreboard, normalize_restricted_regions, validate, validate_png};

    #[test]
    fn accepts_small_frame_size_errors_and_keeps_regions_inside_canvas() {
        let mut scoreboard = default_scoreboard(
            "scoreboard-test".to_owned(),
            "Test".to_owned(),
            "revision".to_owned(),
        );
        scoreboard.regions.logo.y = 40;
        scoreboard.regions.info_left.height = 600;

        normalize_restricted_regions(&mut scoreboard);

        assert_eq!(scoreboard.regions.logo.y, 780);
        assert_eq!(scoreboard.regions.info_left.height, 300);
        assert!(validate(&scoreboard).is_ok());

        // Check PNG header dimensions; the original pixels are preserved during import.
        let mut header = [0_u8; 33];
        header[..8].copy_from_slice(b"\x89PNG\r\n\x1a\n");
        header[12..16].copy_from_slice(b"IHDR");
        header[24] = 8;
        header[25] = 6;
        for (width, height, accepted) in [
            (1920_u32, 1080_u32, true),
            (1920, 1081, true),
            (1919, 1079, true),
            (1904, 1064, true),
            (1936, 1096, true),
            (1903, 1080, false),
            (1920, 1097, false),
            (1280, 720, false),
        ] {
            header[16..20].copy_from_slice(&width.to_be_bytes());
            header[20..24].copy_from_slice(&height.to_be_bytes());
            assert_eq!(validate_png(&header).is_ok(), accepted, "{width}×{height}");
        }
    }

    #[test]
    fn global_colors_and_flag_sizes_persist_and_ignore_obsolete_field_overrides() {
        let mut scoreboard = default_scoreboard(
            "scoreboard-test".to_owned(),
            "Test".to_owned(),
            "revision".to_owned(),
        );
        let mut legacy = serde_json::to_value(&scoreboard).unwrap();
        for field in ["infoLeft", "infoCenter", "infoRight", "characterNames", "scores", "slantFlags"] {
            legacy["visibility"].as_object_mut().unwrap().remove(field);
        }
        assert!(legacy["typography"].get("sponsorColor").is_none());
        assert!(legacy["typography"].get("font").is_none());
        assert!(
            legacy["playerElements"]["playerOne"]["name"]
                .get("color")
                .is_none()
        );
        legacy["playerElements"]["playerOne"]["name"]["color"] = "#ffcc66".into();
        legacy["playerElements"]["playerTwo"]["name"]["sponsorColor"] = "#ee4488".into();
        let legacy: super::CustomScoreboard = serde_json::from_value(legacy).unwrap();
        assert!(legacy == scoreboard);

        scoreboard.visibility.info_left = false;
        scoreboard.visibility.info_right = false;
        scoreboard.visibility.character_names = true;
        scoreboard.visibility.scores = false;
        scoreboard.visibility.slant_flags = false;
        scoreboard.typography.sponsor_color = Some("#66ccff".into());
        scoreboard.typography.score_one_color = Some("#ed9140".into());
        scoreboard.typography.score_two_color = Some("#4aa2dd".into());
        scoreboard.typography.text_color = "#ffcc66".into();
        scoreboard.player_elements.player_one.sponsor_logo =
            Some(super::region(420, 150, 120, 80, "right"));
        scoreboard.player_elements.player_two.sponsor_logo =
            Some(super::region(1380, 150, 120, 80, "left"));
        let flag = &mut scoreboard.player_elements.player_one.flag;
        flag.region.width = 120;
        flag.region.height = 90;
        flag.flag_slant = Some(200);
        flag.clip_flag_to_frame = Some(true);
        flag.freeform_flag_size = Some(true);
        let root = std::env::temp_dir().join(format!(
            "jabs-custom-colors-{}-{}",
            std::process::id(),
            time::OffsetDateTime::now_utc().unix_timestamp_nanos()
        ));
        std::fs::create_dir_all(root.join(&scoreboard.id)).unwrap();
        std::fs::write(
            root.join(&scoreboard.id).join("frame.png"),
            b"frame-fixture",
        )
        .unwrap();
        for &font in crate::fonts::IDS {
            scoreboard.typography.font = Some(font.into());
            super::save(&root, scoreboard.clone()).unwrap();
            assert!(super::load(&root, &scoreboard.id).unwrap() == scoreboard);
        }
        let mut invalid_slant = scoreboard.clone();
        invalid_slant.player_elements.player_one.flag.flag_slant = Some(201);
        assert!(super::save(&root, invalid_slant).is_err());
        for side in ["one", "two"] {
            let mut rejected = scoreboard.clone();
            let logo = if side == "one" {
                &mut rejected.player_elements.player_one.sponsor_logo
            } else {
                &mut rejected.player_elements.player_two.sponsor_logo
            };
            logo.as_mut().unwrap().x = if side == "one" { 950 } else { 900 };
            assert!(super::save(&root, rejected).is_err());
        }
        for invalid in ["system-ui", "JABS Anton", "url(file:///bad)", ""] {
            let mut rejected = scoreboard.clone();
            rejected.typography.font = Some(invalid.into());
            assert!(super::save(&root, rejected).is_err());
        }
        for invalid in ["#123", "red", "url(file:///bad)", "#zzzzzz"] {
            let mut rejected = scoreboard.clone();
            rejected.typography.text_color = invalid.into();
            assert!(super::save(&root, rejected).is_err());
            let mut rejected = scoreboard.clone();
            rejected.typography.sponsor_color = Some(invalid.into());
            assert!(super::save(&root, rejected).is_err());
            let mut rejected = scoreboard.clone();
            rejected.typography.score_one_color = Some(invalid.into());
            assert!(super::save(&root, rejected).is_err());
            let mut rejected = scoreboard.clone();
            rejected.typography.score_two_color = Some(invalid.into());
            assert!(super::save(&root, rejected).is_err());
        }
        assert!(super::load(&root, &scoreboard.id).unwrap() == scoreboard);
        std::fs::remove_dir_all(root).unwrap();
    }
}
