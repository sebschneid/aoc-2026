//! Advent of Code 2026 solutions. Every day registers named solutions
//! (`part1`, `part2`, plus variants like `part1_array`) in [`days::solutions`].

pub mod days;

#[cfg(target_arch = "wasm32")]
mod wasm;

/// A solution takes the raw puzzle input and returns the answer as text.
pub type Solution = fn(&str) -> String;

/// Runs solution `name` of `day`, or `None` if it does not exist.
pub fn run(day: u32, name: &str, input: &str) -> Option<String> {
    days::solutions(day)?
        .iter()
        .find(|(n, _)| *n == name)
        .map(|(_, solve)| solve(input))
}
