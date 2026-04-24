"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Onboarding() {
  const router = useRouter();
  
  const [isNavigating, setIsNavigating] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    dailyGoal: "",
    commitment: "80",
    examDate: "",
  });

  const [currentStep, setCurrentStep] = useState(1);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  
  const [errors, setErrors] = useState({
    name: false,
    dailyGoal: false,
    commitment: false,
    examDate: false,
  });

  // If user already has data, redirect them immediately
  useEffect(() => {
    setIsMounted(true);
    try {
      // Theme Initialization
      const theme = localStorage.getItem("theme");
      if (theme === "dark" || (!theme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        setIsDarkMode(true);
        document.documentElement.classList.add("dark");
      }

      const existingData = localStorage.getItem("studentData");
      if (existingData) {
        router.push("/dashboard");
      } else {
        // Restore step if user was in progress
        const savedStep = localStorage.getItem("onboardingStep");
        if (savedStep) {
          setCurrentStep(Number(savedStep));
        }
      }
    } catch (e) {
      console.error("Storage access error:", e);
    }
  }, [router]);

  // Persist step changes
  useEffect(() => {
    try {
      localStorage.setItem("onboardingStep", currentStep.toString());
    } catch (e) {
      console.error("Storage write error:", e);
    }
  }, [currentStep]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
    setErrors({ ...errors, [e.target.id]: false });
  };

  const toggleDarkMode = () => {
    const isDark = !isDarkMode;
    setIsDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("theme", isDark ? "dark" : "light");
  };

  const validateStep = () => {
    let isValid = true;
    const newErrors = { ...errors };

    if (currentStep === 1) {
      if (!(formData.name || "").trim()) {
        newErrors.name = true;
        isValid = false;
      }
    } else if (currentStep === 2) {
      if (!formData.dailyGoal || Number(formData.dailyGoal) <= 0) {
        newErrors.dailyGoal = true;
        isValid = false;
      }
    } else if (currentStep === 3) {
      if (!formData.commitment) {
        newErrors.commitment = true;
        isValid = false;
      }
    } else if (currentStep === 4) {
      if (!formData.examDate) {
        newErrors.examDate = true;
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const nextStep = () => {
    if (validateStep()) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const backStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const finishStep = () => {
    if (validateStep()) {
      localStorage.setItem("studentData", JSON.stringify(formData));
      localStorage.removeItem("onboardingStep");
      setCurrentStep(5);
    }
  };



  if (!isMounted) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />;
  }

  return (
    <div className={`onboarding-body relative transition-opacity duration-500 ${isMounted ? 'opacity-100' : 'opacity-0'}`} suppressHydrationWarning>
      {/* Floating Theme Toggle */}
      <div className="fixed top-6 right-6 z-[100]">
        <button 
          onClick={toggleDarkMode}
          className="w-12 h-12 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 dark:border-slate-800 flex items-center justify-center hover:scale-110 active:scale-95 transition-all text-slate-700 dark:text-slate-200"
          type="button"
        >
          <span className="material-symbols-outlined text-2xl">
            {isDarkMode ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </div>

      <form id="onboarding-container" className="active" onSubmit={(e) => { e.preventDefault(); nextStep(); }}>
        <div className="steps-wrapper">
          {/* Step 1: Name */}
          <div className={`onboarding-step ${currentStep === 1 ? "active" : ""}`}>
            <div className="step-content">
              <div className="icon-header">👤</div>
              <h1 className="onboarding-h1">What’s your name?</h1>
              <p className="onboarding-p">Let&apos;s personalize your learning experience.</p>
              <div className="input-group">
                <input
                  type="text"
                  id="name"
                  className={`onboarding-input ${errors.name ? "error" : ""}`}
                  placeholder="Enter your name"
                  autoComplete="off"
                  value={formData.name}
                  onChange={handleChange}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      nextStep();
                    }
                  }}
                />
                <span className={`error-msg ${errors.name ? "active" : ""}`}>
                  Please enter your name
                </span>
              </div>
              <div className="step-nav">
                <button type="button" className="onboarding-btn primary-btn" onClick={nextStep}>
                  Next
                </button>
              </div>
            </div>
          </div>

          {/* Step 2: Study Hours */}
          <div className={`onboarding-step ${currentStep === 2 ? "active" : ""}`}>
            <div className="step-content">
              <div className="icon-header">⏱️</div>
              <h1 className="onboarding-h1">How many hours do you study daily?</h1>
              <p className="onboarding-p">Setting a goal helps you stay consistent.</p>
              <div className="input-group">
                <input
                  type="number"
                  inputMode="numeric"
                  id="dailyGoal"
                  className={`onboarding-input ${errors.dailyGoal ? "error" : ""}`}
                  placeholder="e.g., 4"
                  min="1"
                  max="24"
                  value={formData.dailyGoal}
                  onChange={handleChange}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      nextStep();
                    }
                  }}
                />
                <span className={`error-msg ${errors.dailyGoal ? "active" : ""}`}>
                  Please set a daily goal
                </span>
              </div>
              <div className="step-nav">
                <button type="button" className="onboarding-btn secondary-btn" onClick={backStep}>
                  Back
                </button>
                <button type="button" className="onboarding-btn primary-btn" onClick={nextStep}>
                  Next
                </button>
              </div>
            </div>
          </div>

          {/* Step 3: Commitment Level */}
          <div className={`onboarding-step ${currentStep === 3 ? "active" : ""}`}>
            <div className="step-content">
              <div className="icon-header">🔥</div>
              <h1 className="onboarding-h1">How committed are you?</h1>
              <p className="onboarding-p">Be honest! This determines your daily focus.</p>
              <div className="grid grid-cols-2 gap-4 max-w-[350px] mx-auto mb-10 commitment-grid">
                {["20%", "50%", "80%", "100%"].map((level) => {
                  const val = level.replace("%", "");
                  return (
                    <button
                      key={level}
                      onClick={() => {
                        setFormData({ ...formData, commitment: val });
                      }}
                      type="button"
                      className={`py-4 rounded-2xl font-bold transition-all border-2 ${
                        formData.commitment === val 
                        ? "border-primary bg-primary/10 text-primary" 
                        : "border-slate-200 text-slate-500 hover:border-primary/50"
                      }`}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
              <div className="step-nav">
                <button type="button" className="onboarding-btn secondary-btn" onClick={backStep}>
                  Back
                </button>
                <button type="button" className="onboarding-btn primary-btn" onClick={nextStep}>
                  Next
                </button>
              </div>
            </div>
          </div>

          {/* Step 4: Exam Date */}
          <div className={`onboarding-step ${currentStep === 4 ? "active" : ""}`}>
            <div className="step-content">
              <div className="icon-header">📅</div>
              <h1 className="onboarding-h1">When is your exam?</h1>
              <p className="onboarding-p">We&apos;ll help you track your countdown.</p>
              <div className="input-group">
                <input
                  type="date"
                  id="examDate"
                  className={`onboarding-input ${errors.examDate ? "error" : ""}`}
                  value={formData.examDate}
                  onChange={handleChange}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      finishStep();
                    }
                  }}
                />
                <span className={`error-msg ${errors.examDate ? "active" : ""}`}>
                  Please select a date
                </span>
              </div>
              <div className="step-nav">
                <button type="button" className="onboarding-btn secondary-btn" onClick={backStep}>
                  Back
                </button>
                <button type="button" className="onboarding-btn primary-btn" onClick={finishStep}>
                  Finish
                </button>
              </div>
            </div>
          </div>

          {/* Step 5: Success */}
          <div className={`onboarding-step ${currentStep === 5 ? "active" : ""}`}>
            <div className="step-content success-step">
              <div className="success-icon">🚀</div>
              <h1 className="onboarding-h1">You’re all set</h1>
              <p className="onboarding-p">Let’s start your journey and crush those goals!</p>
              <button
                type="button"
                className="onboarding-btn primary-btn"
                disabled={isNavigating}
                style={{ opacity: isNavigating ? 0.7 : 1 }}
                onClick={() => {
                  setIsNavigating(true);
                  try {
                    sessionStorage.removeItem("onboardingStep");
                  } catch (e) {}
                  
                  document.querySelector('.onboarding-body')?.classList.add('fade-out-global');
                  
                  setTimeout(() => {
                    router.push("/dashboard");
                  }, 400);
                }}
              >
                {isNavigating ? "Entering Sanctuary..." : "Go to Dashboard"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
