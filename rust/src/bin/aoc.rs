//! Native runner: `cargo run --release -- <day> [--input PATH] [--only NAME ...] [--bench N] [--budget S]`.

use std::time::{Duration, Instant};

fn time_runs(solve: aoc::Solution, text: &str, n: usize, budget: Duration) -> (String, Vec<u128>) {
    let t0 = Instant::now();
    let answer = std::hint::black_box(solve(text));
    let first = t0.elapsed().as_nanos();
    let deadline = Instant::now() + budget;
    let mut times = Vec::new();
    while times.len() < n && Instant::now() < deadline {
        let t0 = Instant::now();
        std::hint::black_box(solve(std::hint::black_box(text)));
        times.push(t0.elapsed().as_nanos());
    }
    if times.is_empty() {
        times.push(first);
    }
    (answer, times)
}

fn json_str(s: &str) -> String {
    format!("\"{}\"", s.replace('\\', "\\\\").replace('"', "\\\""))
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let value = |flag: &str| args.iter().position(|a| a == flag).map(|i| args[i + 1].clone());
    let day: u32 = args.first().expect("usage: aoc <day> ...").parse().expect("day must be a number");
    let solutions = aoc::days::solutions(day).unwrap_or_else(|| panic!("day {day} not registered"));

    let repo = concat!(env!("CARGO_MANIFEST_DIR"), "/..");
    let path = value("--input").unwrap_or(format!("{repo}/inputs/day{day:02}.txt"));
    let text = std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("{path}: {e}"));
    let only: Vec<&str> = match args.iter().position(|a| a == "--only") {
        Some(i) => args[i + 1..].iter().take_while(|a| !a.starts_with("--")).map(String::as_str).collect(),
        None => vec![],
    };
    let bench: usize = value("--bench").map_or(0, |v| v.parse().unwrap());
    let budget = Duration::from_secs_f64(value("--budget").map_or(10.0, |v| v.parse().unwrap()));

    let selected = solutions.iter().filter(|(n, _)| only.is_empty() || only.contains(n));
    if bench == 0 {
        for (name, solve) in selected {
            let (answer, ns) = time_runs(*solve, &text, 0, Duration::ZERO);
            println!("{name:<14} {answer:<20} {:10.3} ms", ns[0] as f64 / 1e6);
        }
        return;
    }
    let runs: Vec<String> = selected
        .map(|(name, solve)| {
            let (answer, ns) = time_runs(*solve, &text, bench, budget);
            let ns: Vec<String> = ns.iter().map(u128::to_string).collect();
            format!(r#"{{"name":{},"answer":{},"ns":[{}]}}"#, json_str(name), json_str(&answer), ns.join(","))
        })
        .collect();
    println!(r#"{{"lang":"rust","day":{day},"runs":[{}]}}"#, runs.join(","));
}
