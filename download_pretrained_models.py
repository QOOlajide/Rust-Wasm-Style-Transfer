#!/usr/bin/env python3
"""
Download and convert popular pre-trained style transfer models
"""

import tensorflow as tf
import numpy as np
import os
import requests
import zipfile
from pathlib import Path

def download_file(url, filename):
    """Download a file from URL"""
    try:
        print(f"   Downloading {filename}...")
        response = requests.get(url, stream=True)
        response.raise_for_status()
        
        with open(filename, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        
        print(f"   ✅ Downloaded {filename}")
        return True
    except Exception as e:
        print(f"   ❌ Failed to download {filename}: {e}")
        return False

def create_fast_style_transfer_model():
    """Create a Fast Style Transfer model architecture"""
    model = tf.keras.Sequential([
        # Input layer
        tf.keras.layers.Input(shape=(256, 256, 3)),
        
        # Reflection padding
        tf.keras.layers.ZeroPadding2D(padding=(40, 40)),
        
        # First conv block
        tf.keras.layers.Conv2D(32, 9, padding='same', activation='relu'),
        tf.keras.layers.BatchNormalization(),
        
        # Second conv block
        tf.keras.layers.Conv2D(64, 3, strides=2, padding='same', activation='relu'),
        tf.keras.layers.BatchNormalization(),
        
        # Third conv block
        tf.keras.layers.Conv2D(128, 3, strides=2, padding='same', activation='relu'),
        tf.keras.layers.BatchNormalization(),
        
        # Residual blocks (5 blocks)
        for _ in range(5):
            model.add(tf.keras.layers.Conv2D(128, 3, padding='same'))
            model.add(tf.keras.layers.BatchNormalization())
            model.add(tf.keras.layers.ReLU())
            model.add(tf.keras.layers.Conv2D(128, 3, padding='same'))
            model.add(tf.keras.layers.BatchNormalization())
            model.add(tf.keras.layers.Add())
            model.add(tf.keras.layers.ReLU())
        
        # Upsampling blocks
        tf.keras.layers.UpSampling2D(2),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.BatchNormalization(),
        
        tf.keras.layers.UpSampling2D(2),
        tf.keras.layers.Conv2D(32, 3, padding='same', activation='relu'),
        tf.keras.layers.BatchNormalization(),
        
        # Output layer
        tf.keras.layers.Conv2D(3, 9, padding='same', activation='tanh'),
        
        # Crop to original size
        tf.keras.layers.Cropping2D(cropping=((40, 40), (40, 40)))
    ])
    
    return model

def create_vgg_style_transfer_model():
    """Create a VGG-based style transfer model"""
    # Load pre-trained VGG19
    vgg = tf.keras.applications.VGG19(
        include_top=False,
        weights='imagenet',
        input_shape=(256, 256, 3)
    )
    
    # Freeze VGG layers
    for layer in vgg.layers:
        layer.trainable = False
    
    # Create style transfer model
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(256, 256, 3)),
        
        # Preprocessing
        tf.keras.layers.Lambda(lambda x: tf.keras.applications.vgg19.preprocess_input(x * 255.0)),
        
        # VGG19 layers (up to conv4_1)
        vgg.layers[1],  # conv1_1
        vgg.layers[2],  # conv1_2
        vgg.layers[3],  # pool1
        vgg.layers[4],  # conv2_1
        vgg.layers[5],  # conv2_2
        vgg.layers[6],  # pool2
        vgg.layers[7],  # conv3_1
        vgg.layers[8],  # conv3_2
        vgg.layers[9],  # conv3_3
        vgg.layers[10], # conv3_4
        vgg.layers[11], # pool3
        vgg.layers[12], # conv4_1
        
        # Style transfer layers
        tf.keras.layers.Conv2D(512, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(512, 3, padding='same', activation='relu'),
        
        # Decoder
        tf.keras.layers.UpSampling2D(2),
        tf.keras.layers.Conv2D(256, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(256, 3, padding='same', activation='relu'),
        
        tf.keras.layers.UpSampling2D(2),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(128, 3, padding='same', activation='relu'),
        
        tf.keras.layers.UpSampling2D(2),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        tf.keras.layers.Conv2D(64, 3, padding='same', activation='relu'),
        
        # Output
        tf.keras.layers.Conv2D(3, 3, padding='same', activation='sigmoid')
    ])
    
    return model

def download_pretrained_weights():
    """Download pre-trained weights for style transfer models"""
    print("📥 Downloading pre-trained weights...")
    
    # Create weights directory
    os.makedirs("weights", exist_ok=True)
    
    # Fast Style Transfer weights (example URLs - you'll need to find actual ones)
    weights_urls = {
        "vangogh_fast": "https://github.com/lengstrom/fast-style-transfer/raw/master/models/vangogh.ckpt",
        "picasso_fast": "https://github.com/lengstrom/fast-style-transfer/raw/master/models/picasso.ckpt",
        "cyberpunk_fast": "https://github.com/lengstrom/fast-style-transfer/raw/master/models/cyberpunk.ckpt"
    }
    
    downloaded = []
    for name, url in weights_urls.items():
        filename = f"weights/{name}.ckpt"
        if download_file(url, filename):
            downloaded.append(name)
    
    return downloaded

def create_models_with_weights():
    """Create models and try to load pre-trained weights"""
    print("🎨 Creating pre-trained style transfer models...")
    
    # Ensure models directory exists
    os.makedirs("public/models", exist_ok=True)
    
    models_created = []
    
    # Fast Style Transfer models
    print("\n📝 Creating Fast Style Transfer models...")
    fast_model = create_fast_style_transfer_model()
    
    # Save the model architecture
    fast_model.save("public/models/fast_style_transfer.keras")
    print("   ✅ Saved fast_style_transfer.keras")
    models_created.append("fast_style_transfer")
    
    # VGG-based models
    print("\n📝 Creating VGG-based style transfer models...")
    vgg_model = create_vgg_style_transfer_model()
    
    # Save the model architecture
    vgg_model.save("public/models/vgg_style_transfer.keras")
    print("   ✅ Saved vgg_style_transfer.keras")
    models_created.append("vgg_style_transfer")
    
    return models_created

def download_from_huggingface():
    """Download models from Hugging Face Hub"""
    print("\n🤗 Downloading from Hugging Face Hub...")
    
    try:
        import huggingface_hub
        
        # Example: Download a style transfer model from Hugging Face
        models_to_download = [
            "CompVis/stable-diffusion-v1-4",  # Example - you'd want style transfer specific ones
        ]
        
        for model_id in models_to_download:
            try:
                print(f"   Downloading {model_id}...")
                # This is a placeholder - you'd need to find actual style transfer models
                # huggingface_hub.snapshot_download(repo_id=model_id, local_dir=f"weights/{model_id}")
                print(f"   ⚠️  Placeholder for {model_id}")
            except Exception as e:
                print(f"   ❌ Failed to download {model_id}: {e}")
                
    except ImportError:
        print("   ⚠️  huggingface_hub not installed. Install with: pip install huggingface_hub")

def main():
    print("🎨 Setting up Pre-trained Style Transfer Models...")
    print("=" * 60)
    
    # Create model architectures
    models_created = create_models_with_weights()
    
    # Try to download pre-trained weights
    downloaded_weights = download_pretrained_weights()
    
    # Try Hugging Face
    download_from_huggingface()
    
    print("\n" + "=" * 60)
    print(f"🎉 Created {len(models_created)} model architectures!")
    print(f"📥 Downloaded {len(downloaded_weights)} weight files!")
    
    print("\n📁 Your models are in:")
    print("   - public/models/ (model architectures)")
    print("   - weights/ (pre-trained weights)")
    
    print("\n🔄 Next steps:")
    print("1. Find actual pre-trained weights for these models")
    print("2. Load weights into the model architectures")
    print("3. Convert to ONNX format")
    print("4. Test in your web app!")
    
    print("\n🔗 Useful resources:")
    print("- Fast Style Transfer: https://github.com/lengstrom/fast-style-transfer")
    print("- Hugging Face Hub: https://huggingface.co/models?search=style+transfer")
    print("- TensorFlow Hub: https://tfhub.dev/s?module-type=image-style-transfer")

if __name__ == "__main__":
    main() 