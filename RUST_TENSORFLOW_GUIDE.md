# 🦀 Rust + WebAssembly TensorFlow Guide

This guide shows how to use TensorFlow models with Rust and WebAssembly **without Python**.

## 🎯 **Approach 1: TensorFlow.js in WebAssembly**

### **Using TensorFlow.js with Rust/WASM**

```typescript
// In your Rust WASM module
import * as tf from '@tensorflow/tfjs';

// Load TensorFlow.js model
const model = await tf.loadLayersModel('path/to/model.json');

// Convert Rust tensor to TensorFlow.js tensor
const inputTensor = tf.tensor(inputData, [1, 256, 256, 3]);

// Run inference
const output = model.predict(inputTensor);

// Convert back to Rust
const outputData = await output.array();
```

### **Installation**
```bash
npm install @tensorflow/tfjs @tensorflow/tfjs-backend-webgpu
```

## 🎯 **Approach 2: ONNX Runtime Web (Recommended)**

### **Using ONNX Runtime with Rust/WASM**

```rust
// In your Rust WASM module (crates/wasm/src/lib.rs)
use wasm_bindgen::prelude::*;
use ort::{Environment, Session, SessionBuilder, Value};

#[wasm_bindgen]
pub struct StyleTransferModel {
    session: Session,
}

#[wasm_bindgen]
impl StyleTransferModel {
    pub fn new(model_path: &str) -> Result<StyleTransferModel, JsValue> {
        let environment = Environment::builder()
            .with_name("style_transfer")
            .with_log_level(ort::LoggingLevel::Warning)
            .build()?;
        
        let session = SessionBuilder::new(&environment)?
            .with_optimization_level(ort::GraphOptimizationLevel::Level1)?
            .with_intra_threads(1)?
            .with_model_from_file(model_path)?;
        
        Ok(StyleTransferModel { session })
    }
    
    pub fn run_inference(&self, input_data: &[f32]) -> Result<Vec<f32>, JsValue> {
        // Convert input data to ONNX tensor
        let input_tensor = Value::from_array(
            self.session.allocator(),
            &ndarray::Array4::from_shape_vec(
                (1, 3, 256, 256),
                input_data.to_vec()
            ).unwrap()
        )?;
        
        // Run inference
        let outputs = self.session.run(vec![("input", input_tensor)])?;
        
        // Extract output data
        let output_tensor = outputs[0].try_extract::<f32>()?;
        Ok(output_tensor.into_raw_vec())
    }
}
```

### **Installation**
```toml
# In crates/wasm/Cargo.toml
[dependencies]
wasm-bindgen = "0.2"
ort = "2.0"
ndarray = "0.15"
```

## 🎯 **Approach 3: Direct WebGPU Implementation**

### **Using WebGPU with Rust/WASM**

```rust
// In your Rust WASM module
use wasm_bindgen::prelude::*;
use wgpu::*;

#[wasm_bindgen]
pub struct WebGPUStyleTransfer {
    device: Device,
    queue: Queue,
    pipeline: ComputePipeline,
    bind_group: BindGroup,
}

#[wasm_bindgen]
impl WebGPUStyleTransfer {
    pub async fn new() -> Result<WebGPUStyleTransfer, JsValue> {
        // Initialize WebGPU
        let instance = Instance::new(InstanceDescriptor::default());
        let adapter = instance.request_adapter(&RequestAdapterOptions::default()).await.unwrap();
        let (device, queue) = adapter.request_device(&DeviceDescriptor::default(), None).await.unwrap();
        
        // Create compute pipeline for style transfer
        let shader = device.create_shader_module(ShaderModuleDescriptor {
            label: None,
            source: ShaderSource::Wgsl(include_str!("style_transfer.wgsl").into()),
        });
        
        let pipeline = device.create_compute_pipeline(&ComputePipelineDescriptor {
            label: None,
            layout: None,
            module: &shader,
            entry_point: "main",
        });
        
        // Create bind group for input/output buffers
        let bind_group = device.create_bind_group(&BindGroupDescriptor {
            label: None,
            layout: &pipeline.get_bind_group_layout(0),
            entries: &[
                // Input buffer
                BindGroupEntry {
                    binding: 0,
                    resource: input_buffer.as_entire_binding(),
                },
                // Output buffer
                BindGroupEntry {
                    binding: 1,
                    resource: output_buffer.as_entire_binding(),
                },
            ],
        });
        
        Ok(WebGPUStyleTransfer {
            device,
            queue,
            pipeline,
            bind_group,
        })
    }
    
    pub fn run_style_transfer(&self, input_data: &[f32]) -> Result<Vec<f32>, JsValue> {
        // Create buffers
        let input_buffer = self.device.create_buffer_init(&BufferInitDescriptor {
            label: None,
            contents: bytemuck::cast_slice(input_data),
            usage: BufferUsages::STORAGE | BufferUsages::COPY_DST,
        });
        
        let output_buffer = self.device.create_buffer(&BufferDescriptor {
            label: None,
            size: input_data.len() as u64 * 4,
            usage: BufferUsages::STORAGE | BufferUsages::COPY_SRC,
            mapped_at_creation: false,
        });
        
        // Run compute pass
        let mut encoder = self.device.create_command_encoder(&CommandEncoderDescriptor::default());
        {
            let mut compute_pass = encoder.begin_compute_pass(&ComputePassDescriptor::default());
            compute_pass.set_pipeline(&self.pipeline);
            compute_pass.set_bind_group(0, &self.bind_group, &[]);
            compute_pass.dispatch_work(256 / 8, 256 / 8, 1);
        }
        
        // Submit commands
        self.queue.submit(iter::once(encoder.finish()));
        
        // Read back results
        let output_slice = output_buffer.slice(..);
        let (tx, rx) = futures_intrusive::channel::shared::oneshot_channel();
        output_slice.map_async(MapMode::Read, move |result| {
            tx.send(result).unwrap();
        });
        self.device.poll(Maintain::Wait);
        rx.receive().await.unwrap().unwrap();
        
        let output_data = output_slice.get_mapped_range();
        Ok(output_data.iter().map(|&x| x).collect())
    }
}
```

## 🎯 **Approach 4: Pre-trained ONNX Models**

### **Download Pre-trained ONNX Models**

```bash
# Download pre-trained style transfer models
wget https://github.com/onnx/models/raw/main/vision/style_transfer/fast_neural_style/model/fast-neural-style-1.onnx -O public/models/vangogh.onnx
wget https://github.com/onnx/models/raw/main/vision/style_transfer/fast_neural_style/model/fast-neural-style-2.onnx -O public/models/picasso.onnx
wget https://github.com/onnx/models/raw/main/vision/style_transfer/fast_neural_style/model/fast-neural-style-3.onnx -O public/models/cyberpunk.onnx
```

### **Use with Rust/WASM**

```rust
// In your Rust WASM module
#[wasm_bindgen]
pub fn load_style_model(style_name: &str) -> Result<StyleTransferModel, JsValue> {
    let model_path = match style_name {
        "vangogh" => "/models/vangogh.onnx",
        "picasso" => "/models/picasso.onnx",
        "cyberpunk" => "/models/cyberpunk.onnx",
        _ => return Err("Unknown style".into()),
    };
    
    StyleTransferModel::new(model_path)
}
```

## 🚀 **Recommended Implementation**

For your project, I recommend **Approach 2 (ONNX Runtime)** because:

1. ✅ **No Python required**
2. ✅ **Rust native support**
3. ✅ **WebGPU acceleration**
4. ✅ **Pre-trained models available**
5. ✅ **Small bundle size**

## 📦 **Next Steps**

1. **Update your Rust WASM crate** to use ONNX Runtime
2. **Download pre-trained ONNX models**
3. **Integrate with your existing web app**
4. **Test with real style transfer**

Would you like me to help you implement the ONNX Runtime approach in your Rust WASM module? 