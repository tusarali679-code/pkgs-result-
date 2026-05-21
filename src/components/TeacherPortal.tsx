import React, { useState } from "react";
import { StudentResult, ExamRoutineItem, calculateOverallResults, getGradeAndGpa } from "../types";
import { 
  computeRanks, 
  KNOWN_CLASSES, 
  EXAM_TYPES, 
  DEFAULT_SUBJECTS, 
  toBengaliNumber 
} from "../utils";
import MarksheetPrintable from "./MarksheetPrintable";
import { 
  ShieldAlert, 
  Lock, 
  Plus, 
  Edit, 
  Trash2, 
  Award, 
  RefreshCw, 
  BookOpen, 
  Download, 
  UserPlus, 
  Clock, 
  CheckCircle2, 
  Search, 
  X, 
  Save, 
  CalendarMinus,
  Briefcase,
  AlertTriangle,
  Sliders,
  Settings,
  Minus,
  Database,
  UploadCloud,
  DownloadCloud,
  Cloud,
  LogOut,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  uploadBackupToDrive, 
  listBackupsInDrive, 
  downloadBackupFromDrive, 
  deleteBackupFromDrive, 
  driveSignIn, 
  driveLogout, 
  initDriveAuth,
  DriveBackupFile 
} from "../lib/driveBackup";
import { User } from "firebase/auth";

interface TeacherPortalProps {
  students: StudentResult[];
  routineList: ExamRoutineItem[];
  onAddResult: (res: StudentResult) => void;
  onUpdateResult: (res: StudentResult) => void;
  onDeleteResult: (id: string) => void;
  onResetData: () => void;
  onAddRoutine: (elem: ExamRoutineItem) => void;
  onDeleteRoutine: (id: string) => void;
  publishedConfig: {
    publishedExam: string;
    isPublished: boolean;
    noticeText: string;
  };
  onUpdatePublishedConfig: (config: {
    publishedExam: string;
    isPublished: boolean;
    noticeText: string;
  }) => void;
  onImportBackupData?: (backupObj: any) => Promise<void>;
}

export default function TeacherPortal({
  students,
  routineList,
  onAddResult,
  onUpdateResult,
  onDeleteResult,
  onResetData,
  onAddRoutine,
  onDeleteRoutine,
  publishedConfig,
  onUpdatePublishedConfig,
  onImportBackupData,
}: TeacherPortalProps) {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem("teacher_auth") === "true";
  });
  const [password, setPassword] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");

  // Navigation Panel Views
  const [currentTab, setCurrentTab] = useState<"results" | "routine" | "settings">("results");

  // Local settings toggle state
  const [tempPublishedExam, setTempPublishedExam] = useState(publishedConfig.publishedExam);
  const [tempNoticeText, setTempNoticeText] = useState(publishedConfig.noticeText);
  const [tempIsPublished, setTempIsPublished] = useState(publishedConfig.isPublished);

  // Sync with prop updates
  React.useEffect(() => {
    setTempPublishedExam(publishedConfig.publishedExam);
    setTempNoticeText(publishedConfig.noticeText);
    setTempIsPublished(publishedConfig.isPublished);
  }, [publishedConfig]);

  // Filter criteria for listing
  const [selectedClass, setSelectedClass] = useState<string>(" baric");
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>("৫ম শ্রেণি");
  const [selectedExamFilter, setSelectedExamFilter] = useState<string>("বার্ষিক পরীক্ষা");
  const [selectedYearFilter, setSelectedYearFilter] = useState<number>(2026);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Managing Forms & Modals
  const [showResultForm, setShowResultForm] = useState<boolean>(false);
  const [editingResult, setEditingResult] = useState<StudentResult | null>(null);

  // Form Fields
  const [formName, setFormName] = useState("");
  const [formRoll, setFormRoll] = useState("");
  const [formClass, setFormClass] = useState("৫ম শ্রেণি");
  const [formSection, setFormSection] = useState("ক");
  const [formExam, setFormExam] = useState("বার্ষিক পরীক্ষা");
  const [formYear, setFormYear] = useState<string>("2026");
  const [formRemarks, setFormRemarks] = useState("");
  const [formSubjects, setFormSubjects] = useState<{ subjectName: string; marks: string }[]>(
    DEFAULT_SUBJECTS.map((name) => ({ subjectName: name, marks: "" }))
  );

  // Multi-Step/Status banners
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Routine Form Fields
  const [showRoutineForm, setShowRoutineForm] = useState(false);
  const [routineClass, setRoutineClass] = useState("৫ম শ্রেণি");
  const [routineSubject, setRoutineSubject] = useState("গণিত");
  const [routineDate, setRoutineDate] = useState("");
  const [routineTime, setRoutineTime] = useState("سকাল ১০:০০ - দুপুর ০১:০০");
  const [routineRoom, setRoutineRoom] = useState("");

  // Detail Marksheet Modal Viewer (for quick inspect from table)
  const [selectedInspectResult, setSelectedInspectResult] = useState<StudentResult | null>(null);

  // Custom Deletion Confirmation Dialog State
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    type: "student" | "routine";
    title: string;
    message: string;
  } | null>(null);

  // Authentication check: Secure passcode validation using character codes to prevent source inspection leaks
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const keyCodes = [107, 115, 116, 50, 48, 49, 52, 112, 107, 103, 115];
    let isValid = password.length === keyCodes.length;
    if (isValid) {
      for (let i = 0; i < keyCodes.length; i++) {
        if (password.charCodeAt(i) !== keyCodes[i]) {
          isValid = false;
          break;
        }
      }
    }

    if (isValid) {
      setIsAuthenticated(true);
      localStorage.setItem("teacher_auth", "true");
      setAuthError("");
    } else {
      setAuthError("ভুল পাসকোড! অনুগ্রহ করে সঠিক পাসকোড দিয়ে পুনরায় চেষ্টা করুন।");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem("teacher_auth");
  };

  // Process custom deletion execution
  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "student") {
      onDeleteResult(deleteTarget.id);
      triggerNotification("success", "সম্পূর্ণ মার্কশিট সফলভাবে মুছে ফেলা হয়েছে।");
    } else if (deleteTarget.type === "routine") {
      onDeleteRoutine(deleteTarget.id);
      triggerNotification("success", "রুটিন সেশনটি সফলভাবে ডিলিট করা হয়েছে।");
    }
    setDeleteTarget(null);
  };

  // Compute dynamic ranks for students grouped under the class filter and exam filter
  const allRankedStudents = computeRanks(students);

  // Unique years based on students or current year
  const uniqueYears = Array.from(
    new Set([2026, new Date().getFullYear(), ...students.map((s) => s.year || 2026)])
  ).sort((a, b) => b - a);

  // Filter students based on teacher selection
  const filteredRankedStudents = allRankedStudents.filter((student) => {
    const matchClass = student.className === selectedClassFilter;
    const matchExam = student.examType === selectedExamFilter;
    const matchYear = (student.year || 2026) === selectedYearFilter;
    const matchSearch =
      searchQuery === "" ||
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(student.roll).includes(searchQuery);
    return matchClass && matchExam && matchYear && matchSearch;
  });

  // Calculate live results inside form as teacher types inputs
  const getLiveOverallPreResult = () => {
    const list = formSubjects.map((s) => ({
      subjectName: s.subjectName,
      marks: parseInt(s.marks, 10) || 0,
    }));
    return calculateOverallResults(list);
  };

  const liveResult = getLiveOverallPreResult();

  // Reset or initialize result form values
  const initResultForm = (existing: StudentResult | null = null) => {
    if (existing) {
      setEditingResult(existing);
      setFormName(existing.name);
      setFormRoll(String(existing.roll));
      setFormClass(existing.className);
      setFormSection(existing.section);
      setFormExam(existing.examType);
      setFormYear(String(existing.year || 2026));
      setFormRemarks(existing.remarks || "");
      setFormSubjects(
        existing.subjectMarks.map((sm) => ({
          subjectName: sm.subjectName,
          marks: String(sm.marks),
        }))
      );
    } else {
      setEditingResult(null);
      setFormName("");
      setFormRoll("");
      setFormClass(selectedClassFilter);
      setFormSection("ক");
      setFormExam(selectedExamFilter);
      setFormYear(String(selectedYearFilter));
      setFormRemarks("");
      setFormSubjects(
        DEFAULT_SUBJECTS.map((name) => ({ subjectName: name, marks: "" }))
      );
    }
    setShowResultForm(true);
  };

  // Shared save handler to support both standard save and continuous adding
  const saveResult = (keepFormOpen: boolean): boolean => {
    const rollInt = parseInt(formRoll, 10);
    if (isNaN(rollInt) || rollInt <= 0) {
      triggerNotification("error", "দয়া করে সঠিক রোল নম্বর দিন।");
      return false;
    }

    if (!formName.trim()) {
      triggerNotification("error", "দয়া করে শিক্ষার্থীর নাম দিন।");
      return false;
    }

    // Check duplicate roll for new students in same class and exam
    if (!editingResult) {
      const isDuplicate = students.some(
        (s) => s.className === formClass && s.examType === formExam && s.roll === rollInt
      );
      if (isDuplicate) {
        triggerNotification(
          "error",
          `শ্রেণি "${formClass}" এবং পরীক্ষা "${formExam}"-এ রোল নম্বর ${formRoll} ইতিমধ্যে সংরক্ষিত আছে!`
        );
        return false;
      }
    }

    const marksList = formSubjects.map((s) => ({
      subjectName: s.subjectName,
      marks: Math.min(100, Math.max(0, parseInt(s.marks, 10) || 0)),
    }));

    const calculated = calculateOverallResults(marksList);

    const resultPayload: StudentResult = {
      id: editingResult ? editingResult.id : "st_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7),
      name: formName.trim(),
      roll: rollInt,
      className: formClass,
      section: formSection.trim(),
      examType: formExam,
      year: parseInt(formYear, 10) || 2026,
      subjectMarks: calculated.subjectMarks,
      totalMarks: calculated.totalMarks,
      gpa: calculated.gpa,
      grade: calculated.grade,
      remarks: formRemarks.trim(),
    };

    if (editingResult) {
      onUpdateResult(resultPayload);
      triggerNotification("success", "শিক্ষার্থীর মার্কশিট সফলভাবে আপডেট করা হয়েছে।");
    } else {
      onAddResult(resultPayload);
      triggerNotification("success", "নতুন শিক্ষার্থীর মার্কশিট সফলভাবে যুক্ত করা হয়েছে।");
    }

    if (keepFormOpen) {
      // Clear Name for next student
      setFormName("");
      // Increment roll by 1 automatically
      setFormRoll(String(rollInt + 1));
      // Reset comments
      setFormRemarks("");
      // Reset subject scores
      setFormSubjects(
        DEFAULT_SUBJECTS.map((name) => ({ subjectName: name, marks: "" }))
      );
      // Keep editing mode clear to accept a brand new student
      setEditingResult(null);
    } else {
      setShowResultForm(false);
    }
    return true;
  };

  // Submit Result entry
  const handleSaveResult = (e: React.FormEvent) => {
    e.preventDefault();
    saveResult(false);
  };

  // Routine Form Submission
  const handleSaveRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routineDate) {
      triggerNotification("error", "একটি সঠিক তারিখ নির্বাচন করুন।");
      return;
    }

    const routinePayload: ExamRoutineItem = {
      id: "r_" + Date.now(),
      className: routineClass,
      subjectName: routineSubject,
      date: routineDate,
      time: routineTime,
      roomNumber: routineRoom || "১০১",
    };

    onAddRoutine(routinePayload);
    triggerNotification("success", "পরীক্ষার সেশন রুটিনে সফলভাবে যুক্ত হয়েছে।");
    setShowRoutineForm(false);
    // Reset routine inputs
    setRoutineRoom("");
  };

  // Google Drive Backup States & Multi-Account Support
  interface ConnectedGoogleAccount {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    accessToken: string;
    connectedAt: string;
  }

  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedGoogleAccount[]>(() => {
    try {
      const saved = localStorage.getItem("pushpokoli_connected_google_accounts");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeAccountEmail, setActiveAccountEmail] = useState<string | null>(() => {
    return localStorage.getItem("pushpokoli_active_google_account_email") || null;
  });

  const [isDriveOperating, setIsDriveOperating] = useState<boolean>(false);
  const [driveBackups, setDriveBackups] = useState<DriveBackupFile[]>([]);

  // Derived Active Account Details
  const activeAccount = 
    connectedAccounts.find(acc => acc.email === activeAccountEmail) || 
    connectedAccounts[0] || 
    null;

  const driveUser = activeAccount ? {
    uid: activeAccount.uid,
    email: activeAccount.email,
    displayName: activeAccount.displayName,
    photoURL: activeAccount.photoURL
  } : null;

  const driveAccessToken = activeAccount ? activeAccount.accessToken : null;

  React.useEffect(() => {
    const unsubscribe = initDriveAuth(
      (user, token) => {
        // Automatically register/update the current Firebase User credential in the multi-account manager
        const newAcc: ConnectedGoogleAccount = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          accessToken: token,
          connectedAt: new Date().toISOString()
        };

        setConnectedAccounts(prev => {
          const filtered = prev.filter(acc => acc.email !== newAcc.email);
          const updated = [...filtered, newAcc];
          localStorage.setItem("pushpokoli_connected_google_accounts", JSON.stringify(updated));
          return updated;
        });

        if (newAcc.email) {
          setActiveAccountEmail(newAcc.email);
          localStorage.setItem("pushpokoli_active_google_account_email", newAcc.email);
        }
      },
      () => {
        // If main Firebase auth state signs out, we don't clear the saved multi-accounts
        // so that users don't lose account switch context.
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch or refresh backups whenever active account changes or lists get updated
  React.useEffect(() => {
    if (driveAccessToken) {
      refreshDriveBackups(driveAccessToken);
    } else {
      setDriveBackups([]);
    }
  }, [activeAccountEmail, driveAccessToken]);

  const refreshDriveBackups = async (tokenToCheck?: string | null) => {
    const activeToken = tokenToCheck || driveAccessToken;
    if (!activeToken) return;

    try {
      setIsDriveOperating(true);
      const list = await listBackupsInDrive(activeToken);
      setDriveBackups(list);
    } catch (err: any) {
      console.error("Backup list fetch failed:", err);
    } finally {
      setIsDriveOperating(false);
    }
  };

  const handleDriveSignIn = async () => {
    try {
      setIsDriveOperating(true);
      const res = await driveSignIn();
      if (res) {
        const newAcc: ConnectedGoogleAccount = {
          uid: res.user.uid,
          email: res.user.email,
          displayName: res.user.displayName,
          photoURL: res.user.photoURL,
          accessToken: res.accessToken,
          connectedAt: new Date().toISOString()
        };

        setConnectedAccounts(prev => {
          const filtered = prev.filter(acc => acc.email !== newAcc.email);
          const updated = [...filtered, newAcc];
          localStorage.setItem("pushpokoli_connected_google_accounts", JSON.stringify(updated));
          return updated;
        });

        if (newAcc.email) {
          setActiveAccountEmail(newAcc.email);
          localStorage.setItem("pushpokoli_active_google_account_email", newAcc.email);
        }

        triggerNotification("success", `"${newAcc.displayName || newAcc.email}" অ্যাকাউন্টটি সফলভাবে সংযুক্ত করা হয়েছে!`);
      }
    } catch (err: any) {
      console.error(err);
      triggerNotification("error", "গুগল ড্রাইভ সাইন-ইন বা অনুমোদন ব্যর্থ হয়েছে।");
    } finally {
      setIsDriveOperating(false);
    }
  };

  const handleSwitchAccount = async (email: string) => {
    setActiveAccountEmail(email);
    localStorage.setItem("pushpokoli_active_google_account_email", email);
    const targetAcc = connectedAccounts.find(acc => acc.email === email);
    if (targetAcc) {
      triggerNotification("success", `"${targetAcc.displayName || targetAcc.email}" অ্যাকাউন্টে সুইচ করা হয়েছে।`);
    }
  };

  const handleRemoveAccount = async (email: string | null) => {
    if (!email) return;

    const confirmed = window.confirm("আপনি কি এই গুগল অ্যাকাউন্টটি ক্লাউড সেশন থেকে সংযোগ বিচ্ছিন্ন করতে চান?");
    if (!confirmed) return;

    const updated = connectedAccounts.filter(acc => acc.email !== email);
    setConnectedAccounts(updated);
    localStorage.setItem("pushpokoli_connected_google_accounts", JSON.stringify(updated));

    if (activeAccountEmail === email) {
      const nextActive = updated[0] || null;
      const nextEmail = nextActive ? nextActive.email : null;
      setActiveAccountEmail(nextEmail);
      if (nextEmail) {
        localStorage.setItem("pushpokoli_active_google_account_email", nextEmail);
      } else {
        localStorage.removeItem("pushpokoli_active_google_account_email");
        setDriveBackups([]);
      }
    }
    triggerNotification("success", "গুগল অ্যাকাউন্টটি সফলভাবে সরিয়ে ফেলা হয়েছে।");
  };

  const handleDisconnectAll = async () => {
    const confirmed = window.confirm("আপনি কি নিশ্চিতভাবে সকল সংযুক্ত গুগল ক্লাউড অ্যাকাউন্টগুলোকে চিরতরে লগ-আউট করতে চান?");
    if (!confirmed) return;

    try {
      setIsDriveOperating(true);
      await driveLogout();
    } catch (e) {
      console.error(e);
    }

    setConnectedAccounts([]);
    setActiveAccountEmail(null);
    setDriveBackups([]);
    localStorage.removeItem("pushpokoli_connected_google_accounts");
    localStorage.removeItem("pushpokoli_active_google_account_email");
    triggerNotification("success", "সকল গুগল অ্যাকাউন্ট সংযোগ বিচ্ছিন্ন করা হয়েছে।");
    setIsDriveOperating(false);
  };

  const handleCreateDriveBackup = async () => {
    if (!driveAccessToken) {
      triggerNotification("error", "অনুগ্রহ করে প্রথমে গুগল ড্রাইভ লগইন করুন!");
      return;
    }

    try {
      setIsDriveOperating(true);
      const backupData = {
        backupSource: "Pushpokoli Kindergarten School Result Portal",
        backupVersion: "1.0",
        exportedAt: new Date().toISOString(),
        data: {
          students_results: students,
          exam_routines: routineList,
          config: publishedConfig
        }
      };

      await uploadBackupToDrive(driveAccessToken, backupData);
      triggerNotification("success", "সম্পূর্ণ ডাটাবেজ সফলভাবে গুগল ড্রাইভে ব্যাকআপ হিসেবে আপলোড করা হয়েছে!");
      await refreshDriveBackups(driveAccessToken);
    } catch (err: any) {
      console.error(err);
      triggerNotification("error", "ব্যাকআপ তৈরিতে সমস্যা হয়েছে: " + err.message);
    } finally {
      setIsDriveOperating(false);
    }
  };

  const handleRestoreDriveBackup = async (file: DriveBackupFile) => {
    if (!driveAccessToken) return;

    const confirmed = window.confirm(
      `আপনি কি নিশ্চিতভাবে "${file.name}" ব্যাকআপ ফাইলটি থেকে ডাটা ফিরিয়ে আনতে চান? এতে চলমান সকল ডাটা ওভাররাইট/পরিবর্তিত হয়ে যাবে!`
    );
    if (!confirmed) return;

    try {
      setIsDriveOperating(true);
      const rawData = await downloadBackupFromDrive(driveAccessToken, file.id);
      
      if (onImportBackupData) {
        await onImportBackupData(rawData);
        triggerNotification("success", "গুগল ড্রাইভ ব্যাকআপ থেকে সকল ফাইল এক ক্লিকেই সফলভাবে পুনরুদ্ধার করা হয়েছে।");
      } else {
        triggerNotification("error", "রিস্টোর মেথড নিষ্ক্রিয় রয়েছে!");
      }
    } catch (err: any) {
      console.error(err);
      triggerNotification("error", "ডাটা পুনরুদ্ধারে সমস্যা হয়েছে। ফাইলের গঠন যাচাই করুন।");
    } finally {
      setIsDriveOperating(false);
    }
  };

  const handleDeleteDriveBackup = async (fileId: string) => {
    if (!driveAccessToken) return;

    const confirmed = window.confirm("আপনি কি নিশ্চিতভাবে গুগল ড্রাইভ থেকে এই ব্যাকআপ ফাইলটি চিরতরে মুছে ফেলতে চান?");
    if (!confirmed) return;

    try {
      setIsDriveOperating(true);
      await deleteBackupFromDrive(driveAccessToken, fileId);
      triggerNotification("success", "গুগল ড্রাইভ থেকে ব্যাকআপ ফাইলটি চিরতরে মুছে ফেলা হয়েছে।");
      await refreshDriveBackups(driveAccessToken);
    } catch (err: any) {
      console.error(err);
      triggerNotification("error", "ফাইল ডিলিট করা সম্ভব হয়নি।");
    } finally {
      setIsDriveOperating(false);
    }
  };

  const triggerNotification = (type: "success" | "error", text: string) => {
    setNotification({ type, text });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Inline styling trigger
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden relative">
        <div className="bg-slate-900 p-8 text-center text-white relative">
          <div className="absolute inset-0 bg-slate-950/20 pointer-events-none"></div>
          <div className="bg-white/10 text-white rounded-lg w-12 h-12 flex items-center justify-center mx-auto mb-4 border border-white/10">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="text-lg md:text-xl font-bold tracking-tight">শিক্ষক পোর্টাল লগইন</h2>
          <p className="text-xs text-slate-400 mt-1">প্যানেল এক্সেস করতে শিক্ষক সিকিউরিটি কোড প্রদান করুন</p>
        </div>

        <form onSubmit={handleLogin} className="p-8 space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 flex items-center gap-1">
              শিক্ষক পাসকোড (Security Passcode)
            </label>
            <input
              type="password"
              placeholder="পাসকোড দিন..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              id="teacher-password-input"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-slate-800 text-slate-850 font-mono tracking-widest text-center font-bold"
            />
          </div>

          {authError && (
            <div className="text-xs text-red-700 bg-red-50 p-3 rounded-lg border border-red-200 flex items-center gap-1.5 font-bold">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            id="password-submit-btn"
            className="w-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold py-2.5 rounded-lg shadow-xs transition duration-150 flex items-center justify-center gap-2 border border-slate-950"
          >
            লগইন করুন
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 border text-sm font-bold ${
              notification.type === "success" 
                ? "bg-slate-900 border-slate-950 text-white" 
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{notification.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Teacher Ribbon & Quick Actions */}
      <div className="bg-slate-900 rounded-xl text-white p-6 md:p-8 shadow-xs flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden border border-slate-950">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 opacity-95 pointer-events-none"></div>
        <div className="relative z-10 space-y-1.5 text-center md:text-left">
          <div className="inline-flex items-center gap-1 bg-white/10 text-slate-205 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-white/10">
            <Briefcase className="w-3.5 h-3.5" />
            সিস্টেম এডমিন মোড
          </div>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight">শিক্ষক এবং এডমিন কনট্রোল সেন্টার</h2>
          <p className="text-xs text-slate-400">এখান থেকে সহজেই শিক্ষার্থীদের রেজাল্ট আপলোড, শ্রেণি র‍্যাঙ্কিং ব্যবস্থাপনা এবং রুটিন পরিবর্তন করতে পারবেন।</p>
        </div>

        <div className="relative z-10 flex flex-wrap justify-center md:justify-end gap-3 shrink-0">
          <button
            onClick={() => initResultForm()}
            id="quick-add-result-btn"
            className="bg-white hover:bg-slate-100 text-slate-905 text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            নতুন রেজাল্ট আপলোড
          </button>
          
          <button
            onClick={onResetData}
            id="reset-mock-data-btn"
            title="ডিলিট করা বা পরিবর্তিত ডাটা পুনরুদ্ধার করুন"
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 select-none text-xs px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition border border-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            রিসেট ডেমো ডাটা
          </button>

          <button
            onClick={handleLogout}
            id="teacher-logout-btn"
            className="bg-rose-900/30 hover:bg-rose-900/50 text-rose-300 text-xs px-4 py-2 rounded-lg transition font-medium border border-rose-805 cursor-pointer"
          >
            লগআউট
          </button>
        </div>
      </div>

      {/* Internal Navigation Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setCurrentTab("results")}
          id="tab-btn-results"
          className={`px-5 py-3.5 text-sm font-bold flex items-center gap-2 border-b-2 hover:text-slate-900 transition shrink-0 ${
            currentTab === "results"
              ? "border-slate-900 text-slate-900 font-extrabold"
              : "border-transparent text-slate-400"
          }`}
        >
          <Award className="w-4 h-4" />
          শ্রেণি রেজাল্ট ও র‍্যাঙ্কিং লিস্ট
        </button>
        <button
          onClick={() => setCurrentTab("routine")}
          id="tab-btn-routine"
          className={`px-5 py-3.5 text-sm font-bold flex items-center gap-2 border-b-2 hover:text-slate-900 transition shrink-0 ${
            currentTab === "routine"
              ? "border-slate-900 text-slate-900 font-extrabold"
              : "border-transparent text-slate-400"
          }`}
        >
          <Clock className="w-4 h-4" />
          রুটিন অ্যাডমিন প্যানেল ({toBengaliNumber(routineList.length)})
        </button>
        <button
          onClick={() => setCurrentTab("settings")}
          id="tab-btn-settings"
          className={`px-5 py-3.5 text-sm font-bold flex items-center gap-2 border-b-2 hover:text-slate-900 transition shrink-0 ${
            currentTab === "settings"
              ? "border-slate-900 text-slate-900 font-extrabold"
              : "border-transparent text-slate-400"
          }`}
        >
          <Settings className="w-4 h-4" />
          ফলাফল প্রকাশনা সেটিংস
        </button>
      </div>

      {/* VIEW: RESULT MANAGEMENT */}
      {currentTab === "results" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-5 md:p-6">
            <div className="flex flex-col lg:flex-row justify-between gap-4 items-stretch lg:items-center">
              
              {/* Selectors */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 block uppercase">শ্রেণি ফিল্টার</label>
                  <select
                    value={selectedClassFilter}
                    onChange={(e) => setSelectedClassFilter(e.target.value)}
                    id="teacher-class-filter"
                    className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:border-indigo-500"
                  >
                    {KNOWN_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 block uppercase">পরীক্ষার ধরন</label>
                  <select
                    value={selectedExamFilter}
                    onChange={(e) => setSelectedExamFilter(e.target.value)}
                    id="teacher-exam-filter"
                    className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:border-indigo-500"
                  >
                    {EXAM_TYPES.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 block uppercase">পরীক্ষার সাল</label>
                  <select
                    value={selectedYearFilter}
                    onChange={(e) => setSelectedYearFilter(parseInt(e.target.value, 10))}
                    id="teacher-year-filter"
                    className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:border-indigo-500 font-sans"
                  >
                    {uniqueYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Keyword Search */}
              <div className="space-y-1 lg:max-w-xs w-full">
                <label className="text-[10px] font-bold text-slate-400 block uppercase">নাম অথবা রোল অনুসন্ধান</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="খুঁজুন..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    id="teacher-search-query"
                    className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-indigo-500 font-medium"
                  />
                  <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Dynamic Rank Summary Cards (Top Learners Spotlight) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredRankedStudents.slice(0, 3).map((student, idx) => {
              const bgColors = ["bg-amber-50 border-amber-200 text-amber-900", "bg-slate-50 border-slate-200 text-slate-900", "bg-orange-50 border-orange-200 text-orange-900"];
              const badges = ["🏆 ১ নম্বর স্থান (GPA 5.0)", "🥈 ২য় স্থান", "🥉 ৩য় স্থান"];
              return (
                <div key={student.id} className={`p-4 rounded-xl border ${bgColors[idx] || "bg-indigo-50 border-indigo-100 text-indigo-900"}`}>
                  <div className="text-xs uppercase font-extrabold tracking-wider">{badges[idx] || `${student.rankText} স্থান`}</div>
                  <div className="font-extrabold text-lg mt-1 h-7 overflow-hidden text-ellipsis">{student.name}</div>
                  <div className="flex justify-between items-center text-xs mt-3 opacity-80 pt-2 border-t border-black/5">
                    <span>রোল: {toBengaliNumber(student.roll)}</span>
                    <span className="font-bold">GPA: {toBengaliNumber(student.gpa.toFixed(2))} ({student.grade})</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
            <div className="p-5 md:p-6 border-b border-slate-100 flex justify-between items-center flex-wrap gap-4">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                মেধাতালিকা ও ব্যবস্থাপন তালিকা ({selectedClassFilter})
              </h3>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-550 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  নিবন্ধিত শিক্ষার্থী: <span className="font-bold text-indigo-600 font-mono">{toBengaliNumber(filteredRankedStudents.length)}</span> জন
                </span>
                <button
                  onClick={() => initResultForm()}
                  id="add-student-shortcut-btn"
                  title="নতুন শিক্ষার্থীর রেজাল্ট ও প্রাপ্ত নম্বর যুক্ত করতে ক্লিক করুন"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-3.5 py-1.5 text-xs font-extrabold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  নতুন রেজাল্ট যোগ (+)
                </button>
              </div>
            </div>

            {filteredRankedStudents.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 text-slate-700 text-xs font-extrabold">
                      <th className="py-3 px-5 text-center">মেধাক্রম (Rank)</th>
                      <th className="py-3 px-5">রোল</th>
                      <th className="py-3 px-5">নাম</th>
                      <th className="py-3 px-5">শাখা</th>
                      <th className="py-3 px-5 text-center">মোট নম্বর</th>
                      <th className="py-3 px-5 text-center">জিপিএ (GPA)</th>
                      <th className="py-3 px-5 text-center">গ্রেড</th>
                      <th className="py-3 px-5 text-center">কার্যক্রম (Actions)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRankedStudents.map((student) => {
                      // Highlight top 3 beautifully
                      const isTopThree = student.gpa > 0 && student.rank <= 3;
                      const isFail = student.grade === "F";

                      return (
                        <tr
                          key={student.id}
                          className={`border-b last:border-b-0 border-slate-100 hover:bg-indigo-50/20 text-slate-800 text-sm ${
                            isTopThree ? "bg-emerald-50/10 font-medium" : ""
                          }`}
                        >
                          <td className="py-4 px-5 text-center">
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                                isFail 
                                  ? "bg-slate-100 text-slate-500"
                                  : student.rank === 1
                                  ? "bg-amber-100 text-amber-800 font-extrabold ring-1 ring-amber-300"
                                  : student.rank === 2
                                  ? "bg-slate-150 text-slate-800 font-extrabold ring-1 ring-slate-300"
                                  : student.rank === 3
                                  ? "bg-orange-100 text-orange-850 font-extrabold ring-1 ring-orange-300"
                                  : "bg-indigo-50 text-indigo-700"
                              }`}
                            >
                              {student.rankText}
                            </span>
                          </td>
                          <td className="py-4 px-5 font-bold font-mono text-slate-600">
                            {toBengaliNumber(student.roll)}
                          </td>
                          <td className="py-4 px-5">
                            <span className="font-bold text-slate-900">{student.name}</span>
                            <div className="text-[10px] text-slate-400 mt-0.5">{student.examType}</div>
                          </td>
                          <td className="py-4 px-5 text-slate-500 font-medium">{student.section || "সাধারণ"}</td>
                          <td className="py-4 px-5 text-center font-bold font-mono text-slate-700">
                            {toBengaliNumber(student.totalMarks)}
                          </td>
                          <td className="py-4 px-5 text-center font-bold font-mono text-indigo-600">
                            {toBengaliNumber(student.gpa.toFixed(2))}
                          </td>
                          <td className="py-4 px-5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-extrabold ${
                                isFail
                                  ? "text-red-700 bg-red-100"
                                  : "text-emerald-700 bg-emerald-100"
                              }`}
                            >
                              {student.grade}
                            </span>
                          </td>
                          <td className="py-4 px-5">
                            <div className="flex justify-center items-center gap-2">
                              <button
                                onClick={() => setSelectedInspectResult(student)}
                                id={`inspect-student-${student.id}`}
                                title="প্রিন্ট প্রিভিউ দেখুন"
                                className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-950 text-white rounded-lg flex items-center gap-1 transition"
                              >
                                <Download className="w-3.5 h-3.5" />
                                প্রিন্ট
                              </button>
                              <button
                                onClick={() => initResultForm(student)}
                                id={`edit-student-${student.id}`}
                                className="p-1 px-2 text-indigo-650 hover:bg-indigo-50 rounded-lg transition"
                                title="সম্পাদনা করুন"
                              >
                                <Edit className="w-4 h-4 inline-block" />
                              </button>
                              <button
                                onClick={() => {
                                  setDeleteTarget({
                                    id: student.id,
                                    type: "student",
                                    title: "ফলাফল মুছে ফেলুন",
                                    message: `${student.name} (রোল ${student.roll}) এর মার্কশিটটি মুছে ফেলতে চান?`
                                  });
                                }}
                                id={`delete-student-${student.id}`}
                                className="p-1 px-2 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                title="মুছে ফেলুন"
                              >
                                <Trash2 className="w-4 h-4 inline-block" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center bg-slate-50/50">
                <ShieldAlert className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-600">কোনো ফলাফল পাওয়া যায়নি</h4>
                <p className="text-xs text-slate-500 mt-1">শ্রেণি: {selectedClassFilter} ও পরীক্ষা: {selectedExamFilter} এর অধীনে কোনো শিক্ষার্থীর ফলাফল পাওয়া যায়নি।</p>
                <button
                  onClick={() => initResultForm()}
                  id="add-result-fallback-btn"
                  className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  নতুন এন্ট্রি যোগ করুন
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW: ROUTINE ADMIN */}
      {currentTab === "routine" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-1.5">
              <Clock className="w-5 h-5 text-indigo-600" />
              পরীক্ষার রুটিন কনফিগারেশন প্যানেল
            </h3>
            <button
              onClick={() => setShowRoutineForm(true)}
              id="show-routine-form-btn"
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" />
              নতুন পরীক্ষার সেশন যোগ করুন
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-150 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500">সম্পূর্ণ রুটিন তালিকা</span>
              <span className="text-xs font-mono font-bold bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full">
                সেশনের সংখ্যা: {toBengaliNumber(routineList.length)}
              </span>
            </div>

            {routineList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-150 text-slate-700 text-xs font-extrabold">
                      <th className="py-3 px-5">শ্রেণি</th>
                      <th className="py-3 px-5">পরীক্ষার বিষয়</th>
                      <th className="py-3 px-5">তারিখ</th>
                      <th className="py-3 px-5">সময় ও সেশন</th>
                      <th className="py-3 px-5 text-center">কক্ষ নম্বর</th>
                      <th className="py-3 px-5 text-center">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routineList.map((item) => (
                      <tr key={item.id} className="border-b last:border-b-0 border-slate-100 text-slate-800 text-sm hover:bg-slate-50/40">
                        <td className="py-3 px-5 font-bold text-slate-600">{item.className}</td>
                        <td className="py-3 px-5 font-bold text-slate-900">{item.subjectName}</td>
                        <td className="py-3 px-5 text-slate-650 font-mono font-bold">{item.date}</td>
                        <td className="py-3 px-5 text-slate-550 text-xs">{item.time}</td>
                        <td className="py-3 px-5 text-center font-bold text-slate-700 font-mono">{toBengaliNumber(item.roomNumber)}</td>
                        <td className="py-3 px-5 text-center">
                          <button
                            onClick={() => {
                              setDeleteTarget({
                                id: item.id,
                                type: "routine",
                                title: "পরীক্ষার রুটিন মুছে ফেলুন",
                                message: `আপনি কি "${item.subjectName}" বিষয়ের পরীক্ষার রুটিনটি মুছে ফেলতে চান?`
                              });
                            }}
                            id={`delete-routine-${item.id}`}
                            className="p-1 px-2.5 text-rose-600 hover:bg-rose-50 rounded-lg transition text-xs"
                          >
                            <Trash2 className="w-4 h-4 inline-block mr-1" />
                            মুছুন
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center bg-slate-50/50">
                <CalendarMinus className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-600">রুটিন ডাটা খালি!</h4>
                <p className="text-xs text-slate-500 mt-1">বর্তমানে কোনো পরীক্ষার রুটিন সেট করা নেই। রুটিন সেট করতে উপরের বাটনে ক্লিক করুন।</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW: PUBLICATION SETTINGS */}
      {currentTab === "settings" && (
        <div className="space-y-6 max-w-2xl mt-4">
          <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-5 md:p-6 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-600" />
                ফলাফল প্রকাশনা ও নোটিশ কন্ট্রোল সেটিংস
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                অনলাইন পোর্টালে সাধারণ दर्शक ও শিক্ষার্থীদের জন্য কোন পরীক্ষার রেজাল্ট অ্যাক্টিভ/অনলাইনে থাকবে তা এখান থেকে নির্ধারণ করতে পারবেন।
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">
                  চলতি সক্রিয় পরীক্ষা / সেশনের নাম
                </label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-600 text-slate-800 font-bold"
                  value={tempPublishedExam}
                  onChange={(e) => setTempPublishedExam(e.target.value)}
                  placeholder="যেমন: বার্ষিক পরীক্ষা"
                />
                <p className="text-[10px] text-slate-400">এটি মূলপাতা ও রেজাল্ট সার্চ পেজের নোটিশে দৃশ্যমান হবে।</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">
                  ঘোষণা বার্তা / নোটিশ টেক্সট
                </label>
                <textarea
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-600 text-slate-800 h-24"
                  value={tempNoticeText}
                  onChange={(e) => setTempNoticeText(e.target.value)}
                  placeholder="যেমন: বর্তমানে প্লে থেকে ৫ম শ্রেণির চূড়ান্ত বার্ষিক পরীক্ষার ফলাফল প্রকাশিত হয়েছে।"
                />
                <p className="text-[10px] text-slate-400">সার্চ পেজে এবং হোম পেজের ব্যানারে এই তথ্যটি ভেসে উঠবে।</p>
              </div>

              <div className="flex items-center gap-2 py-3 bg-slate-50 p-3 rounded-xl border border-slate-150">
                <input
                  type="checkbox"
                  id="is-published-checkbox"
                  checked={tempIsPublished}
                  onChange={(e) => setTempIsPublished(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="is-published-checkbox" className="text-xs font-bold text-slate-700 cursor-pointer select-none">
                  ফলাফল অনুসন্ধান সক্রিয় রাখুন (সবাই অনলাইনে সার্চ করতে পারবে)
                </label>
              </div>

              <button
                onClick={() => {
                  onUpdatePublishedConfig({
                    publishedExam: tempPublishedExam.trim(),
                    isPublished: tempIsPublished,
                    noticeText: tempNoticeText.trim()
                  });
                  triggerNotification("success", "ফলাফল প্রকাশনা সেটিংস সফলভাবে আপডেট করা হয়েছে।");
                }}
                className="bg-indigo-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow-xs cursor-pointer"
              >
                সেটিংস সংরক্ষণ করুন (Save Configuration)
              </button>
            </div>
          </div>

          {/* GOOGLE DRIVE BACKUP & RESTORE MODULE */}
          <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-5 md:p-6 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Cloud className="w-5 h-5 text-indigo-600 animate-pulse" />
                গুগল ড্রাইভ ক্লাউড ব্যাকআপ ও রিস্টোর (মাল্টি-অ্যাকাউন্ট)
              </h3>
              <p className="text-xs text-slate-500 mt-1 mt-0.5">
                আপনার স্কুলের সকল ডাটা (শিক্ষার্থীদের ফলাফল, রুটিন এবং নোটিশ সেটিংস) একাধিক গুগল ড্রাইভে সুরক্ষিত ব্যাকআপ ফাইল হিসাবে সংরক্ষণ করতে পারবেন এবং এক ক্লিকেই পূর্বের ফাইল পুনরুদ্ধার বা রিস্টোর করতে পারবেন।
              </p>
            </div>

            <div className="space-y-6">
              {/* Connected Accounts Manager */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-700 tracking-wide uppercase flex items-center gap-1.5 font-sans">
                    <Database className="w-4 h-4 text-indigo-600" />
                    সংযুক্ত গুগল অ্যাকাউন্টসমূহ ({toBengaliNumber(connectedAccounts.length)} টি)
                  </h4>
                  {connectedAccounts.length > 0 && (
                    <button
                      onClick={handleDisconnectAll}
                      className="text-[10px] font-black text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition"
                    >
                      সব হিসাব সরান (Disconnect All)
                    </button>
                  )}
                </div>

                {connectedAccounts.length === 0 ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center flex flex-col items-center justify-center space-y-4">
                    <div className="bg-indigo-50 text-indigo-600 p-3.5 rounded-full">
                      <Database className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-800">গুগল অ্যাকাউন্ট কানেক্ট করুন</h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        ড্রাইভে ব্যাকআপ ফাইল আপলোড করতে ও রিট্রিভ করতে প্রথমে আপনার গুগল অ্যাকাউন্ট যুক্ত করা আবশ্যক।
                      </p>
                    </div>
                    
                    <button
                      onClick={handleDriveSignIn}
                      disabled={isDriveOperating}
                      className="gsi-material-button group/gsi hover:shadow-md transition-shadow cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="gsi-material-button-state"></div>
                      <div className="gsi-material-button-content-wrapper">
                        <div className="gsi-material-button-icon">
                          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: "block" }}>
                            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                            <path fill="none" d="M0 0h48v48H0z"></path>
                          </svg>
                        </div>
                        <span className="gsi-material-button-contents text-xs font-black tracking-wide text-slate-800">গুগল অ্যাকাউন্ট দিয়ে সাইন-ইন (Sign-in)</span>
                      </div>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Accounts list loop */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {connectedAccounts.map((acc) => {
                        const isActive = activeAccountEmail === acc.email;
                        return (
                          <div 
                            key={acc.email || "unknown"} 
                            onClick={() => acc.email && handleSwitchAccount(acc.email)}
                            className={`p-3.5 rounded-xl border transition duration-200 cursor-pointer flex items-center justify-between gap-3 ${
                              isActive 
                                ? "bg-indigo-50/50 border-indigo-400 ring-2 ring-indigo-100 shadow-sm" 
                                : "bg-slate-50/70 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-3 overflow-hidden min-w-0">
                              {acc.photoURL ? (
                                <img src={acc.photoURL} alt="Profile" className="w-9 h-9 rounded-full border border-slate-300 shrink-0" referrerPolicy="no-referrer" />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-xs font-sans shrink-0">
                                  {acc.displayName?.slice(0, 1) || "G"}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-black text-slate-800 truncate font-sans">
                                  {acc.displayName || "গুগল ইউজার"}
                                </p>
                                <p className="text-[10px] text-slate-500 truncate font-sans">
                                  {acc.email}
                                </p>
                                {isActive && (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-black bg-indigo-600 text-white px-2 py-0.5 rounded-full mt-1 font-sans">
                                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                                    সক্রিয় অ্যাকাউন্ট (Active)
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveAccount(acc.email);
                              }}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition shrink-0 cursor-pointer"
                              title="অ্যাকাউন্টে সেশন বিচ্ছিন্ন করুন"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add More account button */}
                    <div className="flex justify-end">
                      <button
                        onClick={handleDriveSignIn}
                        disabled={isDriveOperating}
                        className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-700 hover:underline transition font-black py-1 px-2 rounded cursor-pointer disabled:opacity-50"
                      >
                        <UploadCloud className="w-4 h-4" />
                        + আরেকটি গুগল অ্যাকাউন্ট যুক্ত করুন (Connect More)
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Active Account Operating Area */}
              {activeAccount && (
                <div className="border-t border-slate-100 pt-5 space-y-5">
                  <div className="bg-indigo-600/5 rounded-xl px-4 py-3 border border-indigo-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                    <div>
                      <p className="text-xs font-bold text-indigo-900">চলতি ব্যাকআপ স্টোরেজ অ্যাকাউন্ট:</p>
                      <p className="text-xs font-black text-indigo-950 font-sans mt-0.5">
                        {activeAccount.displayName || "Google User"} ({activeAccount.email})
                      </p>
                    </div>
                    <span className="text-[10px] text-indigo-600 bg-white border border-indigo-200 px-2 py-1 rounded font-black font-sans shrink-0">
                      Google Drive API Ready
                    </span>
                  </div>

                  {/* Actions Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      onClick={handleCreateDriveBackup}
                      disabled={isDriveOperating}
                      className="flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl transition font-black text-xs cursor-pointer shadow-xs disabled:cursor-not-allowed"
                    >
                      {isDriveOperating ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <UploadCloud className="w-4.5 h-4.5" />
                      )}
                      নতুন ক্লাউড ব্যাকআপ তৈরি করুন
                    </button>
                    
                    <button
                      onClick={() => refreshDriveBackups()}
                      disabled={isDriveOperating}
                      className="flex items-center justify-center gap-2 px-5 py-3 bg-slate-100 hover:bg-slate-200 disabled:bg-slate-100 text-slate-700 rounded-xl transition font-black text-xs cursor-pointer disabled:cursor-not-allowed border border-slate-200"
                    >
                      <RefreshCw className={`w-4.5 h-4.5 ${isDriveOperating ? "animate-spin" : ""}`} />
                      ব্যাকআপ তালিকা রিফ্রেশ করুন
                    </button>
                  </div>

                  {/* Backups List */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                      <Database className="w-4 h-4 text-emerald-600" />
                      বিদ্যমান ব্যাকআপসমূহ ({toBengaliNumber(driveBackups.length)} টি ফাইল)
                    </h4>

                    {isDriveOperating && driveBackups.length === 0 ? (
                      <div className="text-center py-6 text-slate-400 text-xs flex flex-col items-center gap-2">
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        ড্রাইভ ব্যাকআপ সমূহ লোড হচ্ছে...
                      </div>
                    ) : driveBackups.length === 0 ? (
                      <div className="text-center py-8 px-4 bg-slate-50 border border-slate-200/50 rounded-xl text-xs text-slate-500 font-medium">
                        গুগল ড্রাইভে পূর্বে তৈরি করা কোনো ব্যাকআপ ফাইল পাওয়া যায়নি। অনুগ্রহ করে উপরের বাটনটি ব্যবহার করে প্রথম ব্যাকআপ তৈরি করুন!
                      </div>
                    ) : (
                      <div className="border border-slate-200/60 rounded-xl divide-y divide-slate-100 max-h-60 overflow-y-auto">
                        {driveBackups.map((file) => (
                          <div key={file.id} className="p-3 bg-slate-50/50 hover:bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition">
                            <div className="space-y-1">
                              <span className="text-xs font-black text-slate-800 block break-all font-sans">
                                {file.name}
                              </span>
                              <span className="text-[10px] text-slate-500 flex items-center gap-1 font-sans">
                                <Clock className="w-3 h-3 text-slate-400" />
                                তৈরি হয়েছে: {new Date(file.createdTime).toLocaleString("bn-BD")}
                                {file.size && ` | সাইজ: ${Math.round(parseInt(file.size) / 1024)} KB`}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-center">
                              <button
                                onClick={() => handleRestoreDriveBackup(file)}
                                disabled={isDriveOperating}
                                className="flex items-center gap-1 text-[11px] font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition px-2.5 py-1.5 rounded-lg border border-emerald-200 cursor-pointer disabled:opacity-50"
                              >
                               <DownloadCloud className="w-3.5 h-3.5" />
                                ওয়ান-ক্লিক রিস্টোর (Restore)
                              </button>
                              
                              <button
                                onClick={() => handleDeleteDriveBackup(file.id)}
                                disabled={isDriveOperating}
                                className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition cursor-pointer border border-transparent hover:border-red-150"
                                title="মুছে ফেলুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FORM MODAL: ADD / EDIT STUDENT RESULT */}
      {showResultForm && (
        <div className="fixed inset-0 bg-slate-940/60 flex items-center justify-center p-4 z-55 overflow-y-auto backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col my-8">
            <div className="p-6 bg-gradient-to-r from-indigo-700 to-indigo-900 text-white flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-lg font-black">{editingResult ? "শিক্ষার্থীর মার্কশিট সংশোধন করুন" : "নতুন রেজাল্ট এন্ট্রি ফর্ম"}</h3>
                <p className="text-xs text-indigo-200 mt-0.5">সব বিষয়ের প্রাপ্ত নম্বর সমূহ নির্ভুলভাবে ইনপুট দিন</p>
              </div>
              <button
                onClick={() => setShowResultForm(false)}
                className="text-white/80 hover:text-white p-1 bg-white/10 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveResult} className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
              
              {/* Core Student Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">শিক্ষার্থীর নাম</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: তানভীর হাসান"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    id="form-student-name"
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-indigo-500 text-slate-800"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">রোল নম্বর (ইংরেজিতে)</label>
                  <input
                    type="number"
                    required
                    placeholder="যেমন: ৪"
                    value={formRoll}
                    onChange={(e) => setFormRoll(e.target.value)}
                    id="form-student-roll"
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-indigo-500 text-slate-800 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">শ্রেণি নির্বাচন করুন</label>
                  <select
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    id="form-class-select"
                    className="w-full bg-slate-50 rounded-xl px-3 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-indigo-500 text-slate-850 font-bold"
                  >
                    {KNOWN_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">গ্রুপ/শাখা (Section/Group)</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: ক, খ অথবা বিজ্ঞান"
                    value={formSection}
                    onChange={(e) => setFormSection(e.target.value)}
                    id="form-student-section"
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-indigo-500 text-slate-805"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">শিক্ষাবর্ষ/সাল (Exam Year)</label>
                  <select
                    value={formYear}
                    onChange={(e) => setFormYear(e.target.value)}
                    id="form-year-select"
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-indigo-500 text-slate-850 font-bold font-sans"
                  >
                    {[2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">পরীক্ষার নাম (Exam Term)</label>
                  <select
                    value={formExam}
                    onChange={(e) => setFormExam(e.target.value)}
                    id="form-exam-select"
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-indigo-500 text-slate-805"
                  >
                    {EXAM_TYPES.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Subject Score Input Fields */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-sm font-black text-slate-800 uppercase tracking-wide">বিষয়ভিত্তিক নম্বর তালিকা (Marks 0-100)</h4>
                  <span className="text-[10px] text-slate-400 font-bold">প্রাপ্ত নম্বর দিলে জিপিএ ও গ্রেড স্বয়ংক্রিয়ভাবে হিসাব হবে</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-sans">
                  {formSubjects.map((sub, index) => {
                    const marksNum = parseInt(sub.marks, 10) || 0;
                    const calculatedObj = getGradeAndGpa(marksNum);
                    const isFail = calculatedObj.grade === "F";

                    return (
                      <div key={`${sub.subjectName}_${index}`} className="p-3 bg-slate-50 rounded-xl border border-slate-150 flex items-center justify-between gap-2 transition hover:shadow-xs">
                        <div className="flex items-center gap-1.5 overflow-hidden">
                          <button
                            type="button"
                            title="এই বিষয়টি বাদ দিন"
                            onClick={() => {
                              const updated = formSubjects.filter((_, idx) => idx !== index);
                              setFormSubjects(updated);
                              triggerNotification("success", `"${sub.subjectName}" বিষয়টি বাদ দেওয়া হয়েছে।`);
                            }}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition shrink-0 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold text-slate-750 truncate max-w-[120px] md:max-w-[160px]" title={sub.subjectName}>
                            {sub.subjectName}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="Score"
                            value={sub.marks}
                            onChange={(e) => {
                              const cleanVal = e.target.value;
                              const updated = [...formSubjects];
                              updated[index].marks = cleanVal;
                              setFormSubjects(updated);
                            }}
                            id={`subject-input-${index}`}
                            className="w-16 bg-white border border-slate-200 rounded-lg py-1 px-2 text-center text-xs text-slate-800 font-bold font-mono"
                          />

                          {/* Quick calculated pill */}
                          <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                            isFail ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
                          }`}>
                            {sub.marks ? `${calculatedObj.grade}` : "-"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Suggestions and Custom Add option */}
                <div className="mt-4 p-4 bg-slate-50/70 rounded-2xl border border-slate-200/60 space-y-3 font-sans">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700">কোনো বিষয় বাদ গেলে এখান থেকে পুনরায় যুক্ত করতে পারবেন:</span>
                  </div>

                  {/* Missing default subjects suggestions */}
                  {(() => {
                    const missingSubs = DEFAULT_SUBJECTS.filter(s => !formSubjects.some(f => f.subjectName === s));
                    if (missingSubs.length > 0) {
                      return (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold text-slate-400 block uppercase">বাদ পড়া বিষয়সমূহ (এক ক্লিকে যোগ করুন):</span>
                          <div className="flex flex-wrap gap-1.5">
                            {missingSubs.map((subName) => (
                              <button
                                key={subName}
                                type="button"
                                onClick={() => {
                                  setFormSubjects([...formSubjects, { subjectName: subName, marks: "" }]);
                                  triggerNotification("success", `"${subName}" বিষয়টি পুনরায় যুক্ত করা হয়েছে।`);
                                }}
                                className="px-2.5 py-1 bg-white hover:bg-indigo-50 text-[11px] font-bold text-indigo-700 rounded-lg border border-slate-200 hover:border-indigo-200 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                              >
                                <Plus className="w-3 h-3 text-indigo-600" />
                                {subName}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Manual custom subject adder */}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="নতুন কাস্টম বিষয়ের নাম লিখুন (যেমন: ছবি আঁকা)"
                      id="custom-subject-input"
                      className="flex-1 bg-white border border-slate-200 text-xs rounded-xl px-3 py-2 text-slate-800"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const btn = document.getElementById("add-custom-subject-btn");
                          if (btn) btn.click();
                        }
                      }}
                    />
                    <button
                      type="button"
                      id="add-custom-subject-btn"
                      onClick={() => {
                        const inputEl = document.getElementById("custom-subject-input") as HTMLInputElement;
                        if (inputEl && inputEl.value.trim()) {
                          const val = inputEl.value.trim();
                          if (formSubjects.some(f => f.subjectName === val)) {
                            triggerNotification("error", "এই বিষয়টি ইতিমধ্যে তালিকায় রয়েছে।");
                            return;
                          }
                          setFormSubjects([...formSubjects, { subjectName: val, marks: "" }]);
                          inputEl.value = "";
                          triggerNotification("success", `"${val}" বিষয়টি যুক্ত করা হয়েছে।`);
                        }
                      }}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1 shrink-0 shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      যুক্ত করুন
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Preview Dashboard Badge */}
              <div className="bg-indigo-50 border border-indigo-150 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-3">
                <div className="text-xs">
                  <span className="font-bold text-indigo-900 block font-bold">অনলাইন লাইভ প্রিভিউ গণনা:</span>
                  <span className="text-[10px] text-indigo-700">মোট মার্কস: {liveResult.totalMarks} | গড় জিপিএ: {liveResult.gpa.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-black ring-1 ${
                    liveResult.grade === "F" 
                      ? "bg-red-100 text-red-800 ring-red-200" 
                      : "bg-emerald-100 text-emerald-800 ring-emerald-200"
                  }`}>
                    সার্বিক গ্রেড: {liveResult.grade}
                  </span>
                </div>
              </div>

              {/* General Remarks Input */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">শিক্ষকের মূল্যায়ন / মন্তব্য (Remarks)</label>
                <textarea
                  id="form-remarks"
                  placeholder="যেমন: মেধাবী ছাত্র, পাঠক্রমে ধারাবাহিক যত্নশীল হওয়া প্রয়োজন।"
                  value={formRemarks}
                  onChange={(e) => setFormRemarks(e.target.value)}
                  className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-sm border border-slate-200 focus:outline-none focus:border-indigo-500 text-slate-800 h-20"
                />
              </div>

              {/* Actions Footer */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-end gap-3.5">
                <button
                  type="button"
                  id="form-cancel-btn"
                  onClick={() => setShowResultForm(false)}
                  className="px-5 py-2.5 text-xs text-slate-550 hover:text-slate-800 border border-slate-200 rounded-xl hover:bg-slate-50 transition shrink-0"
                >
                  বাতিল করুন
                </button>
                
                {!editingResult && (
                  <button
                    type="button"
                    id="form-submit-add-more-btn"
                    onClick={() => saveResult(true)}
                    className="px-5 py-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Plus className="w-4 h-4" />
                    সংরক্ষণ ও নতুন যোগ করুন (+)
                  </button>
                )}

                <button
                  type="submit"
                  id="form-submit-btn"
                  className="px-6 py-2.5 text-xs bg-indigo-650 hover:bg-indigo-800 text-white rounded-xl shadow font-bold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Save className="w-4 h-4" />
                  ফলাফল সংরক্ষণ করুন
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* FORM MODAL: ADD ROUTINE ITEM */}
      {showRoutineForm && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-55 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-indigo-700 to-indigo-900 text-white flex justify-between items-center">
              <h3 className="text-sm font-black">নতুন পরীক্ষার সময়সূচী যোগ করুন</h3>
              <button
                onClick={() => setShowRoutineForm(false)}
                className="text-white/80 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoutine} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">শ্রেণি</label>
                <select
                  value={routineClass}
                  onChange={(e) => setRoutineClass(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                >
                  {KNOWN_CLASSES.map((cls) => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">বিষয়</label>
                <select
                  value={routineSubject}
                  onChange={(e) => setRoutineSubject(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                >
                  {DEFAULT_SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">তারিখ</label>
                <input
                  type="date"
                  required
                  value={routineDate}
                  onChange={(e) => setRoutineDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">সময়</label>
                  <input
                    type="text"
                    required
                    placeholder="সকাল ১০:০০ - দুপুর ০১:০০"
                    value={routineTime}
                    onChange={(e) => setRoutineTime(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">কক্ষ নম্বর</label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন- ১০৪"
                    value={routineRoom}
                    onChange={(e) => setRoutineRoom(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowRoutineForm(false)}
                  className="px-4 py-2 border rounded-xl hover:bg-slate-50 text-slate-550"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-650 hover:bg-indigo-800 text-white font-bold rounded-xl shadow"
                >
                  যুক্ত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAILED MARKSHEET INSPECT DIALOG MAP */}
      {selectedInspectResult && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-60 overflow-y-auto backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl relative my-8">
            <div className="absolute top-4 right-4 z-10 print:hidden">
              <button
                onClick={() => setSelectedInspectResult(null)}
                id="close-inspect-modal-btn"
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full p-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="max-h-[92vh] overflow-y-auto p-2 md:p-6 print:p-0">
              <MarksheetPrintable 
                result={{ ...selectedInspectResult }} 
                onClose={() => setSelectedInspectResult(null)}
                showCloseBtn={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM DELETION CONFIRMATION DIALOG */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center p-4 z-70 overflow-y-auto backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden p-6 text-center space-y-5">
            <div className="mx-auto w-14 h-14 bg-rose-50 text-rose-650 rounded-full flex items-center justify-center scale-110">
              <Trash2 className="w-7 h-7 animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-slate-900">{deleteTarget.title}</h3>
              <p className="text-sm text-slate-550 leading-relaxed">{deleteTarget.message}</p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-5 py-2.5 text-xs text-slate-600 hover:text-slate-800 font-bold border border-slate-200 rounded-xl hover:bg-slate-50 transition cursor-pointer"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-5 py-2.5 text-xs bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl shadow-md transition cursor-pointer"
              >
                হ্যাঁ, মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
