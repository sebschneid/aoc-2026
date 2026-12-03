//! Day 3 — Foggy Forest: count grid-aligned squares whose four corners are all trees (`#`).
//!
//! Variants (same name = same algorithm in every language):
//! - `part1`         per tree as top-left corner, try every size and check the other three corners: O(T · N)
//! - `part1_pairs`   per row, every pair of trees fixes the size; one lookup in row + size decides
//! - `part1_bitset`  rows as bit masks: popcount(shared & shared >> size) with shared = row[y] & row[y + size]
//!
//! Part 2 allows rotated squares: corner P, edge vector v = (dx, dy) with dx >= 1, dy >= 0, and
//! w = v turned by 90° = (-dy, dx); corners P, P + v, P + v + w, P + w. Exactly one edge of every square
//! lies in that quadrant, so each square is counted once. Part 1 is the case dy = 0.
//! - `part2`         per tree P, every edge vector that keeps the square inside the grid: O(T · N²)
//! - `part2_pairs`   every pair of trees (P, Q) with Q - P in the quadrant is an edge: O(T²)
//! - `part2_bitset`  per edge vector, AND four shifted row masks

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

/// Word `word` of the mask shifted so that bit x of the result = bit x + offset of `mask`
/// (offset > 0: `>>`, offset < 0: `<<`). The shift pulls bits in from the neighboring word.
fn shifted_word(mask: &[u64], word: usize, offset: isize) -> u64 {
    let word_offset = offset.div_euclid(64);
    let bit_offset = offset.rem_euclid(64) as u32; // 0 … 63, also for negative offsets
    let source = word as isize + word_offset;
    let at = |index: isize| usize::try_from(index).ok().and_then(|index| mask.get(index)).copied().unwrap_or(0);
    let low = at(source) >> bit_offset;
    if bit_offset == 0 {
        return low; // `x << 64` would overflow, so the high part needs this guard
    }
    low | at(source + 1) << (64 - bit_offset)
}

// ---------------------------------------------------------------- part 2

pub fn part2(input: &str) -> String {
    let rows = parse(input);
    let (height, width) = (rows.len(), rows[0].len());
    let mut squares = 0u64;
    for (y, row) in rows.iter().enumerate() {
        for x in 0..width {
            if row[x] != b'#' {
                continue;
            }
            // corners P (x, y), P + v (x + dx, y + dy), P + v + w (x + dx - dy, y + dy + dx), P + w (x - dy, y + dx)
            for dx in 1..width - x {
                if y + dx >= height {
                    break;
                }
                for dy in 0..=x.min(height - 1 - y - dx) {
                    if rows[y + dy][x + dx] == b'#'
                        && rows[y + dy + dx][x + dx - dy] == b'#'
                        && rows[y + dx][x - dy] == b'#'
                    {
                        squares += 1;
                    }
                }
            }
        }
    }
    squares.to_string()
}

pub fn part2_pairs(input: &str) -> String {
    let rows = parse(input);
    let height = rows.len();
    let trees: Vec<(usize, usize)> = rows
        .iter()
        .enumerate()
        .flat_map(|(y, row)| row.iter().enumerate().filter(|(_, cell)| **cell == b'#').map(move |(x, _)| (x, y)))
        .collect();
    let mut squares = 0u64;
    for (index, &(x, y)) in trees.iter().enumerate() {
        for &(other_x, other_y) in &trees[index + 1..] {
            // row-major order: other_y >= y; edge vector must have dx >= 1
            if other_x <= x {
                continue;
            }
            let (dx, dy) = (other_x - x, other_y - y);
            if other_y + dx >= height || dy > x {
                continue; // P + v + w or P + w would leave the grid
            }
            if rows[y + dx][x - dy] == b'#' && rows[other_y + dx][other_x - dy] == b'#' {
                squares += 1;
            }
        }
    }
    squares.to_string()
}

pub fn part2_bitset(input: &str) -> String {
    let masks = row_masks(&parse(input));
    let height = masks.len();
    let words = masks[0].len();
    let mut squares = 0u64;
    for dx in 1..height {
        for dy in 0..height - dx {
            let (dx_offset, dy_offset) = (dx as isize, dy as isize);
            // bit x of each term: tree at that corner when P = (x, y)
            for y in 0..height - dx - dy {
                let (p, pv, pvw, pw) = (&masks[y], &masks[y + dy], &masks[y + dy + dx], &masks[y + dx]);
                for word in 0..words {
                    let corners = p[word]
                        & shifted_word(pv, word, dx_offset)
                        & shifted_word(pvw, word, dx_offset - dy_offset)
                        & shifted_word(pw, word, -dy_offset);
                    squares += u64::from(corners.count_ones());
                }
            }
        }
    }
    squares.to_string()
}

pub const SOLUTIONS: &[(&str, crate::Solution)] = &[
    ("part1", part1),
    ("part1_pairs", part1_pairs),
    ("part1_bitset", part1_bitset),
    ("part2", part2),
    ("part2_pairs", part2_pairs),
    ("part2_bitset", part2_bitset),
];
