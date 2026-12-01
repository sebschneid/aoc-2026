use crate::Solution;

pub mod day00;
pub mod day01;

/// Register each new day here.
pub fn solutions(day: u32) -> Option<&'static [(&'static str, Solution)]> {
    match day {
        0 => Some(day00::SOLUTIONS),
        1 => Some(day01::SOLUTIONS),
        _ => None,
    }
}
