import React from "react";
import { StudentResult } from "../types";
import { toBengaliNumber } from "../utils";
import { Printer, Milestone, Award, User, Hash, GraduationCap, School } from "lucide-react";

interface MarksheetPrintableProps {
  result: StudentResult & { rankText?: string };
  onClose?: () => void;
  showCloseBtn?: boolean;
}

export default function MarksheetPrintable({
  result,
  onClose,
  showCloseBtn = true,
}: MarksheetPrintableProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div id={`marksheet-${result.id}`} className="bg-white rounded-2xl shadow-xs border border-brand-light overflow-hidden max-w-3xl mx-auto p-1 md:p-6 print:p-0 print:border-0 print:shadow-none transition-all duration-300">
      {/* Print Controls (Hides when printing) */}
      <div className="flex justify-between items-center mb-6 p-4 bg-brand-light/20 rounded-xl border border-brand-light/60 print:hidden transition-colors duration-300">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Award className="w-4 h-4 text-brand-core" />
          মার্কশিট প্রিভিউ এবং প্রিন্ট
        </h3>
        <div className="flex gap-2">
          {showCloseBtn && onClose && (
            <button
              onClick={onClose}
              id="close-preview-btn"
              className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              বন্ধ করুন
            </button>
          )}
          <button
            onClick={handlePrint}
            id="print-action-btn"
            className="px-4 py-1.5 text-xs bg-brand-core hover:bg-brand-hover text-white rounded-lg flex items-center gap-1.5 shadow-xs transition duration-300 font-medium cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            ডাউনলোড/প্রিন্ট করুন
          </button>
        </div>
      </div>

      {/* Main Printable Area */}
      <div className="p-6 md:p-8 bg-slate-50/30 rounded-xl border-2 border-brand-light/80 print:bg-white print:p-6 relative marksheet-printable-card">
        
        {/* Watermark Background under academic credentials */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
          <img 
            src="/launcher.png" 
            alt="Watermark Logo" 
            className="w-72 h-72 md:w-80 md:h-80 object-contain rounded-full opacity-[0.08] print:opacity-[0.05] marksheet-watermark" 
            referrerPolicy="no-referrer"
          />
        </div>

        {/* School Transcript Top Header */}
        <div className="text-center pb-5 border-b-2 border-dashed border-slate-305 print:border-slate-800 relative z-10">
          <div className="inline-flex items-center justify-center p-0.5 bg-white border border-slate-200 rounded-full shadow-xs mb-2 print:bg-white print:p-0.5 w-[52px] h-[52px]">
            <img 
              src="/launcher.png" 
              alt="School Logo" 
              className="w-11 h-11 object-contain rounded-full marksheet-header-logo" 
              referrerPolicy="no-referrer" 
            />
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 print:text-black tracking-tight font-sans print:text-xl">
            পুষ্পকলি কিন্ডার গার্টেন স্কুল
          </h1>
          <p className="text-[11px] font-bold text-slate-500 print:text-slate-800 mt-1 uppercase tracking-wider font-mono print:text-[9px]">
            বুরাপাড়া হাইস্কুল এর পেছনে, আমলা, মিরপুর, কুষ্টিয়া। মোবাইল: ০১৭৪২২৭২৬১৪
          </p>
          <div className="mt-2.5 inline-block bg-brand-light text-brand-dark px-4 py-1 rounded-full text-xs font-bold border border-brand-light print:text-[10px] print:py-0.5 print:px-3">
            একাডেমিক ট্রান্সক্রিপ্ট / মার্কশিট ({result.examType} - {toBengaliNumber(result.year || 2026)})
          </div>
        </div>

        {/* Student Profile Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6 p-4 bg-white/85 rounded-lg border border-brand-light/90 print:bg-white print:border-slate-850 print:my-3 print:py-2.5 print:px-3 print:gap-2 transition-colors duration-300">
          <div className="space-y-2 print:space-y-1">
            <div className="flex items-center text-sm gap-2 text-slate-705 print:text-[11px]">
              <User className="w-4 h-4 text-slate-550 print:text-slate-700 shrink-0 print:w-3.5 print:h-3.5" />
              <span className="font-bold text-slate-450 w-24">শিক্ষার্থীর নাম :</span>
              <span className="font-bold text-slate-900 print:text-black">{result.name}</span>
            </div>
            
            <div className="flex items-center text-sm gap-2 text-slate-705 print:text-[11px]">
              <Milestone className="w-4 h-4 text-slate-550 print:text-slate-700 shrink-0 print:w-3.5 print:h-3.5" />
              <span className="font-bold text-slate-450 w-24">শ্রেণি :</span>
              <span className="font-medium text-slate-800 print:text-black bg-slate-100 print:bg-transparent px-2.5 py-0.5 rounded text-xs print:p-0 print:font-bold">
                {result.className}
              </span>
            </div>

            <div className="flex items-center text-sm gap-2 text-slate-705 print:text-[11px]">
              <GraduationCap className="w-4 h-4 text-slate-550 print:text-slate-700 shrink-0 print:w-3.5 print:h-3.5" />
              <span className="font-bold text-slate-455 w-24">গ্রুপ/শাখা :</span>
              <span className="font-medium text-slate-800 text-xs print:text-black bg-slate-50 print:bg-transparent px-2 rounded-lg print:p-0 print:font-bold">
                {result.section || "সাধারণ"}
              </span>
            </div>
          </div>

          <div className="space-y-2 md:border-l md:pl-6 border-slate-200 print:border-slate-350 print:space-y-1 print:pl-3">
            <div className="flex items-center text-sm gap-2 text-slate-705 print:text-[11px]">
              <Hash className="w-4 h-4 text-slate-550 print:text-slate-700 shrink-0 print:w-3.5 print:h-3.5" />
              <span className="font-bold text-slate-450 w-24">রোল নম্বর :</span>
              <span className="font-bold text-slate-900 print:text-black font-mono">
                {toBengaliNumber(result.roll)}
              </span>
            </div>

            <div className="flex items-center text-sm gap-2 text-slate-705 print:text-[11px]">
              <Award className="w-4 h-4 text-slate-850 print:text-slate-700 shrink-0 print:w-3.5 print:h-3.5" />
              <span className="font-bold text-slate-450 w-24">মেধাক্রম (Rank) :</span>
              <span className="font-extrabold text-slate-900 print:text-black">
                {result.rankText || "অনির্ধারিত"}
              </span>
            </div>

            <div className="flex items-center text-sm gap-2 text-slate-705 print:text-[11px]">
              <Milestone className="w-4 h-4 text-slate-550 print:text-slate-700 shrink-0 print:w-3.5 print:h-3.5" />
              <span className="font-bold text-slate-455 w-24">পরীক্ষা :</span>
              <span className="font-bold text-slate-800 print:text-black text-xs print:text-[11px]">
                {result.examType}
              </span>
            </div>

            <div className="flex items-center text-sm gap-2 text-slate-705 print:text-[11px]">
              <Milestone className="w-4 h-4 text-slate-550 print:text-slate-700 shrink-0 print:w-3.5 print:h-3.5" />
              <span className="font-bold text-slate-455 w-24">শিক্ষাবর্ষ/সাল :</span>
              <span className="font-bold text-slate-800 print:text-black text-xs font-sans print:text-[11px]">
                {toBengaliNumber(result.year || 2026)}
              </span>
            </div>
          </div>
        </div>

        {/* Academic Marks Grid */}
        <div className="overflow-x-auto my-6 border border-slate-200 print:border-slate-800 rounded-lg print:my-3">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 print:bg-slate-100 border-b border-slate-200 print:border-slate-800 text-slate-700 print:text-black">
                <th className="py-2.5 px-4 text-xs font-bold text-center border-r border-slate-200 print:border-slate-800 print:py-1.5 print:px-2">ক্র.নং</th>
                <th className="py-2.5 px-4 text-xs font-bold border-r border-slate-200 print:border-slate-800 print:py-1.5 print:px-2">विषয়ের নাম</th>
                <th className="py-2.5 px-4 text-xs font-bold text-center border-r border-slate-200 print:border-slate-800 print:py-1.5 print:px-2">প্রাপ্ত নম্বর (Marks)</th>
                <th className="py-2.5 px-4 text-xs font-bold text-center border-r border-slate-200 print:border-slate-800 print:py-1.5 print:px-2">প্রাপ্ত গ্রেড (Grade)</th>
                <th className="py-2.5 px-4 text-xs font-bold text-center print:py-1.5 print:px-2">গ্রেড পয়েন্ট (GPA)</th>
              </tr>
            </thead>
            <tbody>
              {result.subjectMarks.map((sub, index) => (
                <tr
                  key={index}
                  className="border-b border-slate-205 last:border-b-0 print:border-slate-800 text-slate-800 hover:bg-slate-100/30 print:bg-white"
                >
                  <td className="py-2.5 px-4 text-xs text-center font-mono border-r border-slate-200 print:border-slate-800 print:py-1.5 print:px-2 print:text-[11px]">
                    {toBengaliNumber(index + 1)}
                  </td>
                  <td className="py-2.5 px-4 text-xs font-semibold border-r border-slate-200 print:border-slate-800 text-slate-850 print:py-1.5 print:px-2 print:text-[11px]">
                    {sub.subjectName}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-center font-medium font-mono border-r border-slate-200 print:border-slate-800 print:py-1.5 print:px-2 print:text-[11px]">
                    {toBengaliNumber(sub.marks)}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-center font-bold border-r border-slate-200 print:border-slate-800 print:py-1.5 print:px-2 print:text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        sub.grade === "F"
                          ? "text-red-700 bg-red-50 print:text-red-800 print:bg-transparent"
                          : "text-slate-800 bg-slate-100 print:text-black print:bg-transparent"
                      }`}
                    >
                      {sub.grade}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-center font-mono font-bold print:py-1.5 print:px-2 print:text-[11px]">
                    {toBengaliNumber(sub.gpa.toFixed(2))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary Block */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-6 print:my-3 print:gap-2">
          <div className="p-3 bg-slate-100/50 print:bg-slate-50 rounded-lg border border-slate-205 print:border-slate-400 text-center flex flex-col justify-center print:p-2">
            <span className="text-[10px] text-slate-500 print:text-slate-700 uppercase font-bold print:text-[8px]">মোট নম্বর (Total Marks)</span>
            <span className="text-xl font-bold text-slate-900 print:text-black font-mono mt-1 print:text-base">
              {toBengaliNumber(result.totalMarks)}
            </span>
          </div>

          <div className="p-3 bg-slate-100/50 print:bg-slate-50 rounded-lg border border-slate-205 print:border-slate-400 text-center flex flex-col justify-center print:p-2">
            <span className="text-[10px] text-slate-500 print:text-slate-700 uppercase font-bold print:text-[8px]">জিপিএ (Average GPA)</span>
            <span className="text-xl font-bold text-slate-900 print:text-black font-mono mt-1 print:text-base">
              {toBengaliNumber(result.gpa.toFixed(2))}
            </span>
          </div>

          <div className="p-3 bg-slate-100/50 print:bg-slate-50 rounded-lg border border-slate-205 print:border-slate-400 text-center flex flex-col justify-center print:p-2">
            <span className="text-[10px] text-slate-505 print:text-slate-700 uppercase font-bold print:text-[8px]">সার্বিক ফলাফল (Grade)</span>
            <span className={`text-base font-extrabold mt-1 ${result.grade === "F" ? "text-red-700" : "text-slate-900"} print:text-black print:text-[13px]`}>
              {result.grade === "F" ? "FAILED (F)" : `PASSED (${result.grade})`}
            </span>
          </div>
        </div>

        {/* Remarks Section */}
        {result.remarks && (
          <div className="my-6 p-3 bg-slate-50 print:bg-transparent rounded-lg border border-slate-200 print:border-slate-800 text-sm print:my-2.5 print:py-1.5 print:px-2.5 text-xs">
            <span className="font-bold text-slate-705 print:text-black block mb-0.5">শিক্ষকের মন্তব্য :</span>
            <p className="text-slate-600 print:text-slate-800 italic">“ {result.remarks} ”</p>
          </div>
        )}

        {/* Grading Scale Guide */}
        <div className="mt-8 border-t border-slate-300 print:border-slate-850 pt-4 text-[10px] text-slate-400 print:text-slate-600 print:mt-4 print:pt-2">
          <p className="text-center font-bold mb-1 print:text-[9px]">গ্রেডিং নির্দেশিকা (Grading System Guide)</p>
          <div className="flex flex-wrap justify-between gap-1 max-w-lg mx-auto bg-white/50 print:bg-white p-2 rounded border border-slate-200 print:border-slate-850/50 print:p-1 print:text-[8px]">
            <span>৮০-১০০ = A+ (৫.০০)</span>
            <span>৭০-৭৯ = A (৪.০০)</span>
            <span>৬০-৬৯ = A- (৩.৫০)</span>
            <span>৫০-৫৯ = B (৩.০০)</span>
            <span>৪০-৪৯ = C (২.০০)</span>
            <span>৩৩-৩৯ = D (১.০০)</span>
            <span>০-৩২ = F (০.০০)</span>
          </div>
        </div>

        {/* Signature Line Area */}
        <div className="mt-14 grid grid-cols-2 gap-12 text-center pt-8 border-t border-slate-200 print:border-slate-350 print:mt-10 print:pt-4 print:gap-8">
          <div>
            <div className="h-10 print:h-6 animate-pulse"></div>
            <div className="border-t border-slate-400 print:border-slate-800 mx-auto w-3/4"></div>
            <p className="text-[11px] font-bold text-slate-600 print:text-black mt-1 print:text-[9px]">শ্রেণি শিক্ষকের স্বাক্ষর (Class Teacher)</p>
          </div>
          <div>
            <div className="h-10 print:h-6 animate-pulse"></div>
            <div className="border-t border-slate-400 print:border-slate-800 mx-auto w-3/4"></div>
            <p className="text-[11px] font-bold text-slate-600 print:text-black mt-1 print:text-[9px]">প্রধান শিক্ষকের স্বাক্ষর (Headmaster)</p>
          </div>
        </div>

        {/* Transcript Footer Info */}
        <div className="mt-6 text-center text-[10px] text-slate-400 print:text-slate-500 print:mt-4 print:text-[8px]">
          <p>This is a computer-generated academic transcript verified by Pushpokoli Kindergarten School.</p>
        </div>

      </div>
    </div>
  );
}
