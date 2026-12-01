//! All solutions must reproduce the expected answers in samples/dayXX.json.

use std::fs;

#[test]
fn samples() {
    let dir = concat!(env!("CARGO_MANIFEST_DIR"), "/../samples");
    for entry in fs::read_dir(dir).unwrap() {
        let path = entry.unwrap().path();
        let stem = path.file_stem().unwrap().to_str().unwrap().to_owned();
        if path.extension().is_none_or(|e| e != "json") {
            continue;
        }
        let day: u32 = stem[3..].parse().unwrap();
        let expected = fs::read_to_string(&path).unwrap();
        let text = fs::read_to_string(path.with_extension("txt")).unwrap();
        for (name, solve) in aoc::days::solutions(day).unwrap_or(&[]) {
            let part = name.split('_').next().unwrap();
            // Tiny JSON lookup without serde: find `"part1": "value"`.
            let key = format!("\"{part}\": \"");
            let start = expected.find(&key).unwrap_or_else(|| panic!("{stem}: no {part}")) + key.len();
            let want = &expected[start..start + expected[start..].find('"').unwrap()];
            assert_eq!(solve(&text), want, "{stem} {name}");
        }
    }
}
