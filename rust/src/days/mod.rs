use crate::Solution;

pub mod day01;
pub mod day02;

/// Register each new day here.
pub fn solutions(day: u32) -> Option<&'static [(&'static str, Solution)]> {
    match day {
        1 => Some(day01::SOLUTIONS),
        2 => Some(day02::SOLUTIONS),
        _ => None,
    }
}
