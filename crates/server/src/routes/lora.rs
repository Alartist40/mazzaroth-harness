use axum::response::Json;
use serde::{Deserialize, Serialize};
use std::fs::OpenOptions;
use std::io::Write;
use std::process::Command;

#[derive(Serialize)]
pub struct LoraStatusResponse {
    pub reticulum_installed: bool,
    pub serial_ports: Vec<String>,
    pub ready: bool,
}

#[derive(Deserialize)]
pub struct LoraSendRequest {
    pub callsign: String,
    pub freq: String,
    pub payload: String,
}

#[derive(Serialize)]
pub struct LoraSendResponse {
    pub ok: bool,
    pub mode: String,
    pub message: String,
}

fn scan_serial_ports() -> Vec<String> {
    let mut ports = Vec::new();
    if let Ok(entries) = std::fs::read_dir("/dev") {
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.starts_with("ttyUSB") || name.starts_with("ttyACM") {
                ports.push(format!("/dev/{}", name));
            }
        }
    }
    ports.sort();
    ports
}

fn has_reticulum() -> bool {
    Command::new("python3")
        .args(["-c", "import RNS"])
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

pub async fn handle_lora_status() -> Json<LoraStatusResponse> {
    let reticulum_installed = has_reticulum();
    let serial_ports = scan_serial_ports();
    let ready = reticulum_installed || !serial_ports.is_empty();
    Json(LoraStatusResponse {
        reticulum_installed,
        serial_ports,
        ready,
    })
}

pub async fn handle_lora_send(Json(req): Json<LoraSendRequest>) -> Json<LoraSendResponse> {
    let callsign: String = req.callsign.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-').take(12).collect();
    let freq: String = req.freq.chars().filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | ' ' | '-' | '·')).take(24).collect();
    let payload: String = req.payload.chars().filter(|c| !c.is_control()).take(220).collect();
    let frame = format!("MAZZ|{}|{}|{}\n", callsign, freq, payload);

    if has_reticulum() {
        let script = r#"
import sys, RNS
reticulum = RNS.Reticulum()
ident = RNS.Identity()
dest = RNS.Destination(ident, RNS.Destination.IN, RNS.Destination.SINGLE, "mazzaroth", "hermes")
dest.announce(app_data=sys.argv[1].encode("utf-8"))
print("OK")
"#;
        if let Ok(out) = Command::new("python3").args(["-c", script, &frame]).output() {
            if out.status.success() {
                return Json(LoraSendResponse {
                    ok: true,
                    mode: "reticulum-rns".to_string(),
                    message: format!("Announced Reticulum RNS packet ({} bytes)", frame.len()),
                });
            }
        }
    }

    let ports = scan_serial_ports();
    if let Some(port) = ports.first() {
        if let Ok(mut f) = OpenOptions::new().write(true).open(port) {
            if f.write_all(frame.as_bytes()).is_ok() {
                return Json(LoraSendResponse {
                    ok: true,
                    mode: "serial-lora".to_string(),
                    message: format!("Sent frame to {} ({} bytes)", port, frame.len()),
                });
            }
        }
    }

    Json(LoraSendResponse {
        ok: false,
        mode: "dry-run".to_string(),
        message: "No USB LoRa dongle (/dev/ttyUSB* or /dev/ttyACM*) or Reticulum (RNS) detected — packet staged offline.".to_string(),
    })
}
