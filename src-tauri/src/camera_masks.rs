use std::{
    io::{self, Write},
    path::Path,
};
use tauri::{Manager, WebviewWindow};

#[derive(serde::Deserialize, Clone, Copy)]
#[serde(rename_all = "lowercase")]
pub enum MaskSide {
    Both,
    Left,
    Right,
}

#[tauri::command]
pub fn save_camera_mask(
    window: WebviewWindow,
    mask_id: String,
    side: MaskSide,
) -> Result<String, ()> {
    let downloads = window.path().download_dir().map_err(|_| ())?;
    save(&downloads, &mask_id, side).map_err(|_| ())
}

fn save(folder: &Path, id: &str, side: MaskSide) -> io::Result<String> {
    // Only packaged masks can supply file contents or contribute to the filename.
    macro_rules! png {
        ($game:literal, $file:literal) => {
            include_bytes!(concat!("../../scoreboard-masks/", $game, "/", $file)).as_slice()
        };
    }
    macro_rules! packaged {
        ($($name:literal),+ $(,)?) => {
            match id {
                $($name => match side {
                    MaskSide::Both => (png!($name, "mask.png"), "cameras"),
                    MaskSide::Left => (png!($name, "mask-left.png"), "p1"),
                    MaskSide::Right => (png!($name, "mask-right.png"), "p2"),
                },)+
                _ => return Err(io::ErrorKind::InvalidInput.into()),
            }
        }
    }
    let (bytes, label) = packaged!(
        "2xko-player-photo",
        "avatar-legends",
        "blazblue-centralfiction",
        "e-s-laf",
        "fatal-fury-city-of-the-wolves",
        "granblue-fantasy-versus-rising",
        "guilty-gear-strive",
        "king-of-fighters-xv",
        "knock-off-battle-for-imagination",
        "marvel-tokon",
        "melty-blood-type-lumina",
        "mortal-kombat-1",
        "street-fighter-6",
        "tekken-8",
        "ultimate-marvel-vs-capcom-3-side-photo",
        "under-night-in-birth-ii-sys-celes",
    );
    let mut file = tempfile::NamedTempFile::new_in(folder)?;
    file.write_all(bytes)?;
    for copy in 0..1000 {
        let suffix = if copy == 0 {
            String::new()
        } else {
            format!(" ({copy})")
        };
        let filename = format!("JABS-{id}-{label}{suffix}.png");
        match file.persist_noclobber(folder.join(&filename)) {
            Ok(_) => return Ok(filename),
            Err(err) if err.error.kind() == io::ErrorKind::AlreadyExists => file = err.file,
            Err(err) => return Err(err.error),
        }
    }
    Err(io::ErrorKind::AlreadyExists.into())
}

#[test]
fn saves_packaged_masks_without_overwriting_existing_downloads() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path();
    assert!(save(path, "../street-fighter-6", MaskSide::Both).is_err());
    let first = path.join("JABS-street-fighter-6-cameras.png");
    std::fs::write(&first, b"existing").unwrap();
    let name = save(path, "street-fighter-6", MaskSide::Both).unwrap();
    assert_eq!(name, "JABS-street-fighter-6-cameras (1).png");
    assert_eq!(std::fs::read(first).unwrap(), b"existing");
    assert_eq!(
        std::fs::read(path.join(name)).unwrap(),
        include_bytes!("../../scoreboard-masks/street-fighter-6/mask.png")
    );
    for (side, label, bytes) in [
        (
            MaskSide::Left,
            "p1",
            include_bytes!("../../scoreboard-masks/street-fighter-6/mask-left.png").as_slice(),
        ),
        (
            MaskSide::Right,
            "p2",
            include_bytes!("../../scoreboard-masks/street-fighter-6/mask-right.png").as_slice(),
        ),
    ] {
        let name = save(path, "street-fighter-6", side).unwrap();
        assert_eq!(name, format!("JABS-street-fighter-6-{label}.png"));
        assert_eq!(std::fs::read(path.join(name)).unwrap(), bytes);
    }
}
