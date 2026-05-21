import { StudentResult, ExamRoutineItem, calculateOverallResults } from "./types";

// Helper function to build a StudentResult structure cleanly
function createStudent(
  id: string,
  name: string,
  roll: number,
  className: string,
  section: string,
  examType: string,
  marksInput: { [subject: string]: number },
  remarks: string = "উত্তম মূল্যায়ন"
): StudentResult {
  const marksList = Object.entries(marksInput).map(([subject, marks]) => ({
    subjectName: subject,
    marks,
  }));
  const overall = calculateOverallResults(marksList);
  return {
    id,
    name,
    roll,
    className,
    section,
    examType,
    year: 2026,
    subjectMarks: overall.subjectMarks,
    totalMarks: overall.totalMarks,
    gpa: overall.gpa,
    grade: overall.grade,
    remarks,
  };
}

export const INITIAL_STUDENTS: StudentResult[] = [];

export const INITIAL_ROUTINE: ExamRoutineItem[] = [];
