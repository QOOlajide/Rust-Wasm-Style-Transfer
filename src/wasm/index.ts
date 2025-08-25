// Dynamically import the wasm module built by wasm-pack or wasm-bindgen
export type WasmExports = {
	rgba_to_chw: (data: Uint8Array, w: number, h: number) => Float32Array;
	chw_to_rgba: (data: Float32Array, w: number, h: number) => Uint8Array;
	blend_rgba: (a: Uint8Array, b: Uint8Array, alpha: number) => Uint8Array;
};

let wasm: WasmExports | null = null;

export async function initWasm(): Promise<WasmExports> {
	if (wasm) return wasm;
	// Placeholder: this path will be replaced once we integrate bundling
	const mod = await import('../../pkg/style_wasm.js');
	await (mod as any).default();
	wasm = mod as unknown as WasmExports;
	return wasm;
}

