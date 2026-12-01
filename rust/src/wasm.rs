//! Hand-written WebAssembly ABI — deliberately without wasm-bindgen, to show what it
//! does under the hood. WASM functions only take/return numbers, so strings travel
//! through the module's linear memory:
//!
//! 1. JS calls `alloc(len)` and writes UTF-8 bytes at the returned pointer.
//! 2. JS calls `solve(day, name_ptr, name_len, input_ptr, input_len)`.
//! 3. `solve` returns the output location packed into one u64: `(ptr << 32) | len`.
//! 4. JS reads the bytes, then frees every buffer with `dealloc(ptr, len)`.

/// Reserves `len` bytes inside WASM memory and hands ownership to the caller (JS).
#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let mut buf = Vec::<u8>::with_capacity(len);
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf); // don't free on return — JS owns it now
    ptr
}

/// Frees a buffer from `alloc(len)` or a result from `solve`.
///
/// # Safety
/// `ptr` must come from `alloc(len)` / `solve`, with exactly this `len`, freed once.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    drop(unsafe { Vec::from_raw_parts(ptr, 0, len) });
}

/// # Safety
/// Both pointer/length pairs must describe valid UTF-8 buffers in WASM memory.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn solve(
    day: u32,
    name_ptr: *const u8,
    name_len: usize,
    input_ptr: *const u8,
    input_len: usize,
) -> u64 {
    let text = |ptr, len| std::str::from_utf8(unsafe { std::slice::from_raw_parts(ptr, len) });
    let out = match (text(name_ptr, name_len), text(input_ptr, input_len)) {
        (Ok(name), Ok(input)) => crate::run(day, name, input)
            .unwrap_or_else(|| format!("ERROR: no solution '{name}' for day {day}")),
        _ => "ERROR: invalid UTF-8".to_string(),
    };
    // Box<[u8]> has capacity == len, so `dealloc(ptr, len)` frees it correctly.
    let bytes = out.into_bytes().into_boxed_slice();
    let len = bytes.len();
    let ptr = Box::into_raw(bytes) as *mut u8;
    ((ptr as u64) << 32) | len as u64
}
