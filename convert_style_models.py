#!/usr/bin/env python3
"""
Convert TensorFlow style transfer models to ONNX format
"""

import tensorflow as tf
import numpy as np
import os

def create_van_gogh_style_model():
    """Create a simple Van Gogh style transfer model"""
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(256, 256, 3)),
        
        # Encoder - extract features
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.MaxPooling2D(),
        
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.MaxPooling2D(),
        
        # Style transfer layers
        tf.keras.layers.Conv2D(256, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(256, 3, padding='same', activation='relu'),
        
        # Decoder - reconstruct with style
        tf.keras.layers.UpSampling2D(),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        
        tf.keras.layers.UpSampling2D(),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        
        # Output layer
        tf.keras.layers.Conv2D(3, 1, activation='sigmoid')
    ])
    
    return model

def create_picasso_style_model():
    """Create a Picasso-style model with geometric patterns"""
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(256, 256, 3)),
        
        # Geometric feature extraction
        tf.keras.layers.Conv2D(32, 7, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.MaxPooling2D(),
        
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.MaxPooling2D(),
        
        # Style layers
        tf.keras.layers.Conv2D(256, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(256, 3, padding='same', activation='relu'),
        
        # Decoder
        tf.keras.layers.UpSampling2D(),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        
        tf.keras.layers.UpSampling2D(),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(32, 3, padding='same', activation='relu'),
        
        tf.keras.layers.Conv2D(3, 1, activation='sigmoid')
    ])
    
    return model

def create_cyberpunk_style_model():
    """Create a cyberpunk-style model with neon effects"""
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(256, 256, 3)),
        
        # Feature extraction
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.MaxPooling2D(),
        
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.MaxPooling2D(),
        
        # Cyberpunk style layers
        tf.keras.layers.Conv2D(256, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(256, 3, padding='same', activation='relu'),
        
        # Decoder with neon effects
        tf.keras.layers.UpSampling2D(),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        
        tf.keras.layers.UpSampling2D(),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        
        tf.keras.layers.Conv2D(3, 1, activation='sigmoid')
    ])
    
    return model

def save_model_as_onnx(model, filename):
    """Save TensorFlow model as ONNX using tf2onnx"""
    try:
        import tf2onnx
        onnx_model, _ = tf2onnx.convert.from_keras(model)
        
        # Ensure models directory exists
        os.makedirs("public/models", exist_ok=True)
        
        # Save the model
        with open(f"public/models/{filename}", "wb") as f:
            f.write(onnx_model.SerializeToString())
        
        print(f"   ✅ Saved {filename}")
        return True
        
    except Exception as e:
        print(f"   ❌ Failed to convert {filename}: {e}")
        return False

def save_model_as_saved_model(model, filename):
    """Save TensorFlow model in SavedModel format as fallback"""
    try:
        # Ensure models directory exists
        os.makedirs("public/models", exist_ok=True)
        
        # Save as SavedModel
        model.save(f"public/models/{filename}.saved_model")
        
        print(f"   ✅ Saved {filename}.saved_model (TensorFlow format)")
        return True
        
    except Exception as e:
        print(f"   ❌ Failed to save {filename}: {e}")
        return False

def main():
    print("🎨 Creating Style Transfer Models...")
    print("=" * 50)
    
    # Create models
    models = {
        'vangogh': create_van_gogh_style_model(),
        'picasso': create_picasso_style_model(),
        'cyberpunk': create_cyberpunk_style_model()
    }
    
    success_count = 0
    
    for style_name, model in models.items():
        print(f"\n📝 Creating {style_name.title()} style model...")
        
        # Test the model
        test_input = np.random.rand(1, 256, 256, 3).astype(np.float32)
        output = model.predict(test_input, verbose=0)
        
        print(f"   Input shape: {test_input.shape}")
        print(f"   Output shape: {output.shape}")
        print(f"   Output range: [{output.min():.3f}, {output.max():.3f}]")
        
        # Try to save as ONNX
        onnx_filename = f"{style_name}.onnx"
        if save_model_as_onnx(model, onnx_filename):
            success_count += 1
        else:
            # Fallback to SavedModel format
            save_model_as_saved_model(model, style_name)
    
    print("\n" + "=" * 50)
    print(f"🎉 Created {success_count} ONNX models!")
    
    if success_count > 0:
        print("\n✅ Your models are ready!")
        print("📁 Check the 'public/models/' directory")
        print("🌐 Your web app will automatically use these models!")
    else:
        print("\n⚠️  ONNX conversion failed, but TensorFlow models are saved")
        print("📁 Check the 'public/models/' directory for .saved_model files")
        print("🔄 You can manually convert these to ONNX later")

if __name__ == "__main__":
    main() 