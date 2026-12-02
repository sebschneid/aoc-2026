//! Day 1 — Dusty Shed: product of the three most (part 1) / least (part 2) common IDs.
//!
//! Variants (same name = same algorithm in every language):
//! - `partN`        HashMap counting + full sort (the straightforward baseline)
//! - `partN_array`  counting array on the stack (IDs < 1000) + one-pass top-3 selection

use std::collections::HashMap;

const MAX_ID: usize = 1000;

fn product(ids: &[u64]) -> String {
    ids.iter().product::<u64>().to_string()
}

// ---------------------------------------------------------------- hash map + sort

fn count_hashmap(input: &str) -> HashMap<u64, u32> {
    let mut counts = HashMap::new();
    for line in input.split_ascii_whitespace() {
        *counts.entry(line.parse().unwrap()).or_default() += 1;
    }
    counts
}

/// Full sort by count, O(d log d), then take three.
fn sort3(counts: HashMap<u64, u32>, most: bool) -> Vec<u64> {
    let mut pairs: Vec<(u64, u32)> = counts.into_iter().collect();
    pairs.sort_unstable_by_key(|&(_, count)| if most { u32::MAX - count } else { count });
    pairs[..3].iter().map(|&(id, _)| id).collect()
}

pub fn part1(input: &str) -> String {
    product(&sort3(count_hashmap(input), true))
}

pub fn part2(input: &str) -> String {
    product(&sort3(count_hashmap(input), false))
}

// ---------------------------------------------------------------- counting array + selection

/// Counting array indexed by ID; parses bytes by hand instead of `str::parse`. No heap allocation.
fn count_array(input: &str) -> [u16; MAX_ID] {
    let mut counts = [0u16; MAX_ID];
    let (mut id, mut in_number) = (0usize, false);
    for &byte in input.as_bytes() {
        if byte.is_ascii_digit() {
            id = id * 10 + (byte - b'0') as usize;
            in_number = true;
        } else if in_number {
            counts[id] += 1;
            (id, in_number) = (0, false);
        }
    }
    if in_number {
        counts[id] += 1; // no trailing newline
    }
    counts
}

/// Partial selection in one pass, O(d). Slots with count 0 (IDs that never occur) are skipped.
fn select3(counts: &[u16; MAX_ID], most: bool) -> Vec<u64> {
    let better = |count: u16, other: u16| if most { count > other } else { count < other };
    let mut best: Vec<usize> = Vec::with_capacity(4);
    for (id, &count) in counts.iter().enumerate() {
        if count == 0 || (best.len() == 3 && !better(count, counts[best[2]])) {
            continue;
        }
        best.truncate(2.min(best.len()));
        // insert keeping best[] ordered (at most 3 elements)
        let insert_at = best.iter().position(|&other| better(count, counts[other])).unwrap_or(best.len());
        best.insert(insert_at, id);
    }
    best.into_iter().map(|id| id as u64).collect()
}

pub fn part1_array(input: &str) -> String {
    product(&select3(&count_array(input), true))
}

pub fn part2_array(input: &str) -> String {
    product(&select3(&count_array(input), false))
}

pub const SOLUTIONS: &[(&str, crate::Solution)] = &[
    ("part1", part1),
    ("part1_array", part1_array),
    ("part2", part2),
    ("part2_array", part2_array),
];
