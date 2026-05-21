import React, { useState } from "react";
import { StudentResult } from "../types";
import { KNOWN_CLASSES, EXAM_TYPES } from "../utils";
import MarksheetPrintable from "./MarksheetPrintable";
import { Search, GraduationCap, Calendar, Hash, ArrowRight, View } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface StudentSearchProps {
  students: StudentResult[];
  publishedConfig?: {
    publishedExam: string;
    isPublished: boolean;
    noticeText: string;
  };
}

export default function StudentSearch({ students, publishedConfig }: StudentSearchProps) {
  const [selectedClass, setSelectedClass] = useState<string>("৫ম শ্রেণি");
  const [selectedExam, setSelectedExam] = useState<string>("বার্ষিক পরীক্ষা");
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [rollNumber, setRollNumber] = useState<string>("১");
  
  const [searched, setSearched] = useState(false);
  const [foundResult, setFoundResult] = useState<StudentResult | null>(null);

  // Dynamically collect years available starting from 2026
  const uniqueYears = Array.from(
    new Set([2026, ...students.map((s) => s.year || 2026)])
  ).sort((a, b) => b - a);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);

    const rollInt = parseInt(rollNumber.trim(), 10);
    if (!rollInt) {
      setFoundResult(null);
      return;
    }

    // Find custom match including the selected year
    const found = students.find(
      (s) =>
        s.className === selectedClass &&
        s.examType === selectedExam &&
        (s.year || 2026) === selectedYear &&
        s.roll === rollInt
    );

    setFoundResult(found || null);
  };

  const isSearchAllowed = publishedConfig ? publishedConfig.isPublished : true;

  return (
    <div className="space-y-8">
      {/* Search Config Ribbon */}
      <div className="bg-white rounded-2xl shadow-xs border border-brand-light p-6 md:p-8 max-w-3xl mx-auto transition-all duration-300 print:hidden">
        <div className="text-center md:text-left mb-6">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 flex items-center justify-center md:justify-start gap-2.5">
            <Search className="w-5.5 h-5.5 text-brand-core transition-colors duration-300" />
            অনলাইন ফলাফল অনুসন্ধান
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            শিক্ষাবর্ষ/সাল, শ্রেণি, পরীক্ষার নাম এবং রোল নম্বর প্রদান করে মার্কশিট প্রদর্শন করুন।
          </p>
        </div>

        {!isSearchAllowed ? (
          <div className="p-8 text-center bg-amber-50 rounded-2xl border border-amber-200 text-amber-950 space-y-4">
            <div className="p-3 bg-amber-500 text-white rounded-full w-12 h-12 flex items-center justify-center mx-auto shadow-sm">
              <Search className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-black text-amber-900">
                ফলাফল অনুসন্ধান সাময়িকভাবে বন্ধ আছে
              </h3>
              <p className="text-xs sm:text-sm text-amber-700 leading-relaxed font-semibold">
                স্কুল প্রশাসনের নির্দেশনানুযায়ী বর্তমানে অনলাইন ফলাফল দেখার অপশন সাময়িকভাবে স্থগিত করা হয়েছে। নতুন নোটিশের জন্য অপেক্ষা করুন অথবা স্কুল কর্তৃপক্ষের সাথে যোগাযোগ করুন।
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="space-y-1.5 md:col-span-3">
              <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-brand-core/80" />
                শ্রেণি নির্বাচন করুন
              </label>
              <select
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setSearched(false);
                }}
                id="search-class-select"
                className="w-full bg-slate-50 rounded-lg px-3 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-brand-core focus:ring-1 focus:ring-brand-core text-slate-850 font-medium transition-all"
              >
                {KNOWN_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-core/80" />
                পরীক্ষার ধরন
              </label>
              <select
                value={selectedExam}
                onChange={(e) => {
                  setSelectedExam(e.target.value);
                  setSearched(false);
                }}
                id="search-exam-select"
                className="w-full bg-slate-50 rounded-lg px-3 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-brand-core focus:ring-1 focus:ring-brand-core text-slate-850 font-medium transition-all"
              >
                {EXAM_TYPES.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-core/80" />
                পরীক্ষার সাল/শিক্ষাবর্ষ
              </label>
              <select
                value={selectedYear}
                onChange={(e) => {
                  setSelectedYear(parseInt(e.target.value, 10));
                  setSearched(false);
                }}
                id="search-year-select"
                className="w-full bg-slate-50 rounded-lg px-3 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-brand-core focus:ring-1 focus:ring-brand-core text-slate-850 font-bold font-sans transition-all"
              >
                {uniqueYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-brand-core/80" />
                রোল নম্বর (ইংরেজিতে)
              </label>
              <div className="relative">
                <input
                  type="number"
                  placeholder="যেমন: ১ বা ২"
                  value={rollNumber}
                  onChange={(e) => {
                    setRollNumber(e.target.value);
                    setSearched(false);
                  }}
                  required
                  id="search-roll-input"
                  className="w-full bg-slate-50 rounded-lg pl-3 pr-10 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-brand-core focus:ring-1 focus:ring-brand-core text-slate-850 font-medium font-mono transition-all"
                />
                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-400">
                  <Hash className="w-4 h-4" />
                </div>
              </div>
            </div>

            <div className="md:col-span-12 pt-3 flex justify-end">
              <button
                type="submit"
                id="search-submit-btn"
                className="w-full md:w-auto bg-brand-core hover:bg-brand-hover text-white font-semibold text-sm px-6 py-2.5 rounded-lg shadow-xs shadow-brand-core/10 hover:shadow-md transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
              >
                ফলাফল অনুসন্ধান করুন
                <ArrowRight className="w-4 h-4 animate-pulse" />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Result Display / Not Found Banner */}
      <AnimatePresence mode="wait">
        {searched && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
            className="max-w-3xl mx-auto"
          >
            {foundResult ? (
              <div className="space-y-4">
                {/* Result header decoration */}
                <div className="bg-slate-100 border border-slate-200 rounded-lg p-4 text-slate-800 text-sm flex items-center gap-3 print:hidden">
                  <div className="bg-slate-900 text-white rounded-full p-1.5 shrink-0">
                    <View className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold">সাফল্য! </span> 
                    শিক্ষার্থীর ফলাফল খুঁজে পাওয়া গেছে। নিচে সম্পূর্ণ একাডেমিক ট্রান্সক্রিপ্ট দেওয়া হলো।
                  </div>
                </div>
                
                {/* Embedded dynamic marksheet preview */}
                <MarksheetPrintable result={{ ...foundResult }} showCloseBtn={false} />
              </div>
            ) : (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 flex flex-col items-center text-center space-y-4 max-w-lg mx-auto">
                <div className="bg-rose-100 text-rose-600 rounded-full p-4">
                  <Search className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-extrabold text-rose-955">ফলাফল পাওয়া যায়নি!</h3>
                  <p className="text-sm text-rose-700 font-medium">
                    দুঃখিত, <span className="font-bold font-mono">{selectedYear}</span> সালের <span className="font-bold font-mono">{selectedClass}</span> এর{" "}
                    <span className="font-bold">{selectedExam}</span> এর রোল নম্বর{" "}
                    <span className="font-mono bg-rose-100/50 px-2 py-0.5 rounded text-rose-800 font-bold">
                      {rollNumber}
                    </span>{" "}
                    এর জন্য কোনো তথ্য আমাদের ডাটাবেজে পাওয়া যায়নি।
                  </p>
                  <p className="text-xs text-rose-500 pt-2">
                    অনুগ্রহ করে সঠিক শিক্ষাবর্ষ/সাল, শ্রেণি, পরীক্ষা এবং রোল নম্বর সিলেক্ট করে পুনরায় চেষ্টা করুন। কোনো ভুল হলে শ্রেণি শিক্ষকের সাথে যোগাযোগ করুন।
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
