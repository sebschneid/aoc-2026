//! Day 2 — Fulminating Farmland: total distance of a robot hopping along a repeating
//! `roygbv` strip, always to the next waypoint of the instructed color.
//!
//! Variants (same name = same algorithm in every language):
//! - `part1`       lookup table of all 36 (current, destination) distances
//! - `part1_mod`   distance = (dest - cur - 1) mod 6 + 1 on color indices
//! - `part1_laps`  telescoping sum: index(last) + 6 * (#steps where dest index <= current index)
//!
//! Part 2 rearranges the program greedily (always the instruction that moves furthest):
//! - `part2`         literal greedy simulation with part 1's distance table
//! - `part2_groups`  color groups in backward cycle order (r, v, b, g, y, o): transition + 6 per extra
//! - `part2_laps`    telescoped: 6 * n - backward offset of the last group

use std::collections::HashMap;

const COLORS: &[u8; 6] = b"roygbv";

/// Color index per byte (255 = not a color), built at compile time.
const INDEX: [u8; 256] = {
    let mut idx = [255u8; 256];
    let mut i = 0;
    while i < COLORS.len() {
        idx[COLORS[i] as usize] = i as u8;
        i += 1;
    }
    idx
};

fn program(input: &str) -> impl Iterator<Item = i64> + '_ {
    input.bytes().map(|b| INDEX[b as usize]).filter(|&i| i != 255).map(i64::from)
}

/// Distance between color indices. `%` in Rust keeps the dividend's sign (-1 % 6 == -1);
/// `rem_euclid` is the always-non-negative modulo.
fn dist(cur: i64, dest: i64) -> i64 {
    (dest - cur - 1).rem_euclid(6) + 1
}

pub fn part1(input: &str) -> String {
    // (current, destination) -> distance; tuples are hashable keys in Rust, like in Python.
    let table: HashMap<(u8, u8), i64> = COLORS
        .iter()
        .enumerate()
        .flat_map(|(i, &c)| COLORS.iter().enumerate().map(move |(j, &t)| ((c, t), dist(i as i64, j as i64))))
        .collect();
    let mut pos = b'r';
    let mut total = 0;
    for next in input.trim().bytes() {
        total += table[&(pos, next)];
        pos = next;
    }
    total.to_string()
}

pub fn part1_mod(input: &str) -> String {
    let (mut pos, mut total) = (0, 0);
    for dest in program(input) {
        total += dist(pos, dest);
        pos = dest;
    }
    total.to_string()
}

pub fn part1_laps(input: &str) -> String {
    let (mut prev, mut wraps) = (0, 0);
    for dest in program(input) {
        wraps += i64::from(dest <= prev);
        prev = dest;
    }
    (prev + 6 * wraps).to_string()
}

// ---------------------------------------------------------------- part 2

/// Backward cycle order from red as color indices: r v b g y o.
const BACKWARD: [i64; 6] = [0, 5, 4, 3, 2, 1];

fn color_counts(input: &str) -> [i64; 6] {
    let mut counts = [0; 6];
    for c in program(input) {
        counts[c as usize] += 1;
    }
    counts
}

pub fn part2(input: &str) -> String {
    let mut left = color_counts(input);
    let (mut pos, mut total) = (0, 0);
    for _ in 0..left.iter().sum::<i64>() {
        let best = (0..6).filter(|&c| left[c as usize] > 0).max_by_key(|&c| dist(pos, c)).unwrap();
        total += dist(pos, best);
        left[best as usize] -= 1;
        pos = best;
    }
    total.to_string()
}

pub fn part2_groups(input: &str) -> String {
    let counts = color_counts(input);
    let (mut pos, mut total) = (0, 0);
    for c in BACKWARD {
        if counts[c as usize] > 0 {
            total += dist(pos, c) + 6 * (counts[c as usize] - 1);
            pos = c;
        }
    }
    total.to_string()
}

pub fn part2_laps(input: &str) -> String {
    let (mut n, mut last) = (0, 0);
    for c in program(input) {
        n += 1;
        last = last.max((6 - c) % 6); // backward offset: r=0, v=1, … o=5
    }
    (6 * n - last).to_string()
}

pub const SOLUTIONS: &[(&str, crate::Solution)] = &[
    ("part1", part1),
    ("part1_mod", part1_mod),
    ("part1_laps", part1_laps),
    ("part2", part2),
    ("part2_groups", part2_groups),
    ("part2_laps", part2_laps),
];
