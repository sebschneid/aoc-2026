//! Day 1 — Dusty Shed: product of the three most (part 1) / least (part 2) common IDs.
//! `partN`: counting array on the stack + hand-rolled byte parsing (no allocation for counting).
//! `partN_hashmap`: idiomatic HashMap + sort.

use std::cmp::Reverse;
use std::collections::HashMap;

fn count_ids(input: &str) -> [u16; 1000] {
    let mut counts = [0u16; 1000];
    let mut id = 0usize;
    for &b in input.as_bytes() {
        match b {
            b'0'..=b'9' => id = id * 10 + (b - b'0') as usize,
            b'\n' => {
                counts[id] += 1;
                id = 0;
            }
            _ => {}
        }
    }
    if id != 0 {
        counts[id] += 1; // no trailing newline
    }
    counts
}

/// Product of the 3 IDs with the smallest `key(count)`, using an O(n) partial selection
/// (`select_nth_unstable`) instead of a full sort. IDs that never occur are skipped.
fn product_of_best3<K: Ord>(counts: &[u16], key: impl Fn(u16) -> K) -> String {
    let mut ids: Vec<usize> = (0..counts.len()).filter(|&i| counts[i] > 0).collect();
    ids.select_nth_unstable_by_key(2, |&i| key(counts[i]));
    ids[..3].iter().product::<usize>().to_string()
}

pub fn part1(input: &str) -> String {
    product_of_best3(&count_ids(input), Reverse)
}

pub fn part2(input: &str) -> String {
    product_of_best3(&count_ids(input), |c| c)
}

fn count_hashmap(input: &str) -> Vec<(u32, u32)> {
    let mut counts: HashMap<u32, u32> = HashMap::new();
    for line in input.lines() {
        *counts.entry(line.trim().parse().unwrap()).or_default() += 1;
    }
    counts.into_iter().collect()
}

fn product3(pairs: &[(u32, u32)]) -> String {
    pairs[..3].iter().map(|&(id, _)| id as u64).product::<u64>().to_string()
}

pub fn part1_hashmap(input: &str) -> String {
    let mut pairs = count_hashmap(input);
    pairs.sort_unstable_by_key(|&(_, c)| Reverse(c));
    product3(&pairs)
}

pub fn part2_hashmap(input: &str) -> String {
    let mut pairs = count_hashmap(input);
    pairs.sort_unstable_by_key(|&(_, c)| c);
    product3(&pairs)
}

pub const SOLUTIONS: &[(&str, crate::Solution)] = &[
    ("part1", part1),
    ("part1_hashmap", part1_hashmap),
    ("part2", part2),
    ("part2_hashmap", part2_hashmap),
];
