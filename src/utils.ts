import { StudentResult, calculateOverallResults } from "./types";

const BENGALI_NUMERALS: { [key: string]: string } = {
  "0": "০",
  "1": "১",
  "2": "২",
  "3": "৩",
  "4": "৪",
  "5": "৫",
  "6": "৬",
  "7": "৭",
  "8": "৮",
  "9": "৯",
  ".": ".",
};

export function toBengaliNumber(num: number | string | undefined | null): string {
  if (num === undefined || num === null) return "";
  const str = String(num);
  return str
    .split("")
    .map((char) => BENGALI_NUMERALS[char] || char)
    .join("");
}

export function getBengaliRank(rank: number): string {
  const ranks: { [key: number]: string } = {
    1: "১ম",
    2: "২য়",
    3: "৩য়",
    4: "৪র্থ",
    5: "৫ম",
    6: "৬ষ্ঠ",
    7: "৭ম",
    8: "৮ম",
    9: "৯ম",
    10: "১০ম",
  };
  return ranks[rank] || `${toBengaliNumber(rank)}তম`;
}

// Function to compute positions dynamically for a given array of students
// It groups by Class Name & Exam Type, sorts by GPA (desc) and then Total Marks (desc), 
// and returns a map or new list with positions.
export function computeRanks(students: StudentResult[]): (StudentResult & { rank: number; rankText: string })[] {
  // Group key is className + "||" + examType + "||" + year
  const groups: { [key: string]: StudentResult[] } = {};

  students.forEach((student) => {
    const groupKey = `${student.className}||${student.examType}||${student.year || 2026}`;
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(student);
  });

  const resultsWithRank: (StudentResult & { rank: number; rankText: string })[] = [];

  Object.keys(groups).forEach((key) => {
    const groupStudents = [...groups[key]];
    
    // Sort logic: 
    // 1. GPA (descending)
    // 2. If GPA is same, Total Marks (descending)
    // 3. Roll (ascending) as fallback
    groupStudents.sort((a, b) => {
      if (b.gpa !== a.gpa) {
        return b.gpa - a.gpa;
      }
      if (b.totalMarks !== a.totalMarks) {
        return b.totalMarks - a.totalMarks;
      }
      return a.roll - b.roll;
    });

    groupStudents.forEach((student, index) => {
      const position = index + 1;
      
      // If student has F (gpa is 0), do they get a rank? 
      // Usually F grades can be ranked at the bottom.
      resultsWithRank.push({
        ...student,
        rank: position,
        rankText: student.gpa > 0 ? getBengaliRank(position) : "অকৃতকার্য (F)",
      });
    });
  });

  return resultsWithRank;
}

export const KNOWN_CLASSES = [
  "প্লে",
  "কেজি",
  "১ম শ্রেণি",
  "২য় শ্রেণি",
  "৩য় শ্রেণি",
  "৪র্থ শ্রেণি",
  "৫ম শ্রেণি"
];

export const EXAM_TYPES = [
  "অর্ধবার্ষিক পরীক্ষা",
  "বার্ষিক পরীক্ষা",
  "নির্বাচনী পরীক্ষা",
  "প্রথম সাময়িক পরীক্ষা",
  "দ্বিতীয় সাময়িক পরীক্ষা",
];

export const DEFAULT_SUBJECTS = [
  "বাংলা",
  "ইংরেজি",
  "প্রাথমিক গণিত",
  "বাংলাদেশ ও বিশ্ব পরিচয়/পরিবেশ পরিচিত",
  "প্রাথমিক বিজ্ঞান",
  "ইসলাম ও নৈতিক শিক্ষা/আরবি",
  "হিন্দুধর্ম",
  "বাংলা ব্যাকারণ/সাধারণ জ্ঞান",
  "ইংরেজি গ্রামার/একটিভ ইংরেজি",
];
