import { createSession, runSession } from './ort';
import { getModelById, ModelInfo } from '../models/registry';
import { applyStyleEffect } from './style-effects';
import * as ort from 'onnxruntime-web';

export class ModelLoader {
	private sessions = new Map<string, ort.InferenceSession>();
	private loading = new Map<string, Promise<ort.InferenceSession>>();
	private useIdentityTransform = new Map<string, boolean>();

	async loadModel(styleId: string): Promise<ort.InferenceSession | null> {
		const model = getModelById(styleId);
		if (!model) {
			console.warn(`Model not found: ${styleId}`);
			return null;
		}

		// Return cached session if available
		if (this.sessions.has(styleId)) {
			return this.sessions.get(styleId)!;
		}

		// Return existing loading promise if in progress
		if (this.loading.has(styleId)) {
			return this.loading.get(styleId)!;
		}

		// Start loading
		const loadPromise = this.loadModelInternal(model);
		this.loading.set(styleId, loadPromise);

		try {
			const session = await loadPromise;
			this.sessions.set(styleId, session);
			this.loading.delete(styleId);
			return session;
		} catch (error) {
			this.loading.delete(styleId);
			console.warn(`Failed to load model ${styleId}, using style effects:`, error);
			// Mark this model to use style effects
			this.useIdentityTransform.set(styleId, true);
			return null;
		}
	}

	private async loadModelInternal(model: ModelInfo): Promise<ort.InferenceSession> {
		try {
			// Try to load the actual model
			return await createSession(model.path);
		} catch (error) {
			// If model loading fails, we'll use style effects in runInference
			throw new Error('Model not found, will use style effects');
		}
	}

	async runInference(
		styleId: string, 
		inputTensor: ort.Tensor,
		strength: number = 1.0
	): Promise<ort.Tensor | null> {
		const model = getModelById(styleId);
		if (!model) return null;

		// Check if we should use style effects
		if (this.useIdentityTransform.get(styleId)) {
			console.log(`Using style effects for ${styleId} (placeholder model)`);
			// Apply style effects to the input tensor
			const inputData = inputTensor.data as Float32Array;
			const [batch, channels, height, width] = inputTensor.dims;
			const pixels = height * width;
			
			// Apply style effect
			const styledData = applyStyleEffect(inputData, width, height, styleId, strength);
			
			// Create new tensor with styled data
			return new ort.Tensor('float32', styledData, [batch, channels, height, width]);
		}

		const session = await this.loadModel(styleId);
		if (!session) {
			// Fallback to style effects
			console.log(`Falling back to style effects for ${styleId}`);
			const inputData = inputTensor.data as Float32Array;
			const [batch, channels, height, width] = inputTensor.dims;
			const styledData = applyStyleEffect(inputData, width, height, styleId, strength);
			return new ort.Tensor('float32', styledData, [batch, channels, height, width]);
		}

		try {
			const feeds: Record<string, ort.Tensor> = { [model.input.name]: inputTensor } as any;
			const results = await runSession(session, feeds);
			return results[model.output.name];
		} catch (error) {
			console.warn(`Inference failed for ${styleId}, using style effects:`, error);
			// Fallback to style effects
			const inputData = inputTensor.data as Float32Array;
			const [batch, channels, height, width] = inputTensor.dims;
			const styledData = applyStyleEffect(inputData, width, height, styleId, strength);
			return new ort.Tensor('float32', styledData, [batch, channels, height, width]);
		}
	}

	dispose() {
		this.sessions.forEach(session => {
			try {
				session.release();
			} catch (e) {
				// Ignore errors during cleanup
			}
		});
		this.sessions.clear();
		this.loading.clear();
		this.useIdentityTransform.clear();
	}
} 