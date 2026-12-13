use axum::{http::StatusCode, response::Json};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClassroomQuestion {
    pub prompt: String,
    pub options: Vec<String>,
    pub answer_idx: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClassroomPlayer {
    pub name: String,
    pub score: i64,
    pub last_answer: Option<usize>,
}

#[derive(Debug, Clone, Serialize, Default)]
pub struct ClassroomSession {
    pub active: bool,
    pub room_code: String,
    pub host_name: String,
    pub title: String,
    pub question_idx: usize,
    pub revealed: bool,
    pub questions: Vec<ClassroomQuestion>,
    pub players: HashMap<String, ClassroomPlayer>,
}

static CLASSROOM: OnceLock<Mutex<ClassroomSession>> = OnceLock::new();
fn session_lock() -> &'static Mutex<ClassroomSession> {
    CLASSROOM.get_or_init(|| Mutex::new(ClassroomSession::default()))
}

#[derive(Deserialize)]
pub struct HostRequest {
    pub host_name: Option<String>,
    pub title: Option<String>,
    pub questions: Vec<ClassroomQuestion>,
}

pub async fn handle_classroom_host(Json(req): Json<HostRequest>) -> Result<Json<Value>, StatusCode> {
    if req.questions.is_empty() || req.questions.len() > 50 {
        return Err(StatusCode::BAD_REQUEST);
    }
    let mut guard = session_lock().lock().unwrap();
    let code = format!("{:04}", (std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs() % 9000) + 1000);
    *guard = ClassroomSession {
        active: true,
        room_code: code,
        host_name: req.host_name.unwrap_or_else(|| "Leader".to_string()).chars().take(32).collect(),
        title: req.title.unwrap_or_else(|| "Mazzaroth LAN Quiz".to_string()).chars().take(64).collect(),
        question_idx: 0,
        revealed: false,
        questions: req.questions,
        players: HashMap::new(),
    };
    Ok(Json(json!({ "ok": true, "room_code": guard.room_code })))
}

#[derive(Deserialize)]
pub struct JoinRequest {
    pub name: String,
}

pub async fn handle_classroom_join(Json(req): Json<JoinRequest>) -> Result<Json<Value>, StatusCode> {
    let clean: String = req.name.trim().chars().take(24).collect();
    if clean.is_empty() {
        return Err(StatusCode::BAD_REQUEST);
    }
    let mut guard = session_lock().lock().unwrap();
    guard.players.entry(clean.clone()).or_insert(ClassroomPlayer {
        name: clean.clone(),
        score: 0,
        last_answer: None,
    });
    Ok(Json(json!({ "ok": true, "name": clean })))
}

#[derive(Deserialize)]
pub struct AnswerRequest {
    pub name: String,
    pub choice_idx: usize,
}

pub async fn handle_classroom_answer(Json(req): Json<AnswerRequest>) -> Result<Json<Value>, StatusCode> {
    let clean: String = req.name.trim().chars().take(24).collect();
    let mut guard = session_lock().lock().unwrap();
    if !guard.active {
        return Err(StatusCode::CONFLICT);
    }
    let q_idx = guard.question_idx;
    let correct_idx = guard.questions.get(q_idx).map(|q| q.answer_idx).unwrap_or(0);
    let already_answered = guard.players.get(&clean).and_then(|p| p.last_answer).is_some();
    if already_answered {
        return Ok(Json(json!({ "ok": true, "already_answered": true })));
    }
    let player = guard.players.entry(clean.clone()).or_insert(ClassroomPlayer {
        name: clean,
        score: 0,
        last_answer: None,
    });
    player.last_answer = Some(req.choice_idx);
    let correct = req.choice_idx == correct_idx;
    if correct {
        player.score += 10;
    }
    Ok(Json(json!({ "ok": true, "correct": correct, "score": player.score })))
}

#[derive(Deserialize)]
pub struct NextRequest {
    pub reveal_only: Option<bool>,
}

pub async fn handle_classroom_next(Json(req): Json<NextRequest>) -> Json<Value> {
    let mut guard = session_lock().lock().unwrap();
    if req.reveal_only.unwrap_or(false) {
        guard.revealed = true;
    } else if !guard.questions.is_empty() {
        guard.question_idx = (guard.question_idx + 1) % guard.questions.len();
        guard.revealed = false;
        for p in guard.players.values_mut() {
            p.last_answer = None;
        }
    }
    Json(json!({ "ok": true, "question_idx": guard.question_idx, "revealed": guard.revealed }))
}

pub async fn handle_classroom_state() -> Json<Value> {
    let guard = session_lock().lock().unwrap();
    let mut players: Vec<ClassroomPlayer> = guard.players.values().cloned().collect();
    players.sort_by(|a, b| b.score.cmp(&a.score).then_with(|| a.name.cmp(&b.name)));
    let current = guard.questions.get(guard.question_idx).map(|q| {
        json!({
            "prompt": q.prompt,
            "options": q.options,
            "answer_idx": if guard.revealed { Some(q.answer_idx) } else { None },
        })
    });
    Json(json!({
        "active": guard.active,
        "room_code": guard.room_code,
        "host_name": guard.host_name,
        "title": guard.title,
        "question_idx": guard.question_idx,
        "total_questions": guard.questions.len(),
        "revealed": guard.revealed,
        "current_question": current,
        "players": players,
    }))
}
