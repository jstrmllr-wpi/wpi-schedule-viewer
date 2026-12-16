use std::cmp::{min, max};

use ril::{Font, Image, Rgb, TextSegment};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
pub struct CourseSection {
    #[serde(rename = "type")]
    pub _type: String,
    pub name: String,
    pub code: String,
    pub section: String,
    pub term: String,
    #[serde(rename = "academicYearStart")]
    pub academic_year_start: u32,
    #[serde(rename = "academicYearEnd")]
    pub academic_year_end: u32,
    pub meetings: Vec<CourseMeetingPattern>,
    pub professors: Vec<String>,
    _id: String,
    __v: u32
}

#[derive(Serialize, Deserialize)]
pub struct CourseMeetingPattern {
    pub day: u8,
    #[serde(rename = "startTime")]
    pub start_time: u32,
    #[serde(rename = "endTime")]
    pub end_time: u32,
    #[serde(rename = "startDate")]
    pub start_date: u64,
    #[serde(rename = "endDate")]
    pub end_date: u64,
    pub location: String,
    _id: String
}

pub struct Extremes {
    pub earliest: u32,
    pub latest: u32
}

pub fn most_extreme_times(sections: &Vec<CourseSection>) -> Extremes {
    let mut earliest = 1439;
    let mut latest = 0;

    for section in sections.iter() {
        for meeting in section.meetings.iter() {
            if meeting.start_time < earliest {
                earliest = meeting.start_time;
            }

            if meeting.end_time > latest {
                latest = meeting.end_time;
            }
        }
    }

    return Extremes {
        earliest: min(earliest, latest),
        latest: max(earliest, latest)
    }
}

pub fn format_time(time: u32) -> String {
    let hour = time / 60;
    let minute = time % 60;
    return format!("{}:{:0>2} {}", if hour > 12 {hour - 12} else {hour}, minute, if hour >= 12 {"PM"} else {"AM"});
}

pub fn wrap_text (text: &String, x: u32, start_y: u32, max_width: u32, max_y: u32, line_height: u32, image: &mut Image<Rgb>, font: &Font, scale: f32) -> u32 {
    let mut y = start_y;
    let mut line = String::from("");

    for word in text.split(' ') {
        if measure_text(&(line.to_string() + " " + word), font, scale) <= max_width as usize {
            line += &(word.to_owned() + " ");
        } else {
            if y + line_height > max_y {
                return y;
            }

            image.draw(&TextSegment::new(font, &line, Rgb::black())
                .with_position(x, y)
                .with_size(scale));
            y += line_height;
            line = word.to_owned() + " ";
        }
    }

    if line.len() > 0 && y + line_height <= max_y {
        image.draw(&TextSegment::new(font, &line, Rgb::black())
            .with_position(x, y)
            .with_size(scale));
        y += line_height;
    }

    return y;
}

fn measure_text (text: &String, ril_font: &Font, scale: f32) -> usize {
    let mut w = 0;
    let font = ril_font.inner();

    for char in text.chars() {
        w += font.metrics(char, scale).width + 1;
    }

    return w;
}