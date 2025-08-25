import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ModelLoader } from '../inference/model-loader';
import { initWasm } from '../wasm/index';
import { getModelById } from '../models/registry';
import * as ort from 'onnxruntime-web';

interface WebcamModeProps {
	selectedStyle: string;
	strength: number;
	onClose: () => void;
}

export const WebcamMode: React.FC<WebcamModeProps> = ({ selectedStyle, strength, onClose }) => {
	const videoRef = useRef<HTMLVideoElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [isStreaming, setIsStreaming] = useState(false);
	const [fps, setFps] = useState(0);
	const [isLoading, setIsLoading] = useState(false);
	const streamRef = useRef<MediaStream | null>(null);
	const modelLoaderRef = useRef<ModelLoader | null>(null);
	const wasmRef = useRef<any>(null);
	const frameCountRef = useRef(0);
	const lastTimeRef = useRef(0);

	const startWebcam = useCallback(async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ 
				video: { 
					width: 640, 
					height: 480,
					facingMode: 'user'
				} 
			});
			
			if (videoRef.current) {
				videoRef.current.srcObject = stream;
				streamRef.current = stream;
				setIsStreaming(true);
			}
		} catch (error) {
			console.error('Failed to start webcam:', error);
			alert('Failed to access webcam. Please check permissions.');
		}
	}, []);

	const stopWebcam = useCallback(() => {
		if (streamRef.current) {
			streamRef.current.getTracks().forEach(track => track.stop());
			streamRef.current = null;
		}
		if (videoRef.current) {
			videoRef.current.srcObject = null;
		}
		setIsStreaming(false);
	}, []);

	const processFrame = useCallback(async () => {
		if (!isStreaming || !videoRef.current || !canvasRef.current || !modelLoaderRef.current || !wasmRef.current) {
			return;
		}

		const video = videoRef.current;
		const canvas = canvasRef.current;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		// Draw video frame to canvas
		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;
		ctx.drawImage(video, 0, 0);

		// Get image data
		const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
		
		// Resize to model input size
		const model = getModelById(selectedStyle);
		if (!model) return;
		
		const side = model.recommendedResolution;
		const tempCanvas = document.createElement('canvas');
		tempCanvas.width = side;
		tempCanvas.height = side;
		const tempCtx = tempCanvas.getContext('2d');
		if (!tempCtx) return;

		// Letterbox the image
		const scale = Math.min(side / canvas.width, side / canvas.height);
		const w = Math.round(canvas.width * scale);
		const h = Math.round(canvas.height * scale);
		const dx = Math.floor((side - w) / 2);
		const dy = Math.floor((side - h) / 2);
		
		tempCtx.fillStyle = 'black';
		tempCtx.fillRect(0, 0, side, side);
		tempCtx.drawImage(canvas, dx, dy, w, h);

		const resizedData = tempCtx.getImageData(0, 0, side, side);

		// Convert to tensor
		const chw = wasmRef.current.rgba_to_chw(
			new Uint8Array(resizedData.data.buffer.slice(0)), 
			side, 
			side
		);
		const input = new ort.Tensor('float32', chw, [1, 3, side, side]);

		// Run inference
		try {
			const outputTensor = await modelLoaderRef.current.runInference(selectedStyle, input, strength);
			if (outputTensor) {
				const outCHW = outputTensor.data as Float32Array;
				const outRGBA = wasmRef.current.chw_to_rgba(outCHW, side, side);

				// Create output canvas
				const outCanvas = document.createElement('canvas');
				outCanvas.width = canvas.width;
				outCanvas.height = canvas.height;
				const outCtx = outCanvas.getContext('2d');
				if (!outCtx) return;

				// Draw stylized result
				const tempOutCanvas = document.createElement('canvas');
				tempOutCanvas.width = side;
				tempOutCanvas.height = side;
				const tempOutCtx = tempOutCanvas.getContext('2d');
				if (!tempOutCtx) return;

				const tmpImgData = new ImageData(new Uint8ClampedArray(outRGBA.buffer), side, side);
				tempOutCtx.putImageData(tmpImgData, 0, 0);
				outCtx.drawImage(tempOutCanvas, 0, 0, canvas.width, canvas.height);

				// Blend with original
				const blended = wasmRef.current.blend_rgba(
					new Uint8Array(imageData.data.buffer.slice(0)),
					new Uint8Array(outCtx.getImageData(0, 0, canvas.width, canvas.height).data.buffer.slice(0)),
					strength
				);

				// Display result
				const finalImgData = new ImageData(new Uint8ClampedArray(blended.buffer), canvas.width, canvas.height);
				ctx.putImageData(finalImgData, 0, 0);
			}
		} catch (error) {
			console.warn('Inference failed:', error);
		}

		// Update FPS
		frameCountRef.current++;
		const now = performance.now();
		if (now - lastTimeRef.current >= 1000) {
			setFps(frameCountRef.current);
			frameCountRef.current = 0;
			lastTimeRef.current = now;
		}

		// Schedule next frame
		if (isStreaming) {
			requestAnimationFrame(processFrame);
		}
	}, [isStreaming, selectedStyle, strength]);

	useEffect(() => {
		const init = async () => {
			setIsLoading(true);
			try {
				modelLoaderRef.current = new ModelLoader();
				wasmRef.current = await initWasm();
			} catch (error) {
				console.error('Failed to initialize:', error);
			} finally {
				setIsLoading(false);
			}
		};

		init();

		return () => {
			stopWebcam();
			if (modelLoaderRef.current) {
				modelLoaderRef.current.dispose();
			}
		};
	}, [stopWebcam]);

	useEffect(() => {
		if (isStreaming && !isLoading) {
			requestAnimationFrame(processFrame);
		}
	}, [isStreaming, isLoading, processFrame]);

	return (
		<div style={{
			position: 'fixed',
			top: 0,
			left: 0,
			right: 0,
			bottom: 0,
			background: 'rgba(0,0,0,0.9)',
			display: 'flex',
			flexDirection: 'column',
			alignItems: 'center',
			justifyContent: 'center',
			zIndex: 1000,
			padding: 20
		}}>
			<div style={{
				background: '#1a1a1a',
				borderRadius: 12,
				padding: 20,
				maxWidth: '90vw',
				maxHeight: '90vh',
				display: 'flex',
				flexDirection: 'column',
				gap: 16
			}}>
				<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
					<h2 style={{ margin: 0, color: '#eaeaea' }}>Live Style Transfer</h2>
					<button 
						onClick={onClose}
						style={{
							background: 'none',
							border: 'none',
							color: '#eaeaea',
							fontSize: 24,
							cursor: 'pointer',
							padding: 4
						}}
					>
						×
					</button>
				</div>

				<div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
					<video
						ref={videoRef}
						autoPlay
						playsInline
						muted
						style={{
							display: isStreaming ? 'block' : 'none',
							maxWidth: '100%',
							maxHeight: '60vh',
							borderRadius: 8
						}}
					/>
					<canvas
						ref={canvasRef}
						style={{
							display: isStreaming ? 'block' : 'none',
							maxWidth: '100%',
							maxHeight: '60vh',
							borderRadius: 8
						}}
					/>
					{!isStreaming && (
						<div style={{
							width: 640,
							height: 480,
							background: '#333',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							borderRadius: 8,
							color: '#eaeaea'
						}}>
							{isLoading ? 'Initializing...' : 'Click Start to begin'}
						</div>
					)}
				</div>

				<div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center' }}>
					{!isStreaming ? (
						<button
							onClick={startWebcam}
							disabled={isLoading}
							style={{
								background: '#4CAF50',
								color: 'white',
								border: 'none',
								padding: '12px 24px',
								borderRadius: 6,
								cursor: 'pointer',
								fontSize: 16
							}}
						>
							{isLoading ? 'Loading...' : 'Start Webcam'}
						</button>
					) : (
						<button
							onClick={stopWebcam}
							style={{
								background: '#f44336',
								color: 'white',
								border: 'none',
								padding: '12px 24px',
								borderRadius: 6,
								cursor: 'pointer',
								fontSize: 16
							}}
						>
							Stop Webcam
						</button>
					)}
					
					{isStreaming && (
						<div style={{ color: '#eaeaea', fontSize: 14 }}>
							FPS: {fps}
						</div>
					)}
				</div>

				<div style={{ color: '#aaa', fontSize: 12, textAlign: 'center' }}>
					Style: {getModelById(selectedStyle)?.name || selectedStyle} | Strength: {Math.round(strength * 100)}%
				</div>
			</div>
		</div>
	);
}; 