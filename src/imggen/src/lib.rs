mod util;

use std::collections::HashMap;

use js_sys::Uint8Array;
use wasm_bindgen::prelude::*;
use ril::prelude::*;
use util::*;

const FONTDATA: &[u8] = include_bytes!("../resources/Arial.ttf");
const DAYS: &'static [&'static str] = &[
    "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"
];
const CANVAS_WIDTH: u32 = 900;
const CANVAS_HEIGHT: u32 = 600;
const TIME_COLUMN_WIDTH: u32 = 100;
const DAY_COLUMN_WIDTH: u32 = (CANVAS_WIDTH - TIME_COLUMN_WIDTH) / (DAYS.len() as u32);

#[wasm_bindgen]
pub fn do_imggen(json: String) -> Uint8Array {
    let res: Result<Uint8Array, ril::Error> = imggen(&json);
    return res.unwrap_or(Uint8Array::new(&JsValue::from(0u8)));
}

pub fn imggen(json: &String) -> Result<Uint8Array, ril::Error> {
    let sections: Result<Vec<CourseSection>, serde_json::Error> = serde_json::from_str(json);
    let sections = sections.unwrap_or(Vec::new());
    let extremes = most_extreme_times(&sections);

    let colors: [Rgb; 12] = [
        Rgb::from_rgb_tuple((218, 127, 75)),
        Rgb::from_rgb_tuple((124, 180, 220)),
        Rgb::from_rgb_tuple((219, 172, 31)),
        Rgb::from_rgb_tuple((103, 164, 62)),
        Rgb::from_rgb_tuple((168, 118, 197)),
        Rgb::from_rgb_tuple((46, 168, 163)),
        Rgb::from_rgb_tuple((227, 137, 132)),
        Rgb::from_rgb_tuple((100, 100, 193)),
        Rgb::from_rgb_tuple((117, 212, 180)),
        Rgb::from_rgb_tuple((212, 174, 117)),
        Rgb::from_rgb_tuple((155, 199, 97)),
        Rgb::from_rgb_tuple((163, 101, 126))
    ];

    let mut hours: Vec<u32> = Vec::new();
    for h in (extremes.earliest as f64 / 60.0).floor() as u32..(extremes.latest as f64 / 60.0).ceil() as u32 {
        hours.push(h);
    }

    let mut image = Image::new(CANVAS_WIDTH, CANVAS_HEIGHT, Rgb::white());
    let font = Font::from_bytes(FONTDATA, 14f32)?;

    let height_per_minute = ((CANVAS_HEIGHT - 25) as f64) / ((extremes.latest - extremes.earliest) as f64);
    image.draw(&Rectangle::from_bounding_box(0, 0, CANVAS_WIDTH, 25)
        .with_fill(Rgb::from_rgb_tuple((204, 204, 204))));

    for d in 0..DAYS.len() {
        image.draw(&TextLayout::new()
            .with_horizontal_anchor(HorizontalAnchor::Center)
            .with_wrap(WrapStyle::Word)
            .with_width(DAY_COLUMN_WIDTH)
            .with_position(TIME_COLUMN_WIDTH + DAY_COLUMN_WIDTH * (d as u32) + (DAY_COLUMN_WIDTH / 2), 5)
            .with_basic_text(&font, DAYS[d], Rgb::black()))
    }

    for h in 0..hours.len() {
        if h % 2 == 0 {
             image.draw(&Rectangle::from_bounding_box(0, (25.0 + height_per_minute * h as f64 * 60.0) as u32, CANVAS_WIDTH, (25.0 + height_per_minute * (h as f64 + 1.0) * 60.0) as u32)
                .with_fill(Rgb::from_rgb_tuple((238, 238, 238))));
        }
        image.draw(&TextLayout::new()
            .with_wrap(WrapStyle::Word)
            .with_width(TIME_COLUMN_WIDTH)
            .with_position(5, (30.0 + height_per_minute * (h as f64) * 60.0) as u32)
            .with_basic_text(&font, format_time(hours[h] * 60), Rgb::black()))
    }

    let mut course_colors: HashMap<String, usize> = HashMap::new();
    let mut last_course_color = 0;

    for section in sections {
        let course_color = course_colors.entry(section.code.clone()).or_insert_with(|| {
            let color = last_course_color;
            last_course_color += 1;
            return color;
        });

        for meeting in section.meetings {
            let x = TIME_COLUMN_WIDTH + DAY_COLUMN_WIDTH * meeting.day as u32;
            let mut y = 25 + (height_per_minute * (meeting.start_time - extremes.earliest) as f64) as u32;
            let y_end = y + (height_per_minute * (meeting.end_time - meeting.start_time) as f64) as u32 - 4;

            image.draw(&Rectangle::from_bounding_box(x + 2, y + 2, x + DAY_COLUMN_WIDTH - 4, y + 2 + (height_per_minute * (meeting.end_time - meeting.start_time) as f64) as u32 - 4)
                .with_fill(colors[*course_color]));
            y += 5;
            y = wrap_text(&format!("{}-{}", section.code, section.section), x + 5, y, DAY_COLUMN_WIDTH - 10, y_end, 18, &mut image, &font, 14f32);
            y = wrap_text(&section.name, x + 5, y, DAY_COLUMN_WIDTH - 10, y_end, 18, &mut image, &font, 14f32);
            y = wrap_text(&meeting.location, x + 5, y, DAY_COLUMN_WIDTH - 10, y_end, 18, &mut image, &font, 14f32);
            y = wrap_text(&section.professors.join(", "), x + 5, y, DAY_COLUMN_WIDTH - 10, y_end, 18, &mut image, &font, 14f32);
            wrap_text(&section._type, x + 5, y, DAY_COLUMN_WIDTH - 10, y_end, 18, &mut image, &font, 14f32);
        }
    }

    let mut out = Vec::new();
    image.encode(ImageFormat::Png, &mut out)?;

    return Ok(Uint8Array::from(out.as_slice()));
}