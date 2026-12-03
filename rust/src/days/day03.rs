//! Day 3 — Foggy Forest: count grid-aligned squares whose four corners are all trees (`#`).
//!
//! Variants (same name = same algorithm in every language):
//! - `part1`         per tree as top-left corner, try every size and check the other three corners: O(T · N)
//! - `part1_pairs`   per row, every pair of trees fixes the size; one lookup in row + size decides
//! - `part1_bitset`  rows as bit masks: popcount(shared & shared >> size) with shared = row[y] & row[y + size]

/// Grid rows as bytes; `rows[y][x] == b'#'` is a tree.
fn parse(input: &str) -> Vec<&[u8]> {
    input.split_ascii_whitespace().map(str::as_bytes).collect()
}

// ---------------------------------------------------------------- part 1

pub fn part1(input: &str) -> String {
    let rows = parse(input);
    let (height, width) = (rows.len(), rows[0].len());
    let mut squares = 0u64;
    for (top, row) in rows.iter().enumerate() {
        for left in 0..width {
            if row[left] != b'#' {
                continue;
            }
            for size in 1..(height - top).min(width - left) {
                let bottom_row = rows[top + size];
                let right = left + size;
                if row[right] == b'#' && bottom_row[left] == b'#' && bottom_row[right] == b'#' {
                    squares += 1;
                }
            }
        }
    }
    squares.to_string()
}

pub fn part1_pairs(input: &str) -> String {
    let rows = parse(input);
    let height = rows.len();
    let mut squares = 0u64;
    let mut trees = Vec::new(); // tree columns of the current row, reused
    for (top, row) in rows.iter().enumerate() {
        trees.clear();
        trees.extend(row.iter().enumerate().filter(|(_, cell)| **cell == b'#').map(|(x, _)| x));
        for (left_index, &left) in trees.iter().enumerate() {
            for &right in &trees[left_index + 1..] {
                let size = right - left;
                if top + size >= height {
                    break; // sorted: every further partner is even wider
                }
                let bottom_row = rows[top + size];
                if bottom_row[left] == b'#' && bottom_row[right] == b'#' {
                    squares += 1;
                }
            }
        }
    }
    squares.to_string()
}

/// Each row as u64 words: bit x % 64 of word x / 64 set iff tree at column x.
fn row_masks(rows: &[&[u8]]) -> Vec<Vec<u64>> {
    let words = rows[0].len().div_ceil(64);
    rows.iter()
        .map(|row| {
            let mut mask = vec![0u64; words];
            for (x, &cell) in row.iter().enumerate() {
                if cell == b'#' {
                    mask[x / 64] |= 1 << (x % 64);
                }
            }
            mask
        })
        .collect()
}

pub fn part1_bitset(input: &str) -> String {
    let masks = row_masks(&parse(input));
    let words = masks[0].len();
    let mut shared = vec![0u64; words];
    let mut squares = 0u64;
    for size in 1..masks.len() {
        let (word_shift, bit_shift) = (size / 64, size % 64);
        for top in 0..masks.len() - size {
            for (word, (upper, lower)) in masks[top].iter().zip(&masks[top + size]).enumerate() {
                shared[word] = upper & lower;
            }
            // shared & (shared >> size), word by word; the shift pulls bits in from the next word.
            for word in 0..words.saturating_sub(word_shift) {
                let mut shifted = shared[word + word_shift] >> bit_shift;
                if bit_shift > 0 && word + word_shift + 1 < words {
                    shifted |= shared[word + word_shift + 1] << (64 - bit_shift);
                }
                squares += u64::from((shared[word] & shifted).count_ones()); // one POPCNT instruction
            }
        }
    }
    squares.to_string()
}

pub const SOLUTIONS: &[(&str, crate::Solution)] = &[
    ("part1", part1),
    ("part1_pairs", part1_pairs),
    ("part1_bitset", part1_bitset),
];
