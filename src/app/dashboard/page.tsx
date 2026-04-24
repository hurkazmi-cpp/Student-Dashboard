"use client";

import { useEffect, useState, useRef, Fragment } from "react";
import { useRouter } from "next/navigation";

const AVATARS = [
  { id: 'dev', icon: 'terminal', bg: 'bg-indigo-500', label: 'Developer' },
  { id: 'science', icon: 'psychology', bg: 'bg-emerald-500', label: 'Scientist' },
  { id: 'academic', icon: 'school', bg: 'bg-blue-500', label: 'Academic' },
  { id: 'art', icon: 'palette', bg: 'bg-rose-500', label: 'Creative' },
  { id: 'robot', icon: 'smart_toy', bg: 'bg-slate-700', label: 'AI Pilot' },
  { id: 'rocket', icon: 'rocket_launch', bg: 'bg-orange-500', label: 'Voyager' },
  { id: 'zen', icon: 'self_improvement', bg: 'bg-teal-500', label: 'Focused' },
  { id: 'gamer', icon: 'sports_esports', bg: 'bg-purple-500', label: 'Strategist' },
  { id: 'book', icon: 'menu_book', bg: 'bg-amber-500', label: 'Scholar' },
];

const parseLocalDate = (dateStr: string | undefined | null) => {
  if (!dateStr) return new Date();
  if (dateStr.includes('T')) return new Date(dateStr);
  return new Date(`${dateStr}T12:00:00`);
};

export default function Dashboard() {
  const router = useRouter();
  
  // Core User State
  const [userData, setUserData] = useState({
    name: "Student",
    dailyGoal: 4,
    examDate: "",
    commitment: 80,
    avatar: 'dev',
  });

  // UI State
  const [activeTab, setActiveTab] = useState('Home');
  const [isMounted, setIsMounted] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isChartVisible, setIsChartVisible] = useState(false);
  const [currentDayIndex, setCurrentDayIndex] = useState(0);
  const chartRef = useRef<HTMLDivElement>(null);

  // App Feature States
  const [goals, setGoals] = useState<{id: number, text: string, priority: 'Hard' | 'Medium' | 'Easy', completed: boolean}[]>([]);
  const [exams, setExams] = useState<{id: number, subject: string, date: string}[]>([]);
  const [weeklyGoals, setWeeklyGoals] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [currentStreak, setCurrentStreak] = useState(1);
  const [daysLeft, setDaysLeft] = useState(0);

  // Timer State
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [sessions, setSessions] = useState<{id: number, duration: number, date: string}[]>([]);
  const timerRef = useRef<any>(null);

  // Modal States
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [isAddingExam, setIsAddingExam] = useState(false);
  const [isEditingWeekly, setIsEditingWeekly] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editingExamId, setEditingExamId] = useState<number | string | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  
  // Input States
  const [newGoalText, setNewGoalText] = useState("");
  const [newGoalPriority, setNewGoalPriority] = useState<'Hard' | 'Medium' | 'Easy'>('Medium');
  const [searchQuery, setSearchQuery] = useState("");
  const [newExamForm, setNewExamForm] = useState({ subject: "", date: "" });
  const [profileForm, setProfileForm] = useState({ name: "", dailyGoal: 4, examDate: "", avatar: 'dev' });

  // Initialize data on mount
  useEffect(() => {
    setIsMounted(true);
    try {
      const data = localStorage.getItem("studentData");
      if (!data) {
        router.push("/");
        return;
      }
      
      const parsed = JSON.parse(data);
      setUserData(parsed);
      setProfileForm({ name: parsed.name, dailyGoal: parsed.dailyGoal, examDate: parsed.examDate || "", avatar: parsed.avatar || 'dev' });

      // Load Expanded Data
      const savedGoals = localStorage.getItem("appGoals");
      if (savedGoals) {
        const parsedGoals = JSON.parse(savedGoals);
        // Map old priorities to new ones if necessary
        setGoals(parsedGoals.map((g: any) => ({
          ...g,
          priority: g.priority === 'High' ? 'Hard' : g.priority === 'Low' ? 'Easy' : g.priority
        })));
      } else {
        setGoals([
          { id: 1, text: "Set Daily Goal", priority: "Hard", completed: true },
          { id: 2, text: "Finish First Deep Work Session", priority: "Medium", completed: false },
          { id: 3, text: "Review Weekly Insights", priority: "Easy", completed: false },
        ]);
      }

      const savedExams = localStorage.getItem("appExams");
      if (savedExams) setExams(JSON.parse(savedExams));
      else setExams([
        { id: 1, subject: "Final Term Exam", date: parsed.examDate || new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0] },
      ]);

      const savedWeekly = localStorage.getItem("weeklyGoals");
      if (savedWeekly) setWeeklyGoals(JSON.parse(savedWeekly));
      else {
        const initial = Array(7).fill(Number(parsed.dailyGoal));
        setWeeklyGoals(initial);
      }

      const savedSessions = localStorage.getItem("appSessions");
      if (savedSessions) setSessions(JSON.parse(savedSessions));

      const savedTimer = localStorage.getItem("appTimerSeconds");
      if (savedTimer) setTimerSeconds(Number(savedTimer));

      const streakData = localStorage.getItem("streakData");
      if (streakData) {
        try {
          const { lastVisit, streak } = JSON.parse(streakData);
          const diffDays = Math.floor((new Date().getTime() - new Date(lastVisit).getTime()) / (1000 * 3600 * 24));
          if (diffDays === 1) setCurrentStreak(streak + 1);
          else if (diffDays === 0) setCurrentStreak(streak);
          else setCurrentStreak(1);
        } catch (e) {
          console.error("Streak parsing error:", e);
        }
      } else {
        localStorage.setItem("streakData", JSON.stringify({ lastVisit: new Date().toISOString(), streak: 1 }));
      }

      // Proximity Calculation
      if (parsed.examDate) {
        const diff = parseLocalDate(parsed.examDate).getTime() - new Date().getTime();
        setDaysLeft(Math.max(0, Math.ceil(diff / (1000 * 3600 * 24))));
      }

      // Theme
      const theme = localStorage.getItem("theme");
      if (theme === "dark" || (!theme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.classList.add("dark");
        setIsDarkMode(true);
      }

    } catch (e) {
      console.error("Initialization Error:", e);
      // Ensure we mount even if loading data fails
      setIsMounted(true);
    }
  }, [router]);

  // Timer Logic
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => setTimerSeconds(s => s + 1), 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isTimerRunning]);

  // Click Away for Search
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Persistence Logic
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem("appGoals", JSON.stringify(goals));
      localStorage.setItem("appExams", JSON.stringify(exams));
      localStorage.setItem("weeklyGoals", JSON.stringify(weeklyGoals));
      localStorage.setItem("appSessions", JSON.stringify(sessions));
      localStorage.setItem("appTimerSeconds", timerSeconds.toString());
      localStorage.setItem("studentData", JSON.stringify(userData));
    }
  }, [goals, exams, weeklyGoals, sessions, timerSeconds, userData, isMounted]);

  // Handlers
  const addGoal = () => {
    if (!newGoalText.trim()) return;
    setGoals([...goals, { id: Date.now(), text: newGoalText, priority: newGoalPriority, completed: false }]);
    setNewGoalText("");
    setIsAddingGoal(false);
  };

  const addExam = () => {
    if (!newExamForm.subject.trim() || !newExamForm.date) return;
    setExams([...exams, { id: Date.now(), ...newExamForm }]);
    setNewExamForm({ subject: "", date: "" });
    setIsAddingExam(false);
  };

  const toggleGoal = (id: number) => setGoals(goals.map(g => g.id === id ? { ...g, completed: !g.completed } : g));
  const deleteGoal = (id: number) => setGoals(goals.filter(g => g.id !== id));
  
  const startTimer = () => setIsTimerRunning(true);
  const pauseTimer = () => setIsTimerRunning(false);
  const resetTimer = () => {
    if (timerSeconds > 0) {
      const newSession = { id: Date.now(), duration: timerSeconds, date: new Date().toISOString() };
      setSessions([newSession, ...sessions]);
    }
    setTimerSeconds(0);
    setIsTimerRunning(false);
  };

  const formatTime = (total: number) => {
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const toggleDarkMode = () => {
    const isDark = !isDarkMode;
    setIsDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
  };

  const handleProfileSave = () => {
    const updatedUser = { ...userData, ...profileForm };
    setUserData(updatedUser);
    
    // Update the specific exam being edited
    if (editingExamId !== null) {
      setExams(prev => prev.map(e => 
        e.id.toString() === editingExamId.toString() 
          ? { ...e, date: profileForm.examDate } 
          : e
      ));
    } else {
      // Fallback: If for some reason editingExamId is null but we're saving profile,
      // sync the first exam (Final Term Exam) by default
      setExams(prev => prev.map(e => 
        e.id === 1 || e.subject === "Final Term Exam"
          ? { ...e, date: profileForm.examDate } 
          : e
      ));
    }

    // Always sync the main countdown with the updated user profile date
    if (profileForm.examDate) {
      const diff = parseLocalDate(profileForm.examDate).getTime() - new Date().getTime();
      setDaysLeft(Math.max(0, Math.ceil(diff / (1000 * 3600 * 24))));
    }
    
    setIsEditingProfile(false);
  };

  const handleLogout = () => {
    if (confirm("Reset everything? This cannot be undone.")) {
      localStorage.clear();
      router.replace("/");
    }
  };

  const downloadReport = () => {
    const reportDate = new Date().toLocaleString();
    const activeGoals = goals.filter(g => !g.completed);
    const completedGoals = goals.filter(g => g.completed);
    const focusScoreNum = userData.commitment + (currentStreak * 2);
    
    let content = `COGNITIVE PERFORMANCE REPORT - ${userData.name.toUpperCase()}\n`;
    content += `Generated: ${reportDate}\n`;
    content += `==========================================\n\n`;
    content += `METRICS SUMMARY:\n`;
    content += `- Current Streak: ${currentStreak} Days\n`;
    content += `- Focus Score: ${focusScoreNum}.4\n`;
    content += `- Commitment Level: ${userData.commitment}/10\n`;
    content += `- Next Major Exam: ${userData.examDate}\n\n`;
    content += `GOALS PROGRESS:\n`;
    content += `- Completed: ${completedGoals.length}\n`;
    content += `- Remaining: ${activeGoals.length}\n\n`;
    content += `ACTIVE TASKS:\n`;
    activeGoals.forEach(g => content += `[ ] ${g.text} (${g.priority})\n`);
    if (activeGoals.length === 0) content += `No active tasks.\n`;
    content += `\nCOMPLETED ACHIEVEMENTS:\n`;
    completedGoals.forEach(g => content += `[x] ${g.text}\n`);
    if (completedGoals.length === 0) content += `No completed tasks yet.\n`;
    content += `\nUPCOMING EXAMS:\n`;
    exams.forEach(e => content += `> ${e.subject}: ${e.date}\n`);
    if (exams.length === 0) content += `No exams scheduled.\n`;
    content += `\n==========================================\n`;
    content += `Sent from your Student Study Dashboard sanctuary.`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${userData.name}_Progress_Report.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Content Components
  const renderTabContent = () => {
    switch (activeTab) {
      case 'Home':
        return (
          <div className="space-y-8 animate-fade-in px-2 sm:px-0">
            <section className="mt-4">
              <h2 className="text-3xl font-headline font-black text-blue-900 dark:text-blue-50">Good morning, {userData.name}.</h2>
              <p className="text-on-surface-variant text-base mt-2">Ready for a deep session? Target: <span className="text-primary font-bold">{weeklyGoals[currentDayIndex]}h</span> today.</p>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-20">
              {/* Target Card */}
              <div 
                onClick={() => setIsEditingWeekly(true)}
                className="md:col-span-8 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/30 hover:bg-primary-container/5 transition-all cursor-pointer group"
              >
                <div className="flex justify-between items-end mb-8">
                  <h3 className="text-lg font-bold text-blue-900 dark:text-blue-100 flex items-center">Study Goal Status <span className="material-symbols-outlined ml-2 text-sm opacity-0 group-hover:opacity-100 transition-opacity">edit</span></h3>
                  <span className="text-3xl font-black text-primary">{weeklyGoals[currentDayIndex]}.0h</span>
                </div>
                <div className="flex items-end justify-between h-32 space-x-2">
                  {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((day, idx) => (
                    <div key={day} className="flex-grow flex flex-col items-center">
                      <div className={`w-full bg-slate-100 dark:bg-slate-800 rounded-full h-24 relative overflow-hidden flex flex-col justify-end ${idx === currentDayIndex ? 'ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900' : ''}`}>
                        <div className={`w-full bg-primary transition-all duration-1000 ${idx === currentDayIndex ? '' : 'opacity-30'}`} style={{ height: `${(weeklyGoals[idx] / Math.max(...weeklyGoals, 1)) * 100}%` }}></div>
                      </div>
                      <span className={`text-[10px] font-bold mt-2 ${idx === currentDayIndex ? 'text-primary' : 'text-slate-400'}`}>{day}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Countdown Card (Interactive) */}
              <div onClick={() => setIsAddingExam(true)} className="md:col-span-4 bg-primary p-6 rounded-2xl text-white shadow-xl shadow-primary/20 flex flex-col justify-between overflow-hidden relative cursor-pointer hover:scale-[1.02] active:scale-95 transition-all group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
                <div>
                   <span className="material-symbols-outlined text-4xl mb-4">event_upcoming</span>
                   <h3 className="text-xl font-bold flex items-center">Main Exam <span className="material-symbols-outlined ml-2 text-sm opacity-50">add</span></h3>
                </div>
                <div>
                   <div className="text-6xl font-black tracking-tighter">{daysLeft}</div>
                   <div className="text-xs font-black uppercase tracking-widest opacity-80">Days Remaining</div>
                </div>
              </div>

              {/* Streak Box */}
              <div className="md:col-span-4 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/30 flex flex-col justify-center items-center text-center animate-fade-in">
                 <div className="w-16 h-16 bg-orange-50 dark:bg-orange-500/10 text-orange-500 rounded-full flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-3xl">local_fire_department</span>
                 </div>
                 <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">Daily Streak</h4>
                 <div className="text-4xl font-black text-slate-900 dark:text-slate-100">{currentStreak}</div>
                 <p className="text-[10px] font-bold text-slate-400 mt-2">Maintain consistency to grow!</p>
              </div>

              {/* Quick Tasks */}
              <div className="md:col-span-8 bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/30">
                 <h4 className="font-bold text-slate-800 dark:text-slate-100 mb-4 flex justify-between items-center text-sm">
                   Checklist <span className="text-[10px] bg-primary/10 text-primary px-2 rounded-full font-black">{goals.filter(g => !g.completed).length} LEFT</span>
                 </h4>
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                    {goals.filter(g => g.text.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 4).map(goal => (
                     <div key={goal.id} className="flex items-center space-x-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                        <button onClick={() => toggleGoal(goal.id)} className={`w-5 h-5 rounded-md border-2 transition-all ${goal.completed ? 'bg-primary border-primary text-white' : 'border-slate-300'}`}>
                          {goal.completed && <span className="material-symbols-outlined text-[12px] font-bold">check</span>}
                        </button>
                        <span className={`text-sm truncate font-medium ${goal.completed ? 'line-through opacity-40' : 'text-slate-600 dark:text-slate-300'}`}>{goal.text}</span>
                     </div>
                   ))}
                   {goals.length === 0 && <p className="text-xs text-slate-400 font-bold py-4 text-center">No goals set yet.</p>}
                 </div>
                 <button onClick={() => setActiveTab('Goals')} className="w-full mt-4 py-2 border-2 border-dashed border-primary/20 text-primary font-bold text-xs rounded-xl hover:bg-primary/5 transition-all">Go to Objectives</button>
              </div>
            </div>
          </div>
        );

      case 'Goals':
        return (
          <div className="space-y-8 animate-fade-in px-2 sm:px-0">
            <header className="flex justify-between items-center mt-4">
               <div>
                  <h2 className="text-3xl font-headline font-black text-blue-900 dark:text-blue-50">Objectives</h2>
                  <p className="text-on-surface-variant font-medium">Keep moving toward your intellectual peak.</p>
               </div>
               <button onClick={() => setIsAddingGoal(true)} className="flex bg-primary text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-all items-center space-x-2">
                 <span className="material-symbols-outlined">add_task</span>
                 <span className="hidden sm:inline">Add Goal</span>
                 <span className="sm:hidden">Goal</span>
               </button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-32">
               <div className="md:col-span-8 space-y-3">
                  {goals.filter(g => g.text.toLowerCase().includes(searchQuery.toLowerCase())).map(goal => (
                    <div key={goal.id} className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30 flex items-center group transition-all hover:border-primary/50">
                       <button onClick={() => toggleGoal(goal.id)} className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center mr-4 transition-all ${goal.completed ? 'bg-primary border-primary text-white' : 'border-slate-300'}`}>
                         {goal.completed && <span className="material-symbols-outlined text-sm font-bold">check</span>}
                       </button>
                       <div className="flex-grow min-w-0">
                          <p className={`font-bold transition-all ${goal.completed ? 'line-through opacity-40' : 'text-slate-800 dark:text-slate-200'}`}>{goal.text}</p>
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${goal.priority === 'Hard' ? 'bg-red-50 text-red-500' : goal.priority === 'Medium' ? 'bg-orange-50 text-orange-500' : 'bg-blue-50 text-blue-500'}`}>
                            {goal.priority}
                          </span>
                       </div>
                       <button onClick={() => deleteGoal(goal.id)} className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-red-500 transition-all">
                         <span className="material-symbols-outlined">delete_outline</span>
                       </button>
                    </div>
                  ))}
                  {goals.length === 0 && <div className="text-center py-20 bg-slate-50 dark:bg-slate-900/40 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800"><p className="text-slate-400 font-bold">Your objective list is empty.</p></div>}
                  {goals.length > 0 && goals.filter(g => g.text.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && <p className="text-center py-10 text-slate-400 font-bold">No results matching &quot;{searchQuery}&quot;</p>}
               </div>
               <div className="md:col-span-4">
                  <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/30">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-6">Completion Progress</h4>
                    <div className="relative w-40 h-40 mx-auto flex items-center justify-center">
                       <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                          <circle className="text-slate-100 dark:text-slate-900" cx="50" cy="50" r="45" fill="transparent" stroke="currentColor" strokeWidth="8"></circle>
                          <circle 
                             className="text-primary transition-all duration-700 ease-in-out" 
                             cx="50" 
                             cy="50" 
                             r="45" 
                             fill="transparent" 
                             stroke="currentColor" 
                             strokeWidth="8" 
                             strokeLinecap="round" 
                             strokeDasharray="282.7" 
                             strokeDashoffset={282.7 * (1 - (goals.filter(g => g.completed).length / Math.max(1, goals.length)))}
                          ></circle>
                       </svg>
                       <div className="text-center">
                         <span className="text-3xl font-black text-slate-900 dark:text-slate-100">{Math.round((goals.filter(g => g.completed).length / Math.max(1, goals.length)) * 100)}%</span>
                       </div>
                    </div>
                  </div>
               </div>
            </div>
          </div>
        );

      case 'Exams':
        return (
          <div className="space-y-8 animate-fade-in px-2 sm:px-0">
             <header className="flex justify-between items-center mt-4">
                <div>
                   <h2 className="text-3xl font-headline font-black text-blue-900 dark:text-blue-50">Exam Board</h2>
                   <p className="text-on-surface-variant font-medium">Precision tracking for your academic hurdles.</p>
                </div>
                <button onClick={() => setIsAddingExam(true)} className="flex bg-primary text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-all items-center space-x-2">
                  <span className="material-symbols-outlined">event_note</span>
                  <span className="hidden sm:inline">Add Exam</span>
                  <span className="sm:hidden">Exam</span>
                </button>
             </header>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-20">
                {exams.filter(e => e.subject.toLowerCase().includes(searchQuery.toLowerCase())).map(exam => {
                 const diff = parseLocalDate(exam.date).getTime() - new Date().getTime();
                 const days = Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
                 return (
                   <div key={exam.id} className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-outline-variant/30 group hover:shadow-xl transition-all">
                      <div className="flex justify-between items-start mb-6">
                        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${days < 3 ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                          {days < 3 ? 'Critical Zone' : 'Safe Zone'}
                        </div>
                      </div>
                      <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 mb-1">{exam.subject}</h3>
                      <p className="text-xs font-bold text-slate-400 mb-6">{parseLocalDate(exam.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                      <div className="flex items-baseline space-x-2">
                        <span className={`text-4xl font-black ${days < 3 ? 'text-red-500' : 'text-primary'}`}>{days}</span>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Days Left</span>
                      </div>
                   </div>
                 );
               })}
             </div>
          </div>
        );

      case 'Tracker':
        return (
          <div className="max-w-4xl mx-auto space-y-12 py-4 animate-fade-in px-2 sm:px-0">
             <header className="text-center">
               <h2 className="text-4xl font-headline font-black text-blue-900 dark:text-blue-50">Deep Work Engine</h2>
               <p className="text-on-surface-variant mt-2">Activate focused state. No distractions, just growth.</p>
             </header>

             <div className="bg-surface-container-lowest p-8 sm:p-12 rounded-3xl shadow-2xl border border-outline-variant/20 flex flex-col items-center">
                <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center mb-10">
                    <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle className="text-slate-100 dark:text-slate-900" cx="50" cy="50" r="45" fill="transparent" stroke="currentColor" strokeWidth="8"></circle>
                      <circle 
                        className={`text-primary transition-all duration-1000 ease-linear ${isTimerRunning ? 'opacity-100' : 'opacity-20'}`} 
                        cx="50" 
                        cy="50" 
                        r="45" 
                        fill="transparent" 
                        stroke="currentColor" 
                        strokeWidth="8" 
                        strokeLinecap="round" 
                        strokeDasharray="282.7" 
                        strokeDashoffset={282.7 * (1 - (timerSeconds % 3600) / 3600)}
                      ></circle>
                    </svg>
                   <div className="text-center z-10">
                      <span className="text-6xl sm:text-7xl font-black font-headline text-slate-900 dark:text-slate-100 tabular-nums">{formatTime(timerSeconds)}</span>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">{isTimerRunning ? 'Flow Active' : 'Idle State'}</p>
                   </div>
                </div>

                <div className="flex space-x-6">
                   {!isTimerRunning ? (
                     <button onClick={startTimer} className="w-20 h-20 bg-primary text-white rounded-full flex items-center justify-center shadow-xl shadow-primary/30 hover:scale-110 active:scale-95 transition-all">
                       <span className="material-symbols-outlined text-4xl">play_arrow</span>
                     </button>
                   ) : (
                     <button onClick={pauseTimer} className="w-20 h-20 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-all">
                       <span className="material-symbols-outlined text-4xl">pause</span>
                     </button>
                   )}
                   <button onClick={resetTimer} className="w-20 h-20 border-2 border-slate-100 dark:border-slate-800 text-slate-400 rounded-full flex items-center justify-center hover:bg-slate-50 transition-all">
                     <span className="material-symbols-outlined text-3xl">replay</span>
                   </button>
                </div>
             </div>
             
             <div className="pb-32">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-6 flex items-center"><span className="material-symbols-outlined mr-2">history</span>Session Logs</h4>
                <div className="space-y-3">
                   {sessions.slice(0, 5).map(s => (
                     <div key={s.id} className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/30 flex justify-between items-center">
                        <span className="text-sm font-bold text-slate-600 dark:text-slate-400">{new Date(s.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                        <span className="text-primary font-black">{Math.round(s.duration / 60)}m FOCUS</span>
                     </div>
                   ))}
                   {sessions.length === 0 && <p className="text-center py-10 text-slate-400 font-bold border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">No sessions logged today.</p>}
                </div>
             </div>
          </div>
        );

      case 'Insights':
        return (
          <div className="space-y-8 animate-fade-in px-2 sm:px-0">
             <header className="mt-4">
                <h2 className="text-3xl font-headline font-black text-blue-900 dark:text-blue-50">Cognitive Metrics</h2>
                <p className="text-on-surface-variant font-medium">Visualizing your intellectual velocity.</p>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-32">
                 {/* Peak Focus Matrix */}
                 <div className="md:col-span-8 bg-surface-container-lowest p-6 sm:p-8 rounded-3xl border border-outline-variant/30 shadow-sm overflow-x-auto">
                    <div className="flex justify-between items-center mb-10">
                       <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Peak Focus Matrix</h4>
                       <div className="flex items-center space-x-2">
                          <span className="text-[9px] font-bold text-slate-400">Idle</span>
                          <div className="flex space-x-1">
                             <div className="w-2.5 h-2.5 rounded-sm bg-primary/10"></div>
                             <div className="w-2.5 h-2.5 rounded-sm bg-primary/30"></div>
                             <div className="w-2.5 h-2.5 rounded-sm bg-primary/60"></div>
                             <div className="w-2.5 h-2.5 rounded-sm bg-primary border border-white/20"></div>
                          </div>
                          <span className="text-[9px] font-bold text-slate-400">Peak</span>
                       </div>
                    </div>
                    
                    <div className="min-w-[450px]">
                       <div className="grid grid-cols-8 gap-4">
                          <div className="col-span-1"></div>
                          {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map(day => (
                            <div key={day} className="text-[10px] font-black text-slate-400 text-center">{day}</div>
                          ))}
                          
                          {/* Matrix Rows (Time Slots) */}
                          {[
                            { label: "06:00", values: [1, 2, 1, 3, 1, 0, 0] },
                            { label: "10:00", values: [3, 4, 4, 3, 2, 1, 1] },
                            { label: "13:00", values: [2, 3, 4, 4, 4, 2, 2] },
                            { label: "17:00", values: [1, 1, 2, 3, 4, 4, 3] },
                            { label: "21:00", values: [0, 0, 1, 2, 3, 4, 4] }
                          ].map((row, rIdx) => (
                            <Fragment key={rIdx}>
                               <div className="text-[9px] font-bold text-slate-400 flex items-center">{row.label}</div>
                               {row.values.map((val, cIdx) => (
                                 <div 
                                   key={cIdx} 
                                   className={`h-11 sm:h-12 rounded-lg transition-all duration-500 hover:ring-2 hover:ring-primary/50 cursor-help transform hover:scale-[1.05] ${
                                     val === 0 ? 'bg-slate-50 dark:bg-slate-900/50' : 
                                     val === 1 ? 'bg-primary/10 border border-primary/5' : 
                                     val === 2 ? 'bg-primary/30 shadow-sm border border-primary/10' : 
                                     val === 3 ? 'bg-primary/60 shadow-md' : 
                                     'bg-primary shadow-lg shadow-primary/20 ring-1 ring-white/20'
                                   }`}
                                   title={`Intensity Level: ${val}/4`}
                                 ></div>
                               ))}
                            </Fragment>
                          ))}
                       </div>
                    </div>
                    <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                       <div className="flex items-center">
                          <div className="w-11 h-11 bg-primary/5 text-primary rounded-xl flex items-center justify-center mr-4 shadow-inner">
                             <span className="material-symbols-outlined text-base">psychology</span>
                          </div>
                          <div>
                             <p className="text-xs font-black text-slate-800 dark:text-slate-100">Peak Performance: 10:00 – 14:00</p>
                             <p className="text-[10px] font-bold text-slate-400">Your cognitive energy peaks during midday sessions.</p>
                          </div>
                       </div>
                       <button onClick={downloadReport} className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline decoration-2 underline-offset-4 transition-all">Download Report</button>
                    </div>
                 </div>

                 <div className="md:col-span-4 space-y-6">
                    <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 relative overflow-hidden group shadow-sm hover:shadow-md transition-shadow">
                       <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all"></div>
                       <span className="material-symbols-outlined text-primary mb-2">bolt</span>
                       <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Focus Score</h4>
                       <p className="text-4xl font-black text-slate-900 dark:text-slate-100">{userData.commitment + (currentStreak * 2)}.4</p>
                       <p className="text-[10px] font-bold text-green-500 mt-1 flex items-center">
                          <span className="material-symbols-outlined text-xs mr-1">trending_up</span> 
                          +12.4% vs last week
                       </p>
                       <div className="mt-6 space-y-2">
                          <div className="flex justify-between items-center text-[9px] font-bold uppercase tracking-widest text-slate-400">
                             <span>Focus Retention</span>
                             <span className="text-slate-900 dark:text-slate-100">88%</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                             <div className="bg-primary h-full w-[88%] transition-all duration-1000"></div>
                          </div>
                       </div>
                    </div>
                    <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/30 shadow-sm">
                       <span className="material-symbols-outlined text-orange-500 mb-2">local_fire_department</span>
                       <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Current Streak</h4>
                       <p className="text-4xl font-black text-slate-900 dark:text-slate-100">{currentStreak}</p>
                       <p className="text-[10px] font-bold text-slate-400 mt-1">Days of sustained effort.</p>
                    </div>
                 </div>
              </div>
          </div>
        );

      case 'Settings':
        return (
          <div className="max-w-4xl mx-auto space-y-8 animate-fade-in py-4 px-2 sm:px-0">
             <header>
               <h2 className="text-3xl font-headline font-black text-blue-900 dark:text-blue-50">Preferences</h2>
               <p className="text-on-surface-variant font-medium">Fine-tune your cognitive sanctuary experience.</p>
             </header>

             <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/30 overflow-hidden shadow-sm">
                <div className="p-6 sm:p-8 space-y-10">
                   <div className="flex items-center space-x-6">
                       <button onClick={() => setIsEditingProfile(true)} className="group relative">
                          <div className={`w-20 h-20 sm:w-24 sm:h-24 ${AVATARS.find(a => a.id === userData.avatar)?.bg || 'bg-primary'} text-white flex items-center justify-center rounded-3xl shadow-lg ring-4 ring-primary/10 transition-transform group-hover:scale-105 active:scale-95`}>
                             <span className="material-symbols-outlined text-3xl sm:text-4xl">
                                {AVATARS.find(a => a.id === userData.avatar)?.icon || 'person'}
                             </span>
                          </div>
                          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center shadow-md border border-slate-100 dark:border-slate-800">
                             <span className="material-symbols-outlined text-xs text-primary">edit</span>
                          </div>
                       </button>
                       <div>
                         <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">{userData.name}</h3>
                         <p className="font-bold text-slate-500 text-sm">Deep Work Practitioner</p>
                       </div>
                   </div>

                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <button onClick={() => {
                          const id = exams[0]?.id || 1;
                          setEditingExamId(id);
                          const targetExam = exams.find(ex => ex.id === id);
                          setProfileForm({ 
                            name: userData.name, 
                            dailyGoal: userData.dailyGoal, 
                            examDate: targetExam ? targetExam.date : userData.examDate, 
                            avatar: userData.avatar || 'dev' 
                          });
                          setIsEditingProfile(true);
                       }} className="p-5 bg-slate-50 dark:bg-slate-900/40 rounded-2xl text-left hover:ring-2 hover:ring-primary transition-all group">
                         <span className="material-symbols-outlined mb-1.5 text-slate-400 group-hover:text-primary text-xl">edit_square</span>
                         <h4 className="font-black text-slate-800 dark:text-slate-200 text-sm">Adjust Identity</h4>
                         <p className="text-[10px] font-bold text-slate-400 mt-0.5">Change username and exam schedule.</p>
                      </button>
                      <button onClick={toggleDarkMode} className="p-5 bg-slate-50 dark:bg-slate-900/40 rounded-2xl text-left hover:ring-2 hover:ring-primary transition-all group">
                         <span className="material-symbols-outlined mb-1.5 text-slate-400 group-hover:text-primary text-xl">{isDarkMode ? 'light_mode' : 'dark_mode'}</span>
                         <h4 className="font-black text-slate-800 dark:text-slate-200 text-sm">{isDarkMode ? 'Light Mode' : 'Dark Mode'}</h4>
                         <p className="text-[10px] font-bold text-slate-400 mt-0.5">Visual theme override.</p>
                      </button>
                      <button onClick={handleLogout} className="p-5 bg-red-50 dark:bg-red-950/20 rounded-2xl text-left hover:ring-2 hover:ring-red-500 transition-all group">
                         <span className="material-symbols-outlined mb-1.5 text-red-300 group-hover:text-red-500 text-xl">delete_forever</span>
                         <h4 className="font-black text-red-900 dark:text-red-300 text-sm">Wipe Metadata</h4>
                         <p className="text-[10px] font-bold text-red-400 mt-0.5">Permanently reset all storage.</p>
                      </button>
                   </div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900/50 p-6 flex justify-between items-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                   <span>Cognitive Engine v3.2.0</span>
                   <span className="text-primary">System Optimized</span>
                </div>
             </div>
          </div>
        );
      
      default: return null;
    }
  };

  if (!isMounted) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />;
  }

  return (
    <div className={`bg-surface font-body text-on-surface antialiased flex min-h-screen w-full selection:bg-primary/20 transition-opacity duration-500 ${isMounted ? 'opacity-100' : 'opacity-0'}`} suppressHydrationWarning>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex h-screen w-72 fixed left-0 top-0 bg-slate-50 dark:bg-slate-950 flex-col p-8 z-40 border-r border-outline-variant/10">
        <div className="text-xl font-black text-blue-900 dark:text-blue-50 mb-12 font-headline tracking-tighter flex items-center">
          <span className="w-8 h-8 bg-primary rounded-lg mr-3 shadow-md"></span>
          COGNITIVE<span className="text-primary">SANCTUARY</span>
        </div>
        
        <nav className="flex-grow space-y-2">
          {[
            { id: 'Home', icon: 'dashboard' },
            { id: 'Goals', icon: 'target' },
            { id: 'Exams', icon: 'history_edu' },
            { id: 'Tracker', icon: 'timer' },
            { id: 'Insights', icon: 'analytics' },
          ].map((item) => (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center space-x-4 p-4 rounded-2xl font-black transition-all hover:scale-[1.02] ${activeTab === item.id ? 'bg-primary text-white shadow-xl shadow-primary/30' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900/50'}`}>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: activeTab === item.id ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span>
              <span>{item.id}</span>
            </button>
          ))}
        </nav>

        <div className="pt-8 border-t border-slate-200/50 dark:border-slate-800">
           <button onClick={() => setActiveTab('Settings')} className={`w-full flex items-center space-x-4 p-4 rounded-2xl font-black transition-all ${activeTab === 'Settings' ? 'bg-primary text-white shadow-xl shadow-primary/30' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900/50'}`}>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: activeTab === 'Settings' ? "'FILL' 1" : "'FILL' 0" }}>settings</span>
              <span>Settings</span>
           </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow md:ml-72 min-h-screen pt-20 pb-28 md:pb-12 px-2 md:px-12">
        <header className="fixed top-0 right-0 left-0 md:left-72 h-20 glass-nav z-40 flex justify-between items-center px-4 md:px-12 border-b border-outline-variant/10">
           <h1 className="text-xl sm:text-2xl font-headline font-black text-blue-900 dark:text-blue-50 tracking-tight">{activeTab}</h1>
           <div className="flex items-center space-x-2 sm:space-x-4">
              <div ref={searchRef} className="relative">
                <div className="flex bg-slate-100 dark:bg-slate-900/80 px-3 sm:px-4 py-2 rounded-xl items-center ring-1 ring-slate-200 dark:ring-slate-800 focus-within:ring-primary transition-all">
                  <span className="material-symbols-outlined text-sm text-slate-400 mr-2">search</span>
                  <input 
                    className="bg-transparent border-none outline-none text-xs font-bold w-24 sm:w-48 placeholder-slate-400" 
                    placeholder="Search tasks..." 
                    type="text" 
                    value={searchQuery} 
                    onChange={(e) => {
                       setSearchQuery(e.target.value);
                       setIsSearchFocused(true);
                    }}
                    onFocus={() => setIsSearchFocused(true)}
                  />
                </div>

                {/* Search Suggestions Dropdown */}
                {isSearchFocused && searchQuery.length > 0 && (
                  <div className="absolute right-0 left-0 mt-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-outline-variant/30 overflow-hidden z-[60] animate-dropdown text-slate-900 dark:text-slate-100">
                    <div className="p-3 border-b border-outline-variant/10">
                       <h5 className="font-black text-[9px] uppercase tracking-widest text-slate-400">Suggestions</h5>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                       {[
                          ...goals.map(g => ({ id: g.id, text: g.text, type: 'Goal', tab: 'Goals' })),
                          ...exams.map(e => ({ id: e.id, text: e.subject, type: 'Exam', tab: 'Exams' }))
                       ]
                       .filter(s => s.text.toLowerCase().includes(searchQuery.toLowerCase()))
                       .slice(0, 4)
                       .map((suggestion, idx) => (
                          <button 
                            key={`${suggestion.type}-${suggestion.id}-${idx}`}
                            onClick={() => {
                               setSearchQuery(suggestion.text);
                               setActiveTab(suggestion.tab as any);
                               setIsSearchFocused(false);
                            }}
                            className="w-full text-left py-6 px-5 sm:p-4 hover:bg-primary/5 dark:hover:bg-primary/10 transition-colors flex items-center justify-between group"
                          >
                             <div className="flex items-center space-x-6 sm:space-x-3 overflow-hidden">
                                <span className="material-symbols-outlined text-xl sm:text-sm text-slate-300 group-hover:text-primary transition-colors">
                                   {suggestion.type === 'Goal' ? 'target' : 'history_edu'}
                                </span>
                                <span className="text-base sm:text-xs font-bold truncate">{suggestion.text}</span>
                             </div>
                             <span className="text-[10px] sm:text-[8px] font-black uppercase text-slate-400 dark:text-slate-500 px-2 py-1 rounded border border-slate-200 dark:border-slate-800">{suggestion.type}</span>
                          </button>
                       ))}
                       {goals.filter(g => g.text.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && 
                        exams.filter(e => e.subject.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                          <div className="p-8 text-center">
                             <span className="material-symbols-outlined text-slate-200 dark:text-slate-800 text-3xl mb-2">search_off</span>
                             <p className="text-[10px] font-bold text-slate-400">No matches found</p>
                          </div>
                       )}
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <button onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} className={`w-10 h-10 sm:w-11 sm:h-11 bg-white dark:bg-slate-900 rounded-xl shadow-sm flex items-center justify-center hover:scale-105 transition-all ${isNotificationsOpen ? 'ring-2 ring-primary' : ''}`}>
                  <span className="material-symbols-outlined text-slate-700 dark:text-slate-300">notifications</span>
                </button>
                {isNotificationsOpen && (
                  <div className="absolute right-0 mt-3 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-outline-variant/30 overflow-hidden z-[60] animate-dropdown">
                    <div className="p-4 border-b border-outline-variant/20"><h5 className="font-black text-xs uppercase tracking-widest text-slate-400">Activity</h5></div>
                    <div className="max-h-64 overflow-y-auto">
                      <div className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex space-x-3">
                         <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-sm">history_edu</span></div>
                         <div>
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Exam Reminder</p>
                            <p className="text-[10px] text-slate-400">Main Exam is in {daysLeft} days.</p>
                         </div>
                      </div>
                      <div className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex space-x-3">
                         <div className="w-8 h-8 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-sm">local_fire_department</span></div>
                         <div>
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Streak Maintained!</p>
                            <p className="text-[10px] text-slate-400">You&apos;re on a {currentStreak} day streak.</p>
                         </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <button 
                onClick={() => setActiveTab('Settings')} 
                className={`w-10 h-10 sm:w-11 sm:h-11 ${AVATARS.find(a => a.id === userData.avatar)?.bg || 'bg-white dark:bg-slate-900'} rounded-xl shadow-sm flex items-center justify-center hover:scale-105 transition-all text-white overflow-hidden`}
              >
                <span className="material-symbols-outlined text-lg sm:text-xl">
                   {AVATARS.find(a => a.id === userData.avatar)?.icon || 'settings'}
                </span>
              </button>
           </div>
        </header>

         <div className="max-w-7xl mx-auto w-full px-4 sm:px-10 py-6">
           {renderTabContent()}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-6 left-6 right-6 h-18 bg-white/90 dark:bg-slate-950/90 backdrop-blur-2xl z-50 flex items-center justify-around rounded-3xl shadow-2xl shadow-blue-900/30 border border-white/50 dark:border-slate-800 animate-nav-up px-2">
        {[
          { id: 'Home', icon: 'dashboard' },
          { id: 'Goals', icon: 'target' },
          { id: 'Tracker', icon: 'timer', primary: true },
          { id: 'Exams', icon: 'history_edu' },
          { id: 'Insights', icon: 'analytics' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center justify-center transition-all ${item.primary ? 'bg-primary text-white w-14 h-14 -translate-y-6 rounded-2xl shadow-xl shadow-primary/40 active-tab-pulse' : `flex-1 ${activeTab === item.id ? 'text-primary' : 'text-slate-300 dark:text-slate-600'}`}`}
          >
            <span className={`material-symbols-outlined ${item.primary ? 'text-4xl' : 'text-3xl'}`} style={{ fontVariationSettings: activeTab === item.id || item.primary ? "'FILL' 1" : "'FILL' 0" }}>{item.icon}</span>
          </button>
        ))}
      </nav>

      {/* Modals */}
      {isAddingGoal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
           <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={() => setIsAddingGoal(false)}></div>
           <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl p-6 sm:p-8 z-10 modal-fade-in border border-outline-variant/30">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mb-6 sm:mb-8 flex items-center"><span className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center mr-4"><span className="material-symbols-outlined">add_task</span></span>New Objective</h3>
              <input 
                autoFocus type="text" value={newGoalText} onChange={(e) => setNewGoalText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addGoal()}
                placeholder="What are we learning today?"
                className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl p-4 sm:p-5 text-on-surface font-bold outline-none ring-2 ring-transparent focus:ring-primary transition-all mb-4"
              />
              <div className="flex gap-2 mb-8">
                {['Easy', 'Medium', 'Hard'].map((p) => (
                  <button key={p} onClick={() => setNewGoalPriority(p as any)} className={`flex-1 py-3 rounded-xl font-bold text-xs transition-all ${newGoalPriority === p ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-slate-50 dark:bg-slate-800 text-slate-400'}`}>
                    {p}
                  </button>
                ))}
              </div>
              <div className="flex space-x-3">
                 <button onClick={() => setIsAddingGoal(false)} className="flex-grow py-3 sm:py-4 rounded-2xl font-black text-slate-400 hover:bg-slate-100 transition-all font-headline">Cancel</button>
                 <button onClick={addGoal} className="flex-grow py-3 sm:py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-all font-headline">Add Goal</button>
              </div>
           </div>
        </div>
      )}

      {isAddingExam && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
           <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={() => setIsAddingExam(false)}></div>
           <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl p-6 sm:p-8 z-10 modal-fade-in border border-outline-variant/30">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mb-2 flex items-center">
                <span className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center mr-4">
                  <span className="material-symbols-outlined">history_edu</span>
                </span>
                New Schedule
              </h3>
              <p className="text-xs font-bold text-slate-400 mb-8 ml-14">Do you have any other exams scheduled?</p>
              <div className="space-y-4 mb-8">
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-1">Subject</label>
                    <input type="text" placeholder="e.g. Molecular Biology" value={newExamForm.subject} onChange={(e) => setNewExamForm({...newExamForm, subject: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl p-4 font-bold outline-none" />
                 </div>
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-1">Date</label>
                    <input type="date" value={newExamForm.date} onChange={(e) => setNewExamForm({...newExamForm, date: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl p-4 font-bold outline-none ring-1 ring-slate-100 dark:ring-slate-800 focus:ring-primary h-[56px] appearance-none" />
                 </div>
              </div>
              <div className="flex space-x-3">
                 <button onClick={() => setIsAddingExam(false)} className="flex-grow py-3 sm:py-4 rounded-2xl font-black text-slate-400 hover:bg-slate-100 transition-all">Cancel</button>
                 <button onClick={addExam} className="flex-grow py-3 sm:py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/30 active:scale-95 transition-all">Schedule</button>
              </div>
           </div>
        </div>
      )}

      {isEditingWeekly && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
           <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={() => setIsEditingWeekly(false)}></div>
           <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl p-6 sm:p-8 z-10 modal-fade-in border border-white/5 dark:border-slate-800">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mb-6 sm:mb-8 flex items-center"><span className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center mr-4"><span className="material-symbols-outlined">event_note</span></span>Weekly Rhythm</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
                 {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((day, idx) => (
                   <div key={day} className={`p-3 sm:p-4 rounded-2xl border-2 transition-all ${idx === currentDayIndex ? 'border-primary bg-primary/5' : 'border-slate-100 dark:border-slate-800'}`}>
                      <label className="text-xs font-black text-slate-400 block mb-1 sm:mb-2">{day}</label>
                      <input type="number" value={weeklyGoals[idx] || ""} onChange={(e) => {
                         const n = [...weeklyGoals]; n[idx] = Number(e.target.value); setWeeklyGoals(n);
                      }} className="w-full bg-transparent border-none p-0 text-lg sm:text-xl font-black focus:ring-0 outline-none" />
                   </div>
                 ))}
              </div>
              <button onClick={() => setIsEditingWeekly(false)} className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/30 transition-all">Synchronize Schedule</button>
           </div>
        </div>
      )}

      {isEditingProfile && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
           <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={() => setIsEditingProfile(false)}></div>
           <div className="bg-white dark:bg-slate-900 w-full max-w-[380px] rounded-3xl shadow-2xl p-5 sm:p-7 z-10 modal-fade-in border border-outline-variant/30">
               <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 mb-6 flex items-center">
                 <span className="w-9 h-9 bg-primary/10 text-primary rounded-xl flex items-center justify-center mr-3">
                   <span className="material-symbols-outlined text-xl">person</span>
                 </span>
                 Profile Matrix
               </h3>
               <div className="space-y-4 mb-5">
                  <div>
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2.5 ml-1">Identity Avatar</label>
                      <div className="grid grid-cols-5 gap-2 mb-1">
                         {AVATARS.map((av) => (
                            <button 
                              key={av.id} 
                              onClick={() => setProfileForm({...profileForm, avatar: av.id})}
                              className={`p-1.5 rounded-xl flex items-center justify-center transition-all ${profileForm.avatar === av.id ? 'ring-2 ring-primary ring-offset-2 dark:ring-offset-slate-900' : 'bg-slate-50 dark:bg-slate-800'}`}
                            >
                               <div className={`w-7 h-7 ${av.bg} text-white rounded-lg flex items-center justify-center shadow-sm`}>
                                  <span className="material-symbols-outlined text-sm">{av.icon}</span>
                               </div>
                            </button>
                         ))}
                      </div>
                  </div>
                  <div className="space-y-3.5 w-full overflow-hidden px-1">
                    <div className="w-full">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1 ml-1">Username</label>
                        <input type="text" value={profileForm.name} onChange={(e) => setProfileForm({...profileForm, name: e.target.value})} className="w-full box-border bg-slate-50 dark:bg-slate-800 border-none rounded-xl p-3 text-xs font-bold outline-none ring-1 ring-transparent focus:ring-primary transition-all" />
                    </div>
                    <div className="space-y-3.5 w-full">
                        <div className="w-full">
                             <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1 ml-1">Configure Exam</label>
                             <select 
                                value={editingExamId || ""} 
                                onChange={(e) => {
                                   const id = e.target.value;
                                   setEditingExamId(id);
                                   const exam = exams.find(ex => ex.id.toString() === id);
                                   if (exam) setProfileForm({...profileForm, examDate: exam.date});
                                }}
                                className="w-full box-border appearance-none bg-slate-50 dark:bg-slate-800 border-none rounded-xl p-3 text-xs font-bold outline-none ring-1 ring-transparent focus:ring-primary transition-all"
                             >
                                {exams.map(ex => (
                                   <option key={ex.id} value={ex.id}>{ex.subject}</option>
                                ))}
                             </select>
                         </div>
                         <div className="w-full">
                             <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1 ml-1">Update Date</label>
                             <input type="date" value={profileForm.examDate} onChange={(e) => setProfileForm({...profileForm, examDate: e.target.value})} className="w-full box-border appearance-none bg-slate-50 dark:bg-slate-800 border-none rounded-xl p-3 text-xs font-bold outline-none ring-1 ring-transparent focus:ring-primary transition-all m-0" />
                         </div>
                    </div>
                  </div>
               </div>
               <div className="flex space-x-3">
                  <button onClick={() => setIsEditingProfile(false)} className="flex-grow py-3 rounded-2xl font-black text-slate-400 hover:bg-slate-100 transition-all text-xs uppercase tracking-wider">Discard</button>
                  <button onClick={handleProfileSave} className="flex-grow py-3 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/30 active:scale-95 transition-all text-xs uppercase tracking-wider">Update</button>
               </div>
            </div>
        </div>
      )}

    </div>
  );
}
