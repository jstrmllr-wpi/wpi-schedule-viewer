import { CourseSection, Term } from "./types.js";

export function mostExtremeTimes(sections: CourseSection[]) {
    let earliest = 1439;
    let latest = 0;

    sections.forEach(section => {
        section.meetings.forEach(meeting => {
            if (meeting.startTime && meeting.startTime < earliest) {
                earliest = meeting.startTime;
            }

            if (meeting.endTime && meeting.endTime > latest) {
                latest = meeting.endTime;
            }
        })
    })

    return { earliest: Math.min(earliest, latest), latest: Math.max(earliest, latest) }
}

export function formatTime(time: number) {
    const hour = Math.floor(time / 60);
    const minute = time % 60;
    return (hour > 12 ? hour - 12 : hour) + ":" + minute.toString().padStart(2, "0") + " " + (hour >= 12 ? "PM" : "AM");
}

const termMappings: { [K in Term]: Term[] } = {
    A: ["F"],
    B: ["F"],
    C: ["S"],
    D: ["S"],
    E1: ["E"],
    E2: ["E"],
    F: ["A", "B"],
    S: ["C", "D", "G"],
    E: ["E1", "E2"],
    G: ["S"]
}

export function isTerm(term: string): boolean {
    return term in termMappings;
}

export function toTerm(term: string): Term {
    if (!isTerm(term)) {
        throw new Error("Invalid term");
    }
    return term as Term;
}

export function filterCourseSections(sections: CourseSection[], academicYear: number, term: Term): CourseSection[] {
    return sections.filter(section => {
        if (section.academicYearStart !== academicYear) {
            return false;
        }

        if (section.term !== term && !termMappings[term].includes(section.term)) {
            return false;
        }

        return true;
    });
}

export function getAcademicYearAndTerm(): { year: number, term: Term } {
    const date = new Date();
    
    switch (date.getMonth()) {
        case 0: // January
        case 1: // February
            return { year: date.getFullYear() - 1, term: "C" }
        case 2: // March
            if (date.getDate() < 10) {
                return { year: date.getFullYear() - 1, term: "C" }
            } else {
                return { year: date.getFullYear() - 1, term: "D" }
            }
        case 3: // April
            return { year: date.getFullYear() - 1, term: "D" }
        case 4: // May
            if (date.getDate() < 15) {
                return { year: date.getFullYear() - 1, term: "D" }
            } else {
                return { year: date.getFullYear() - 1, term: "E1" }
            }
        case 5: // June
            return { year: date.getFullYear() - 1, term: "E1" }
        case 6: // July
            return { year: date.getFullYear() - 1, term: "E2" }
        case 7: // August
            if (date.getDate() < 15) {
                return { year: date.getFullYear() - 1, term: "E2" }
            } else {
                return { year: date.getFullYear(), term: "A" }
            }
        case 8: // September
            return { year: date.getFullYear(), term: "A" }
        case 9: // October
            if (date.getDate() < 15) {
                return { year: date.getFullYear(), term: "A" }
            } else {
                return { year: date.getFullYear(), term: "B" }
            }
        case 10: // November
        default: // December
            return { year: date.getFullYear(), term: "B" }
    }
}