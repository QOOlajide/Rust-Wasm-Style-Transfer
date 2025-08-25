import React, { useMemo, useRef, useState, useEffect } from 'react';
import { ModelLoader } from '../inference/model-loader';
import { getModelById } from '../models/registry';
import { initWasm } from '../wasm/index';
import { WebcamMode } from './WebcamMode';
import * as ort from 'onnxruntime-web';

type StyleId = 'vangogh' | 'picasso' | 'cyberpunk';

export const App: React.FC = () => {
	const [selectedStyle, setSelectedStyle] = useState<StyleId>('vangogh');
	const [strength, setStrength] = useState<number>(0.8);
	const [originalUrl, setOriginalUrl] = useState<string | null>(null);
	const [stylizedUrl, setStylizedUrl] = useState<string | null>(null);
	const [isProcessing, setIsProcessing] = useState(false);
	const [showWebcam, setShowWebcam] = useState(false);
	const [modelLoader, setModelLoader] = useState<ModelLoader | null>(null);
	const [wasm, setWasm] = useState<any>(null);
	const [isInitialized, setIsInitialized] = useState(false);
	const fileInputRef = useRef<HTMLInputElement | null>(null);

	const canDownload = useMemo(() => Boolean(stylizedUrl), [stylizedUrl]);
	const canStylize = useMemo(() => Boolean(originalUrl && isInitialized), [originalUrl, isInitialized]);

	// Initialize WASM and model loader
	useEffect(() => {
		const init = async () => {
			try {
				const wasmInstance = await initWasm();
				const loader = new ModelLoader();
				setWasm(wasmInstance);
				setModelLoader(loader);
				setIsInitialized(true);
			} catch (error) {
				console.error('Failed to initialize:', error);
			}
		};

		init();

		return () => {
			if (modelLoader) {
				modelLoader.dispose();
			}
		};
	}, []);

	function onSelectFile(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		if (!file) return;
		
		// Validate file type
		if (!file.type.startsWith('image/')) {
			alert('Please select an image file.');
			return;
		}

		const url = URL.createObjectURL(file);
		setOriginalUrl(url);
		setStylizedUrl(null);
	}

	function onReset() {
		setOriginalUrl(null);
		setStylizedUrl(null);
		setStrength(0.8);
		if (fileInputRef.current) fileInputRef.current.value = '';
	}

	async function onRun() {
		if (!originalUrl || !modelLoader || !wasm || !isInitialized) return;
		
		setIsProcessing(true);
		try {
			const img = new Image();
			img.crossOrigin = 'anonymous';
			img.src = originalUrl;
			await img.decode();
			
			const model = getModelById(selectedStyle);
			if (!model) {
				throw new Error('Model not found');
			}

			const side = model.recommendedResolution;
			const off = document.createElement('canvas');
			off.width = side;
			off.height = side;
			const ctx = off.getContext('2d');
			if (!ctx) {
				throw new Error('Failed to create canvas context');
			}

			// Letterbox fit
			const scale = Math.min(side / img.width, side / img.height);
			const w = Math.round(img.width * scale);
			const h = Math.round(img.height * scale);
			const dx = Math.floor((side - w) / 2);
			const dy = Math.floor((side - h) / 2);
			
			ctx.fillStyle = 'black';
			ctx.fillRect(0, 0, side, side);
			ctx.drawImage(img, dx, dy, w, h);
			
			const inputImage = ctx.getImageData(0, 0, side, side);

			// Convert to tensor
			const chw = wasm.rgba_to_chw(new Uint8Array(inputImage.data.buffer.slice(0)), side, side);
			const input = new ort.Tensor('float32', chw, [1, 3, side, side]);

			// Run inference
			const outputTensor = await modelLoader.runInference(selectedStyle, input, strength);
			if (!outputTensor) {
				// Fallback to original if inference fails
				setStylizedUrl(originalUrl);
				return;
			}

			const outCHW = outputTensor.data as Float32Array;
			const outRGBA = wasm.chw_to_rgba(outCHW, side, side);

			// Create output canvas
			const stylizedCanvas = document.createElement('canvas');
			stylizedCanvas.width = img.width;
			stylizedCanvas.height = img.height;
			const sctx = stylizedCanvas.getContext('2d');
			if (!sctx) {
				throw new Error('Failed to create output canvas context');
			}

			// Draw stylized result
			const temp = document.createElement('canvas');
			temp.width = side;
			temp.height = side;
			const tctx = temp.getContext('2d');
			if (!tctx) {
				throw new Error('Failed to create temp canvas context');
			}

			const tmpImgData = new ImageData(new Uint8ClampedArray(outRGBA.buffer), side, side);
			tctx.putImageData(tmpImgData, 0, 0);
			sctx.drawImage(temp, 0, 0, img.width, img.height);

			// Blend with original
			const origCanvas = document.createElement('canvas');
			origCanvas.width = img.width;
			origCanvas.height = img.height;
			const octx = origCanvas.getContext('2d');
			if (!octx) {
				throw new Error('Failed to create original canvas context');
			}

			octx.drawImage(img, 0, 0);
			const origData = octx.getImageData(0, 0, img.width, img.height);
			const stylData = sctx.getImageData(0, 0, img.width, img.height);
			
			const blended = wasm.blend_rgba(
				new Uint8Array(origData.data.buffer.slice(0)),
				new Uint8Array(stylData.data.buffer.slice(0)),
				strength
			);

			const outImageData = new ImageData(new Uint8ClampedArray(blended.buffer), img.width, img.height);
			sctx.putImageData(outImageData, 0, 0);
			
			const url = stylizedCanvas.toDataURL('image/png');
			setStylizedUrl(url);
		} catch (error) {
			console.error('Stylization failed:', error);
			alert('Stylization failed. Please try again or check if models are available.');
			setStylizedUrl(originalUrl); // Fallback to original
		} finally {
			setIsProcessing(false);
		}
	}

	function onDownload() {
		if (!stylizedUrl) return;
		const link = document.createElement('a');
		link.href = stylizedUrl;
		link.download = `stylized-${selectedStyle}-${Math.round(strength * 100)}.png`;
		link.click();
	}

	return (
		<div style={{
			display: 'flex',
			flexDirection: 'column',
			gap: 20,
			padding: 24,
			fontFamily: 'Inter, system-ui, sans-serif',
			color: '#eaeaea',
			background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 100%)',
			minHeight: '100vh'
		}}>
			{showWebcam && (
				<WebcamMode
					selectedStyle={selectedStyle}
					strength={strength}
					onClose={() => setShowWebcam(false)}
				/>
			)}

			<header style={{ textAlign: 'center', marginBottom: 20 }}>
				<h1 style={{ 
					margin: 0, 
					fontSize: '2.5rem',
					background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
					backgroundClip: 'text',
					WebkitBackgroundClip: 'text',
					WebkitTextFillColor: 'transparent',
					fontWeight: 'bold'
				}}>
					🎨 Image Style Transfer
				</h1>
				<p style={{ margin: '8px 0 0 0', color: '#aaa', fontSize: '1.1rem' }}>
					WebGPU-powered neural style transfer in your browser
				</p>
			</header>

			<div style={{
				background: 'rgba(255,255,255,0.05)',
				borderRadius: 16,
				padding: 24,
				backdropFilter: 'blur(10px)',
				border: '1px solid rgba(255,255,255,0.1)'
			}}>
				<div style={{ 
					display: 'flex', 
					gap: 16, 
					alignItems: 'center', 
					flexWrap: 'wrap',
					marginBottom: 20
				}}>
					<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
						<label style={{ fontSize: '0.9rem', color: '#ccc' }}>Upload Image</label>
						<input 
							ref={fileInputRef}
							type="file" 
							accept="image/*" 
							onChange={onSelectFile}
							style={{
								padding: '8px 12px',
								borderRadius: 8,
								border: '1px solid rgba(255,255,255,0.2)',
								background: 'rgba(255,255,255,0.05)',
								color: '#eaeaea',
								fontSize: '0.9rem'
							}}
						/>
					</div>

					<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
						<label style={{ fontSize: '0.9rem', color: '#ccc' }}>Style</label>
						<select 
							value={selectedStyle} 
							onChange={e => setSelectedStyle(e.target.value as StyleId)}
							style={{
								padding: '8px 12px',
								borderRadius: 8,
								border: '1px solid rgba(255,255,255,0.2)',
								background: 'rgba(255,255,255,0.05)',
								color: '#eaeaea',
								fontSize: '0.9rem',
								minWidth: 120
							}}
						>
							<option value="vangogh">🎨 Van Gogh</option>
							<option value="picasso">🎭 Picasso</option>
							<option value="cyberpunk">🤖 Cyberpunk</option>
						</select>
					</div>

					<div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 200 }}>
						<label style={{ fontSize: '0.9rem', color: '#ccc' }}>
							Style Strength: {Math.round(strength * 100)}%
						</label>
						<input 
							type="range" 
							min={0} 
							max={1} 
							step={0.01} 
							value={strength} 
							onChange={e => setStrength(parseFloat(e.target.value))}
							style={{
								width: '100%',
								height: 6,
								borderRadius: 3,
								background: 'rgba(255,255,255,0.1)',
								outline: 'none',
								WebkitAppearance: 'none'
							}}
						/>
					</div>

					<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
						<button 
							onClick={onRun} 
							disabled={!canStylize || isProcessing}
							style={{
								background: canStylize ? 'linear-gradient(45deg, #667eea, #764ba2)' : '#444',
								color: 'white',
								border: 'none',
								padding: '12px 24px',
								borderRadius: 8,
								cursor: canStylize ? 'pointer' : 'not-allowed',
								fontSize: '0.9rem',
								fontWeight: 'bold',
								opacity: canStylize ? 1 : 0.6
							}}
						>
							{isProcessing ? '🔄 Processing...' : '✨ Stylize'}
						</button>

						<button 
							onClick={() => setShowWebcam(true)}
							disabled={!isInitialized}
							style={{
								background: isInitialized ? 'linear-gradient(45deg, #4CAF50, #45a049)' : '#444',
								color: 'white',
								border: 'none',
								padding: '12px 24px',
								borderRadius: 8,
								cursor: isInitialized ? 'pointer' : 'not-allowed',
								fontSize: '0.9rem',
								fontWeight: 'bold',
								opacity: isInitialized ? 1 : 0.6
							}}
						>
							📹 Webcam
						</button>

						<button 
							onClick={onDownload} 
							disabled={!canDownload}
							style={{
								background: canDownload ? 'linear-gradient(45deg, #ff6b6b, #ee5a52)' : '#444',
								color: 'white',
								border: 'none',
								padding: '12px 24px',
								borderRadius: 8,
								cursor: canDownload ? 'pointer' : 'not-allowed',
								fontSize: '0.9rem',
								fontWeight: 'bold',
								opacity: canDownload ? 1 : 0.6
							}}
						>
							💾 Download
						</button>

						<button 
							onClick={onReset}
							style={{
								background: 'rgba(255,255,255,0.1)',
								color: '#eaeaea',
								border: '1px solid rgba(255,255,255,0.2)',
								padding: '12px 24px',
								borderRadius: 8,
								cursor: 'pointer',
								fontSize: '0.9rem'
							}}
						>
							🔄 Reset
						</button>
					</div>
				</div>

				<div style={{ 
					display: 'grid', 
					gridTemplateColumns: '1fr 1fr', 
					gap: 24,
					minHeight: 400
				}}>
					<div style={{
						background: 'rgba(0,0,0,0.3)',
						borderRadius: 12,
						padding: 16,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'center'
					}}>
						<h3 style={{ margin: '0 0 16px 0', color: '#eaeaea' }}>Original</h3>
						{originalUrl ? (
							<img 
								src={originalUrl} 
								style={{ 
									maxWidth: '100%', 
									maxHeight: 350,
									borderRadius: 8,
									boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
								}} 
								alt="Original"
							/>
						) : (
							<div style={{ 
								opacity: 0.7, 
								textAlign: 'center',
								color: '#aaa',
								fontSize: '1.1rem'
							}}>
								📁 No image selected
							</div>
						)}
					</div>

					<div style={{
						background: 'rgba(0,0,0,0.3)',
						borderRadius: 12,
						padding: 16,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'center'
					}}>
						<h3 style={{ margin: '0 0 16px 0', color: '#eaeaea' }}>Stylized</h3>
						{stylizedUrl ? (
							<img 
								src={stylizedUrl} 
								style={{ 
									maxWidth: '100%', 
									maxHeight: 350,
									borderRadius: 8,
									boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
								}} 
								alt="Stylized"
							/>
						) : (
							<div style={{ 
								opacity: 0.7, 
								textAlign: 'center',
								color: '#aaa',
								fontSize: '1.1rem'
							}}>
								{isProcessing ? '🔄 Processing...' : '✨ Run stylization to see result'}
							</div>
						)}
					</div>
				</div>

				{!isInitialized && (
					<div style={{
						background: 'rgba(255,193,7,0.1)',
						border: '1px solid rgba(255,193,7,0.3)',
						borderRadius: 8,
						padding: 12,
						marginTop: 16,
						textAlign: 'center',
						color: '#ffc107'
					}}>
						🔄 Initializing WebGPU and models...
					</div>
				)}
			</div>

			<footer style={{ 
				textAlign: 'center', 
				marginTop: 'auto',
				padding: 20,
				color: '#aaa',
				fontSize: '0.9rem'
			}}>
				<p>Built with Rust + WebAssembly + WebGPU • Runs entirely in your browser</p>
			</footer>
		</div>
	);
};

