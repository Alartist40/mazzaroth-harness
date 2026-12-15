use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
use std::time::Instant;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OmrNoteEvent {
    pub midi: u8,
    pub beats: f32,
    pub duration_type: String,
    pub staff_part: String,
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

    // 4. Connected-component notehead detection per staff
    let mut all_notes: Vec<OmrNoteEvent> = Vec::new();
    let mut visited = vec![false; width * height];

    let is_grand_staff = staves.len() >= 2 && staves.len() % 2 == 0;
    let left_margin = (width as f32 * 0.12) as usize;

    for (staff_idx, staff) in staves.iter().enumerate() {
        let is_bass = is_grand_staff && (staff_idx % 2 == 1);
        let staff_part = if is_bass { "B" } else { "S" };
        // Keep vertical search tight (~1.15 staff spaces) so inter-staff lyrics are excluded.
        let pad = (staff.space * 1.15).max(3.0) as usize;
        let y_min = staff.lines[0].saturating_sub(pad);
        let y_max = (staff.lines[4] + pad).min(height - 1);
        let mut staff_hits: Vec<(f32, OmrNoteEvent)> = Vec::new();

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

                // Filter for notehead / stemmed-notehead bounding boxes (excludes barlines & text)
                if bw < staff.space * 0.55 || bw > staff.space * 2.1 {
                    continue;
                }
                if bh < staff.space * 0.55 || bh > staff.space * 4.5 {
                    continue;
                }

                // If tall (includes stem), find the denser notehead vertical half
                let (head_cy, has_stem) = if bh > staff.space * 1.75 {
                    let mid_y = (comp.min_y + comp.max_y) / 2;
                    let top_dark = comp.points.iter().filter(|&&(_, py)| py <= mid_y).count();
                    let bot_dark = comp.points.len() - top_dark;
                    let cy = if bot_dark >= top_dark {
                        comp.max_y as f32 - staff.space * 0.48
                    } else {
                        comp.min_y as f32 + staff.space * 0.48
                    };
                    (cy, true)
                } else {
                    (comp.sum_y as f32 / comp.points.len() as f32, false)
                };

                // Classify filled (quarter) vs hollow (half/whole)
                let box_area = (bw * bh).max(1.0);
                let fill_ratio = comp.points.len() as f32 / box_area;
                let (beats, dur_type) = if !has_stem && bw > staff.space * 0.9 && fill_ratio < 0.52 {
                    (4.0, "whole")
                } else if fill_ratio < 0.46 {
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
                staff_hits.push((
                    cx,
                    OmrNoteEvent {
                        midi,
                        beats,
                        duration_type: dur_type.to_string(),
                        staff_part: staff_part.to_string(),
                    },
                ));
            }
        }

        staff_hits.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
        for (_, ev) in staff_hits {
            all_notes.push(ev);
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
}
