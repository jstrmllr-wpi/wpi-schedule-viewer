import express from "express"
import { CourseSection, User } from "./models.js"
import busboy from "busboy";
import { parseXLSX } from "./xlsxHandler.js";
import { getUserByToken } from "./auth.js";
import * as Types from "../shared/types.js";
import * as imggen from "../imggen/pkg/imggen.js";
import { filterCourseSections, getAcademicYearAndTerm, isTerm, toTerm } from "../shared/util.js";
import ical, { ICalEventRepeatingFreq } from "ical-generator";

export function courseRoutes(app: express.Express) {
    app.get("/api/courses/:user", async (req, res) => {
        const user = await User.findById(req.params.user);

        if (!user) {
            res.status(404).json({
                error: "User not found"
            });
            return;
        }

        if (!user.courses.length) {
            res.status(200).json([]);
            return;
        }

        const courseSections = await getCourseSections(user.courses);

        res.status(200).json(courseSections);
    });

    app.get("/api/courses/:user/image", async (req, res) => {
        const user = await User.findById(req.params.user);

        if (!user) {
            res.status(404).json({
                error: "User not found"
            });
            return;
        }

        if (!user.courses.length) {
            res.status(200).header("Content-Type", "image/png").send(imggen.do_imggen("")).end();
            return;
        }

        let courseSections = await getCourseSections(user.courses);
        let { year, term } = getAcademicYearAndTerm();
        if (typeof req.query.year === "string") {
            year = parseFloat(req.query.year);
        }
        if (typeof req.query.term === "string" && isTerm(req.query.term)) {
            term = toTerm(req.query.term);
        }
        courseSections = filterCourseSections(courseSections, year, term);

        res.status(200).header("Content-Type", "image/png").send(imggen.do_imggen(JSON.stringify(courseSections))).end();
    });

    app.get("/api/courses/:user/calendar", async (req, res) => {
        const user = await User.findById(req.params.user);

        if (!user) {
            res.status(404).json({
                error: "User not found"
            });
            return;
        }

        let courseSections = await getCourseSections(user.courses);
        let { year, term } = getAcademicYearAndTerm();
        if (typeof req.query.year === "string") {
            year = parseFloat(req.query.year);
        }
        if (typeof req.query.term === "string" && isTerm(req.query.term)) {
            term = toTerm(req.query.term);
        }
        courseSections = filterCourseSections(courseSections, year, term);

        res.status(200).header("Content-Type", "text/calendar").send(exportIcal(courseSections)).end();
    });

    app.delete("/api/courses", async (req, res) => {
        const user = await getUserByToken(req.session?.token);

        if (!user) {
            res.status(404).json({
                error: "User not found"
            });
            return;
        }

        if (!req.query.code || !req.query.section || !req.query.academicYear) {
            res.status(400).json({
                error: "Missing required parameters"
            });
            return;
        }

        const newCourses = user.courses.filter(s => s.code !== req.query.code || s.section !== req.query.section || s.academicYear !== parseInt(req.query.academicYear as string));
        user.set('courses', newCourses);
        await user.save()
        if (!newCourses.length) {
            res.status(200).json([]);
            return;
        }
        const courseSections = await getCourseSections(newCourses);
        res.json(courseSections);
    });

    // Handles receiving the .xlsx file from the user
    app.post("/api/courses", (req: express.Request, res: express.Response) => {
        const bb = busboy({ headers: req.headers, });
        let userCourses: Types.CourseDBTuple[];
        bb.on('file', async (name, file, info) => {
            const { filename, encoding, mimeType } = info;
            if (mimeType != "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
                res.status(400).json({
                    error: `Invalid Excel file`
                });
                return;
            }
            userCourses = await parseXLSX(file);
            if (!userCourses.length) {
                res.status(400).json({
                    error: `Unable to parse courses in provided file`
                });
                return;
            }
            const user = await getUserByToken(req.session?.token);
            if (!user) {
                const courseSections = await getCourseSections(userCourses);
                res.json(courseSections);
                return;
            }else{
                const terms = userCourses.map(course => course.section[0] + course.academicYear);
                const newCourses: Types.CourseDBTuple[] = user.courses.filter(course => !terms.includes(course.section[0] + course.academicYear)).concat(userCourses as any[]);
                user.set('courses', newCourses);
                await user.save()
                const courseSections = await getCourseSections(user.courses);
                res.json(courseSections);
            }
        });

        bb.on('close', () => {});
        req.pipe(bb);
    });
}

export async function getCourseSections(courses: Types.CourseDBTuple[]): Promise<Types.CourseSection[]> {
    if (courses.length === 0) {
        return [];
    }
    
    return await CourseSection.find({
        $or: courses.map(course => {
            return {
                code: course.code as any,
                section: course.section as any,
                academicYearStart: course.academicYear as any
            }
        })
    })
}

export function exportIcal(sections: Types.CourseSection[]) {
    const calendar = ical({
        name: "WPI Schedule",
        timezone: "America/New_York"
    });

    sections.forEach(section => {
        section.meetings.forEach(meeting => {
            const start = new Date(meeting.startDate);
            start.setHours(Math.floor(meeting.startTime / 60), meeting.startTime % 60);
            const end = new Date(meeting.startDate);
            end.setHours(Math.floor(meeting.endTime / 60), meeting.endTime % 60);
            while (start.getDay() !== (meeting.day + 8) % 7) {
                start.setDate(start.getDate() + 1);
            }
            while (end.getDay() !== (meeting.day + 8) % 7) {
                end.setDate(end.getDate() + 1);
            }
            const termEnd = new Date(meeting.endDate + 86400000);
            end.setHours(Math.floor(meeting.endTime / 60), meeting.endTime % 60);

            calendar.createEvent({
                start: start,
                end: end,
                description: section.name + (section.professors.join("").length > 0 ? " with " + section.professors.join(", ") : ""),
                summary: section.code + "-" + section.section + " " + section.type,
                location: meeting.location,
                repeating: {
                    freq: ICalEventRepeatingFreq.WEEKLY,
                    until: termEnd,
                }
            })
        })
    });

    return calendar.toString();
}