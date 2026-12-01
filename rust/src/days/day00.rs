//! Day 0 — Wall Hopper (self-made demo puzzle, not an AoC puzzle).
//! Part 1: shortest path S → E. Part 2: shortest path if one interior wall may be removed.
//!
//! Flat grid as `Vec<bool>`, indices instead of references (keeps the borrow checker happy
//! and is cache-friendly). The all-wall border means `i ± 1`, `i ± w` never go out of range.

use std::collections::VecDeque;

struct Maze {
    open: Vec<bool>,
    w: usize,
    h: usize,
    start: usize,
    end: usize,
}

fn parse(input: &str) -> Maze {
    let lines: Vec<&[u8]> = input.trim().lines().map(|l| l.trim_end().as_bytes()).collect();
    let flat: Vec<u8> = lines.concat();
    let find = |c: u8| flat.iter().position(|&b| b == c).expect("missing S/E");
    Maze {
        open: flat.iter().map(|&b| b != b'#').collect(),
        w: lines[0].len(),
        h: lines.len(),
        start: find(b'S'),
        end: find(b'E'),
    }
}

/// Distances from `src` (-1 = unreachable).
fn bfs(open: &[bool], w: usize, src: usize) -> Vec<i32> {
    let mut dist = vec![-1; open.len()];
    let mut queue = VecDeque::with_capacity(open.len());
    dist[src] = 0;
    queue.push_back(src);
    while let Some(cell) = queue.pop_front() {
        let d = dist[cell] + 1;
        for n in [cell - 1, cell + 1, cell - w, cell + w] {
            if open[n] && dist[n] < 0 {
                dist[n] = d;
                queue.push_back(n);
            }
        }
    }
    dist
}

fn interior_walls(m: &Maze) -> impl Iterator<Item = usize> + '_ {
    (1..m.h - 1)
        .flat_map(move |y| (1..m.w - 1).map(move |x| y * m.w + x))
        .filter(|&c| !m.open[c])
}

pub fn part1(input: &str) -> String {
    let m = parse(input);
    bfs(&m.open, m.w, m.start)[m.end].to_string()
}

pub fn part2_naive(input: &str) -> String {
    let mut m = parse(input);
    let base = bfs(&m.open, m.w, m.start)[m.end];
    let mut best = if base >= 0 { base } else { i32::MAX };
    let walls: Vec<usize> = interior_walls(&m).collect(); // collect first: we mutate m.open below
    for wall in walls {
        m.open[wall] = true;
        let d = bfs(&m.open, m.w, m.start)[m.end];
        m.open[wall] = false;
        if d >= 0 && d < best {
            best = d;
        }
    }
    best.to_string()
}

pub fn part2(input: &str) -> String {
    let m = parse(input);
    let (d_start, d_end) = (bfs(&m.open, m.w, m.start), bfs(&m.open, m.w, m.end));
    let base = d_start[m.end];
    let closest = |dist: &[i32], wall: usize| {
        [wall - 1, wall + 1, wall - m.w, wall + m.w]
            .into_iter()
            .filter_map(|n| (dist[n] >= 0).then_some(dist[n]))
            .min()
    };
    interior_walls(&m)
        .filter_map(|wall| Some(closest(&d_start, wall)? + 2 + closest(&d_end, wall)?))
        .chain((base >= 0).then_some(base))
        .min()
        .unwrap_or(-1)
        .to_string()
}

pub const SOLUTIONS: &[(&str, crate::Solution)] =
    &[("part1", part1), ("part2", part2), ("part2_naive", part2_naive)];
