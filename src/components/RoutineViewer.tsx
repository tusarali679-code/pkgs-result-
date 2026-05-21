import React, { useState } from "react";
import { ExamRoutineItem } from "../types";
import { KNOWN_CLASSES, toBengaliNumber } from "../utils";
import { Calendar, Clock, MapPin, Printer, HelpCircle, Sparkles, Filter } from "lucide-react";
import { motion } from "motion/react";

interface RoutineViewerProps {
  routineList: ExamRoutineItem[];
}

export default function RoutineViewer({ routineList }: RoutineViewerProps) {
  const [selectedClass, setSelectedClass] = useState<string>("৫ম শ্রেণি");

  const filteredRoutine = routineList.filter((item) => item.className === selectedClass);

  const handlePrint = () => {
    window.print();
  };

  // Convert date string into friendly Bengali text
  const getFriendlyBengaliDate = (dateStr: string): string => {
    try {
      const date = new Date(dateStr);
      const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      return date.toLocaleDateString('bn-BD', options);
    } catch {
      return toBengaliNumber(dateStr);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto print:bg-white print:border-none print:shadow-none">
      
      {/* Selector Ribbon: Hidden during print */}
      <div className="bg-white rounded-xl shadow-xs border border-brand-light p-6 flex flex-col md:flex-row justify-between items-center gap-4 print:hidden transition-all duration-300">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-brand-light text-brand-dark rounded-xl transition-colors duration-300">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-bold text-slate-900">পরীক্ষার সময়সূচী / রুটিন</h2>
            <p className="text-xs text-slate-400">আপনার শ্রেণি নির্বাচন করে পরীক্ষার রুটিন দেখে নিন এবং প্রিন্ট করে রাখুন।</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 whitespace-nowrap">
            <Filter className="w-3.5 h-3.5 text-brand-core" />
            শ্রেণি ফিল্টার:
          </div>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            id="routine-class-filter"
            className="bg-slate-50 border border-slate-200 text-slate-800 rounded-lg px-3 py-1.5 text-xs font-bold focus:outline-none focus:border-brand-core focus:ring-1 focus:ring-brand-core"
          >
            {KNOWN_CLASSES.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>

          <button
            onClick={handlePrint}
            id="print-routine-btn"
            className="bg-brand-core hover:bg-brand-hover text-white font-semibold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-xs hover:shadow shadow-brand-core/10 transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            প্রিন্ট করুন
          </button>
        </div>
      </div>

      {/* Main Printable Routine Cards or Table */}
      <div className="bg-white rounded-xl shadow-xs border border-brand-light p-6 md:p-8 print:p-0 print:shadow-none print:border-0 transition-all duration-300 routine-printable-card">
        
        {/* Print Header only displayed on print */}
        <div className="hidden print:block text-center pb-6 border-b-2 border-slate-850 mb-6 font-sans">
          <h1 className="text-2xl font-black text-black">পুষ্পকলি কিন্ডার গার্টেন স্কুল</h1>
          <p className="text-[11px] text-slate-700 tracking-wide mt-1 font-bold">Address: বুরাপাড়া হাইস্কুল এর পেছনে, আমলা, মিরপুর, কুষ্টিয়া । মোবাইল: ০১৭৪২২৭২৬১৪</p>
          <p className="text-xs text-slate-600 tracking-wider">চলতি অর্ধবার্ষিক ও বার্ষিক পরীক্ষার সময়সূচী</p>
          <div className="mt-3 text-sm font-bold bg-slate-50 inline-block px-4 py-1.5 border border-slate-200 rounded text-black">
            রুটিন: {selectedClass}
          </div>
        </div>

        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 print:pb-0 print:border-0">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 print:text-black">
              শ্রেণি: <span className="text-brand-dark print:text-black font-extrabold transition-colors duration-300">{selectedClass}</span>
            </h3>
            <p className="text-xs text-slate-400 font-medium print:hidden flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 inline text-brand-core transition-colors duration-300" />
              নীচের বিষয়গুলো নিয়মিত রিভিশন দিন এবং পরীক্ষার সময়সূচী মনোযোগ দিয়ে অনুসরণ করুন।
            </p>
          </div>
          <span className="text-xs font-mono font-semibold bg-brand-light text-brand-dark px-3 py-1 rounded-full print:hidden transition-colors duration-300">
            মোট বিষয়: {toBengaliNumber(filteredRoutine.length)} টি
          </span>
        </div>

        {filteredRoutine.length > 0 ? (
          /* Printed layout table works the absolute best for routine charts */
          <div className="overflow-hidden border border-slate-200 rounded-lg print:border-slate-800">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-slate-50 to-slate-100/30 print:from-white print:to-white border-b border-slate-200 print:border-slate-800 text-slate-700 print:text-black">
                  <th className="py-2.5 px-4 text-xs font-bold text-center border-r border-slate-200 print:border-slate-800 w-16">ক্র.নং</th>
                  <th className="py-2.5 px-4 text-xs font-bold border-r border-slate-200 print:border-slate-800">পরীক্ষার বিষয়</th>
                  <th className="py-2.5 px-4 text-xs font-bold border-r border-slate-200 print:border-slate-800">তারিখ ও বার</th>
                  <th className="py-2.5 px-4 text-xs font-bold border-r border-slate-200 print:border-slate-800">সময়</th>
                  <th className="py-2.5 px-4 text-xs font-bold text-center">কক্ষ নম্বর</th>
                </tr>
              </thead>
              <tbody>
                {filteredRoutine.map((item, index) => {
                  return (
                    <tr
                      key={item.id}
                      className="border-b last:border-b-0 border-slate-205 print:border-slate-800 text-slate-800 hover:bg-slate-50/50 print:hover:bg-transparent"
                    >
                      <td className="py-3 px-4 text-center font-bold font-mono text-slate-400 border-r border-slate-200 print:border-slate-800">
                        {toBengaliNumber(index + 1)}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 print:text-black border-r border-slate-200 print:border-slate-800 text-xs md:text-sm">
                        {item.subjectName}
                      </td>
                      <td className="py-3 px-4 border-r border-slate-200 print:border-slate-800">
                        <span className="text-slate-850 print:text-black text-xs md:text-sm font-semibold">
                          {getFriendlyBengaliDate(item.date)}
                        </span>
                        <div className="text-[10px] text-slate-400 print:text-slate-500 font-mono mt-0.5">
                          {toBengaliNumber(item.date)}
                        </div>
                      </td>
                      <td className="py-3 px-4 border-r border-slate-200 print:border-slate-800 font-medium">
                        <div className="flex items-center gap-1.5 text-slate-705 print:text-black text-xs md:text-sm">
                          <Clock className="w-3.5 h-3.5 text-slate-400 print:text-black" />
                          <span>{item.time}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-bold font-mono text-slate-900 print:text-black">
                        <div className="inline-flex items-center gap-1 justify-center">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 print:text-black" />
                          <span>{toBengaliNumber(item.roomNumber)}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 bg-slate-50 rounded-lg border border-dashed border-slate-200 print:hidden">
            <HelpCircle className="w-12 h-12 text-slate-350 mx-auto mb-2" />
            <h4 className="font-bold text-slate-600">কোনো রুটিন পাওয়া যায়নি!</h4>
            <p className="text-xs text-slate-400 mt-1">
              শ্রেণি: {selectedClass} এর জন্য এখনও কোনো পরীক্ষার রুটিন আপলোড করা হয়নি।
            </p>
            <p className="text-[11px] text-slate-500 mt-2 font-bold">
              প্যানেলে নতুন রুটিন যুক্ত করতে শিক্ষক পোর্টালে লগইন করুন।
            </p>
          </div>
        )}

        {/* Routine Notes */}
        <div className="mt-8 bg-slate-50 print:bg-transparent rounded-lg p-4 border border-slate-205 print:border-0 text-xs text-slate-700 print:text-black print:p-0">
          <h5 className="font-bold mb-1.5 text-slate-900 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-slate-400" />
            গুরুত্বপূর্ণ নির্দেশাবলী:
          </h5>
          <ul className="list-disc list-inside space-y-1 text-slate-500 print:text-slate-800 leading-relaxed md:ml-1 font-medium">
            <li>পরীক্ষার্থীকে অবশ্যই পরীক্ষার ৩০ মিনিট পূর্বে নিজ নিজ আসনে উপস্থিত হতে হবে।</li>
            <li>পরীক্ষার মূল প্রবেশপত্র এবং প্রয়োজনীয় কলম, জ্যামিতি বক্স সঙ্গে আনতে হবে।</li>
            <li>কোনো পরীক্ষার দিন অনিবার্য কারণে পরিবর্তিত হলে অবশ্যই নোটিসে জানানো হবে।</li>
          </ul>
        </div>

      </div>
    </div>
  );
}
