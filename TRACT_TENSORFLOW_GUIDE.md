# 🦀 Tract + TensorFlow Guide for Rust/WASM

This guide shows how to use **Tract** with TensorFlow models in Rust and WebAssembly **without Python**.

## 🎯 **What is Tract?**

**Tract** is a **pure Rust** inference engine that can run:
- ✅ TensorFlow models (`.pb` files)
- ✅ ONNX models
- ✅ CoreML models
- ✅ And more!

## 🚀 **Why Tract is Perfect for Your Project**

1. **Pure Rust** - No Python, no external dependencies
2. **WebAssembly compatible** - Works in browsers
3. **Fast inference** - Optimized for performance
4. **Small bundle size** - Perfect for web apps
5. **TensorFlow support** - Load `.pb` files directly

## 📦 **Installation**

```toml
# In crates/wasm/Cargo.toml
[dependencies]
tract-tensorflow = "0.20"
tract-core = "0.20"
image = "0.24"
ndarray = "0.15"
wasm-bindgen = "0.2"
```

## 🎨 **Getting TensorFlow Style Transfer Models**

### **Option 1: Download Pre-trained Models**

```bash
# Download Fast Style Transfer models
wget https://github.com/lengstrom/fast-style-transfer/raw/master/models/vangogh.ckpt
wget https://github.com/lengstrom/fast-style-transfer/raw/master/models/picasso.ckpt
wget https://github.com/lengstrom/fast-style-transfer/raw/master/models/cyberpunk.ckpt
```

### **Option 2: Convert from Checkpoint to Frozen Graph**

If you have TensorFlow checkpoints (`.ckpt` files), convert them to frozen graphs (`.pb` files):

```python
# convert_checkpoint.py (run once, then delete)
import tensorflow as tf

def convert_checkpoint_to_pb(checkpoint_path, output_path):
    # Load checkpoint
    saver = tf.train.import_meta_graph(checkpoint_path + '.meta')
    
    with tf.Session() as sess:
        saver.restore(sess, checkpoint_path)
        
        # Get graph
        graph = tf.get_default_graph()
        
        # Freeze graph
        frozen_graph = tf.graph_util.convert_variables_to_constants(
            sess, graph.as_graph_def(), ['output_node_name']
        )
        
        # Save as .pb
        with open(output_path, 'wb') as f:
            f.write(frozen_graph.SerializeToString())

# Convert your models
convert_checkpoint_to_pb('vangogh.ckpt', 'public/models/vangogh.pb')
convert_checkpoint_to_pb('picasso.ckpt', 'public/models/picasso.pb')
convert_checkpoint_to_pb('cyberpunk.ckpt', 'public/models/cyberpunk.pb')
```

### **Option 3: Use TensorFlow Hub Models**

```python
# download_tfhub_models.py (run once, then delete)
import tensorflow as tf
import tensorflow_hub as hub

def download_tfhub_model(model_url, output_path):
    # Load model from TF Hub
    model = hub.load(model_url)
    
    # Convert to frozen graph
    concrete_func = model.signatures['serving_default']
    frozen_graph = tf.graph_util.convert_variables_to_constants(
        tf.get_default_session(),
        concrete_func.graph.as_graph_def(),
        [concrete_func.outputs[0].name.split(':')[0]]
    )
    
    # Save as .pb
    with open(output_path, 'wb') as f:
        f.write(frozen_graph.SerializeToString())

# Download style transfer models
download_tfhub_model(
    'https://tfhub.dev/google/magenta/arbitrary-image-stylization-v1-256/2',
    'public/models/arbitrary_style.pb'
)
```

## 🦀 **Rust/WASM Implementation**

Your Rust code is already perfect! Here's how it works:

```rust
// Load TensorFlow model
let model = tract_tensorflow::tensorflow()
    .model_for_path("public/models/vangogh.pb")?
    .with_input_fact(0, InferenceFact::dt_shape(f32::datum_type(), tvec!(1, 256, 256, 3)))?
    .into_runnable()?;

// Run inference
let result = model.run(tvec!(input_tensor))?;
```

## 📁 **Model File Structure**

Your `public/models/` directory should contain:
```
public/models/
├── vangogh.pb      # Van Gogh style transfer model
├── picasso.pb      # Picasso style transfer model
└── cyberpunk.pb    # Cyberpunk style transfer model
```

## 🔧 **Model Requirements**

For Tract to work properly, your TensorFlow models should:

1. **Input shape**: `(1, 256, 256, 3)` - Batch, Height, Width, Channels
2. **Output shape**: `(1, 256, 256, 3)` - Same as input
3. **Data type**: `float32`
4. **Format**: Frozen graph (`.pb` file)

## 🚀 **Next Steps**

1. **Get TensorFlow models** in `.pb` format
2. **Place them** in `public/models/`
3. **Build your WASM module**: `npm run wasm:build`
4. **Test your web app**: `npm run dev`

## 🔗 **Useful Resources**

- **Tract Documentation**: https://github.com/sonos/tract
- **Fast Style Transfer**: https://github.com/lengstrom/fast-style-transfer
- **TensorFlow Hub**: https://tfhub.dev/s?module-type=image-style-transfer
- **TensorFlow Model Garden**: https://github.com/tensorflow/models

## 💡 **Pro Tips**

1. **Model size**: Keep models under 50MB for web use
2. **Quantization**: Consider quantizing models to int8 for smaller size
3. **Caching**: Use Service Worker to cache models for offline use
4. **Progressive loading**: Load models on-demand when user selects a style

Your approach with Tract is **exactly right** for a pure Rust/WASM style transfer app! 🎯 