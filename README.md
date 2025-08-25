# 🎨 Image Style Transfer

A modern web application that performs neural style transfer entirely in your browser using Rust + WebAssembly and WebGPU acceleration. Upload photos, choose from multiple artistic styles, and instantly receive stylized images with no server required.

## ✨ Features

- **🖼️ Image Upload & Processing** - Drag and drop or select images for stylization
- **🎭 Multiple Styles** - Van Gogh, Picasso, Cyberpunk, and more
- **🎚️ Style Strength Control** - Blend original and stylized images (0-100%)
- **📹 Live Webcam Mode** - Real-time style transfer with your camera
- **💾 Download Results** - Save stylized images as PNG files
- **📱 PWA Support** - Install as a desktop app with offline capabilities
- **⚡ WebGPU Acceleration** - Hardware-accelerated inference using ONNX Runtime
- **🔒 Privacy First** - Everything runs locally in your browser

## 🛠️ Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: Rust + WebAssembly (wasm-bindgen)
- **AI Inference**: ONNX Runtime Web with WebGPU
- **Styling**: Modern CSS with glassmorphism effects
- **PWA**: Service Worker for offline caching

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Rust toolchain (install via [rustup](https://rustup.rs/))
- wasm-pack: `cargo install wasm-pack`

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd images-style-transfer
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the Rust WASM module**
   ```bash
   npm run wasm:build
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:5173`

### Production Build

```bash
npm run build
npm run preview
```

## 📁 Project Structure

```
images-style-transfer/
├── crates/wasm/              # Rust WASM crate
│   ├── src/lib.rs           # Image processing functions
│   └── Cargo.toml           # Rust dependencies
├── src/
│   ├── ui/                  # React components
│   │   ├── App.tsx          # Main application
│   │   └── WebcamMode.tsx   # Live webcam component
│   ├── inference/           # AI inference logic
│   │   ├── ort.ts           # ONNX Runtime setup
│   │   └── model-loader.ts  # Model loading & caching
│   ├── models/              # Model registry
│   │   └── registry.ts      # Style model definitions
│   └── wasm/                # WASM bindings
│       └── index.ts         # TypeScript WASM interface
├── public/
│   └── models/              # ONNX model files
├── pkg/                     # Compiled WASM (generated)
└── dist/                    # Production build (generated)
```

## 🎨 Available Styles

| Style | Description | Model Size | Input Size |
|-------|-------------|------------|------------|
| 🎨 Van Gogh | Post-impressionist brushstrokes | ~3.2MB | 256×256 |
| 🎭 Picasso | Cubist geometric abstraction | ~3.5MB | 256×256 |
| 🤖 Cyberpunk | Futuristic neon aesthetic | ~3.1MB | 256×256 |

## 🔧 Configuration

### Adding New Styles

1. **Add model metadata** in `src/models/registry.ts`:
   ```typescript
   {
     id: 'newstyle',
     name: 'New Style',
     sizeMB: 3.0,
     path: '/models/newstyle.onnx',
     input: { name: 'input', shape: [1, 3, 256, 256] },
     output: { name: 'output', shape: [1, 3, 256, 256] },
     recommendedResolution: 512
   }
   ```

2. **Place ONNX model** in `public/models/newstyle.onnx`

3. **Update UI** in `src/ui/App.tsx`:
   ```typescript
   type StyleId = 'vangogh' | 'picasso' | 'cyberpunk' | 'newstyle';
   ```

### PWA Configuration

Edit `vite.config.ts` to customize:
- App name and description
- Icons and theme colors
- Cache strategies
- Offline behavior

## 🚀 Performance Tips

- **Model Caching**: Models are cached in IndexedDB for faster subsequent loads
- **WebGPU Fallback**: Automatically falls back to WASM if WebGPU unavailable
- **Image Optimization**: Automatic resizing and letterboxing for model input
- **Memory Management**: Proper cleanup of WASM instances and GPU resources

## 🔍 Troubleshooting

### WASM Build Issues

**Windows MSVC Error**: Install Visual Studio Build Tools with C++ components
```bash
winget install -e --id Microsoft.VisualStudio.2022.BuildTools --source winget --override "--add Microsoft.VisualStudio.Workload.VCTools --quiet --norestart"
```

**Alternative**: Use GNU toolchain
```bash
rustup toolchain install stable-gnu
rustup default stable-gnu
npm run wasm:build
```

### WebGPU Not Available

The app automatically falls back to WASM execution if WebGPU is unavailable. Check browser compatibility at [webgpu.io](https://webgpu.io).

### Model Loading Errors

- Ensure ONNX models are in `public/models/`
- Check model file integrity
- Verify input/output tensor names match registry

## 📱 Browser Support

- **Chrome/Edge**: Full WebGPU support
- **Firefox**: WASM fallback (WebGPU in development)
- **Safari**: WASM fallback (WebGPU in development)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- ONNX Runtime team for WebGPU support
- Rust WASM community for excellent tooling
- WebGPU working group for the specification

---

**Built with ❤️ using Rust, WebAssembly, and WebGPU** 