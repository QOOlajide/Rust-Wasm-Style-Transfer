# 🔄 TensorFlow to ONNX Conversion Guide

This guide shows you how to convert your TensorFlow style transfer models to ONNX format for use in the web app.

## 🚀 Quick Start

### 1. Install Conversion Tools

```bash
pip install tensorflow tf2onnx onnx onnxruntime
```

### 2. Convert Your TensorFlow Model

```python
import tensorflow as tf
import tf2onnx
import onnx

# Load your TensorFlow model
model = tf.keras.models.load_model("your_style_model.h5")

# Convert to ONNX
onnx_model, _ = tf2onnx.convert.from_keras(model)

# Save the ONNX model
with open("public/models/vangogh.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())

print("✅ Model converted successfully!")
```

## 🎯 Popular TensorFlow Style Transfer Models

### 1. **Fast Neural Style Transfer (TensorFlow)**
```python
# Clone and convert
git clone https://github.com/tensorflow/models.git
cd models/research/fast_neural_style

# Convert the pre-trained model
import tensorflow as tf
import tf2onnx

# Load the style transfer model
model = tf.keras.models.load_model("path/to/style_model.h5")

# Convert to ONNX
onnx_model, _ = tf2onnx.convert.from_keras(model)
with open("vangogh.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())
```

### 2. **Arbitrary Style Transfer (AdaIN)**
```python
# Install the TensorFlow implementation
pip install git+https://github.com/tensorflow/models.git

# Convert AdaIN model
import tensorflow as tf
import tf2onnx

# Load AdaIN model
model = tf.keras.models.load_model("adain_model.h5")

# Convert to ONNX
onnx_model, _ = tf2onnx.convert.from_keras(model)
with open("picasso.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())
```

### 3. **Custom TensorFlow Model**
```python
import tensorflow as tf
import tf2onnx

# Your custom model definition
def create_style_transfer_model():
    inputs = tf.keras.Input(shape=(256, 256, 3))
    # Your model architecture here
    outputs = tf.keras.layers.Conv2D(3, 1, activation='sigmoid')(inputs)
    return tf.keras.Model(inputs=inputs, outputs=outputs)

# Create and convert
model = create_style_transfer_model()
model.load_weights("your_weights.h5")

# Convert to ONNX
onnx_model, _ = tf2onnx.convert.from_keras(model)
with open("cyberpunk.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())
```

## 🔧 Model Requirements for Web

### Input Format
- **Shape**: `[1, 256, 256, 3]` (batch, height, width, channels) for TF
- **Converted to**: `[1, 3, 256, 256]` (batch, channels, height, width) for ONNX
- **Type**: `float32`
- **Range**: `[0.0, 1.0]`

### Output Format
- **Shape**: Same as input
- **Type**: `float32`
- **Range**: `[0.0, 1.0]`

## 📦 Pre-trained TensorFlow Models

### 1. **TensorFlow Hub Models**
```python
import tensorflow as tf
import tensorflow_hub as hub
import tf2onnx

# Load from TF Hub
model = hub.load("https://tfhub.dev/google/magenta/arbitrary-image-stylization-v1-256/2")

# Convert to ONNX
onnx_model, _ = tf2onnx.convert.from_keras(model)
with open("style_model.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())
```

### 2. **Keras Applications (Modified)**
```python
import tensorflow as tf
import tf2onnx

# Start with a pre-trained model
base_model = tf.keras.applications.VGG19(include_top=False, input_shape=(256, 256, 3))

# Add style transfer layers
inputs = tf.keras.Input(shape=(256, 256, 3))
x = base_model(inputs)
outputs = tf.keras.layers.Conv2DTranspose(3, 3, activation='sigmoid')(x)

model = tf.keras.Model(inputs=inputs, outputs=outputs)

# Convert to ONNX
onnx_model, _ = tf2onnx.convert.from_keras(model)
with open("style_model.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())
```

## 🎨 Style Transfer Training (TensorFlow)

### Train Your Own Model
```python
import tensorflow as tf

# Define your style transfer model
def build_style_transfer_model():
    # Encoder
    encoder = tf.keras.Sequential([
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.MaxPooling2D(),
        # Add more layers...
    ])
    
    # Decoder
    decoder = tf.keras.Sequential([
        tf.keras.layers.Conv2DTranspose(64, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2DTranspose(3, 3, padding='same', activation='sigmoid'),
    ])
    
    return tf.keras.Model(inputs=encoder.input, outputs=decoder(encoder.output))

# Train the model
model = build_style_transfer_model()
model.compile(optimizer='adam', loss='mse')

# Train with your data
model.fit(content_images, style_images, epochs=100)

# Convert to ONNX
import tf2onnx
onnx_model, _ = tf2onnx.convert.from_keras(model)
with open("trained_style.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())
```

## 🔍 Model Validation

### Test Your Converted Model
```python
import onnxruntime as ort
import numpy as np

# Test the ONNX model
session = ort.InferenceSession("style_model.onnx")
input_name = session.get_inputs()[0].name
output_name = session.get_outputs()[0].name

# Create test input
test_input = np.random.rand(1, 256, 256, 3).astype(np.float32)

# Run inference
output = session.run([output_name], {input_name: test_input})[0]

print(f"✅ Model works! Output shape: {output.shape}")
print(f"Output range: [{output.min():.3f}, {output.max():.3f}]")
```

## 🚨 Common Issues & Solutions

### 1. **Shape Mismatch**
```python
# If your TF model expects different input shape
model = tf.keras.models.load_model("model.h5")
print(f"Expected input shape: {model.input_shape}")

# Reshape if needed
if model.input_shape != (None, 256, 256, 3):
    # Create wrapper model
    inputs = tf.keras.Input(shape=(256, 256, 3))
    outputs = model(inputs)
    model = tf.keras.Model(inputs=inputs, outputs=outputs)
```

### 2. **Custom Layers**
```python
# If your model has custom layers, you might need to register them
import tf2onnx

# Register custom layer
class CustomStyleLayer(tf.keras.layers.Layer):
    def call(self, inputs):
        # Your custom logic
        return inputs

# Convert with custom layer
onnx_model, _ = tf2onnx.convert.from_keras(model, 
                                          custom_ops={"CustomStyleLayer": CustomStyleLayer})
```

### 3. **Model Optimization**
```python
# Optimize the ONNX model for web
import onnxoptimizer

# Load and optimize
model = onnx.load("style_model.onnx")
optimized_model = onnxoptimizer.optimize(model)
onnx.save(optimized_model, "style_model_optimized.onnx")
```

## 📚 Resources

- [TensorFlow Style Transfer Tutorial](https://www.tensorflow.org/tutorials/generative/style_transfer)
- [TF2ONNX Documentation](https://github.com/onnx/tensorflow-onnx)
- [TensorFlow Hub Style Transfer Models](https://tfhub.dev/s?module-type=image-style-transfer)
- [Keras Style Transfer Examples](https://keras.io/examples/generative/neural_style_transfer/)

## 🎉 Next Steps

1. **Choose a TensorFlow model** from the resources above
2. **Convert to ONNX** using the scripts provided
3. **Place in your app** at `public/models/`
4. **Update the registry** in `src/models/registry.ts`
5. **Test and enjoy!**

Your app is ready for TensorFlow models! 🚀 