use crate::Solution;

pub mod day01;
pub mod day02;
pub mod day03;

/// Register each new day here.
pub fn solutions(day: u32) -> Option<&'static [(&'static str, Solution)]> {
    match day {
        1 => Some(day01::SOLUTIONS),
        2 => Some(day02::SOLUTIONS),
        3 => Some(day03::SOLUTIONS),
        _ => None,
    }
}
