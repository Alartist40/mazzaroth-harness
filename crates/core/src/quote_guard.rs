//! ExactQuoteGuard — Verbatim Citation & Scripture Anti-Hallucination Guard.
//!
//! Adapted from the Paraclea sovereign core architecture.
//! Detects citations in model responses, cross-references against verified
//! database passages, computes token-overlap divergence, and intercepts
//! hallucinated or confabulated quotations.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CitationMatch {
    pub book: String,
    pub chapter: usize,
    pub verse: usize,
    pub raw_citation: String,
    pub quoted_text_in_response: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct VerificationResult {
    pub citation: CitationMatch,
    pub canonical_text: String,
    pub is_exact: bool,
    pub divergence_ratio: f32,
    pub auto_corrected_text: Option<String>,
}

pub struct QuoteGuard;

impl QuoteGuard {
    /// Extracts biblical/canonical citations (e.g. "John 3:16", "Genesis 1:1", "1 Cor 13:4", "Rev 21:1")
    /// using robust zero-dependency character scanning.
    pub fn extract_citations(text: &str) -> Vec<CitationMatch> {
        let mut matches = Vec::new();
        let words: Vec<&str> = text.split_whitespace().collect();

        for i in 0..words.len() {
            let raw_word = words[i];
            let clean_word: String = raw_word.chars().filter(|c| c.is_alphanumeric() || *c == ':').collect();
            
            if let Some(colon_pos) = clean_word.find(':') {
                let ch_str = &clean_word[..colon_pos];
                let v_str = &clean_word[colon_pos + 1..];

                if let (Ok(chapter), Ok(verse)) = (ch_str.parse::<usize>(), v_str.parse::<usize>()) {
                    if chapter > 0 && verse > 0 && i > 0 {
                        let prev: String = words[i - 1].chars().filter(|c| c.is_alphabetic()).collect();
                        let mut book_name = prev;

                        if i >= 2 {
                            let prefix: String = words[i - 2].chars().filter(|c| c.is_alphanumeric()).collect();
                            if matches!(prefix.as_str(), "1" | "2" | "3" | "I" | "II" | "III") {
                                book_name = format!("{} {}", prefix, book_name);
                            }
                        }

                        if !book_name.is_empty() && book_name.chars().find(|c| c.is_alphabetic()).is_some_and(|c| c.is_uppercase()) {
                            let raw_citation = format!("{} {}:{}", book_name, chapter, verse);
                            if !matches.iter().any(|m: &CitationMatch| m.raw_citation == raw_citation) {
                                matches.push(CitationMatch {
                                    book: book_name,
                                    chapter,
                                    verse,
                                    raw_citation,
                                    quoted_text_in_response: None,
                                });
                            }
                        }
                    }
                }
            }
        }
        matches
    }

    /// Calculates normalized word-overlap token divergence between 0.0 (identical) and 1.0 (completely divergent).
    ///
    /// Mathematical formulation:
    /// divergence = 1.0 - (|W_quoted ∩ W_canonical| / max(|W_quoted|, |W_canonical|))
    pub fn calculate_divergence(quoted: &str, canonical: &str) -> f32 {
        let q_words: Vec<String> = quoted
            .split_whitespace()
            .map(|w| w.to_lowercase().chars().filter(|c| c.is_alphanumeric()).collect())
            .filter(|w: &String| !w.is_empty())
            .collect();

        let c_words: Vec<String> = canonical
            .split_whitespace()
            .map(|w| w.to_lowercase().chars().filter(|c| c.is_alphanumeric()).collect())
            .filter(|w: &String| !w.is_empty())
            .collect();

        if q_words.is_empty() || c_words.is_empty() {
            return 1.0;
        }

        let mut matches = 0;
        for w in &q_words {
            if c_words.contains(w) {
                matches += 1;
            }
        }

        let similarity = (matches as f32) / (q_words.len().max(c_words.len()) as f32);
        (1.0 - similarity).clamp(0.0, 1.0)
    }

    /// Extracts the sentence or quotation surrounding a citation within model output text.
    pub fn extract_surrounding_sentence<'a>(text: &'a str, citation: &str) -> Option<&'a str> {
        let pos = text.find(citation)?;
        
        // Find beginning of sentence (or beginning of string)
        let before = &text[..pos];
        let start = before.rfind(['.', '\n', '?', '!', '"', ':'])
            .map(|idx| idx + 1)
            .unwrap_or(0);

        // Find end of sentence (or end of string)
        let after_idx = pos + citation.len();
        let after = &text[after_idx..];
        let end = after.find(['.', '\n', '?', '!', '"'])
            .map(|idx| after_idx + idx)
            .unwrap_or(text.len());

        let candidate = text[start..end].trim();
        if candidate.is_empty() {
            None
        } else {
            Some(candidate)
        }
    }

    /// Slices the specific canonical verse text from a larger chunk if verse markers are present.
    pub fn slice_canonical_verse(chunk_text: &str, chapter: usize, verse: usize) -> String {
        let verse_marker_1 = format!("{}:{}", chapter, verse);
        let verse_marker_2 = format!("{}.", verse);
        let verse_marker_3 = format!("[{}]", verse);
        let verse_marker_4 = format!(" {} ", verse);

        let lines: Vec<&str> = chunk_text.lines().collect();
        for (i, line) in lines.iter().enumerate() {
            let tr = line.trim();
            if tr.contains(&verse_marker_1) || tr.starts_with(&verse_marker_2) || tr.contains(&verse_marker_3) || tr.starts_with(&verse_marker_4) {
                // Return matched line plus potential continuation line
                let end = (i + 2).min(lines.len());
                return lines[i..end].join(" ").trim().to_string();
            }
        }
        chunk_text.to_string()
    }

    /// Evaluates quotation and produces a verified result with auto-correction if divergent.
    pub fn verify_quote(
        citation: CitationMatch,
        quoted_passage: Option<&str>,
        canonical_text: &str,
    ) -> VerificationResult {
        if let Some(quoted) = quoted_passage {
            let divergence = Self::calculate_divergence(quoted, canonical_text);
            let is_exact = divergence <= 0.10; // Allow minor punctuation/stopword differences up to 10%
            let auto_corrected_text = if !is_exact {
                Some(canonical_text.to_string())
            } else {
                None
            };

            VerificationResult {
                citation,
                canonical_text: canonical_text.to_string(),
                is_exact,
                divergence_ratio: divergence,
                auto_corrected_text,
            }
        } else {
            VerificationResult {
                citation,
                canonical_text: canonical_text.to_string(),
                is_exact: true,
                divergence_ratio: 0.0,
                auto_corrected_text: None,
            }
        }
    }

    /// Sanitizes model output tokens, stripping raw JSON tool calls, unescaped control tags, or malformed markers.
    pub fn sanitize_model_token(raw_token: &str) -> String {
        // Strip out raw internal tool-use tokens if generated by small models
        raw_token
            .replace("<|im_start|>", "")
            .replace("<|im_end|>", "")
            .replace("```json\n{\"tool\":", "Searching library: ")
            .replace("{\"tool\":", "Searching library: ")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_citation_extraction() {
        let text = "As stated in John 3:16 and later in 1 Corinthians 13:4, love is patient.";
        let hits = QuoteGuard::extract_citations(text);
        eprintln!("HITS: {:?}", hits);
        assert_eq!(hits.len(), 2);
        assert_eq!(hits[0].raw_citation, "John 3:16");
        assert_eq!(hits[1].raw_citation, "1 Corinthians 13:4");
    }

    #[test]
    fn test_quote_divergence_calculation() {
        let canonical = "For God so loved the world, that he gave his only begotten Son";
        let exact = "For God so loved the world that he gave his only begotten Son";
        let hallucinated = "God demonstrated eternal love to humanity by sacrificing Christ on earth";

        let exact_div = QuoteGuard::calculate_divergence(exact, canonical);
        assert!(exact_div <= 0.05, "Exact quote divergence must be <= 0.05, got {}", exact_div);

        let hallu_div = QuoteGuard::calculate_divergence(hallucinated, canonical);
        assert!(hallu_div > 0.50, "Hallucinated quote divergence must be > 0.50, got {}", hallu_div);
    }

    #[test]
    fn test_quote_verification_auto_correct() {
        let citation = CitationMatch {
            book: "John".to_string(),
            chapter: 3,
            verse: 16,
            raw_citation: "John 3:16".to_string(),
            quoted_text_in_response: None,
        };
        let canonical = "For God so loved the world, that he gave his only begotten Son";
        let hallucinated = "God gave his son so that whoever believes will not perish";

        let result = QuoteGuard::verify_quote(citation.clone(), Some(hallucinated), canonical);
        assert!(!result.is_exact);
        assert!(result.auto_corrected_text.is_some());
        assert_eq!(result.auto_corrected_text.unwrap(), canonical);

        let exact_result = QuoteGuard::verify_quote(citation, Some(canonical), canonical);
        assert!(exact_result.is_exact);
        assert!(exact_result.auto_corrected_text.is_none());
    }

    #[test]
    fn test_sanitize_model_token() {
        let raw = "<|im_start|>assistant\nHello world";
        let clean = QuoteGuard::sanitize_model_token(raw);
        assert_eq!(clean, "assistant\nHello world");
    }

    #[test]
    fn test_extract_surrounding_sentence() {
        let text = "We must remember that John 3:16 tells us that God so loved the world. This is eternal.";
        let sentence = QuoteGuard::extract_surrounding_sentence(text, "John 3:16");
        assert!(sentence.is_some());
        assert_eq!(sentence.unwrap(), "We must remember that John 3:16 tells us that God so loved the world");
    }

    #[test]
    fn test_slice_canonical_verse() {
        let chunk = "Genesis 1:1 In the beginning God created the heaven and the earth.\nGenesis 1:2 And the earth was without form, and void.";
        let verse = QuoteGuard::slice_canonical_verse(chunk, 1, 1);
        assert!(verse.contains("In the beginning God created"));
    }
}
