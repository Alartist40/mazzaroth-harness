use axum::{response::Json, Json as BodyJson};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::time::Duration;

#[derive(Debug, Deserialize)]
pub struct CadGenerateRequest {
    pub prompt: String,
    #[serde(default)]
    pub model: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CadPartOut {
    pub name: String,
    pub shape: String,
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub scale: f32,
    pub color: String,
}

fn sanitize_parts(raw_text: &str) -> Vec<CadPartOut> {
    let Some(start) = raw_text.find('[') else { return Vec::new(); };
    let Some(end_rel) = raw_text[start..].rfind(']') else { return Vec::new(); };
    let slice = &raw_text[start..=start + end_rel];
    let Ok(val) = serde_json::from_str::<serde_json::Value>(slice) else { return Vec::new(); };
    let Some(arr) = val.as_array() else { return Vec::new(); };

    let mut out = Vec::new();
    for (i, item) in arr.iter().take(12).enumerate() {
        let shape_raw = item
            .get("shape")
            .or_else(|| item.get("kind"))
            .and_then(|v| v.as_str())
            .unwrap_or("cube")
            .to_lowercase();
        let shape = match shape_raw.as_str() {
            "box" | "cube" => "cube",
            "sphere" | "orb" => "sphere",
            "cylinder" | "pillar" => "cylinder",
            "cone" | "pyramid" | "roof" => "cone",
            "torus" | "ring" | "tube" => "torus",
            _ => "cube",
        };
        let clamp = |v: f64, lo: f64, hi: f64, d: f32| {
            if v.is_finite() { v.clamp(lo, hi) as f32 } else { d }
        };
        let x = clamp(item.get("x").and_then(|v| v.as_f64()).unwrap_or(0.0), -3.5, 3.5, 0.0);
        let y = clamp(item.get("y").and_then(|v| v.as_f64()).unwrap_or(0.0), -2.5, 3.5, 0.0);
        let z = clamp(item.get("z").and_then(|v| v.as_f64()).unwrap_or(0.0), -3.5, 3.5, 0.0);
        let scale = clamp(item.get("scale").and_then(|v| v.as_f64()).unwrap_or(0.75), 0.15, 2.2, 0.75);
        let color = item
            .get("color")
            .and_then(|v| v.as_str())
            .filter(|s| s.len() == 7 && s.starts_with('#') && s[1..].bytes().all(|b| b.is_ascii_hexdigit()))
            .unwrap_or("#facc15")
            .to_string();
        let name = item
            .get("name")
            .and_then(|v| v.as_str())
            .map(|s| s.chars().take(28).collect::<String>())
            .unwrap_or_else(|| format!("Part {}", i + 1));

        out.push(CadPartOut { name, shape: shape.into(), x, y, z, scale, color });
    }
    out
}

/// Direct, non-RAG JSON generation endpoint for Nova 3D & Nephron CAD interop.
/// Calls local llama-server (:8081) first, then Ollama (:11434), returning clamped 3D parts.
pub async fn handle_cad_generate(BodyJson(req): BodyJson<CadGenerateRequest>) -> Json<serde_json::Value> {
    let prompt_clean = req.prompt.trim().chars().take(240).collect::<String>();
    if prompt_clean.is_empty() {
        return Json(json!({ "ok": false, "source": "invalid", "parts": [] }));
    }

    let sys = "You are a 3D geometry generator. Output ONLY a compact JSON array (no prose, no markdown fences) of 2 to 8 parts. Schema: [{\"name\":\"str\",\"shape\":\"cube|sphere|cylinder|cone|torus\",\"x\":-2..2,\"y\":-1..2,\"z\":-2..2,\"scale\":0.2..1.6,\"color\":\"#RRGGBB\"}].";
    let user = format!("Build a recognizable 3D model of: {prompt_clean}");
    let client = match reqwest::Client::builder().timeout(Duration::from_secs(18)).build() {
        Ok(c) => c,
        Err(_) => return Json(json!({ "ok": false, "source": "error", "parts": [] })),
    };

    // 1. Try local llama-server (:8081 OpenAI-compatible)
    let llama_body = json!({
        "model": req.model.clone().unwrap_or_else(|| "local".into()),
        "temperature": 0.25,
        "max_tokens": 512,
        "messages": [
            { "role": "system", "content": sys },
            { "role": "user", "content": user }
        ]
    });
    if let Ok(resp) = client.post("http://127.0.0.1:8081/v1/chat/completions").json(&llama_body).send().await {
        if resp.status().is_success() {
            if let Ok(v) = resp.json::<serde_json::Value>().await {
                if let Some(text) = v["choices"][0]["message"]["content"].as_str() {
                    let parts = sanitize_parts(text);
                    if !parts.is_empty() {
                        return Json(json!({ "ok": true, "source": "llama-server", "parts": parts }));
                    }
                }
            }
        }
    }

    // 2. Try local Ollama (:11434) with JSON mode
    let ollama_model = req.model.unwrap_or_else(|| "qwen2.5:1.5b".into());
    let ollama_body = json!({
        "model": ollama_model,
        "prompt": format!("{sys}\n{user}"),
        "stream": false,
        "format": "json",
        "options": { "temperature": 0.25, "num_predict": 512 }
    });
    if let Ok(resp) = client.post("http://127.0.0.1:11434/api/generate").json(&ollama_body).send().await {
        if resp.status().is_success() {
            if let Ok(v) = resp.json::<serde_json::Value>().await {
                if let Some(text) = v["response"].as_str() {
                    let parts = sanitize_parts(text);
                    if !parts.is_empty() {
                        return Json(json!({ "ok": true, "source": "ollama", "parts": parts }));
                    }
                }
            }
        }
    }

    Json(json!({ "ok": false, "source": "offline", "parts": [] }))
}
