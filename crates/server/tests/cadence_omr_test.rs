use axum::body::Body;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use librarian_core::{LibrarianConfig, LibrarianDb};
use librarian_server::{create_app, ServerState};
use tempfile::tempdir;
use tower::ServiceExt;

fn encode_b64(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((bytes.len() + 2) / 3 * 4);
    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((n >> 18) & 63) as usize] as char);
        out.push(TABLE[((n >> 12) & 63) as usize] as char);
        out.push(if chunk.len() > 1 { TABLE[((n >> 6) & 63) as usize] as char } else { '=' });
        out.push(if chunk.len() > 2 { TABLE[(n & 63) as usize] as char } else { '=' });
    }
    out
}

#[tokio::test]
async fn test_cadence_omr_endpoint_end_to_end() {
    let dir = tempdir().unwrap();
    let db = LibrarianDb::open(&dir.path().join("omr_test.db")).unwrap();
    let app = create_app(ServerState::new(db, LibrarianConfig::default(), None));

    // Render a 280x100 grayscale sheet with 5 staff lines (space = 10px),
    // a thin vertical barline, and 3 filled noteheads: F4 (65), A4 (69), C5 (72).
    let w = 280usize;
    let h = 100usize;
    let mut luma = vec![255u8; w * h];
    let lines = [25usize, 35, 45, 55, 65];
    for &ly in &lines {
        for x in 15..265 {
            luma[ly * w + x] = 0;
        }
    }
    // Thin vertical barline (should be ignored by notehead filter)
    for y in 25..=65 {
        luma[y * w + 140] = 0;
    }

    let draw_note = |buf: &mut [u8], cx: usize, cy: usize| {
        for dy in -4isize..=4 {
            for dx in -5isize..=5 {
                if (dx * dx) * 16 + (dy * dy) * 25 <= 400 {
                    let x = (cx as isize + dx) as usize;
                    let y = (cy as isize + dy) as usize;
                    buf[y * w + x] = 0;
                }
            }
        }
    };
    draw_note(&mut luma, 70, 60);  // F4 (65)
    draw_note(&mut luma, 110, 50); // A4 (69)
    draw_note(&mut luma, 180, 40); // C5 (72)

    let payload = serde_json::json!({
        "width": w,
        "height": h,
        "luma_b64": encode_b64(&luma),
        "title": "Test Sheet"
    });

    let req = Request::builder()
        .method("POST")
        .uri("/api/cadence/omr")
        .header("content-type", "application/json")
        .body(Body::from(payload.to_string()))
        .unwrap();
    let res = app.clone().oneshot(req).await.unwrap();
    assert_eq!(res.status(), StatusCode::OK);

    let body = res.into_body().collect().await.unwrap().to_bytes();
    let json: serde_json::Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(json["title"], "Test Sheet");
    assert_eq!(json["staves_detected"], 1);
    let midis: Vec<u64> = json["notes"]
        .as_array()
        .unwrap()
        .iter()
        .map(|n| n["midi"].as_u64().unwrap())
        .collect();
    assert_eq!(midis, vec![65, 69, 72]);

    // Invalid base64 -> 400 BAD_REQUEST
    let bad_b64 = serde_json::json!({
        "width": 10,
        "height": 10,
        "luma_b64": "!!!not-base64!!!",
        "title": "Bad"
    });
    let bad_req = Request::builder()
        .method("POST")
        .uri("/api/cadence/omr")
        .header("content-type", "application/json")
        .body(Body::from(bad_b64.to_string()))
        .unwrap();
    let bad_res = app.clone().oneshot(bad_req).await.unwrap();
    assert_eq!(bad_res.status(), StatusCode::BAD_REQUEST);

    // Mismatched dimensions -> 400 BAD_REQUEST
    let bad_dim = serde_json::json!({
        "width": 100,
        "height": 100,
        "luma_b64": encode_b64(&[255u8; 10]),
        "title": "Short"
    });
    let dim_req = Request::builder()
        .method("POST")
        .uri("/api/cadence/omr")
        .header("content-type", "application/json")
        .body(Body::from(bad_dim.to_string()))
        .unwrap();
    let dim_res = app.oneshot(dim_req).await.unwrap();
    assert_eq!(dim_res.status(), StatusCode::BAD_REQUEST);
}
