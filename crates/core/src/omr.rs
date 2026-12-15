use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
use std::time::Instant;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OmrNoteEvent {
    pub midi: u8,
    pub beats: f32,
    pub duration_type: String,
    pub staff_part: String,
    pub beat_index: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OmrResult {
    pub title: String,
    pub staves_detected: usize,
    pub staff_space: f32,
    pub notes: Vec<OmrNoteEvent>,
    pub ms: u128,
}

/// Pure-Rust Optical Music Recognition (OMR) for printed 5-line treble staves.
/// Takes an 8-bit grayscale buffer (`luma.len() == width * height`).
pub fn transcribe_sheet_luma(luma: &[u8], width: usize, height: usize, title: &str) -> OmrResult {
    let t0 = Instant::now();
    if width < 16 || height < 16 || luma.len() < width * height {
        return OmrResult {
            title: title.to_string(),
            staves_detected: 0,
            staff_space: 0.0,
            notes: Vec::new(),
            ms: t0.elapsed().as_millis(),
        };
    }

    // 1. Otsu / adaptive threshold -> binary ink mask (true = dark ink)
    let thresh = otsu_threshold(luma);
    let mut ink: Vec<bool> = luma.iter().map(|&v| v < thresh).collect();

    // 2. Horizontal projection profile to locate 5-line staves
    let row_counts: Vec<usize> = (0..height)
        .map(|y| {
            let row = &ink[y * width..(y + 1) * width];
            row.iter().filter(|&&b| b).count()
        })
        .collect();

    let staves = detect_staves(&row_counts, width);
    if staves.is_empty() {
        return OmrResult {
            title: title.to_string(),
            staves_detected: 0,
            staff_space: 0.0,
            notes: Vec::new(),
            ms: t0.elapsed().as_millis(),
        };
    }

    let avg_space: f32 =
        staves.iter().map(|s| s.space).sum::<f32>() / staves.len() as f32;

    // 3. Vertical run-length staff line removal (preserves noteheads, stems, beams)
    let max_line_thick = (avg_space * 0.30).ceil().max(2.0) as usize;
    for staff in &staves {
        for &ly in &staff.lines {
            let y0 = ly.saturating_sub(max_line_thick);
            let y1 = (ly + max_line_thick).min(height - 1);
            for x in 0..width {
                // Measure vertical run around ly
                let mut run = 0usize;
                for y in y0..=y1 {
                    if ink[y * width + x] {
                        run += 1;
                    }
                }
                if run > 0 && run <= max_line_thick {
                    for y in y0..=y1 {
                        ink[y * width + x] = false;
                    }
                }
            }
        }
    }

    // 3b. Horizontal run-length stem stripping (separates SATB chord noteheads sharing a stem)
    let max_stem_w = (avg_space * 0.24).floor().max(1.0) as usize;
    let min_stem_h = (avg_space * 1.35).ceil().max(6.0) as usize;
    let orig_ink = ink.clone();
    for y in 1..height.saturating_sub(1) {
        let mut x = 0usize;
        while x < width {
            if !orig_ink[y * width + x] {
                x += 1;
                continue;
            }
            let x0 = x;
            while x < width && orig_ink[y * width + x] {
                x += 1;
            }
            let run_w = x - x0;
            if run_w <= max_stem_w {
                // Only strip if it belongs to a tall vertical stem (>= 1.35 staff spaces)
                let mid = (x0 + x - 1) / 2;
                let mut vy_top = y;
                while vy_top > 0 && orig_ink[(vy_top - 1) * width + mid] {
                    vy_top -= 1;
                }
                let mut vy_bot = y;
                while vy_bot + 1 < height && orig_ink[(vy_bot + 1) * width + mid] {
                    vy_bot += 1;
                }
                if vy_bot - vy_top + 1 >= min_stem_h {
                    for sx in x0..x {
                        ink[y * width + sx] = false;
                    }
                }
            }
        }
    }

    // 4. Connected-component notehead detection grouped by system (single staff or Grand Staff pair)
    let mut all_notes: Vec<OmrNoteEvent> = Vec::new();
    let mut visited = vec![false; width * height];
    let is_grand_staff = staves.len() >= 2 && staves.len() % 2 == 0;
    let left_margin = (width as f32 * 0.12) as usize;
    let step_staves = if is_grand_staff { 2 } else { 1 };
    let mut global_beat = 0usize;

    for sys_start in (0..staves.len()).step_by(step_staves) {
        // Collect (cx, is_bass, midi, beats, dur_type) across the 1 or 2 staves in this system
        let mut sys_hits: Vec<(f32, bool, u8, f32, &'static str)> = Vec::new();

        for sub in 0..step_staves {
            let staff = &staves[sys_start + sub];
            let is_bass = is_grand_staff && sub == 1;
            let pad = (staff.space * 1.15).max(3.0) as usize;
            let y_min = staff.lines[0].saturating_sub(pad);
            let y_max = (staff.lines[4] + pad).min(height - 1);
            let mut staff_raw: Vec<(f32, u8, f32, &'static str)> = Vec::new();

            for y in y_min..=y_max {
                for x in left_margin..width {
                    let idx = y * width + x;
                    if !ink[idx] || visited[idx] {
                        continue;
                    }
                    let comp = bfs_component(&ink, &mut visited, width, height, x, y, y_min, y_max);
                    if comp.min_x < left_margin || comp.points.len() < 8 {
                        continue;
                    }
                    let bw = (comp.max_x - comp.min_x + 1) as f32;
                    let bh = (comp.max_y - comp.min_y + 1) as f32;

                    if bw < staff.space * 0.55 || bw > staff.space * 2.1 {
                        continue;
                    }
                    if bh < staff.space * 0.55 || bh > staff.space * 2.2 {
                        continue;
                    }

                    let head_cy = comp.sum_y as f32 / comp.points.len() as f32;
                    let box_area = (bw * bh).max(1.0);
                    let fill_ratio = comp.points.len() as f32 / box_area;
                    let (beats, dur_type) = if bw > staff.space * 0.95 && fill_ratio < 0.48 {
                        (4.0, "whole")
                    } else if fill_ratio < 0.45 {
                        (2.0, "half")
                    } else {
                        (1.0, "quarter")
                    };

                    let treble_midi = y_to_treble_midi(head_cy, &staff.lines, staff.space);
                    let midi = if is_bass {
                        treble_midi.saturating_sub(21).clamp(36, 72)
                    } else {
                        treble_midi
                    };
                    let cx = comp.sum_x as f32 / comp.points.len() as f32;
                    staff_raw.push((cx, midi, beats, dur_type));
                }
            }

            staff_raw.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
            for idx in 0..staff_raw.len() {
                let (cx, midi, mut beats, mut dur_type) = staff_raw[idx];
                let x_cur = cx as usize;
                let has_beam = |x_other: usize| {
                    let (xa, xb) = if x_cur < x_other { (x_cur, x_other) } else { (x_other, x_cur) };
                    if xb.saturating_sub(xa) > (staff.space * 3.8) as usize || xb <= xa + 2 {
                        return false;
                    }
                    let beam_rows = (staff.lines[0].saturating_sub((staff.space * 2.5) as usize))
                        ..=((staff.lines[4] + (staff.space * 2.5) as usize).min(height - 1));
                    beam_rows.into_iter().any(|by| {
                        let hits = (xa..=xb).filter(|&bx| orig_ink[by * width + bx]).count();
                        hits * 10 >= (xb - xa + 1) * 7
                    })
                };
                if dur_type == "quarter"
                    && ((idx > 0 && has_beam(staff_raw[idx - 1].0 as usize))
                        || (idx + 1 < staff_raw.len() && has_beam(staff_raw[idx + 1].0 as usize)))
                {
                    beats = 0.5;
                    dur_type = "eighth";
                }
                sys_hits.push((cx, is_bass, midi, beats, dur_type));
            }
        }

        // Align Treble + Bass into synchronized beat columns
        sys_hits.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
        let col_tol = avg_space * 1.15;
        let mut i = 0;
        while i < sys_hits.len() {
            let col_x = sys_hits[i].0;
            let mut j = i + 1;
            while j < sys_hits.len() && (sys_hits[j].0 - col_x).abs() <= col_tol {
                j += 1;
            }
            let mut rh: Vec<(u8, f32, &'static str)> = Vec::new();
            let mut lh: Vec<(u8, f32, &'static str)> = Vec::new();
            for &(_, is_bass, midi, beats, dur_type) in &sys_hits[i..j] {
                if is_bass {
                    lh.push((midi, beats, dur_type));
                } else {
                    rh.push((midi, beats, dur_type));
                }
            }
            rh.sort_by(|a, b| b.0.cmp(&a.0));
            lh.sort_by(|a, b| b.0.cmp(&a.0));

            for (k, &(midi, beats, dur_type)) in rh.iter().take(2).enumerate() {
                all_notes.push(OmrNoteEvent {
                    midi,
                    beats,
                    duration_type: dur_type.to_string(),
                    staff_part: if k == 0 { "S".to_string() } else { "A".to_string() },
                    beat_index: global_beat,
                });
            }
            for (k, &(midi, beats, dur_type)) in lh.iter().take(2).enumerate() {
                all_notes.push(OmrNoteEvent {
                    midi,
                    beats,
                    duration_type: dur_type.to_string(),
                    staff_part: if k == 0 { "T".to_string() } else { "B".to_string() },
                    beat_index: global_beat,
                });
            }
            global_beat += 1;
            i = j;
        }
    }

    OmrResult {
        title: title.to_string(),
        staves_detected: staves.len(),
        staff_space: avg_space,
        notes: all_notes,
        ms: t0.elapsed().as_millis(),
    }
}

struct StaffGroup {
    lines: [usize; 5],
    space: f32,
}

struct Component {
    min_x: usize,
    max_x: usize,
    min_y: usize,
    max_y: usize,
    sum_x: usize,
    sum_y: usize,
    points: Vec<(usize, usize)>,
}

fn otsu_threshold(luma: &[u8]) -> u8 {
    let mut hist = [0usize; 256];
    for &v in luma {
        hist[v as usize] += 1;
    }
    let total = luma.len() as f64;
    let sum_all: f64 = hist.iter().enumerate().map(|(i, &c)| i as f64 * c as f64).sum();
    let mut sum_b = 0.0;
    let mut w_b = 0.0;
    let mut max_var = -1.0;
    let mut best = 128u8;
    for (t, &c) in hist.iter().enumerate() {
        w_b += c as f64;
        if w_b == 0.0 {
            continue;
        }
        let w_f = total - w_b;
        if w_f == 0.0 {
            break;
        }
        sum_b += t as f64 * c as f64;
        let m_b = sum_b / w_b;
        let m_f = (sum_all - sum_b) / w_f;
        let var = w_b * w_f * (m_b - m_f) * (m_b - m_f);
        if var > max_var {
            max_var = var;
            best = t as u8;
        }
    }
    best.clamp(60, 210)
}

fn detect_staves(row_counts: &[usize], width: usize) -> Vec<StaffGroup> {
    let line_thresh = (width as f32 * 0.36) as usize;
    let mut peaks: Vec<usize> = Vec::new();
    let mut y = 0;
    while y < row_counts.len() {
        if row_counts[y] >= line_thresh {
            let start = y;
            while y < row_counts.len() && row_counts[y] >= line_thresh {
                y += 1;
            }
            peaks.push((start + y - 1) / 2);
        } else {
            y += 1;
        }
    }

    let mut staves = Vec::new();
    let mut i = 0;
    while i + 4 < peaks.len() {
        let d1 = peaks[i + 1] as f32 - peaks[i] as f32;
        let d2 = peaks[i + 2] as f32 - peaks[i + 1] as f32;
        let d3 = peaks[i + 3] as f32 - peaks[i + 2] as f32;
        let d4 = peaks[i + 4] as f32 - peaks[i + 3] as f32;
        let avg = (d1 + d2 + d3 + d4) * 0.25;
        let ok = avg >= 4.0
            && [d1, d2, d3, d4].iter().all(|&d| (d - avg).abs() <= avg * 0.35);
        if ok {
            staves.push(StaffGroup {
                lines: [peaks[i], peaks[i + 1], peaks[i + 2], peaks[i + 3], peaks[i + 4]],
                space: avg,
            });
            i += 5;
        } else {
            i += 1;
        }
    }
    staves
}

fn bfs_component(
    ink: &[bool],
    visited: &mut [bool],
    width: usize,
    _height: usize,
    sx: usize,
    sy: usize,
    y_min: usize,
    y_max: usize,
) -> Component {
    let mut q = VecDeque::new();
    q.push_back((sx, sy));
    visited[sy * width + sx] = true;
    let mut comp = Component {
        min_x: sx,
        max_x: sx,
        min_y: sy,
        max_y: sy,
        sum_x: 0,
        sum_y: 0,
        points: Vec::new(),
    };
    while let Some((x, y)) = q.pop_front() {
        comp.min_x = comp.min_x.min(x);
        comp.max_x = comp.max_x.max(x);
        comp.min_y = comp.min_y.min(y);
        comp.max_y = comp.max_y.max(y);
        comp.sum_x += x;
        comp.sum_y += y;
        comp.points.push((x, y));
        if comp.points.len() > 2500 {
            break;
        }
        for dy in -1isize..=1 {
            for dx in -1isize..=1 {
                if dx == 0 && dy == 0 {
                    continue;
                }
                let nx = x as isize + dx;
                let ny = y as isize + dy;
                if nx < 0 || nx >= width as isize || ny < y_min as isize || ny > y_max as isize {
                    continue;
                }
                let ux = nx as usize;
                let uy = ny as usize;
                let idx = uy * width + ux;
                if ink[idx] && !visited[idx] {
                    visited[idx] = true;
                    q.push_back((ux, uy));
                }
            }
        }
    }
    comp
}

fn y_to_treble_midi(cy: f32, lines: &[usize; 5], space: f32) -> u8 {
    // Bottom line (lines[4]) = E4 (diatonic index 2 above C4)
    const DIATONIC_SEMITONES: [i32; 7] = [0, 2, 4, 5, 7, 9, 11];
    let steps_above_e4 = ((lines[4] as f32 - cy) / (space * 0.5)).round() as i32;
    let diatonic_from_c4 = 2 + steps_above_e4;
    let oct = diatonic_from_c4.div_euclid(7);
    let deg = diatonic_from_c4.rem_euclid(7) as usize;
    (60 + oct * 12 + DIATONIC_SEMITONES[deg]).clamp(36, 96) as u8
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_omr_synthetic_treble_staff() {
        let w = 240;
        let h = 120;
        let mut luma = vec![250u8; w * h];
        // Draw 5 staff lines spaced 12px apart starting at y=30
        let lines = [30usize, 42, 54, 66, 78];
        for &ly in &lines {
            for x in 10..230 {
                luma[ly * w + x] = 20;
            }
        }
        // Draw two filled quarter noteheads: G4 (line 3 -> y=66) and C5 (space -> y=48)
        for &(cx, cy) in &[(70isize, 66isize), (140isize, 48isize)] {
            for dy in -5isize..=5 {
                for dx in -6isize..=6 {
                    if dx * dx + dy * dy <= 30 {
                        let px = (cx + dx) as usize;
                        let py = (cy + dy) as usize;
                        luma[py * w + px] = 15;
                    }
                }
            }
        }
        let res = transcribe_sheet_luma(&luma, w, h, "Test Hymn");
        assert_eq!(res.staves_detected, 1);
        assert_eq!(res.notes.len(), 2);
        assert_eq!(res.notes[0].midi, 67); // G4
        assert_eq!(res.notes[1].midi, 72); // C5
    }

    #[test]
    fn test_omr_grand_staff_satb_separation() {
        let w = 260;
        let h = 210;
        let mut luma = vec![250u8; w * h];
        let treble = [30usize, 40, 50, 60, 70];
        let bass = [125usize, 135, 145, 155, 165];
        for &ly in treble.iter().chain(bass.iter()) {
            for x in 12..248 {
                luma[ly * w + x] = 20;
            }
        }
        // Draw shared vertical stem at x=95 on treble connecting C5 (y=45) and A4 (y=55)
        for y in 45..=75 {
            luma[y * w + 95] = 20;
        }
        let draw_head = |buf: &mut [u8], cx: isize, cy: isize| {
            for dy in -4isize..=4 {
                for dx in -5isize..=5 {
                    if dx * dx + dy * dy <= 22 {
                        buf[(cy + dy) as usize * w + (cx + dx) as usize] = 15;
                    }
                }
            }
        };
        draw_head(&mut luma, 90, 45);  // Treble Soprano C5
        draw_head(&mut luma, 90, 65);  // Treble Alto F4
        draw_head(&mut luma, 90, 145); // Bass note

        let res = transcribe_sheet_luma(&luma, w, h, "SATB Test");
        assert_eq!(res.staves_detected, 2);
        assert!(res.notes.iter().any(|n| n.staff_part == "S" && n.midi == 72));
        assert!(res.notes.iter().any(|n| n.staff_part == "A" && n.midi == 65));
        assert!(res.notes.iter().any(|n| n.staff_part == "T" || n.staff_part == "B"));
    }
}
