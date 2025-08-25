import * as ort from 'onnxruntime-web';

export type InferenceSession = ort.InferenceSession;

export async function initOrtWebGpu(): Promise<void> {
	// Enable WebGPU EP
	(ort.env as any).webgpu = (ort.env as any).webgpu ?? {};
	ort.env.wasm.numThreads = 1; // fallback tuning
}

export async function createSession(modelUrl: string): Promise<InferenceSession> {
	await initOrtWebGpu();
	const providers: ort.InferenceSession.SessionOptions['executionProviders'] = [
		{ name: 'webgpu' },
		{ name: 'wasm' }
	];
	return await ort.InferenceSession.create(modelUrl, { executionProviders: providers });
}

export async function runSession(
	session: InferenceSession,
	feeds: Record<string, ort.Tensor>
): Promise<Record<string, ort.Tensor>> {
	return await session.run(feeds);
}

