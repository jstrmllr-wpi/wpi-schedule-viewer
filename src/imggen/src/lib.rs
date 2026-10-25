use js_sys::Uint8Array;
use wasm_bindgen::prelude::*;
use ril::prelude::*;

const FONTDATA: &[u8] = include_bytes!("../resources/Arial.ttf");

#[wasm_bindgen]
pub fn do_imggen() -> Uint8Array {
    let res: Result<Uint8Array, ril::Error> = imggen();
    return res.unwrap_or(Uint8Array::new(&JsValue::from(0u8)));
}

pub fn imggen() -> Result<Uint8Array, ril::Error> {
    let mut image = Image::new(900, 600, Rgb::black());
    let font = Font::from_bytes(FONTDATA, 32f32)?;

    let (x, y) = image.center();
    let layout = TextLayout::new()
        .centered() // Shorthand for centering horizontally and vertically
        .with_wrap(WrapStyle::Word) // Wrap the text such that it doesn't overflow the image
        .with_width(900)
        .with_position(x, y) // Position the anchor (which is the center) at the center of the image
        .with_basic_text(&font, "Hello world, this is a long line of text that should be wrapped at some point once it reaches the end of the line, hopefully this should be more than enough characters for this to happen.", Rgb::white());
    image.draw(&layout);

    let mut out = Vec::new();
    image.encode(ImageFormat::Png, &mut out)?;

    return Ok(Uint8Array::from(out.as_slice()));
}