use wasm_bindgen::prelude::*;

// Initialize panic hook for better error messages
#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
}

#[wasm_bindgen]
pub struct StyleTransferModel {
    input_shape: Vec<usize>,
    output_shape: Vec<usize>,
}

#[wasm_bindgen]
impl StyleTransferModel {
    pub fn new(_model_path: &str) -> Result<StyleTransferModel, JsValue> {
        // For now, create a placeholder model
        // TODO: Implement actual Tract model loading when we have real .pb files
        
        let input_shape = vec![1, 256, 256, 3];
        let output_shape = vec![1, 256, 256, 3];
        
        Ok(StyleTransferModel {
            input_shape,
            output_shape,
        })
    }
    
    pub fn run_inference(&self, input_data: &[f32], width: u32, height: u32) -> Result<Vec<f32>, JsValue> {
        // Validate input dimensions
        if input_data.len() != (width * height * 3) as usize {
            return Err(JsValue::from_str(&format!(
                "Invalid input data length. Expected {}, got {}",
                width * height * 3,
                input_data.len()
            )));
        }
        
        // For now, return the input data as-is (placeholder)
        // TODO: Implement actual inference when we have real models
        Ok(input_data.to_vec())
    }
    
    pub fn get_input_shape(&self) -> Vec<u32> {
        self.input_shape.iter().map(|&x| x as u32).collect()
    }
    
    pub fn get_output_shape(&self) -> Vec<u32> {
        self.output_shape.iter().map(|&x| x as u32).collect()
    }
}

// Utility functions for image processing
#[wasm_bindgen]
pub fn rgba_to_rgb(rgba_data: &[u8], width: u32, height: u32) -> Vec<f32> {
    let mut rgb_data = Vec::with_capacity((width * height * 3) as usize);
    
    for i in 0..(width * height) as usize {
        let rgba_idx = i * 4;
        // Convert RGBA to RGB and normalize to [0, 1]
        rgb_data.push(rgba_data[rgba_idx] as f32 / 255.0);     // R
        rgb_data.push(rgba_data[rgba_idx + 1] as f32 / 255.0); // G
        rgb_data.push(rgba_data[rgba_idx + 2] as f32 / 255.0); // B
    }
    
    rgb_data
}

#[wasm_bindgen]
pub fn rgb_to_rgba(rgb_data: &[f32], width: u32, height: u32) -> Vec<u8> {
    let mut rgba_data = Vec::with_capacity((width * height * 4) as usize);
    
    for i in 0..(width * height) as usize {
        let rgb_idx = i * 3;
        // Convert RGB to RGBA and denormalize to [0, 255]
        rgba_data.push((rgb_data[rgb_idx] * 255.0).clamp(0.0, 255.0) as u8);     // R
        rgba_data.push((rgb_data[rgb_idx + 1] * 255.0).clamp(0.0, 255.0) as u8); // G
        rgba_data.push((rgb_data[rgb_idx + 2] * 255.0).clamp(0.0, 255.0) as u8); // B
        rgba_data.push(255); // Alpha channel
    }
    
    rgba_data
}

#[wasm_bindgen]
pub fn blend_rgba(original: &[u8], styled: &[u8], strength: f32) -> Vec<u8> {
    let mut blended = Vec::with_capacity(original.len());
    
    for i in 0..original.len() {
        let orig_val = original[i] as f32;
        let styled_val = styled[i] as f32;
        let blended_val = orig_val * (1.0 - strength) + styled_val * strength;
        blended.push(blended_val.clamp(0.0, 255.0) as u8);
    }
    
    blended
}

// Model loader for different styles
#[wasm_bindgen]
pub fn load_style_model(style_name: &str) -> Result<StyleTransferModel, JsValue> {
    let model_path = match style_name {
        "vangogh" => "/models/vangogh.pb",
        "picasso" => "/models/picasso.pb",
        "cyberpunk" => "/models/cyberpunk.pb",
        _ => return Err(JsValue::from_str(&format!("Unknown style: {}", style_name))),
    };
    
    StyleTransferModel::new(model_path)
}

// Test function to verify WASM is working
#[wasm_bindgen]
pub fn test_wasm() -> String {
    "Rust WASM is working! 🦀".to_string()
}

