# 🎨 Adding Real Style Transfer Models

This guide explains how to add real ONNX style transfer models to your app for actual neural style transfer effects.

## 🚀 Current Status

The app now includes **style effects** that simulate style transfer using image processing techniques. You should see:
- **Van Gogh**: Enhanced colors, saturation, and warm tones
- **Picasso**: High contrast, geometric patterns, color separation  
- **Cyberpunk**: Neon colors, cyan/magenta tints, digital artifacts

## 📥 Getting Real ONNX Models

### Option 1: Pre-trained Models (Recommended)

1. **Hugging Face Hub**: Search for "style transfer ONNX" models
   - Example: `https://huggingface.co/models?search=style+transfer+onnx`

2. **ONNX Model Zoo**: Official Microsoft repository
   - Visit: `https://github.com/onnx/models`
   - Look for style transfer or image generation models

3. **Community Models**: 
   - GitHub repositories with pre-trained style transfer models
   - Research papers with model weights

### Option 2: Convert Existing Models

If you have PyTorch/TensorFlow models:

```python
# PyTorch to ONNX
import torch
import torch.onnx

model = YourStyleTransferModel()
dummy_input = torch.randn(1, 3, 256, 256)
torch.onnx.export(model, dummy_input, "style_model.onnx")

# TensorFlow to ONNX
import tensorflow as tf
import tf2onnx

model = tf.keras.models.load_model("style_model.h5")
onnx_model, _ = tf2onnx.convert.from_keras(model)
with open("style_model.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())
```

## 🔧 Model Requirements

Your ONNX model should have:

### Input Format
- **Shape**: `[1, 3, 256, 256]` (batch, channels, height, width)
- **Type**: `float32`
- **Range**: `[0.0, 1.0]` (normalized RGB values)
- **Layout**: NCHW (batch, channel, height, width)

### Output Format
- **Shape**: `[1, 3, 256, 256]` (same as input)
- **Type**: `float32`
- **Range**: `[0.0, 1.0]` (normalized RGB values)

### Model Size
- **Target**: < 10MB for web deployment
- **Optimized**: Use ONNX optimization tools
- **Quantized**: Consider INT8 quantization for smaller size

## 📁 Adding Models to Your App

### Step 1: Place Model Files

```bash
# Copy your ONNX models to the models directory
cp your_van_gogh_model.onnx public/models/vangogh.onnx
cp your_picasso_model.onnx public/models/picasso.onnx
cp your_cyberpunk_model.onnx public/models/cyberpunk.onnx
```

### Step 2: Update Model Registry

Edit `src/models/registry.ts` to match your model specifications:

```typescript
export const MODELS: ModelInfo[] = [
  {
    id: 'vangogh',
    name: 'Van Gogh',
    sizeMB: 8.5, // Update with actual size
    path: '/models/vangogh.onnx',
    input: { name: 'input', shape: [1, 3, 256, 256] }, // Verify input name
    output: { name: 'output', shape: [1, 3, 256, 256] }, // Verify output name
    recommendedResolution: 512
  },
  // ... other models
];
```

### Step 3: Verify Model Compatibility

Use ONNX tools to inspect your model:

```bash
# Install ONNX tools
pip install onnx onnxruntime

# Check model info
python -c "
import onnx
model = onnx.load('public/models/vangogh.onnx')
print('Inputs:', [input.name for input in model.graph.input])
print('Outputs:', [output.name for output in model.graph.output])
print('Opsets:', [op.domain for op in model.opset_import])
"
```

## 🎯 Popular Style Transfer Models

### 1. Fast Neural Style Transfer
- **Paper**: "Perceptual Losses for Real-Time Style Transfer"
- **GitHub**: Various implementations available
- **Size**: ~1-5MB typically

### 2. AdaIN Style Transfer
- **Paper**: "Arbitrary Style Transfer in Real-time with Adaptive Instance Normalization"
- **Features**: Real-time, arbitrary styles
- **Size**: ~10-20MB

### 3. Meta-Style Transfer
- **Paper**: "Meta-Style Transfer: Meta-Learning for Style Transfer"
- **Features**: Few-shot style learning
- **Size**: ~5-15MB

## 🔧 Model Optimization

### ONNX Optimization

```bash
# Install ONNX optimizer
pip install onnxoptimizer

# Optimize model
python -c "
import onnx
import onnxoptimizer
model = onnx.load('model.onnx')
optimized_model = onnxoptimizer.optimize(model)
onnx.save(optimized_model, 'model_optimized.onnx')
"
```

### Quantization

```python
# Quantize to INT8 (smaller size, faster inference)
import onnxruntime as ort
from onnxruntime.quantization import quantize_dynamic

quantize_dynamic(
    model_input="model.onnx",
    model_output="model_int8.onnx",
    weight_type=ort.quantization.QuantType.QInt8
)
```

## 🧪 Testing Your Models

### 1. Local Testing

```bash
# Start dev server
npm run dev

# Upload an image and test each style
# Check browser console for any errors
```

### 2. Model Validation

```python
# Test model with sample input
import onnxruntime as ort
import numpy as np

session = ort.InferenceSession("model.onnx")
input_name = session.get_inputs()[0].name
output_name = session.get_outputs()[0].name

# Create test input
test_input = np.random.rand(1, 3, 256, 256).astype(np.float32)
output = session.run([output_name], {input_name: test_input})[0]

print(f"Input shape: {test_input.shape}")
print(f"Output shape: {output.shape}")
print(f"Output range: [{output.min():.3f}, {output.max():.3f}]")
```

## 🚨 Troubleshooting

### Common Issues

1. **Model Loading Fails**
   - Check file path and permissions
   - Verify ONNX file integrity
   - Ensure model is compatible with ONNX Runtime Web

2. **Input/Output Mismatch**
   - Verify tensor names in registry match model
   - Check tensor shapes and data types
   - Ensure NCHW layout

3. **Performance Issues**
   - Optimize model size (< 10MB)
   - Use WebGPU execution provider
   - Consider model quantization

4. **Memory Errors**
   - Reduce input resolution
   - Use smaller batch sizes
   - Implement proper cleanup

### Debug Tips

```javascript
// Add to your browser console to debug model loading
const modelLoader = new ModelLoader();
modelLoader.loadModel('vangogh').then(session => {
  console.log('Model loaded successfully:', session);
}).catch(error => {
  console.error('Model loading failed:', error);
});
```

## 📚 Resources

- [ONNX Runtime Web Documentation](https://onnxruntime.ai/docs/get-started/web/)
- [ONNX Model Zoo](https://github.com/onnx/models)
- [WebGPU Documentation](https://webgpu.io/)
- [Style Transfer Papers](https://paperswithcode.com/task/style-transfer)

## 🎉 Next Steps

1. **Find suitable models** from the resources above
2. **Convert/optimize** them to ONNX format
3. **Test locally** with your app
4. **Deploy** with real models for production use

Your app is now ready to use real neural style transfer models! The style effects will be replaced with actual AI-generated stylization once you add the ONNX models. 