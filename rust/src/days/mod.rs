use crate::Solution;

pub mod day01;

/// Register each new day here.
pub fn solutions(day: u32) -> Option<&'static [(&'static str, Solution)]> {
    match day {
        1 => Some(day01::SOLUTIONS),
        _ => None,
    }
}
