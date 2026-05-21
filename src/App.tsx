import React, { useState, useEffect } from "react";
import { StudentResult, ExamRoutineItem } from "./types";
import { INITIAL_STUDENTS, INITIAL_ROUTINE } from "./initialData";
import StudentSearch from "./components/StudentSearch";
import RoutineViewer from "./components/RoutineViewer";
import TeacherPortal from "./components/TeacherPortal";
import { toBengaliNumber } from "./utils";
import { 
  GraduationCap, 
  Calendar, 
  ShieldCheck, 
  School, 
  BookOpen, 
  Award, 
  FileSpreadsheet,
  Globe,
  RefreshCw,
  Clock,
  Home,
  Settings,
  Smartphone,
  Download,
  X,
  Share
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { collection, doc, onSnapshot, setDoc, deleteDoc, getDocs } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";

export default function App() {
  const [students, setStudents] = useState<StudentResult[]>([]);
  const [routines, setRoutines] = useState<ExamRoutineItem[]>([]);
  const [activeTab, setActiveTab] = useState<"home" | "search" | "routine" | "teacher">("home");
  const [loading, setLoading] = useState(true);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  // Result publication configuration
  const [publishedConfig, setPublishedConfig] = useState<{
    publishedExam: string;
    isPublished: boolean;
    noticeText: string;
  }>({
    publishedExam: "বার্ষিক পরীক্ষা",
    isPublished: true,
    noticeText: "বর্তমানে প্লে থেকে ৫ম শ্রেণির বার্ষিক পরীক্ষা ২০২৬ এর ফলাফল প্রকাশিত হয়েছে।"
  });

  const savePublishedConfig = async (config: {
    publishedExam: string;
    isPublished: boolean;
    noticeText: string;
  }) => {
    try {
      setPublishedConfig(config);
      await setDoc(doc(db, "portal_config", "config"), config);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "portal_config/config");
    }
  };
  
  // Theme state backed by LocalStorage
  const [activeTheme, setActiveTheme] = useState<string>(() => {
    return localStorage.getItem("sa_app_theme") || "emerald";
  });

  // Sync active theme with document-level dataset theme attribute for Tailwind v4
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", activeTheme);
    localStorage.setItem("sa_app_theme", activeTheme);
  }, [activeTheme]);

  // Real-time Firestore sync listeners
  useEffect(() => {
    let unsubscribeStudents = () => {};
    let unsubscribeRoutines = () => {};
    let unsubscribeConfig = () => {};

    try {
      unsubscribeStudents = onSnapshot(
        collection(db, "students_results"),
        (snapshot) => {
          const fetched: StudentResult[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            fetched.push({
              ...(data as StudentResult),
              year: data.year ? Number(data.year) : 2026,
            });
          });
          setStudents(fetched);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, "students_results");
        }
      );

      unsubscribeRoutines = onSnapshot(
        collection(db, "exam_routines"),
        (snapshot) => {
          const fetched: ExamRoutineItem[] = [];
          snapshot.forEach((docSnap) => {
            fetched.push(docSnap.data() as ExamRoutineItem);
          });
          setRoutines(fetched);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, "exam_routines");
        }
      );

      unsubscribeConfig = onSnapshot(
        doc(db, "portal_config", "config"),
        (docSnap) => {
          if (docSnap.exists()) {
            setPublishedConfig(docSnap.data() as {
              publishedExam: string;
              isPublished: boolean;
              noticeText: string;
            });
          } else {
            // Document does not exist. Initialize default config in Firestore.
            const defaultConfig = {
              publishedExam: "বার্ষিক পরীক্ষা",
              isPublished: true,
              noticeText: "বর্তমানে প্লে থেকে ৫ম শ্রেণির বার্ষিক পরীক্ষা ২০২৬ এর ফলাফল প্রকাশিত হয়েছে।"
            };
            setDoc(doc(db, "portal_config", "config"), defaultConfig).catch((err) => {
              handleFirestoreError(err, OperationType.WRITE, "portal_config/config");
            });
          }
          setLoading(false);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, "portal_config/config");
          setLoading(false);
        }
      );
    } catch (err) {
      console.error("Firestore sync error:", err);
      setLoading(false);
    }

    return () => {
      unsubscribeStudents();
      unsubscribeRoutines();
      unsubscribeConfig();
    };
  }, []);

  // Sync handlers to write dynamic items to Firestore
  const handleAddResult = async (newRes: StudentResult) => {
    try {
      await setDoc(doc(db, "students_results", newRes.id), newRes);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `students_results/${newRes.id}`);
    }
  };

  const handleUpdateResult = async (updatedRes: StudentResult) => {
    try {
      await setDoc(doc(db, "students_results", updatedRes.id), updatedRes);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `students_results/${updatedRes.id}`);
    }
  };

  const handleDeleteResult = async (id: string) => {
    try {
      await deleteDoc(doc(db, "students_results", id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `students_results/${id}`);
    }
  };

  const handleResetData = async () => {
    if (confirm("আপনি কি নিশ্চিতভাবে সকল ডাটা ডিলিট করে পোর্টালটি একদম নতুন ফ্রেশ অবস্থায় রিসেট করতে চান? এটি আপনার নিজস্ব এন্ট্রি করা সকল ডাটা মুছে ফেলবে!")) {
      try {
        setLoading(true);
        // Clear students
        const studentRef = collection(db, "students_results");
        const studentSnap = await getDocs(studentRef);
        for (const docSnap of studentSnap.docs) {
          await deleteDoc(docSnap.ref);
        }

        // Clear routines
        const routineRef = collection(db, "exam_routines");
        const routineSnap = await getDocs(routineRef);
        for (const docSnap of routineSnap.docs) {
          await deleteDoc(docSnap.ref);
        }

        alert("সকল ডাটা সফলভাবে মুছে ফেলা হয়েছে এবং সাইট সম্পূর্ণ রিসেট হয়েছে।");
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, "reset_all_data");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleAddRoutine = async (item: ExamRoutineItem) => {
    try {
      await setDoc(doc(db, "exam_routines", item.id), item);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `exam_routines/${item.id}`);
    }
  };

  const handleDeleteRoutine = async (id: string) => {
    try {
      await deleteDoc(doc(db, "exam_routines", id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `exam_routines/${id}`);
    }
  };

  const handleImportBackupData = async (backupObj: any) => {
    try {
      if (!backupObj || !backupObj.data) {
        throw new Error("ভুল ব্যাকআপ ফাইল ফরম্যাট বা শূন্য ডাটা পেয়েছেন!");
      }

      const { students_results, exam_routines, config } = backupObj.data;

      // 1. Restore config if present
      if (config) {
        await setDoc(doc(db, "portal_config", "config"), config);
      }

      // 2. Restore student results
      if (Array.isArray(students_results)) {
        for (const student of students_results) {
          await setDoc(doc(db, "students_results", student.id), student);
        }
      }

      // 3. Restore exam routines
      if (Array.isArray(exam_routines)) {
        for (const routine of exam_routines) {
          await setDoc(doc(db, "exam_routines", routine.id), routine);
        }
      }
    } catch (err) {
      console.error("Error importing backup:", err);
      throw err;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 border border-slate-205">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-8 h-8 text-slate-700 animate-spin" />
          <p className="text-sm font-bold text-slate-600">রেজাল্ট পোর্টাল লোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...</p>
        </div>
      </div>
    );
  }

  // Quick stats calculations
  const totalStudentsCount = students.length;
  const averagePassingRate = () => {
    if (students.length === 0) return 0;
    const passed = students.filter((s) => s.grade !== "F").length;
    return Math.round((passed / students.length) * 100);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-slate-200 selection:text-slate-900">
      
      {/* Absolute Announcement Top Ribbon */}
      <div className="bg-brand-core text-white text-center py-2 px-4 text-xs font-bold print:hidden tracking-wider shadow-xs flex items-center justify-center gap-2 transition-all duration-300">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
        </span>
        স্বাগতম পুষ্পকলি কিন্ডার গার্টেন স্কুল অনলাইন পোর্টাল-এ
      </div>

      {/* Institutional Top Navbar (Hidden on screen-print to maintain document elegance) */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-40 shadow-xs print:hidden transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row justify-between items-center gap-4">
          
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab("home")}>
              <div className="w-12 h-12 bg-white rounded-xl shadow-xs border border-slate-200 p-0.5 flex items-center justify-center shrink-0">
                <img 
                  src="/launcher.png" 
                  alt="School Logo" 
                  className="w-10 h-10 object-contain rounded-lg" 
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="text-left">
                <p className="text-xs font-black text-brand-core uppercase tracking-wider">স্বাগতম</p>
                <h1 className="text-base sm:text-lg md:text-xl font-extrabold text-slate-900 tracking-tight">
                  পুষ্পকলি কিন্ডার গার্টেন স্কুল
                </h1>
              </div>
            </div>

            {/* Theme Selector for Quick Change */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-1.5 rounded-xl ml-0 sm:ml-4">
              <span className="text-[9px] font-bold text-slate-400 uppercase px-1">থিম:</span>
              {[
                { id: "emerald", label: "সবুজ থিম", color: "bg-emerald-600" },
                { id: "navy", label: "নীল থিম", color: "bg-blue-600" },
                { id: "slate", label: "ধূসর থিম", color: "bg-slate-600" },
                { id: "amber", label: "সোনালী থিম", color: "bg-amber-600" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTheme(t.id)}
                  className={`w-4 h-4 rounded-full ${t.color} flex items-center justify-center relative transition transform hover:scale-110 cursor-pointer`}
                  title={t.label}
                  id={`theme-btn-${t.id}`}
                >
                  {activeTheme === t.id && (
                    <span className="absolute inset-0 border border-white rounded-full ring-2 ring-slate-800" />
                  )}
                </button>
              ))}
            </div>

            {/* Mobile App Shortcut Button */}
            <button
              onClick={() => setShowInstallGuide(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-750 border border-indigo-200 rounded-xl text-xs font-black transition cursor-pointer shadow-2xs"
              title="মোবাইল অ্যাপস ইন্সটল করুন"
            >
              <Smartphone className="w-3.5 h-3.5 text-indigo-650 animate-pulse" />
              <span>মোবাইল অ্যাপস</span>
            </button>
          </div>

          <nav className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/60 overflow-x-auto max-w-full">
            <button
              onClick={() => setActiveTab("search")}
              id="main-nav-search"
              className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all duration-300 whitespace-nowrap ${
                activeTab === "search"
                  ? "bg-brand-core text-white shadow-xs border border-brand-dark/10"
                  : "text-slate-500 hover:text-brand-core hover:bg-slate-50"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              ১. স্টুডেন্ট রেজাল্ট
            </button>
            
            <button
              onClick={() => setActiveTab("teacher")}
              id="main-nav-teacher"
              className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all duration-300 whitespace-nowrap ${
                activeTab === "teacher"
                  ? "bg-brand-core text-white shadow-xs border border-brand-dark/10"
                  : "text-slate-500 hover:text-brand-core hover:bg-slate-50"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              ২. শিক্ষক প্যানেল
            </button>
          </nav>

        </div>
      </header>

      {/* Hero Welcome banner (Hidden on Home landing page & printing) */}
      {activeTab !== "home" && (
        <section className="bg-gradient-to-br from-brand-light/40 via-white to-brand-light/20 border-b border-brand-light/80 print:hidden transition-all duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            
            <div className="lg:col-span-2 space-y-4 text-center lg:text-left">
              <div className="inline-flex items-center gap-1.5 bg-white text-slate-850 px-3 py-1 rounded-full text-xs font-bold shadow-xs border border-brand-light">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-core opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-core"></span>
                </span>
                {publishedConfig.publishedExam} ফলাফল অনলাইন সার্ভার সচল আছে
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                স্মার্ট উপায়ে আপনার পরীক্ষার <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-dark via-brand-core to-slate-750 font-black">ফলাফল দেখুন এবং রুটিন জানুন</span>
              </h2>
              <p className="text-sm text-slate-500 max-w-xl leading-relaxed">
                 সহজে দেখুন পুষ্পকলি কিন্ডার গার্টেন স্কুলের প্রতিটি শিক্ষার্থীর শ্রেণিভিত্তিক এবং বিষয়ভিত্তিক পরীক্ষার বিস্তারিত নম্বর পত্র গ্রেড হিসেবসহ ডাউনলোডযোগ্য ফরম্যাটে।
              </p>
            </div>

            {/* Micro Stats Widget */}
            <div className="bg-white/95 backdrop-blur-md rounded-xl shadow-xs border border-brand-light p-6 grid grid-cols-2 gap-4">
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-slate-400">নিবন্ধিত শিক্ষার্থী</span>
                <span className="text-2xl md:text-3xl font-bold text-brand-dark font-mono transition-colors duration-300">
                  {toBengaliNumber(totalStudentsCount)}
                </span>
                <span className="text-[10px] text-slate-500 mt-1 flex items-center gap-1.5 font-semibold">
                  <GraduationCap className="w-3.5 h-3.5 text-brand-core shrink-0 transition-colors duration-300" />
                  প্লে থেকে ৫ ম শ্রেণি
                </span>
              </div>
              
              <div className="flex flex-col border-l border-slate-100 pl-4">
                <span className="text-[10px] uppercase font-bold text-slate-400">গড় পাসের হার</span>
                <span className="text-2xl md:text-3xl font-bold text-brand-dark font-mono transition-colors duration-300">
                  {toBengaliNumber(averagePassingRate())}%
                </span>
                <span className="text-[10px] text-slate-500 mt-1 flex items-center gap-1.5 font-semibold">
                  <Award className="w-3.5 h-3.5 text-brand-core shrink-0 transition-colors duration-300" />
                  জিপিএ ৫ ভিত্তিক
                </span>
              </div>

              <div className="col-span-2 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5 font-medium">
                  <Globe className="w-3.5 h-3.5 text-brand-core shrink-0 transition-colors duration-300" />
                  ডিজিটাল একাডেমিয়া
                </span>
                <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-brand-core shrink-0 transition-colors duration-300" />
                  অনলাইন লাইভ ডেটাবেজ
                </span>
              </div>
            </div>

          </div>
        </section>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            {activeTab === "home" && (
              <div className="space-y-8 py-6 md:py-10">
                
                {/* Active Result Published Notification Bar */}
                {publishedConfig.isPublished && (
                  <motion.div 
                    initial={{ scale: 0.98, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-emerald-50/90 border border-emerald-200 rounded-2xl p-5 text-emerald-950 flex flex-col md:flex-row items-center justify-between gap-4 max-w-4xl mx-auto shadow-sm"
                  >
                    <div className="flex items-center gap-3 w-full md:w-auto text-center md:text-left flex-col md:flex-row">
                      <div className="p-3 bg-emerald-600 rounded-xl text-white shrink-0 shadow-xs">
                        <Award className="w-5.5 h-5.5 animate-bounce" />
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider block">চলতি ফলাফল নোটিশ</span>
                        <h4 className="text-sm sm:text-base font-black text-emerald-900 leading-tight">
                          বর্তমানে <span className="underline decoration-wavy decoration-emerald-500 font-bold">{publishedConfig.publishedExam}</span>-এর ফলাফল প্রকাশিত হয়েছে!
                        </h4>
                        <p className="text-xs text-emerald-800 font-bold">{publishedConfig.noticeText}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab("search")}
                      className="bg-emerald-600 hover:bg-emerald-700 hover:scale-103 font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md shadow-emerald-600/10 text-white w-full md:w-auto shrink-0 cursor-pointer"
                    >
                      রেজাল্ট দেখুন →
                    </button>
                  </motion.div>
                )}

                {/* Mobile App Install Invite Banner */}
                <motion.div 
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-5 max-w-4xl mx-auto shadow-lg relative overflow-hidden"
                >
                  <div className="absolute right-0 top-0 opacity-10 transform translate-x-12 -translate-y-12 select-none pointer-events-none">
                    <Smartphone className="w-56 h-56 text-white" />
                  </div>
                  
                  <div className="flex items-center gap-4 w-full md:w-auto text-center md:text-left flex-col md:flex-row relative z-10">
                    <div className="p-3.5 bg-white/10 rounded-2xl text-white shrink-0 shadow-inner flex items-center justify-center">
                      <Smartphone className="w-7 h-7 text-white animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] uppercase font-extrabold text-indigo-100 tracking-wider bg-indigo-500/40 border border-indigo-400/30 px-2.5 py-0.5 rounded-full w-max mx-auto md:mx-0 block">অফিশিয়াল মোবাইল অ্যাপ</span>
                      <h4 className="text-base sm:text-lg md:text-xl font-black leading-tight tracking-tight">
                        মোবাইল ফোনে "পুষ্পকলি রেজাল্ট পোর্টাল" অ্যাপ ইন্সটল করুন!
                      </h4>
                      <p className="text-xs text-indigo-100/90 font-medium">মোবাইল স্ক্রিনে সরাসরি একটি ক্লিকে এবং সহজ ইন্টারনেটে পরীক্ষার ফলাফল ও রুটিন দেখুন।</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowInstallGuide(true)}
                    className="bg-white text-indigo-700 hover:bg-slate-50 hover:scale-103 font-black text-xs px-5 py-3 rounded-2xl transition-all shadow-md w-full md:w-auto shrink-0 flex items-center justify-center gap-2 cursor-pointer z-10"
                  >
                    <Download className="w-4 h-4 text-indigo-700" />
                    মোবাইলে ইন্সটল করুন
                  </button>
                </motion.div>

                {/* Main 2-Option Options Section */}
                <div className="text-center max-w-2xl mx-auto space-y-3">
                  <div className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 px-3.5 py-1 rounded-full text-xs font-bold border border-slate-200 font-sans shadow-2xs">
                    পুষ্পকলি কিন্ডার গার্টেন স্কুল পোর্টাল
                  </div>
                  <h2 className="text-xl sm:text-2xl md:text-3.5xl font-black text-slate-900 tracking-tight leading-tight">
                    স্বাগতম পুষ্পকলি কিন্ডার গার্টেন স্কুল অনলাইন পোর্টাল-এ
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-lg mx-auto">
                    অনুগ্রহ করে নিচের যে কোন একটি অপশন নির্বাচন করুন। অভিভাবক ও শিক্ষার্থীরা রেজাল্ট দেখতে পারেন এবং শিক্ষকরা ড্যাশবোর্ডে প্রবেশ করতে পারেন।
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto pt-4 leading-normal">
                  
                  {/* Option 1: View Result */}
                  <div 
                    onClick={() => setActiveTab("search")}
                    className="group bg-white rounded-3xl border border-slate-200 p-6 md:p-8 hover:border-brand-core hover:shadow-xl hover:shadow-brand-core/5 transition-all duration-300 flex flex-col justify-between items-start gap-6 cursor-pointer transform hover:-translate-y-1 relative overflow-hidden"
                  >
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-brand-core transition-transform transform scale-x-0 group-hover:scale-x-100 duration-300"></div>
                    <div className="space-y-4 w-full">
                      <div className="p-4 bg-brand-light text-brand-dark rounded-2xl w-14 h-14 flex items-center justify-center shadow-2xs transition-colors duration-300 group-hover:bg-brand-core group-hover:text-white">
                        <FileSpreadsheet className="w-7 h-7" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-lg md:text-xl font-extrabold text-slate-900">
                          ফলাফল ও মার্কশিট অনুসন্ধান
                        </h3>
                        <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                          শিক্ষার্থীর শ্রেণি, রোল এবং পরীক্ষার বিষয়ভিত্তিক মার্কশিট নম্বর ও গ্রেডসহ দেখতে এবং ডাউনলোড প্রিন্ট করতে এখানে ক্লিক করুন।
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-dark bg-brand-light/70 px-4 py-2 rounded-xl group-hover:bg-brand-core group-hover:text-white transition-all duration-300 shadow-2xs">
                      রেজাল্ট দেখুন →
                    </span>
                  </div>

                  {/* Option 2: Teacher Portal */}
                  <div 
                    onClick={() => setActiveTab("teacher")}
                    className="group bg-white rounded-3xl border border-slate-200 p-6 md:p-8 hover:border-slate-800 hover:shadow-xl hover:shadow-slate-600/5 transition-all duration-300 flex flex-col justify-between items-start gap-6 cursor-pointer transform hover:-translate-y-1 relative overflow-hidden"
                  >
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-slate-900 transition-transform transform scale-x-0 group-hover:scale-x-100 duration-300"></div>
                    <div className="space-y-4 w-full">
                      <div className="p-4 bg-slate-100 text-slate-700 rounded-2xl w-14 h-14 flex items-center justify-center shadow-2xs transition-colors duration-300 group-hover:bg-slate-900 group-hover:text-white">
                        <ShieldCheck className="w-7 h-7" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-lg md:text-xl font-extrabold text-slate-900">
                          শিক্ষক ও এডমিন প্যানেল
                        </h3>
                        <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                          শিক্ষক ও এডমিনদের জন্য নির্ধারিত স্থান। এখান থেকে নতুন মার্কশিট তৈরি, রুটিন আপডেট এবং কোন পরীক্ষার ফলাফল প্রকাশ করা হবে তা নির্বাচন করুন।
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 bg-slate-100 px-4 py-2 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition-all duration-300 shadow-2xs">
                      এডমিন প্রবেশদ্বার →
                    </span>
                  </div>

                </div>

              </div>
            )}

            {activeTab === "search" && (
              <StudentSearch 
                students={students} 
                publishedConfig={publishedConfig}
              />
            )}

            {activeTab === "routine" && (
              <RoutineViewer routineList={routines} />
            )}

            {activeTab === "teacher" && (
              <TeacherPortal
                students={students}
                routineList={routines}
                onAddResult={handleAddResult}
                onUpdateResult={handleUpdateResult}
                onDeleteResult={handleDeleteResult}
                onResetData={handleResetData}
                onAddRoutine={handleAddRoutine}
                onDeleteRoutine={handleDeleteRoutine}
                publishedConfig={publishedConfig}
                onUpdatePublishedConfig={savePublishedConfig}
                onImportBackupData={handleImportBackupData}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Institutional Footer (Hidden on print) */}
      <footer className="bg-slate-950 border-t border-slate-900 text-slate-300 py-8 print:hidden mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <h3 className="text-white font-extrabold text-base sm:text-lg tracking-tight">পুষ্পকলি কিন্ডার গার্টেন স্কুল</h3>
          <div className="text-xs sm:text-sm text-slate-400 leading-relaxed font-sans max-w-2xl mx-auto">
            <p>ঠিকানা: বুরাপাড়া হাইস্কুল এর পেছনে, আমলা, মিরপুর, কুষ্টিয়া।</p>
            <p>মোবাইল: ০১৭৪২২৭২৬১৪ | সময়সূচী: (সকাল ০৮:০০ - দুপুর ০১.৩০)</p>
          </div>
          <div className="pt-4 border-t border-slate-900 text-[10px] text-slate-600 font-bold">
            <p>© ২০২৬ পুষ্পকলি কিন্ডার গার্টেন স্কুল। সর্বস্বত্ব সংরক্ষিত।</p>
          </div>
        </div>
      </footer>

      {/* PWA INSTALLATION GUIDE MODAL */}
      {showInstallGuide && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto font-sans">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200"
          >
            {/* Header banner */}
            <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white p-6 relative">
              <button 
                onClick={() => setShowInstallGuide(false)}
                className="absolute right-4 top-4 p-2 bg-black/10 hover:bg-black/20 text-white rounded-full transition cursor-pointer"
                title="বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
              
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/10 rounded-xl">
                  <Smartphone className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight leading-tight">মোবাইল অ্যাপ ইন্সটলেশন গাইড</h3>
                  <p className="text-xs text-indigo-100 font-medium pt-0.5">১ ক্লিকে আপনার হোমস্ক্রিনে অ্যাপটি সেট করুন</p>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              
              {/* Launcher preview */}
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 text-left">
                <img 
                  src="/launcher.png" 
                  alt="App Icon" 
                  className="w-16 h-16 rounded-2xl shadow-md border border-slate-200 shrink-0 object-cover" 
                  referrerPolicy="no-referrer"
                />
                <div className="space-y-0.5">
                  <h4 className="text-sm font-black text-slate-800">পুষ্পকলি রেজাল্ট পোর্টাল</h4>
                  <p className="text-[11px] text-slate-500 font-bold flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-indigo-650" />
                    মোবাইল-বান্ধব অফিশিয়াল ওয়েব অ্যাপ (PWA)
                  </p>
                  <p className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold w-max">সহজ ও সুরক্ষিত</p>
                </div>
              </div>

              {/* Instructions divided by Mobile Brands */}
              <div className="space-y-5 text-left">
                <div className="border-b border-indigo-100 pb-2">
                  <span className="text-xs font-black text-indigo-900 border-b-2 border-indigo-600 pb-2 uppercase tracking-wide">১. অ্যান্ড্রয়েড ফোন ব্যবহারকারীদের জন্য (Samsung, Xiaomi, Symphony ইত্যাদি)</span>
                </div>
                
                <div className="space-y-3.5">
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-indigo-50 text-indigo-700 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">১</div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">আপনার মোবাইলের <span className="text-indigo-700 font-extrabold font-sans">Chrome</span> (ক্রোম) ব্রাউজার দিয়ে এই পোর্টালে ঢুকুন।</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-indigo-50 text-indigo-700 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">২</div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                      ব্রাউজারের উপরে ডান পাশের <span className="font-extrabold text-slate-800">৩-ডট মেনু ( ⋮ )</span> আইকনে চাপ দিন।
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-indigo-50 text-indigo-700 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">৩</div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold flex-wrap">
                      মেনু থেকে <span className="font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">"Install App"</span> অথবা <span className="font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">"Add to Home Screen"</span> (হোম স্ক্রিনে যোগ করুন) অপশনটি সিলেক্ট করুন।
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-indigo-50 text-indigo-700 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">৪</div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                      স্ক্রিনে আসা <span className="font-extrabold text-slate-800">"Install"</span> বাটনে চাপ দিলেই কয়েক সেকেন্ডে এটি অ্যাপ আকারে মোবাইলে সেট হয়ে যাবে!
                    </p>
                  </div>
                </div>

                <div className="border-b border-indigo-100 pb-2 pt-2">
                  <span className="text-xs font-black text-indigo-900 border-b-2 border-indigo-600 pb-2 uppercase tracking-wide">২. আইফোন (iPhone / iOS) ব্যবহারকারীদের জন্য</span>
                </div>

                <div className="space-y-3.5">
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-slate-100 text-slate-700 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">১</div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">আপনার আইফোনের <span className="text-blue-700 font-extrabold font-sans">Safari</span> (সাফারি) ব্রাউজার দিয়ে এই পোর্টালে ঢুকুন।</p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-slate-100 text-slate-700 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">২</div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold flex items-center gap-1.5 flex-wrap">
                      সাফারি ব্রাউজারের নিচে স্ক্রিনে থাকা <span>শেয়ার আইকন</span>
                      <span className="inline-flex p-1 bg-slate-100 rounded text-slate-700 border border-slate-200">
                        <Share className="w-3.5 h-3.5" />
                      </span>
                      এ আলতো চাপ দিন।
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-slate-100 text-slate-700 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">৩</div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                      একটু নিচে স্ক্রল করে <span className="font-extrabold text-slate-800">"Add to Home Screen"</span> (হোম স্ক্রিনে যোগ করুন) অপশনটিতে চাপ দিন।
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-6 h-6 bg-slate-100 text-slate-700 rounded-full font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">৪</div>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                      উপরে ডান পাশের <span className="font-extrabold text-indigo-700">"Add"</span> লিখায় ক্লিক করলে এটি চিরটারে আপনার আইফোন ড্যাশবোর্ডে অ্যাপ হিসেবে ইন্সটল হয়ে যাবে।
                    </p>
                  </div>
                </div>

              </div>

              {/* Install Benefits Warning */}
              <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-[11px] text-slate-500 leading-relaxed font-medium space-y-1 text-left">
                <p className="font-extrabold text-indigo-900">💡 অ্যাপ ইন্সটল করার চমৎকার সুবিধাসমূহ:</p>
                <p>• বারবার ব্রাউজার খুলে লিংক টাইপ করার প্রয়োজন নেই, মোবাইল স্ক্রিন থেকেই সরাসরি চালু করা যাবে।</p>
                <p>• ডাটা খরচ অত্যধিক কমে যাবে এবং সাইটটি ওয়ান-ক্লিকে সুপার ফার্স্ট স্পিডে লোড হবে।</p>
              </div>

            </div>

            {/* Bottom buttons */}
            <div className="p-5 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-xs transition cursor-pointer"
              >
                বুঝেছি, ঠিক আছে
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
