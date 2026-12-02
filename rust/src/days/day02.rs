//! Day 2 — Fulminating Farmland: total distance of a robot hopping along a repeating
//! `roygbv` strip, always to the next waypoint of the instructed color.
//!
//! Variants (same name = same algorithm in every language):
//! - `part1`       lookup table of all 36 (current, destination) distances
//! - `part1_mod`   distance = (destination - current - 1) mod 6 + 1 on color indices
//! - `part1_laps`  telescoping sum: index(last) + 6 * (#steps where destination index <= current index)
//!
//! Part 2 rearranges the program greedily (always the instruction that moves furthest):
//! - `part2`         literal greedy simulation with part 1's distance table
//! - `part2_groups`  color groups in backward cycle order (r, v, b, g, y, o): transition + 6 per extra
//! - `part2_laps`    telescoped: 6 * n - backward offset of the last group

use std::collections::HashMap;

const COLORS: &[u8; 6] = b"roygbv";
const CYCLE: i64 = 6;
const START_INDEX: i64 = 0; // red
const NOT_A_COLOR: u8 = 255;

/// Color index per byte (255 = not a color), built at compile time.
const COLOR_INDEX: [u8; 256] = {
    let mut table = [NOT_A_COLOR; 256];
    let mut index = 0;
    while index < COLORS.len() {
        table[COLORS[index] as usize] = index as u8;
        index += 1;
    }
    table
};

/// Color indices of the program (whitespace ignored).
fn program_indices(input: &str) -> impl Iterator<Item = i64> + '_ {
    input
        .bytes()
        .map(|byte| COLOR_INDEX[byte as usize])
        .filter(|&color_index| color_index != NOT_A_COLOR)
        .map(i64::from)
}

/// Distance to the next waypoint of the destination color: 1 … 6 (same color = full lap).
/// `%` in Rust keeps the dividend's sign (-1 % 6 == -1); `rem_euclid` is the always-non-negative modulo.
fn step_distance(current_index: i64, destination_index: i64) -> i64 {
    (destination_index - current_index - 1).rem_euclid(CYCLE) + 1
}

// ---------------------------------------------------------------- part 1

pub fn part1(input: &str) -> String {
    // (current, destination) -> distance; tuples are hashable keys in Rust, like in Python.
    let mut distance: HashMap<(u8, u8), i64> = HashMap::new();
    for (current_index, &current) in COLORS.iter().enumerate() {
        for (destination_index, &destination) in COLORS.iter().enumerate() {
            let steps = step_distance(current_index as i64, destination_index as i64);
            distance.insert((current, destination), steps);
        }
    }
    let mut current = b'r';
    let mut total = 0;
    for destination in input.trim().bytes() {
        total += distance[&(current, destination)];
        current = destination;
    }
    total.to_string()
}

pub fn part1_mod(input: &str) -> String {
    let (mut current_index, mut total) = (START_INDEX, 0);
    for destination_index in program_indices(input) {
        total += step_distance(current_index, destination_index);
        current_index = destination_index;
    }
    total.to_string()
}

pub fn part1_laps(input: &str) -> String {
    let (mut current_index, mut wraps) = (START_INDEX, 0);
    for destination_index in program_indices(input) {
        wraps += i64::from(destination_index <= current_index);
        current_index = destination_index;
    }
    (current_index + CYCLE * wraps).to_string()
}

// ---------------------------------------------------------------- part 2

/// Backward cycle order from red as color indices: r v b g y o.
const BACKWARD: [i64; 6] = [0, 5, 4, 3, 2, 1];

/// Backward offset per color index: r=0, v=1, b=2, g=3, y=4, o=5.
fn backward_offset(color_index: i64) -> i64 {
    (CYCLE - color_index) % CYCLE
}

fn color_counts(input: &str) -> [i64; 6] {
    let mut counts = [0; 6];
    for color_index in program_indices(input) {
        counts[color_index as usize] += 1;
    }
    counts
}

pub fn part2(input: &str) -> String {
    let mut remaining = color_counts(input);
    let steps: i64 = remaining.iter().sum();
    let (mut current_index, mut total) = (START_INDEX, 0);
    for _ in 0..steps {
        let furthest = (0..CYCLE)
            .filter(|&color_index| remaining[color_index as usize] > 0)
            .max_by_key(|&color_index| step_distance(current_index, color_index))
            .unwrap();
        total += step_distance(current_index, furthest);
        remaining[furthest as usize] -= 1;
        current_index = furthest;
    }
    total.to_string()
}

pub fn part2_groups(input: &str) -> String {
    let counts = color_counts(input);
    let (mut current_index, mut total) = (START_INDEX, 0);
    for group_index in BACKWARD {
        let count = counts[group_index as usize];
        if count > 0 {
            total += step_distance(current_index, group_index) + CYCLE * (count - 1);
            current_index = group_index;
        }
    }
    total.to_string()
}

pub fn part2_laps(input: &str) -> String {
    let (mut instruction_count, mut last_group_offset) = (0, 0);
    for color_index in program_indices(input) {
        instruction_count += 1;
        last_group_offset = last_group_offset.max(backward_offset(color_index));
    }
    (CYCLE * instruction_count - last_group_offset).to_string()
}

pub const SOLUTIONS: &[(&str, crate::Solution)] = &[
    ("part1", part1),
    ("part1_mod", part1_mod),
    ("part1_laps", part1_laps),
    ("part2", part2),
    ("part2_groups", part2_groups),
    ("part2_laps", part2_laps),
];
