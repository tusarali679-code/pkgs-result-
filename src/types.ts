export interface SubjectMark {
  subjectName: string;
  marks: number;
  grade: string;
  gpa: number;
}

export interface StudentResult {
  id: string;
  name: string;
  roll: number;
  className: string; // e.g. "৬ষ্ঠ শ্রেণি", "৭ম শ্রেণি", "৮ম শ্রেণি", "৯ম শ্রেণি", "১০ম শ্রেণি"
  section: string; // e.g. "ক", "খ" or Science/Arts/Commerce
  examType: string; // e.g. "অর্ধবার্ষিক পরীক্ষা", "বার্ষিক পরীক্ষা", "নির্বাচনী পরীক্ষা"
  year: number; // e.g. 2026, 2027, etc.
  subjectMarks: SubjectMark[];
  totalMarks: number;
  gpa: number;
  grade: string; // Overall Grade
  remarks: string;
}

export interface ExamRoutineItem {
  id: string;
  className: string;
  subjectName: string;
  date: string;
  time: string;
  roomNumber: string;
}

// Grading calculator helper
export function getGradeAndGpa(marks: number): { grade: string; gpa: number } {
  if (marks >= 80 && marks <= 100) return { grade: "A+", gpa: 5.0 };
  if (marks >= 70 && marks < 80) return { grade: "A", gpa: 4.0 };
  if (marks >= 60 && marks < 70) return { grade: "A-", gpa: 3.5 };
  if (marks >= 50 && marks < 60) return { grade: "B", gpa: 3.0 };
  if (marks >= 40 && marks < 50) return { grade: "C", gpa: 2.0 };
  if (marks >= 33 && marks < 40) return { grade: "D", gpa: 1.0 };
  if (marks >= 0 && marks < 33) return { grade: "F", gpa: 0.0 };
  return { grade: "Invalid", gpa: 0.0 };
}

export function calculateOverallResults(marksList: { subjectName: string; marks: number }[]): {
  subjectMarks: SubjectMark[];
  totalMarks: number;
  gpa: number;
  grade: string;
} {
  let isFailed = false;
  let totalGpaSum = 0;
  let totalMarks = 0;

  const subjectMarks: SubjectMark[] = marksList.map((m) => {
    const { grade, gpa } = getGradeAndGpa(m.marks);
    if (gpa === 0) {
      isFailed = true;
    }
    totalGpaSum += gpa;
    totalMarks += m.marks;

    return {
      subjectName: m.subjectName,
      marks: m.marks,
      grade,
      gpa,
    };
  });

  const averageGpa = marksList.length > 0 ? totalGpaSum / marksList.length : 0;
  let finalGpa = isFailed ? 0 : averageGpa;
  
  // Format GPA to 2 decimal places or keep 0
  finalGpa = Math.round(finalGpa * 100) / 100;

  let overallGrade = "F";
  if (!isFailed) {
    if (finalGpa === 5.0) overallGrade = "A+";
    else if (finalGpa >= 4.0) overallGrade = "A";
    else if (finalGpa >= 3.5) overallGrade = "A-";
    else if (finalGpa >= 3.0) overallGrade = "B";
    else if (finalGpa >= 2.0) overallGrade = "C";
    else if (finalGpa >= 1.0) overallGrade = "D";
    else overallGrade = "F";
  }

  return {
    subjectMarks,
    totalMarks,
    gpa: finalGpa,
    grade: overallGrade,
  };
}
