// Builds rust/ for wasm32 and copies the module to site/src/generated/aoc.wasm.
// Pass --strict (CI) to fail instead of warn when the wasm32 target is missing.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
try {
  execFileSync(
    "cargo",
    ["build", "--release", "--lib", "--target", "wasm32-unknown-unknown", "--manifest-path", "rust/Cargo.toml"],
    { cwd: root, stdio: "inherit" },
  );
} catch (err) {
  if (process.argv.includes("--strict")) throw err;
  console.warn("⚠ Rust → WASM build failed; the site will run without Rust. (rustup target add wasm32-unknown-unknown)");
  process.exit(0);
}
mkdirSync(new URL("site/src/generated/", root), { recursive: true });
copyFileSync(
  new URL("rust/target/wasm32-unknown-unknown/release/aoc.wasm", root),
  new URL("site/src/generated/aoc.wasm", root),
);
console.log("✓ site/src/generated/aoc.wasm");
